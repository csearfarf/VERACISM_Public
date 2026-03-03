import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CanActivateFn } from '@angular/router';
import { Auth0AuthService } from '../services/auth0-auth.service';
import { map, take, switchMap, filter } from 'rxjs/operators';

/**
 * Auth Guard - Protects routes that require authentication (Auth0)
 */
export const auth0Guard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    // Wait for loading to be false, then check authentication
    return authService.isLoading$.pipe(
        filter(isLoading => !isLoading), // Wait until loading is complete
        take(1),
        switchMap(() => authService.isAuthenticated$),
        take(1),
        map(isAuthenticated => {
            console.log('🔒 Auth0 Guard - isAuthenticated:', isAuthenticated, 'for route:', state.url);
            if (!isAuthenticated) {
                console.log('❌ Not authenticated, redirecting to /login');
                router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
                return false;
            }
            console.log('✓ Authenticated, allowing access');
            return true;
        })
    );
};

/**
 * Admin Guard - Protects routes that require admin role (Auth0)
 */
export const auth0AdminGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    return authService.isAuthenticated$.pipe(
        take(1),
        map(isAuthenticated => {
            if (!isAuthenticated) {
                router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
                return false;
            }

            // Check role
            authService.getUserRole().pipe(take(1)).subscribe(role => {

                console.log(`🔐 Auth0 Admin Guard: User role is ${role}`);
                if (role !== 'admin') {
                    router.navigate(['/access']);
                }
            });

            return true;
        })
    );
};

/**
 * Admin Role Guard - Checks if user has admin role
 * Use this with auth0Guard in route configuration: canActivate: [auth0Guard, adminRoleGuard]
 * Handles both "admin" and "admins" (case-insensitive)
 */
export const adminRoleGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    return authService.isLoading$.pipe(
        filter(isLoading => !isLoading),
        take(1),
        switchMap(() => authService.getUserRole()),
        take(1),
        map(role => {
            console.log('🔒 Admin Role Guard - User role:', role);
            const normalizedRole = role?.toLowerCase();
            const isAdmin = normalizedRole === 'admin' || normalizedRole === 'admins';

            if (!isAdmin) {
                console.log('❌ Not admin, redirecting to /tenant');
                router.navigate(['/tenant']); // Redirect non-admins to tenant dashboard
                return false;
            }
            console.log('✓ Admin access granted');
            return true;
        })
    );
};

/**
 * Tenant Guard - Protects routes that require tenant role (Auth0)
 */
export const auth0TenantGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    return authService.isAuthenticated$.pipe(
        take(1),
        map(isAuthenticated => {
            if (!isAuthenticated) {
                router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
                return false;
            }

            // Check role
            authService.getUserRole().pipe(take(1)).subscribe(role => {
                if (role !== 'tenant') {
                    router.navigate(['/access']);
                }
            });

            return true;
        })
    );
};

/**
 * Tenant Role Guard - Checks if user has tenant role
 * Use this with auth0Guard in route configuration: canActivate: [auth0Guard, tenantRoleGuard]
 * Handles both "tenant" and "tenants" (case-insensitive)
 */
export const tenantRoleGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    return authService.isLoading$.pipe(
        filter(isLoading => !isLoading),
        take(1),
        switchMap(() => authService.getUserRole()),
        take(1),
        map(role => {
            console.log('🔒 Tenant Role Guard - User role:', role);
            const normalizedRole = role?.toLowerCase();
            const isTenant = normalizedRole === 'tenant' || normalizedRole === 'tenants';

            if (!isTenant) {
                console.log('❌ Not tenant, redirecting to /admin');
                router.navigate(['/admin']); // Redirect non-tenants to admin
                return false;
            }
            console.log('✓ Tenant access granted');
            return true;
        })
    );
};
