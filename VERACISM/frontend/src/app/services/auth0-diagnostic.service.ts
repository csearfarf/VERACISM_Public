import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Auth0AuthService } from './auth0-auth.service';
import { tap, switchMap } from 'rxjs';

/**
 * Auth0 Diagnostic Tool
 * Run diagnostics to find configuration issues
 * 
 * Usage in console:
 * ```
 * const diagService = inject(Auth0DiagnosticService);
 * diagService.runFullDiagnostics('https://localhost:7023').subscribe(
 *   result => console.log('Diagnostics complete:', result)
 * );
 * ```
 */
@Injectable({
    providedIn: 'root'
})
export class Auth0DiagnosticService {

    constructor(
        private authService: Auth0AuthService,
        private http: HttpClient
    ) { }

    /**
     * Run full diagnostic suite
     */
    runFullDiagnostics(apiUrl: string) {
        console.log('\n🔬 === STARTING AUTH0 FULL DIAGNOSTICS ===\n');

        return this.authService.getAccessToken().pipe(
            tap(token => {
                this.checkToken(token);
            }),
            switchMap(() => {
                return this.testApiCall(apiUrl);
            }),
            tap(response => {
                console.log('✅ API call successful:', response);
                console.log('\n✅ === DIAGNOSTICS COMPLETE - NO CRITICAL ISSUES ===\n');
            })
        );
    }

    /**
     * Check token validity and claims
     */
    private checkToken(token: string): void {
        console.log('📋 === TOKEN ANALYSIS ===');

        if (!token) {
            console.error('❌ No token available!');
            return;
        }

        const decoded = this.decodeToken(token);
        if (!decoded) {
            console.error('❌ Could not decode token!');
            return;
        }

        const now = Date.now() / 1000;
        const isExpired = (decoded.exp || 0) < now;
        const expiresIn = Math.round((decoded.exp || 0) - now);

        console.log(`Token Details:
  Audience (aud): ${decoded.aud || '❌ MISSING'}
  Issuer (iss): ${decoded.iss || '❌ MISSING'}
  Subject (sub): ${decoded.sub || '❌ MISSING'}
  Scopes: ${decoded.scope || '❌ MISSING'}
  Issued At: ${new Date((decoded.iat || 0) * 1000).toISOString()}
  Expires: ${new Date((decoded.exp || 0) * 1000).toISOString()}
  Status: ${isExpired ? '❌ EXPIRED' : `✅ Valid (${Math.round(expiresIn / 60)} min remaining)`}`);

        // Validate critical claims
        if (decoded.aud !== 'https://api.veracism.com') {
            console.error(`❌ AUDIENCE MISMATCH: Got "${decoded.aud}", expected "https://api.veracism.com"`);
        }
        if (!decoded.scope?.includes('openid')) {
            console.error('❌ MISSING OPENID SCOPE');
        }
        if (isExpired) {
            console.error('❌ TOKEN EXPIRED');
        }

        console.log('📋 === END TOKEN ANALYSIS ===\n');
    }

    /**
     * Test API call with token
     */
    private testApiCall(apiUrl: string) {
        console.log(`🌐 === TESTING API CALL ===`);
        console.log(`   Target: ${apiUrl}/api/scan/health\n`);

        return this.http.get(`${apiUrl}/api/scan/health`).pipe(
            tap(response => {
                console.log('✅ API Health Check Response:', response);
                console.log('🌐 === END API TEST ===\n');
            })
        );
    }

    /**
     * Decode JWT
     */
    private decodeToken(token: string): any {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) return null;
            return JSON.parse(atob(parts[1]));
        } catch (e) {
            return null;
        }
    }

    /**
     * Inspect what's stored in localStorage about Auth0
     */
    inspectLocalStorage(): void {
        console.log('\n💾 === AUTH0 LOCALSTORAGE CONTENTS ===');

        const keys = Object.keys(localStorage);
        const auth0Keys = keys.filter(k => k.includes('auth0') || k.includes('@@@'));

        if (auth0Keys.length === 0) {
            console.log('❌ No Auth0 data found in localStorage!');
            console.log('   → User might not be logged in');
        } else {
            auth0Keys.forEach(key => {
                const value = localStorage.getItem(key);
                if (value) {
                    try {
                        const parsed = JSON.parse(value);
                        console.log(`\n🔑 ${key}:`);
                        console.log(parsed);
                    } catch (e) {
                        console.log(`\n🔑 ${key}: ${value}`);
                    }
                }
            });
        }

        console.log('\n💾 === END LOCALSTORAGE ===\n');
    }

    /**
     * Compare frontend and backend audience expectations
     */
    compareConfigurations(): void {
        console.log('\n⚙️ === CONFIGURATION COMPARISON ===\n');

        console.log('Frontend Expectations:');
        console.log('  Audience for API tokens: https://api.veracism.com');
        console.log('  Auth0 Domain: dev-df03w7lkrgppd8h0.us.auth0.com');
        console.log('  SPA Client ID: Dzqo8DnIxgepKk1JzAZOhcWJ7RdOxsax');

        console.log('\nBackend Should Expect:');
        console.log('  Authority: https://dev-df03w7lkrgppd8h0.us.auth0.com/');
        console.log('  Audience: https://api.veracism.com');
        console.log('  ValidateAudience: true');
        console.log('  ValidateIssuer: true');

        console.log('\n⚙️ === END CONFIGURATION ===\n');
    }
}
