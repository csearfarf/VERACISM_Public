import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { take } from 'rxjs';

/**
 * Smart Dashboard Redirect Component
 * Redirects users to their appropriate dashboard based on role
 */
@Component({
    selector: 'app-dashboard-redirect',
    standalone: true,
    template: `
        <div class="flex items-center justify-center min-h-screen">
            <div class="text-center">
                <i class="pi pi-spin pi-spinner text-4xl text-primary mb-4"></i>
                <p class="text-lg text-muted-color">Redirecting to your dashboard...</p>
            </div>
        </div>
    `
})
export class DashboardRedirectComponent implements OnInit {
    private authService = inject(Auth0AuthService);
    private router = inject(Router);

    ngOnInit(): void {
        console.log('🔄 Dashboard Redirect: Determining user role...');

        this.authService.isAuthenticated$.pipe(take(1)).subscribe(isAuth => {
            if (!isAuth) {
                console.log('❌ Not authenticated, redirecting to login');
                this.router.navigate(['/login']);
                return;
            }

            this.authService.getUserRole().pipe(take(1)).subscribe(role => {
                console.log('👤 User role:', role);

                if (role === 'admin') {
                    console.log('✅ Redirecting admin to /admin');
                    this.router.navigate(['/admin']);
                } else if (role === 'tenant') {
                    console.log('✅ Redirecting tenant to /tenant');
                    this.router.navigate(['/tenant']);
                } else {
                    console.log('⚠️ Unknown role, redirecting to /tenant by default');
                    this.router.navigate(['/tenant']);
                }
            });
        });
    }
}
