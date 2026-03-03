import { Routes } from '@angular/router';
import { AdminDashboard } from './dashboard/admin-dashboard';
import { Tenants } from './tenants/tenants';
import { AdminSettings } from './settings/settings';
import { YaraSettings } from './settings/yara/yara-settings';
import { ClamavSettings } from './settings/clamav/clamav-settings';

export default [
    { 
        path: '', 
        component: AdminDashboard 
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
    }
] as Routes;
