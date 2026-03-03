import { Routes } from '@angular/router';
import { TenantDashboard } from './dashboard';
import { TenantUsers } from './users/tenant-users';
import { TenantFiles } from './files/tenant-files';

export default [
    { 
        path: '', 
        component: TenantDashboard 
    },
    { 
        path: 'users', 
        component: TenantUsers 
    },
    { 
        path: 'files', 
        component: TenantFiles 
    }
] as Routes;
