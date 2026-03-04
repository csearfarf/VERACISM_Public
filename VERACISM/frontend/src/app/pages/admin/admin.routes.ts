import { Routes } from '@angular/router';
import { AdminDashboard } from './dashboard/admin-dashboard';
import { Tenants } from './tenants/tenants';
import { AdminSettings } from './settings/settings';
import { YaraSettings } from './settings/yara/yara-settings';
import { ClamavSettings } from './settings/clamav/clamav-settings';
import { AdminReports } from './reports/admin-reports';
import { AuditSettings } from './settings/audit/audit-settings';
import { ApiKeysSettings } from './settings/apikeys/api-keys-settings';

export default [
    {
        path: '',
        component: AdminDashboard
    },
    {
        path: 'reports',
        component: AdminReports
    },
    {
        path: 'reports/:reportId',
        loadComponent: () => import('./reports/admin-report-detail').then(m => m.AdminReportDetail)
    },
    {
        path: 'tenants',
        component: Tenants
    },
    {
        path: 'settings',
        component: AdminSettings
    },
    {
        path: 'settings/yara',
        component: YaraSettings
    },
    {
        path: 'settings/clamav',
        component: ClamavSettings
    },
    {
        path: 'settings/audit',
        component: AuditSettings
    },
    {
        path: 'settings/apikeys',
        component: ApiKeysSettings
    }
] as Routes;
