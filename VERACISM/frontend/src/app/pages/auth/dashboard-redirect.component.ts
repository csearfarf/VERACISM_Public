import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { FileService } from '../../services/file.service';
import { filter, switchMap, take } from 'rxjs/operators';

/**
 * Smart Dashboard Redirect Component
 *
 * Flow:
 *  1. Wait for Auth0 to finish loading
 *  2. Confirm authenticated
 *  3. Call GET /api/users/me to validate the user exists in the VERACISM database
 *     - 404 / 403 / any error → force logout (user is not registered or has been removed)
 *     - 200 → read role from token and redirect to /admin or /tenant
 *
 * This prevents unregistered Auth0 accounts from ever reaching protected pages.
 */
@Component({
    selector: 'app-dashboard-redirect',
    standalone: true,
    imports: [],
    template: `
        <div class="flex items-center justify-center min-h-screen">
            <div class="text-center">
                <i class="pi pi-spin pi-spinner text-4xl text-primary mb-4"></i>
                <p class="text-lg text-muted-color">{{ message }}</p>
            </div>
        </div>
    `
})
export class DashboardRedirectComponent implements OnInit {
    private authService = inject(Auth0AuthService);
    private fileService = inject(FileService);
    private router = inject(Router);

    message = 'Verifying your account...';

    ngOnInit(): void {
        // Step 1 — wait for Auth0 to finish loading
        this.authService.isLoading$.pipe(
            filter(loading => !loading),
            take(1),
            switchMap(() => this.authService.isAuthenticated$),
            take(1)
        ).subscribe(isAuth => {
            if (!isAuth) {
                this.router.navigate(['/login']);
                return;
            }

            // Step 2 — verify the user exists in the VERACISM database
            this.message = 'Verifying your account...';
            this.fileService.getMe().subscribe({
                next: () => {
                    // Step 3 — user confirmed, route by role
                    this.authService.getUserRole().pipe(take(1)).subscribe(role => {
                        console.log('✅ Account verified. Role:', role);
                        if (role === 'admin') {
                            this.router.navigate(['/admin']);
                        } else {
                            this.router.navigate(['/tenant']);
                        }
                    });
                },
                error: (err: HttpErrorResponse) => {
                    // 404 = not registered, 403 = inactive, anything else = unexpected
                    if (err.status === 404) {
                        console.warn('⛔ User not registered in VERACISM database. Logging out.');
                        this.message = 'Account not registered. Logging out...';
                    } else if (err.status === 403) {
                        console.warn('⛔ Account inactive. Logging out.');
                        this.message = 'Account inactive. Logging out...';
                    } else {
                        console.error('⛔ Unexpected error verifying account. Logging out.', err);
                        this.message = 'Verification failed. Logging out...';
                    }
                    // Force full logout — clears session and returns to login
                    setTimeout(() => this.authService.clearSessionAndLogout(), 1500);
                }
            });
        });
    }
}
