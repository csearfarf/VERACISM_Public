import { Routes } from '@angular/router';
import { TenantDashboard } from './dashboard';
import { TenantUsers } from './users/tenant-users';
import { TenantFiles } from './files/tenant-files';
import { TenantStudents } from './students/tenant-students';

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
    },
    {
        path: 'files/:reportId',
        loadComponent: () => import('./reports/tenant-report-detail').then(m => m.TenantReportDetail)
    },
    {
        path: 'students',
        component: TenantStudents
    }
] as Routes;
