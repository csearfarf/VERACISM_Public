import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CanActivateFn } from '@angular/router';
import { Auth0AuthService } from '../services/auth0-auth.service';
import { map, take, switchMap, filter } from 'rxjs/operators';

/**
 * Redirect If Authenticated Guard
 * Prevents authenticated users from accessing login/landing pages
 * Redirects them to their appropriate dashboard based on role
 */
export const redirectIfAuthenticatedGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    console.log('🔒 Redirect Guard - Checking authentication for:', state.url);

    // Wait for loading to complete
    return authService.isLoading$.pipe(
        filter(isLoading => !isLoading),
        take(1),
        switchMap(() => authService.isAuthenticated$),
        take(1),
        switchMap(isAuthenticated => {
            console.log('🔒 Redirect Guard - isAuthenticated:', isAuthenticated);

            if (!isAuthenticated) {
                // User is not authenticated, allow access to login/landing
                console.log('✓ Not authenticated, allowing access to:', state.url);
                return [true];
            }

            // User is authenticated, check their role and redirect
            console.log('🔄 User is authenticated, determining role for redirect...');
            return authService.getUserRole().pipe(
                take(1),
                map(role => {
                    console.log('👤 User role:', role);

                    if (role === 'admin') {
                        console.log('🔄 Redirecting admin to /admin');
                        router.navigate(['/admin']);
                    } else if (role === 'tenant') {
                        console.log('🔄 Redirecting tenant to /tenant');
                        router.navigate(['/tenant']);
                    } else {
                        console.log('⚠️ Unknown role, redirecting to /tenant by default');
                        router.navigate(['/tenant']);
                    }

                    return false; // Block access to login/landing
                })
            );
        })
    );
};
