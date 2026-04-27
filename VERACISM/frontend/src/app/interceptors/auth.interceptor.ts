import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Auth0AuthService } from '../services/auth0-auth.service';
import { catchError, throwError, switchMap } from 'rxjs';
import { Router } from '@angular/router';

/**
 * HTTP Interceptor to add Auth0 JWT token to API requests
 * Handles both local development and production APIs
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    // List of public endpoints that don't require authentication (lowercase; matched against normalized pathname)
    const publicEndpoints = [
        '/api/users/register',
        '/api/users/check-exists',
        '/api/users/link-auth0',
        '/api/auth/register',
        '/api/public',
        // Verify endpoints that are [AllowAnonymous] on the backend
        '/api/verify/log/',
        '/api/verify/info/',
        '/api/verify/deals/',
        '/api/verify/public-check/',
    ];

    // Extract and normalize the pathname from a URL (absolute or relative).
    const getPathname = (url: string): string => {
        try {
            return new URL(url).pathname.toLowerCase();
        } catch {
            // Relative URL — strip query string and fragment, then lowercase.
            return url.split('?')[0].split('#')[0].toLowerCase();
        }
    };

    // Normalize to the /api-onwards segment so a production prefix
    // (e.g. /Veracism/api/...) doesn't affect matching.
    const pathname = getPathname(req.url);
    const apiIndex = pathname.indexOf('/api');
    const apiPath = apiIndex !== -1 ? pathname.slice(apiIndex) : pathname;

    // Boundary-safe match: endpoint must be an exact match or a true path prefix
    // (followed by '/'), not merely a substring. Entries that already end with '/'
    // are treated as prefix patterns; others require an exact match or '/'-delimited prefix.
    const isPublicEndpoint = publicEndpoints.some(endpoint => {
        if (endpoint.endsWith('/')) {
            return apiPath.startsWith(endpoint) || apiPath === endpoint.slice(0, -1);
        }
        return apiPath === endpoint || apiPath.startsWith(endpoint + '/');
    });

    if (isPublicEndpoint) {
        console.log('🌐 Public endpoint, skipping auth:', req.url);
        return next(req);
    }

    // Determine if this is an API request
    const isLocalDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    const isApiRequest =
        req.url.includes('sb-api.ismanila.org') ||        // Production API server
        req.url.includes('api.ismanila.org/veracism') ||  // Production API
        req.url.includes('api.veracism.com') ||           // Alternative production API
        req.url.includes('localhost:5000') ||             // Local HTTP
        req.url.includes('localhost:5001') ||             // Local HTTPS
        req.url.includes('localhost:7023') ||             // .NET Core API (HTTPS)
        req.url.includes('127.0.0.1:5000') ||             // Local HTTP (IP)
        req.url.includes('127.0.0.1:5001') ||             // Local HTTPS (IP)
        req.url.includes('127.0.0.1:7023') ||             // .NET Core API (IP)
        (isLocalDevelopment && req.url.includes('/api/'));

    if (!isApiRequest) {
        // Not an API request (Auth0 calls, etc.), proceed without token
        return next(req);
    }

    console.log('🔑 Interceptor: Adding Auth0 token to API request:', req.url);
    console.log('🌐 Request method:', req.method);

    // Get Auth0 access token and add to API requests
    return authService.getAccessToken().pipe(
        catchError((tokenError) => {
            // Handle token acquisition errors separately
            console.error('❌ Failed to get access token from Auth0:', tokenError);
            console.error('🔍 Token error type:', tokenError.error || tokenError.name);
            console.error('🔍 Token error message:', tokenError.message || tokenError.error_description);

            // Only redirect to login when we are certain the user has no valid session.
            // Avoid triggering login() here because:
            //  - In incognito, getAccessTokenSilently() may return login_required even though
            //    the user just authenticated (iframe silent-auth is blocked by 3rd-party cookie
            //    restrictions). Immediately redirecting creates an infinite login loop.
            //  - If refresh tokens are properly configured in Auth0 (Allow Offline Access +
            //    Refresh Token grant enabled), this branch should never be reached.
            console.warn('⚠️ Token acquisition failed — request will proceed without a token.');
            console.warn('   If this persists, verify Auth0 "Allow Offline Access" and Refresh Token grant are enabled.');

            return throwError(() => new Error('Failed to acquire access token'));
        }),
        switchMap(token => {
            if (!token) {
                console.error('❌ No token received from auth service!');
                return throwError(() => new Error('Failed to get access token'));
            }

            // Clone request and add Authorization header
            const authReq = req.clone({
                setHeaders: {
                    Authorization: `Bearer ${token}`
                }
            });

            // console.log('✅ Token added to request:', req.url);
            // console.log('🔐 Token preview:', token.substring(0, 50) + '...');
            // console.log('📏 Token length:', token.length);

            // Execute the HTTP request with the token
            return next(authReq).pipe(
                catchError((apiError) => {
                    // Handle API response errors separately
                    console.error('❌ API request failed:', apiError);
                    console.error('📍 Request URL:', req.url);
                    console.error('📊 Error status:', apiError.status);
                    console.error('📝 Error message:', apiError.message);

                    if (apiError.status === 401) {
                        console.warn('⚠️ 401 Unauthorized from API');
                        console.warn('🔍 Possible causes:');
                        console.warn('   1. Backend JWT validation misconfigured');
                        console.warn('   2. Token audience mismatch');
                        console.warn('   3. Backend not trusting Auth0 issuer');
                        console.warn('   4. CORS preflight issue');
                        console.warn('   5. Backend endpoint requires different auth');
                        console.warn('');
                        console.warn('❌ NOT logging out - check backend configuration!');
                        console.warn('📋 Backend should accept:');
                        console.warn('   - Issuer: https://dev-df03w7lkrgppd8h0.us.auth0.com/');
                        console.warn('   - Audience: https://api.ismanila.org/veracism');

                        // Log response details for debugging
                        if (apiError.error) {
                            console.error('📄 API Error response:', apiError.error);
                        }
                        if (apiError.headers) {
                            const headerKeys = apiError.headers.keys();
                            console.error('📋 Response headers:', headerKeys);
                            headerKeys.forEach((key: string) => {
                                console.error(`   ${key}: ${apiError.headers.get(key)}`);
                            });
                        }
                    }

                    return throwError(() => apiError);
                })
            );
        })
    );
};