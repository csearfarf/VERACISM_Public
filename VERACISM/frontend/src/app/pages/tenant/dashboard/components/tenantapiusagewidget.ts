import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';

@Component({
    selector: 'app-tenant-api-usage-widget',
    standalone: true,
    imports: [CommonModule, ChartModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">API Usage by Key</h5>
            <p-chart type="bar" [data]="apiUsageData" [options]="barChartOptions" height="300"></p-chart>
        </div>
    `
})
export class TenantApiUsageWidget implements OnInit {
    apiUsageData: any;
    barChartOptions: any;

    ngOnInit() {
        this.initChart();
    }

    initChart() {
        const documentStyle = getComputedStyle(document.documentElement);
        const textColor = documentStyle.getPropertyValue('--text-color');
        const textColorSecondary = documentStyle.getPropertyValue('--text-color-secondary');
        const surfaceBorder = documentStyle.getPropertyValue('--surface-border');

        this.apiUsageData = {
            labels: ['Key-1', 'Key-2', 'Key-3', 'Key-4'],
            datasets: [
                {
                    label: 'API Calls',
                    backgroundColor: documentStyle.getPropertyValue('--purple-500'),
                    data: [1200, 980, 750, 450]
                }
            ]
        };

        this.barChartOptions = {
            maintainAspectRatio: false,
            aspectRatio: 0.8,
            plugins: {
                legend: {
                    labels: {
                        color: textColor
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: textColorSecondary
                    },
                    grid: {
                        color: surfaceBorder
                    }
                },
                y: {
                    ticks: {
                        color: textColorSecondary
                    },
                    grid: {
                        color: surfaceBorder
                    }
                }
            }
        };
    }
}
