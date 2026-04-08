import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TokenRefreshService } from './app/services/token-refresh.service';
import { Auth0AuthService } from './app/services/auth0-auth.service';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterModule],
    template: `<router-outlet></router-outlet>`
})
export class AppComponent implements OnInit {
    private tokenRefreshService = inject(TokenRefreshService);
    private authService = inject(Auth0AuthService);

    ngOnInit(): void {
        console.log('🚀 App initialized');

        // Start automatic token refresh monitoring
        // This will check token expiration every 5 minutes and refresh if needed
        this.tokenRefreshService.startTokenRefreshMonitoring();

        // Log authentication state for debugging
        this.authService.isAuthenticated$.subscribe(isAuth => {
            console.log('🔐 Authentication state:', isAuth ? 'Authenticated' : 'Not authenticated');

            if (isAuth) {
                this.tokenRefreshService.getTokenExpirationInfo().subscribe({
                    next: () => {},
                    error: (err: any) => console.warn('Token info unavailable:', err?.message)
                });
            }
        });
    }
}
