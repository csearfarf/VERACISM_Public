import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { Auth0AuthService } from '../../services/auth0-auth.service';

@Component({
    selector: 'app-logout',
    standalone: true,
    imports: [CommonModule, ProgressSpinnerModule],
    template: `
        <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-screen overflow-hidden">
            <div class="flex flex-col items-center justify-center">
                <div class="text-center">
                    <p-progressSpinner 
                        styleClass="w-16 h-16" 
                        strokeWidth="4"
                        animationDuration="1s">
                    </p-progressSpinner>
                    <p class="mt-4 text-surface-900 dark:text-surface-0 text-xl">Logging out...</p>
                    <p class="text-muted-color text-sm">Clearing session and cookies</p>
                </div>
            </div>
        </div>
    `
})
export class LogoutComponent implements OnInit {
    private authService = inject(Auth0AuthService);

    ngOnInit() {
        console.log('🚪 Logout initiated...');

        // Set a timeout to force redirect if Auth0 logout hangs
        const timeoutId = setTimeout(() => {
            console.warn('⚠️ Logout timeout after 5 seconds - forcing redirect to root');
            window.location.href = '/';
        }, 5000); // 5 seconds timeout

        // Clear everything and logout
        try {
            this.authService.clearSessionAndLogout();
            // Auth0 will redirect to origin (http://localhost:4200)
            // Then Angular routing will handle showing login
        } catch (error) {
            console.error('❌ Logout error:', error);
            clearTimeout(timeoutId);
            // Force redirect on error
            window.location.href = '/';
        }
    }
}
