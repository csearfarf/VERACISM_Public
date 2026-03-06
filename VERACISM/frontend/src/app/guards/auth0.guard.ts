import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CanActivateFn } from '@angular/router';
import { of } from 'rxjs';
import { Auth0AuthService } from '../services/auth0-auth.service';
import { ApiIntegratorScopeService } from '../services/api-integrator-scope.service';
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
            const isTenantOrIntegrator = normalizedRole === 'tenant' || normalizedRole === 'tenants'
                || normalizedRole === 'api_integrator' || normalizedRole === 'api_integrators';

            if (!isTenantOrIntegrator) {
                console.log('❌ Not tenant or api_integrator, redirecting to /admin');
                router.navigate(['/admin']); // Redirect non-tenants to admin
                return false;
            }
            console.log('✓ Tenant/API Integrator access granted');
            return true;
        })
    );
};

/**
 * Tenant-Only Guard — Restricts access to routes that only Tenant role users can access.
 * API Integrators are blocked (e.g. /tenant/users).
 */
export const tenantOnlyGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const router = inject(Router);

    return authService.isLoading$.pipe(
        filter(isLoading => !isLoading),
        take(1),
        switchMap(() => authService.getUserRole()),
        take(1),
        map(role => {
            console.log('🔒 Tenant-Only Guard - User role:', role);
            const normalizedRole = role?.toLowerCase();
            const isTenantOnly = normalizedRole === 'tenant' || normalizedRole === 'tenants';

            if (!isTenantOnly) {
                console.log('❌ Not tenant-only role, redirecting to /tenant');
                router.navigate(['/tenant']);
                return false;
            }
            console.log('✓ Tenant-only access granted');
            return true;
        })
    );
};

/**
 * Files Access Guard — /tenant/files
 * Tenant role: always allowed.
 * API Integrator: requires read:reports OR write:reports scope.
 */
export const filesAccessGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const scopeService = inject(ApiIntegratorScopeService);
    const router = inject(Router);

    return authService.isLoading$.pipe(
        filter(loading => !loading),
        take(1),
        switchMap(() => authService.getUserRole()),
        take(1),
        switchMap(role => {
            if (role === 'tenant' || role === 'admin') return of(true);
            if (role !== 'api_integrator') {
                router.navigate(['/tenant']);
                return of(false);
            }
            return scopeService.hasAnyScope('read:reports', 'write:reports').pipe(
                take(1),
                map(allowed => {
                    if (!allowed) {
                        console.log('❌ API Integrator lacks reports scope, redirecting to /tenant');
                        router.navigate(['/tenant']);
                    }
                    return allowed;
                })
            );
        })
    );
};

/**
 * Students Access Guard — /tenant/students
 * Tenant role: always allowed.
 * API Integrator: requires read:students OR write:students scope.
 */
export const studentsAccessGuard: CanActivateFn = (route, state) => {
    const authService = inject(Auth0AuthService);
    const scopeService = inject(ApiIntegratorScopeService);
    const router = inject(Router);

    return authService.isLoading$.pipe(
        filter(loading => !loading),
        take(1),
        switchMap(() => authService.getUserRole()),
        take(1),
        switchMap(role => {
            if (role === 'tenant' || role === 'admin') return of(true);
            if (role !== 'api_integrator') {
                router.navigate(['/tenant']);
                return of(false);
            }
            return scopeService.hasAnyScope('read:students', 'write:students').pipe(
                take(1),
                map(allowed => {
                    if (!allowed) {
                        console.log('❌ API Integrator lacks students scope, redirecting to /tenant');
                        router.navigate(['/tenant']);
                    }
                    return allowed;
                })
            );
        })
    );
};
