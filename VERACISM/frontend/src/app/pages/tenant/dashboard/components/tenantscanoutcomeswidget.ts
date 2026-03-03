import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';

@Component({
    selector: 'app-tenant-scan-outcomes-widget',
    standalone: true,
    imports: [CommonModule, ChartModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round h-full">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Scan Outcomes</h5>
             <div style="display: flex;height: 300px;justify-content: center;">
                <p-chart type="doughnut" [data]="scanOutcomesData" [options]="pieChartOptions"></p-chart>
            </div>
        </div>
    `
})
export class TenantScanOutcomesWidget implements OnInit {
    scanOutcomesData: any;
    pieChartOptions: any;

    ngOnInit() {
        this.initChart();
    }

    initChart() {
        const documentStyle = getComputedStyle(document.documentElement);
        const textColor = documentStyle.getPropertyValue('--text-color') || '#495057';

        // Try to get CSS variables, fallback to explicit colors
        const greenColor = documentStyle.getPropertyValue('--green-500')?.trim() || '#22c55e';
        const redColor = documentStyle.getPropertyValue('--red-500')?.trim() || '#ef4444';
        const greenHover = documentStyle.getPropertyValue('--green-400')?.trim() || '#4ade80';
        const redHover = documentStyle.getPropertyValue('--red-400')?.trim() || '#f87171';

        this.scanOutcomesData = {
            labels: ['Passed', 'Flagged'],
            datasets: [
                {
                    data: [98.5, 1.5],
                    backgroundColor: [greenColor, redColor],
                    hoverBackgroundColor: [greenHover, redHover],
                    borderWidth: 0
                }
            ]
        };

        this.pieChartOptions = {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        color: textColor,
                        padding: 20,
                        font: {
                            size: 14
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function (context: any) {
                            return context.label + ': ' + context.parsed + '%';
                        }
                    }
                }
            }
        };
    }
}
