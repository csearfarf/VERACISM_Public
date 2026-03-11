cd d: \UPOU\VERACISM\VERACISM\frontend && npx ng build--import { Injectable, inject } from '@angular/core';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import { Router } from '@angular/router';
import { Observable, map, tap, take, catchError, throwError } from 'rxjs';

interface User {
    sub: string;
    email: string;
    name: string;
    picture?: string;
    role?: 'admin' | 'tenant' | 'api_integrator';
    // Add custom claims from Auth0
    'https://veracism.com/roles'?: string[];
    'https://veracism.com/role'?: 'admin' | 'tenant' | 'api_integrator';
}

@Injectable({
    providedIn: 'root'
})
export class Auth0AuthService {
    private auth0 = inject(Auth0Service);
    private router = inject(Router);

    // Expose Auth0 observables
    isAuthenticated$ = this.auth0.isAuthenticated$;
    isLoading$ = this.auth0.isLoading$;
    user$ = this.auth0.user$ as Observable<User | null | undefined>;

    constructor() {
        // NOTE: Redirect handling is done in the callback component, not here
        // This avoids double redirects and ensures proper role-based routing
    }

    /**
     * Login with Google (via Auth0)
     * Forces direct Google authentication, skipping Auth0 Universal Login
     */
    loginWithGoogle(): void {
        console.log('🔐 Initiating Google login...');
        console.log('🔗 Forcing direct Google connection (google-oauth2)');
        this.auth0.loginWithRedirect({
            authorizationParams: {
                connection: 'google-oauth2',
                redirect_uri: window.location.origin + '/auth/callback'
            },
            appState: {
                target: '/dashboard'
            }
        });
    }

    /**
     * Login with redirect (default Auth0 login page)
     */
    login(): void {
        console.log('🔐 Initiating Auth0 login...');
        this.auth0.loginWithRedirect({
            authorizationParams: {
                redirect_uri: window.location.origin + '/auth/callback'
            },
            appState: {
                target: '/dashboard'
            }
        });
    }

    /**
     * Logout (simple - just Auth0 logout)
     */
    logout(): void {
        this.auth0.logout({
            logoutParams: {
                returnTo: window.location.origin
            }
        }).subscribe();
    }

    /**
     * Clear all session data, cookies, and logout
     * This ensures a complete cleanup of authentication state
     */
    clearSessionAndLogout(): void {
        console.log('🧹 Clearing all session data, cookies, and logging out...');

        // Clear localStorage
        try {
            localStorage.clear();
            console.log('✓ localStorage cleared');
        } catch (e) {
            console.error('Error clearing localStorage:', e);
        }

        // Clear sessionStorage
        try {
            sessionStorage.clear();
            console.log('✓ sessionStorage cleared');
        } catch (e) {
            console.error('Error clearing sessionStorage:', e);
        }        // Clear all cookies
        try {
            this.clearAllCookies();
            console.log('✓ Cookies cleared');
        } catch (e) {
            console.error('Error clearing cookies:', e);
        }

        // Logout from Auth0 - returnTo must be just the origin (whitelisted in Auth0)
        this.auth0.logout({
            logoutParams: {
                returnTo: window.location.origin // Just http://localhost:4200
            }
        });

        // Auth0 will redirect to origin, then our app will show login page
        console.log('✓ Auth0 logout initiated - will redirect to origin');
    }

    /**
     * Clear all cookies from the browser
     */
    private clearAllCookies(): void {
        const cookies = document.cookie.split(';');

        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i];
            const eqPos = cookie.indexOf('=');
            const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();

            // Clear cookie for current domain
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;Secure;SameSite=Strict`;

            // Clear cookie for parent domain (if applicable)
            const domain = window.location.hostname;
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${domain};Secure;SameSite=Strict`;

