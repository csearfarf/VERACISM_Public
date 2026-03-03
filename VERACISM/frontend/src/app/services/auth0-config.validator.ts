import { Injectable, inject } from '@angular/core';
import { Auth0AuthService } from './auth0-auth.service';
import { tap } from 'rxjs';

/**
 * Auth0 Configuration Validator
 * Validates that Auth0 is properly configured and tokens are valid
 */
@Injectable({
    providedIn: 'root'
})
export class Auth0ConfigValidator {
    private authService = inject(Auth0AuthService);

    /**
     * Validate Auth0 configuration after login
     * Call this in your callback component to debug configuration issues
     */
    validateConfiguration(): void {
        console.log('🔍 === AUTH0 CONFIGURATION VALIDATION ===');

        // Check 1: User authentication
        this.authService.isAuthenticated$.pipe(
            tap(isAuth => {
                console.log('✓ Check 1 - User authenticated:', isAuth);
            })
        ).subscribe();

        // Check 2: User profile
        this.authService.getUser().pipe(
            tap(user => {
                console.log('✓ Check 2 - User profile:', {
                    email: user?.email || 'MISSING',
                    name: user?.name || 'MISSING',
                    sub: user?.sub || 'MISSING'
                });
            })
        ).subscribe();

        // Check 3: User role
        this.authService.getUserRole().pipe(
            tap(role => {
                console.log('✓ Check 3 - User role:', role || 'MISSING');
            })
        ).subscribe();

        // Check 4: ID Token claims
        this.authService.getIdTokenClaims().pipe(
            tap(claims => {
                console.log('✓ Check 4 - ID Token claims:', {
                    aud: claims?.aud || 'MISSING (should contain SPA client ID)',
                    iss: claims?.iss || 'MISSING (should be your Auth0 domain)',
                    sub: claims?.sub || 'MISSING',
                    email: claims?.email || 'MISSING',
                    roles: claims?.['https://veracism.com/roles'] || 'NOT SET (add via Rules/Actions)',
                    role: claims?.['https://veracism.com/role'] || 'NOT SET (add via Rules/Actions)'
                });
            })
        ).subscribe();

        // Check 5: Access token (for API)
        this.authService.getAccessToken().pipe(
            tap(token => {
                const decoded = this.decodeToken(token);
                console.log('✓ Check 5 - Access Token:', {
                    aud: decoded?.aud || 'MISSING (should be https://api.veracism.com)',
                    iss: decoded?.iss || 'MISSING',
                    sub: decoded?.sub || 'MISSING',
                    scope: decoded?.scope || 'MISSING (should include at least openid profile email)',
                    exp: decoded?.exp ? new Date(decoded.exp * 1000).toISOString() : 'MISSING',
                    iat: decoded?.iat ? new Date(decoded.iat * 1000).toISOString() : 'MISSING',
                    expiresIn: decoded?.exp ? Math.round((decoded.exp - Date.now() / 1000) / 60) + ' minutes' : 'UNKNOWN'
                });

                // Check for critical issues
                this.checkTokenValidity(decoded);
            })
        ).subscribe();

        console.log('🔍 === END VALIDATION ===\n');
    }

    /**
     * Check token validity and report issues
     */
    private checkTokenValidity(decoded: any): void {
        console.log('\n⚠️ === TOKEN VALIDITY CHECKS ===');

        const now = Date.now() / 1000;
        const expiresIn = (decoded.exp || 0) - now;

        if (!decoded.aud) {
            console.error('❌ CRITICAL: No audience in access token!');
            console.error('   → Configure audience in Auth0 SPA settings');
            console.error('   → Or use app.config.ts authorizationParams.audience');
        } else if (decoded.aud !== 'https://api.veracism.com') {
            console.warn('⚠️ WARNING: Audience mismatch!');
            console.warn('   → Token has aud:', decoded.aud);
            console.warn('   → Expected: https://api.veracism.com');
            console.warn('   → This may cause 401 errors on the API');
        } else {
            console.log('✓ Audience is correct');
        }

        if (!decoded.iss) {
            console.error('❌ CRITICAL: No issuer in token!');
        } else {
            console.log('✓ Issuer is present:', decoded.iss);
        }

        if (expiresIn < 0) {
            console.error('❌ CRITICAL: Token is already expired!');
            console.error('   → Expiry:', new Date(decoded.exp * 1000).toISOString());
        } else if (expiresIn < 300) {
            console.warn('⚠️ WARNING: Token expires in less than 5 minutes');
            console.warn('   → Expiry in:', Math.round(expiresIn), 'seconds');
        } else {
            console.log('✓ Token is valid for:', Math.round(expiresIn / 60), 'minutes');
        }

        if (!decoded.scope || !decoded.scope.includes('openid')) {
            console.warn('⚠️ WARNING: Missing openid scope in access token');
            console.warn('   → Current scope:', decoded.scope);
        } else {
            console.log('✓ Required scopes are present');
        }

        console.log('⚠️ === END CHECKS ===\n');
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
}
