import { Component } from '@angular/core';
import { AdminFiltersWidget } from './components/filterswidget';
import { AdminStatsWidget } from './components/statswidget';
import { AdminUploadTrendsWidget } from './components/uploadtrendswidget';
import { AdminScanOutcomesWidget } from './components/scanoutcomeswidget';
import { AdminTopTenantsWidget } from './components/toptenantswidget';

@Component({
    selector: 'app-admin-dashboard',
    standalone: true,
    imports: [
        AdminFiltersWidget,
        AdminStatsWidget,
        AdminUploadTrendsWidget,
        AdminScanOutcomesWidget,
        AdminTopTenantsWidget
    ],
    template: `
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Admin Dashboard</h1>
                <p class="text-lg text-600 mb-5">Monitor system-wide activity and tenant usage</p>
            </div>

            <app-admin-filters-widget class="contents" />
            <app-admin-stats-widget class="contents" />
            
            <div class="col-span-12 xl:col-span-8">
                <app-admin-upload-trends-widget />
            </div>
            <div class="col-span-12 xl:col-span-4">
                <app-admin-scan-outcomes-widget />
            </div>
            
            <div class="col-span-12">
                <app-admin-top-tenants-widget />
            </div>
        </div>
    `
})
export class AdminDashboard { }
