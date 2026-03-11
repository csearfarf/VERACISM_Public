import { Routes } from '@angular/router';
import { AppLayout } from './app/layout/component/app.layout';
import { AppAdminLayout } from './app/layout/component/app.adminlayout';
import { AppTenantLayout } from './app/layout/component/app.tenantlayout';
import { Dashboard } from './app/pages/dashboard/dashboard';
import { Documentation } from './app/pages/documentation/documentation';
import { Landing } from './app/pages/landing/landing';
import { Login } from './app/pages/auth/login';
import { Signup } from './app/pages/auth/signup';
import { Notfound } from './app/pages/notfound/notfound';
import { AccessDeniedComponent } from './app/pages/auth/access-denied.component';
import { DashboardRedirectComponent } from './app/pages/auth/dashboard-redirect.component';
import { NotRegisteredComponent } from './app/pages/auth/not-registered.component';
import { auth0Guard, adminRoleGuard, tenantRoleGuard } from './app/guards/auth0.guard';
import { redirectIfAuthenticatedGuard } from './app/guards/redirect-if-authenticated.guard';

export const appRoutes: Routes = [
    // Landing page (redirect if authenticated)
    {
        path: '',
        component: Landing,
        canActivate: [redirectIfAuthenticatedGuard]
    },

    // Auth routes (redirect if authenticated)
    {
        path: 'login',
        component: Login,
        canActivate: [redirectIfAuthenticatedGuard]
    },
    {
        path: 'signup',
        component: Signup,
        canActivate: [redirectIfAuthenticatedGuard]
    },

    // API Documentation (public)
    {
        path: 'docs',
        component: Documentation
    },

    // Smart dashboard redirect (requires auth, redirects based on role)
    {
        path: 'dashboard',
        component: DashboardRedirectComponent,
        canActivate: [auth0Guard]
    },

    // Admin routes (protected with Auth0)
    {
        path: 'admin',
        component: AppAdminLayout,
        canActivate: [auth0Guard, adminRoleGuard],
        children: [
            {
                path: '',
                loadChildren: () => import('./app/pages/admin/admin.routes')
            }
        ]
    },

    // Tenant routes (protected with Auth0)
    {
        path: 'tenant',
        component: AppTenantLayout,
        canActivate: [auth0Guard, tenantRoleGuard],
        children: [
            {
                path: '',
                loadChildren: () => import('./app/pages/tenant/tenant.routes')
            }
        ]
    },

    // Legacy routes (for existing functionality)
    {
        path: 'legacy',
        component: AppLayout,
        children: [
            { path: 'dashboard', component: Dashboard },
            { path: 'uikit', loadChildren: () => import('./app/pages/uikit/uikit.routes') },
            { path: 'pages', loadChildren: () => import('./app/pages/pages.routes') }
        ]
    },

    // Old auth routes
    {
        path: 'auth',
        loadChildren: () => import('./app/pages/auth/auth.routes')
    },

    // Public document verification portal — CID entry
    {
        path: 'verify',
        loadComponent: () => import('./app/pages/verify/verify-entry').then(m => m.VerifyEntryPage)
    },

    // Public document verification — CID-specific page
    {
        path: 'verify/:cid',
        loadComponent: () => import('./app/pages/verify/verify').then(m => m.VerifyPage)
    },

    // Access Denied page
    {
        path: 'access',
        component: AccessDeniedComponent
    },

    // Not Registered page
    {
        path: 'not-registered',
        component: NotRegisteredComponent
    },

    // 404 page
    {
        path: 'notfound',
        component: Notfound
    },

    // Redirect all unknown routes to 404
    {
        path: '**',
        redirectTo: '/notfound'
    }
];
