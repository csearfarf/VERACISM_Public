import { Component, OnInit, inject } from '@angular/core';
import { AdminFiltersWidget, DashboardFilters } from './components/filterswidget';
import { AdminStatsWidget } from './components/statswidget';
import { AdminUploadTrendsWidget } from './components/uploadtrendswidget';
import { AdminScanOutcomesWidget } from './components/scanoutcomeswidget';
import { AdminTopTenantsWidget } from './components/toptenantswidget';
import { AdminServiceHealthWidget } from './components/servicehealthwidget';
import { FileService } from '../../../services/file.service';
import { TourFabComponent } from '../../../components/tour-fab/tour-fab.component';
import { AdminDashboardTourService } from '../../../services/admin-dashboard-tour.service';

@Component({
    selector: 'app-admin-dashboard',
    standalone: true,
    imports: [
        AdminFiltersWidget,
        AdminStatsWidget,
        AdminUploadTrendsWidget,
        AdminScanOutcomesWidget,
        AdminTopTenantsWidget,
        AdminServiceHealthWidget,
        TourFabComponent
    ],
    template: `
        <div class="grid grid-cols-12 gap-8 p-4">
            <div id="admin-tour-header" class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Admin Dashboard</h1>
                <p class="text-lg text-600 mb-5">Monitor system-wide activity and tenant usage</p>
            </div>

            <app-admin-filters-widget class="contents" (filtersApplied)="loadStats($event)" />
            <app-admin-stats-widget class="contents" [stats]="stats" />

            <div class="col-span-12">
                <app-admin-service-health-widget [serviceHealth]="serviceHealth" />
            </div>

            <div id="admin-tour-upload-trends" class="col-span-12 xl:col-span-8">
                <app-admin-upload-trends-widget [uploadTrends]="uploadTrends" />
            </div>
            <div id="admin-tour-scan-outcomes" class="col-span-12 xl:col-span-4">
                <app-admin-scan-outcomes-widget [threatBreakdown]="threatBreakdown" />
            </div>

            <div id="admin-tour-recent-reports" class="col-span-12">
                <app-admin-top-tenants-widget [recentReports]="recentReports" />
            </div>
        </div>

        <app-tour-fab (clicked)="startTour()" />
    `
})
export class AdminDashboard implements OnInit {
    private fileService = inject(FileService);
    private tourService = inject(AdminDashboardTourService);

    startTour(): void {
        this.tourService.startTour();
    }

    stats: any = null;
    uploadTrends: any[] = [];
    threatBreakdown: any = null;
    recentReports: any[] = [];
    serviceHealth: any = null;

    ngOnInit() {
        this.loadStats({});
    }

    loadStats(filters: DashboardFilters) {
        this.fileService.getDashboardStats(filters.from, filters.to, filters.tenantId).subscribe({
            next: (data: any) => {
                this.stats = data;
                this.uploadTrends = data.uploadTrends ?? [];
                this.threatBreakdown = data.threatBreakdown ?? null;
                this.recentReports = data.recentReports ?? [];
                this.serviceHealth = data.serviceHealth ?? null;
            },
            error: () => {
                // Backend endpoint not yet implemented — widgets fall back to hardcoded data
                this.stats = null;
                this.uploadTrends = [];
                this.threatBreakdown = null;
                this.recentReports = [];
                this.serviceHealth = null;
            }
        });
    }
}
