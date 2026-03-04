import { Component, Input, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';

@Component({
    selector: 'app-admin-top-tenants-widget',
    standalone: true,
    imports: [CommonModule, ChartModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Top Tenants by Usage</h5>
            <p-chart type="bar" [data]="topTenantsData" [options]="barChartOptions" height="300"></p-chart>
        </div>
    `
})
export class AdminTopTenantsWidget implements OnInit, OnChanges {
    @Input() topTenants: any[] = [];

    topTenantsData: any;
    barChartOptions: any;

    ngOnInit() {
        this.buildChart();
    }

    ngOnChanges() {
        this.buildChart();
    }

    buildChart() {
        const documentStyle = getComputedStyle(document.documentElement);
        const textColor = documentStyle.getPropertyValue('--text-color');
        const textColorSecondary = documentStyle.getPropertyValue('--text-color-secondary');
        const surfaceBorder = documentStyle.getPropertyValue('--surface-border');

        const labels = this.topTenants.length
            ? this.topTenants.map(t => t.tenantName)
            : ['Tenant A', 'Tenant B', 'Tenant C', 'Tenant D', 'Tenant E'];
        const data = this.topTenants.length
            ? this.topTenants.map(t => t.uploadCount)
            : [3500, 3200, 2800, 2500, 2200];

        this.topTenantsData = {
            labels,
            datasets: [{
                label: 'Files Uploaded',
                backgroundColor: documentStyle.getPropertyValue('--blue-500'),
                data
            }]
        };

        this.barChartOptions = {
            maintainAspectRatio: false,
            aspectRatio: 0.8,
            plugins: { legend: { labels: { color: textColor } } },
            scales: {
                x: { ticks: { color: textColorSecondary }, grid: { color: surfaceBorder } },
                y: { ticks: { color: textColorSecondary }, grid: { color: surfaceBorder } }
            }
        };
    }
}
