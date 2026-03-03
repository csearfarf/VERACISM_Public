import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { Auth0ConfigValidator } from '../../services/auth0-config.validator';
import { ConfigService } from '../../services/config.service';
import { catchError, of } from 'rxjs';

@Component({
    selector: 'app-auth-callback',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="flex items-center justify-center min-h-screen bg-surface-50 dark:bg-surface-950">
            <div class="text-center max-w-md">
                <i class="pi pi-spin pi-spinner text-4xl text-primary mb-4"></i>
                <p class="text-xl text-surface-900 dark:text-surface-0 mb-2">Completing sign in...</p>
                <p class="text-sm text-muted-color mb-4">Please wait while we redirect you</p>
                
                @if (authService.user$ | async; as user) {
                    <div class="mt-4 p-3 bg-green-50 dark:bg-green-900 rounded">
                        <p class="text-sm">✓ Authenticated as {{ user.email }}</p>
                    </div>
                }
                
                @if (authService.getUserRole() | async; as role) {
                    <div class="mt-2 p-3 bg-blue-50 dark:bg-blue-900 rounded">
                        <p class="text-sm">✓ Role: {{ role }}</p>
                        <p class="text-xs mt-1">Redirecting to {{ role === 'admin' ? '/admin' : '/tenant' }}...</p>
                    </div>
                }
            </div>
        </div>
    `
})
export class AuthCallbackComponent implements OnInit {
    authService = inject(Auth0AuthService);
    private http = inject(HttpClient);
    private router = inject(Router);
    private validator = inject(Auth0ConfigValidator);
    private configService = inject(ConfigService);

    private get apiUrl(): string {
        return `${this.configService.apiUrl}/users/me`;
    }

    ngOnInit() {
        console.log('🔄 Auth callback component initialized');

        // Run configuration validation (logs to console for debugging)
        this.validator.validateConfiguration();

        // Wait for Auth0 to finish processing the callback
        this.authService.isLoading$.subscribe(isLoading => {
            console.log('🔄 Callback - isLoading:', isLoading);

            if (!isLoading) {
                this.authService.isAuthenticated$.subscribe(isAuth => {
                    console.log('🔄 Callback - isAuthenticated:', isAuth);

                    if (isAuth) {
                        console.log('✓ Authentication complete, verifying user in database...');

                        // Check if user exists and is active in database
                        this.http.get(this.apiUrl).pipe(
                            catchError(error => {
                                console.error('❌ Error checking user status:', error);

                                if (error.status === 404) {
                                    // 404 = User authenticated with Auth0 BUT NOT found in our database
                                    // This means the user needs to be registered/added to the system
                                    console.log('❌ User authenticated but not registered in database');
                                    console.log('❌ User exists in Auth0 but NOT in our database - needs registration');

                                    alert('Your account is not registered in the system.\n\nYou have successfully logged in with Google, but your account has not been added to our system yet.\n\nPlease contact an administrator to register your account.');

                                    // Force complete logout by navigating to logout page
                                    window.location.href = '/auth/logout';

                                } else if (error.status === 403) {
                                    // 403 = User EXISTS in database but is INACTIVE (isActive = false)
                                    // This means the user is registered but waiting for admin verification/approval
                                    console.log('⚠️ User exists in database but is not verified/active (isActive = false)');
                                    console.log('⚠️ User is in database but waiting for admin approval');

                                    alert('Your account is not verified yet.\n\nYour account exists in our system but is pending admin approval.\n\nPlease wait for an administrator to verify your account.');

                                    // Force complete logout by navigating to logout page
                                    window.location.href = '/auth/logout';

                                } else {
                                    // Other errors
                                    console.log('❌ Other error - forcing complete logout');

                                    alert('Error verifying your account. Please try again.');

                                    // Force complete logout by navigating to logout page
                                    window.location.href = '/auth/logout';
                                }

                                return of(null);
                            })
                        ).subscribe(user => {
                            if (user) {
                                console.log('✅ User verified in database:', user);

                                // Get user role and redirect
                                this.authService.getUserRole().subscribe(role => {
                                    console.log('✓ User role:', role);

                                    if (role === 'admin') {
                                        console.log('👑 Callback redirecting to /admin');
                                        this.router.navigate(['/admin']);
                                    } else if (role === 'tenant') {
                                        console.log('👤 Callback redirecting to /tenant');
                                        this.router.navigate(['/tenant']);
                                    } else {
                                        console.log('⚠️ No role, redirecting to /tenant (default)');
                                        this.router.navigate(['/tenant']);
                                    }
                                });
                            }
                        });
                    } else {
                        console.log('❌ Not authenticated, redirecting to login');
                        this.router.navigate(['/login']);
                    }
                });
            }
        });
    }
}
