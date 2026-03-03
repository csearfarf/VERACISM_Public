import { Injectable, inject } from '@angular/core';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import { interval, switchMap, filter, catchError, of, tap } from 'rxjs';

/**
 * Service to handle automatic token refresh
 * Monitors token expiration and proactively refreshes before expiry
 */
@Injectable({
    providedIn: 'root'
})
export class TokenRefreshService {
    private auth0 = inject(Auth0Service);
    private refreshInterval = 5 * 60 * 1000; // Check every 5 minutes
    private refreshThreshold = 10 * 60; // Refresh if token expires in less than 10 minutes

    /**
     * Start monitoring token expiration and auto-refresh
     * Call this from your app initialization (app.component.ts)
     */
    startTokenRefreshMonitoring(): void {
        console.log('🔄 Starting automatic token refresh monitoring...');
        console.log(`📊 Check interval: ${this.refreshInterval / 1000}s`);
        console.log(`⏰ Refresh threshold: ${this.refreshThreshold / 60} minutes before expiry`);

        // Check token expiration every 5 minutes
        interval(this.refreshInterval)
            .pipe(
                // Only proceed if user is authenticated
                switchMap(() => this.auth0.isAuthenticated$),
                filter(isAuth => isAuth === true),
                // Get access token and check expiration
                switchMap(() => this.checkAndRefreshToken()),
                catchError(error => {
                    console.error('❌ Error in token refresh monitoring:', error);
                    return of(null); // Continue monitoring even if there's an error
                })
            )
            .subscribe();
    }

    /**
     * Check if token is about to expire and refresh if needed
     */
    private checkAndRefreshToken() {
        return this.auth0.getAccessTokenSilently({
            authorizationParams: {
                audience: 'https://api.ismanila.org/veracism',
                scope: 'openid profile email offline_access'
            },
            cacheMode: 'off' // Force check with Auth0
        }).pipe(
            tap(token => {
                const decoded = this.decodeToken(token);

                if (decoded && decoded.exp) {
                    const expiresAt = decoded.exp * 1000; // Convert to milliseconds
                    const now = Date.now();
                    const timeUntilExpiry = expiresAt - now;
                    const minutesUntilExpiry = Math.floor(timeUntilExpiry / 1000 / 60);

                    console.log('🎫 Token status:', {
                        expiresAt: new Date(expiresAt).toISOString(),
                        minutesUntilExpiry,
                        willRefresh: timeUntilExpiry < (this.refreshThreshold * 1000)
                    });

                    if (timeUntilExpiry < (this.refreshThreshold * 1000)) {
                        console.log('🔄 Token expiring soon, triggering refresh...');
                        this.forceTokenRefresh();
                    } else {
                        console.log(`✅ Token still valid for ${minutesUntilExpiry} minutes`);
                    }
                }
            }),
            catchError(error => {
                console.error('❌ Error checking token expiration:', error);
                return of(null);
            })
        );
    }

    /**
     * Force immediate token refresh
     */
    forceTokenRefresh() {
        console.log('🔄 Forcing token refresh...');

        return this.auth0.getAccessTokenSilently({
            authorizationParams: {
                audience: 'https://api.ismanila.org/veracism',
                scope: 'openid profile email offline_access'
            },
            cacheMode: 'off' // Bypass cache to force refresh
        }).pipe(
            tap(token => {
                console.log('✅ Token refreshed successfully');
                const decoded = this.decodeToken(token);
                if (decoded && decoded.exp) {
                    const expiresAt = new Date(decoded.exp * 1000);
                    console.log('📅 New token expires at:', expiresAt.toISOString());
                }
            }),
            catchError(error => {
                console.error('❌ Token refresh failed:', error);
                return of(null);
            })
        ).subscribe();
    }

    /**
     * Get token expiration info
     */
    getTokenExpirationInfo() {
        return this.auth0.getAccessTokenSilently({
            authorizationParams: {
                audience: 'https://api.ismanila.org/veracism',
                scope: 'openid profile email offline_access'
            }
        }).pipe(
            tap(token => {
                const decoded = this.decodeToken(token);

                if (decoded && decoded.exp) {
                    const expiresAt = decoded.exp * 1000;
                    const now = Date.now();
                    const timeUntilExpiry = expiresAt - now;
                    const minutesUntilExpiry = Math.floor(timeUntilExpiry / 1000 / 60);
                    const secondsUntilExpiry = Math.floor(timeUntilExpiry / 1000);

                    console.log('📊 Token Expiration Info:', {
                        issuedAt: decoded.iat ? new Date(decoded.iat * 1000).toISOString() : 'Unknown',
                        expiresAt: new Date(expiresAt).toISOString(),
                        timeUntilExpiry: {
                            minutes: minutesUntilExpiry,
                            seconds: secondsUntilExpiry,
                            humanReadable: this.formatDuration(timeUntilExpiry)
                        },
                        audience: decoded.aud,
                        scope: decoded.scope
                    });

                    return {
                        expiresAt: new Date(expiresAt),
                        minutesUntilExpiry,
                        secondsUntilExpiry,
                        isExpiringSoon: timeUntilExpiry < (this.refreshThreshold * 1000)
                    };
                }

                return null;
            })
        );
    }

    /**
     * Decode JWT token (without verification - for inspection only)
     */
    private decodeToken(token: string): any {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) {
                throw new Error('Invalid token format');
            }

            const payload = parts[1];
            const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
            return decoded;
        } catch (e) {
            console.error('❌ Error decoding token:', e);
            return null;
        }
    }

    /**
     * Format duration in a human-readable way
     */
    private formatDuration(ms: number): string {
        const minutes = Math.floor(ms / 1000 / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d ${hours % 24}h`;
        if (hours > 0) return `${hours}h ${minutes % 60}m`;
        return `${minutes}m`;
    }
}
