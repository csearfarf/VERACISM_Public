import { Routes } from '@angular/router';
import { TenantDashboard } from './dashboard';
import { TenantUsers } from './users/tenant-users';
import { TenantFiles } from './files/tenant-files';
import { TenantStudents } from './students/tenant-students';
import { tenantOnlyGuard, filesAccessGuard, studentsAccessGuard } from '../../guards/auth0.guard';
import { pendingUploadGuard } from '../../guards/pending-upload.guard';

export default [
    {
        path: '',
        component: TenantDashboard
    },
    {
        path: 'users',
        component: TenantUsers,
        canActivate: [tenantOnlyGuard]
    },
    {
        path: 'files',
        component: TenantFiles,
        canActivate: [filesAccessGuard],
        canDeactivate: [pendingUploadGuard]
    },
    {
        path: 'files/:reportId',
        loadComponent: () => import('./reports/tenant-report-detail').then(m => m.TenantReportDetail),
        canActivate: [filesAccessGuard]
    },
    {
        path: 'students',
        component: TenantStudents,
        canActivate: [studentsAccessGuard]
    }
] as Routes;
