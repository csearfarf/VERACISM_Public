import { Component } from '@angular/core';
import { TenantStatsWidget } from './components/tenantstatswidget';
import { TenantUploadsChartWidget } from './components/tenantuploadschartwidget';
import { TenantScanOutcomesWidget } from './components/tenantscanoutcomeswidget';
import { TenantStorageStatusWidget } from './components/tenantstoragestatuswidget';
import { TenantApiUsageWidget } from './components/tenantapiusagewidget';

@Component({
    selector: 'app-tenant-dashboard',
    standalone: true,
    imports: [
        TenantStatsWidget,
        TenantUploadsChartWidget,
        TenantScanOutcomesWidget,
        TenantStorageStatusWidget,
        TenantApiUsageWidget
    ],
    template: `
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Tenant Dashboard</h1>
                <p class="text-lg text-600 mb-5">Overview of your file scanning and verification activity</p>
            </div>

            <app-tenant-stats-widget class="contents" />
            
            <div class="col-span-12 xl:col-span-8">
                <app-tenant-uploads-chart-widget />
            </div>
            <div class="col-span-12 xl:col-span-4">
                <app-tenant-scan-outcomes-widget />
            </div>
            
            <div class="col-span-12 md:col-span-6">
                <app-tenant-storage-status-widget />
            </div>
            <div class="col-span-12 md:col-span-6">
                <app-tenant-api-usage-widget />
            </div>
        </div>
    `
})
export class TenantDashboard {}