            // Clear cookie for root domain
            const domainParts = domain.split('.');
            if (domainParts.length > 2) {
                const rootDomain = domainParts.slice(-2).join('.');
                document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.${rootDomain};Secure;SameSite=Strict`;
            }
        }
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): Observable<boolean> {
        return this.isAuthenticated$;
    }

    /**
     * Get current user
     */
    getUser(): Observable<User | null | undefined> {
        return this.user$;
    }

    /**
     * Get user role from Auth0 user metadata
     * Role can be stored in app_metadata or user_metadata in Auth0
     */
    getUserRole(): Observable<'admin' | 'tenant' | 'api_integrator' | null> {
        return this.user$.pipe(
            map(user => {
                console.log('👤 getUserRole: Starting role check');
                console.log('👤 getUserRole: user =', user);

                if (!user) {
                    console.log('👤 getUserRole: No user found, returning null');
                    return null;
                }

                console.log('🔍 Checking user role from token:', user);
                console.log('🔍 Available properties:', Object.keys(user));

                // Normalizes Auth0 role name variations to our canonical role strings.
                // Auth0 role names (e.g. "App Integrator") differ from app_metadata values ("api_integrator").
                const normalizeRole = (r: string): 'admin' | 'tenant' | 'api_integrator' | null => {
                    const v = r.toLowerCase().replace(/\s+/g, '_');
                    if (v === 'admin' || v === 'admins' || v === 'superadmin') return 'admin';
                    if (v === 'api_integrator' || v === 'api_integrators'
                        || v === 'app_integrator' || v === 'app_integrators'
                        || v === 'itoffice') return 'api_integrator';
                    if (v === 'tenant' || v === 'tenants' || v === 'adminoffice') return 'tenant';
                    return null;
                };

                // Check custom claim first (recommended approach)
                if (user['https://veracism.com/role']) {
                    const role = user['https://veracism.com/role'];
                    console.log('✓ Found role in custom claim:', role);
                    const normalized = normalizeRole(role);
                    console.log('✓ Normalized role:', normalized);
                    if (normalized) return normalized;
                }

                // Check roles array
                if (user['https://veracism.com/roles']) {
                    const roles = user['https://veracism.com/roles'];
                    console.log('✓ Found roles array:', roles);
                    for (const r of roles) {
                        const normalized = normalizeRole(r);
                        if (normalized) {
                            console.log('✓ Matched role from array:', r, '→', normalized);
                            return normalized;
                        }
                    }
                }

                // Fallback to user metadata role
                if (user.role) {
                    console.log('✓ Found role in user metadata:', user.role);
                    const normalized = normalizeRole(user.role);
                    if (normalized) return normalized;
                }

                console.log('⚠️ No role found in any location, defaulting to tenant');
                // Default to tenant if no role specified
                return 'tenant';
            }),
            tap(role => {
                console.log('👤 getUserRole: Final role determined:', role);
            })
        );
    }

    /**
     * Get access token with audience for API calls
     * This is called by the HTTP interceptor when making API requests
     */
    getAccessToken(): Observable<string> {
        console.log('🎫 Requesting access token with audience...');

        return this.auth0.getAccessTokenSilently({
            authorizationParams: {
                audience: 'https://api.ismanila.org/veracism',  // ✅ Add audience HERE
                scope: 'openid profile email offline_access'
            }
        }).pipe(
            tap(token => {
                // console.log('✅ Access token obtained:', {
                //     tokenLength: token?.length || 0,
                //     preview: token?.substring(0, 20) + '...' || 'NO TOKEN',
                //     timestamp: new Date().toISOString()
                // });
                // console.log('✅ Obtained token:', {
                //     token
                // });

                // Decode token to inspect claims
                try {
                    const decoded = this.decodeToken(token);
                    console.log('📋 Token claims:', {
                        aud: decoded?.aud || 'MISSING',
                        iss: decoded?.iss || 'MISSING',
                        sub: decoded?.sub || 'MISSING',
                        exp: decoded?.exp ? new Date(decoded.exp * 1000).toISOString() : 'MISSING',
                        iat: decoded?.iat ? new Date(decoded.iat * 1000).toISOString() : 'MISSING',
                        scope: decoded?.scope || 'MISSING'
                    });
                } catch (e) {
                    console.error('⚠️ Could not decode token:', e);
                }
            }),
            catchError(error => {
                console.error('❌ Error getting access token:', error);

                // If token request fails, try to login again
                if (error.error === 'login_required' || error.error === 'consent_required') {
                    console.warn('🔄 Login required - redirecting to Auth0...');
                    this.loginWithGoogle();
                }

                return throwError(() => error);
            })
        );
    }

    /**
     * Decode JWT token (without verification - for debugging only)
     */
    private decodeToken(token: string): any {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) {
                throw new Error('Invalid token format');
            }

            const decoded = JSON.parse(atob(parts[1]));
            return decoded;
        } catch (error) {
            console.error('Error decoding token:', error);
            return null;
        }
    }

    /**
     * Get ID token claims
     */
    getIdTokenClaims(): Observable<any> {
        return this.auth0.idTokenClaims$;
    }

    /**
     * Handle authentication callback and redirect based on role
     * Only runs once after initial auth check
     */
    private handleAuthCallback(): void {
        const currentPath = window.location.pathname;
        console.log('🔄 handleAuthCallback: Starting authentication check for path:', currentPath);

        // Skip if on callback page - let the callback component handle it
        if (currentPath === '/auth/callback') {
            console.log('⏭️ On callback page, skipping handleAuthCallback (callback component will handle redirect)');
            return;
        }

        // Wait for auth to finish loading, then check once
        this.auth0.isLoading$.pipe(take(1)).subscribe(isLoading => {
            console.log('🔄 handleAuthCallback: isLoading =', isLoading);

            if (!isLoading) {
                this.auth0.isAuthenticated$.pipe(take(1)).subscribe(isAuthenticated => {
                    console.log('🔄 handleAuthCallback: isAuthenticated =', isAuthenticated);

                    if (isAuthenticated) {
                        console.log('🔍 Current path:', currentPath);
                        console.log('🔍 Should redirect?', currentPath === '/login' || currentPath === '/');

                        // Only redirect if on login or landing page (not if already on a protected route)
                        if (currentPath === '/login' || currentPath === '/') {
                            console.log('✓ Conditions met, fetching user role...');

                            this.getUserRole().pipe(take(1)).subscribe(role => {
                                console.log('🔐 Auth0: User authenticated with role:', role);
                                console.log('🔐 Role type:', typeof role);
                                console.log('🔐 Role === "admin"?', role === 'admin');
                                console.log('🔐 Role === "tenant"?', role === 'tenant');

                                if (role === 'admin') {
                                    console.log('👑 Redirecting to /admin');
                                    this.router.navigate(['/admin']).then(success => {
                                        console.log('👑 Navigation to /admin success:', success);
                                    }).catch(err => {
                                        console.error('❌ Navigation to /admin failed:', err);
                                    });
                                } else if (role === 'tenant') {
                                    console.log('👤 Redirecting to /tenant');
                                    this.router.navigate(['/tenant']).then(success => {
                                        console.log('👤 Navigation to /tenant success:', success);
                                    }).catch(err => {
                                        console.error('❌ Navigation to /tenant failed:', err);
                                    });
                                } else {
                                    // Default fallback if no role assigned yet
                                    console.log('⚠️ No role assigned, redirecting to /tenant (default)');
                                    this.router.navigate(['/tenant']).then(success => {
                                        console.log('⚠️ Navigation to /tenant (default) success:', success);
                                    }).catch(err => {
                                        console.error('❌ Navigation to /tenant (default) failed:', err);
                                    });
                                }
                            }, error => {
                                console.error('❌ Error getting user role:', error);
                            });
                        } else {
                            console.log('✓ Already on protected route, no redirect needed');
                        }
                    } else {
                        console.log('❌ User not authenticated, no redirect');
                    }
                });
            } else {
                console.log('⏳ Still loading, waiting...');
            }
        });
    }



    /**
     * Check if user has specific role
     */
    hasRole(role: 'admin' | 'tenant' | 'api_integrator'): Observable<boolean> {
        return this.getUserRole().pipe(
            map(userRole => userRole === role)
        );
    }

    /**
     * Check if user is admin
     */
    isAdmin(): Observable<boolean> {
        return this.hasRole('admin');
    }

    /**
     * Check if user is tenant
     */
    isTenant(): Observable<boolean> {
        return this.hasRole('tenant');
    }

    /**
     * Check if user is an API integrator
     */
    isApiIntegrator(): Observable<boolean> {
        return this.hasRole('api_integrator');
    }
}
