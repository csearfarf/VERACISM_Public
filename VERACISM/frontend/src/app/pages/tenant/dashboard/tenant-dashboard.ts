import { Component, OnInit, inject } from '@angular/core';
import { TenantStatsWidget } from './components/tenantstatswidget';
import { TenantUploadsChartWidget } from './components/tenantuploadschartwidget';
import { TenantScanOutcomesWidget } from './components/tenantscanoutcomeswidget';
import { TenantStorageStatusWidget } from './components/tenantstoragestatuswidget';
import { TenantApiUsageWidget } from './components/tenantapiusagewidget';
import { FileService } from '../../../services/file.service';
import { TourFabComponent } from '../../../components/tour-fab/tour-fab.component';
import { TenantDashboardTourService } from '../../../services/tenant-dashboard-tour.service';

@Component({
    selector: 'app-tenant-dashboard',
    standalone: true,
    imports: [
        TenantStatsWidget,
        TenantUploadsChartWidget,
        TenantScanOutcomesWidget,
        TenantStorageStatusWidget,
        TenantApiUsageWidget,
        TourFabComponent
    ],
    template: `
        <div class="grid grid-cols-12 gap-8 p-4">
            <div id="tenant-tour-header" class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Tenant Dashboard</h1>
                <p class="text-lg text-600 mb-5">Overview of your file scanning and verification activity</p>
            </div>

            <app-tenant-stats-widget class="contents" [stats]="stats" />

            <div id="tenant-tour-upload-trends" class="col-span-12 xl:col-span-8">
                <app-tenant-uploads-chart-widget [uploadTrends]="uploadTrends" />
            </div>
            <div id="tenant-tour-scan-outcomes" class="col-span-12 xl:col-span-4">
                <app-tenant-scan-outcomes-widget [threatBreakdown]="threatBreakdown" />
            </div>

            <div class="col-span-12 md:col-span-6">
                <app-tenant-storage-status-widget [storageStatus]="storageStatus" />
            </div>
            <div class="col-span-12 md:col-span-6">
                <app-tenant-api-usage-widget [recentReports]="recentReports" />
            </div>
        </div>

        <app-tour-fab (clicked)="startTour()" />
    `
})
export class TenantDashboard implements OnInit {
    private fileService = inject(FileService);
    private tourService = inject(TenantDashboardTourService);

    startTour(): void {
        this.tourService.startTour();
    }

    stats: any = null;
    uploadTrends: any[] = [];
    threatBreakdown: any = null;
    recentReports: any[] = [];
    storageStatus: any = null;

    ngOnInit() {
        this.fileService.getTenantDashboardStats().subscribe({
            next: (data: any) => {
                this.stats = data;
                this.uploadTrends = data.uploadTrends ?? [];
                this.threatBreakdown = data.threatBreakdown ?? null;
                this.recentReports = data.recentReports ?? [];
                this.storageStatus = data.storageStatus ?? null;
            },
            error: () => {
                this.stats = null;
                this.uploadTrends = [];
                this.threatBreakdown = null;
                this.recentReports = [];
            }
        });
    }
}
