import { Component, Input, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { Chart, ArcElement, DoughnutController, Tooltip, Legend } from 'chart.js';

Chart.register(ArcElement, DoughnutController, Tooltip, Legend);

@Component({
    selector: 'app-admin-scan-outcomes-widget',
    standalone: true,
    imports: [CommonModule, ChartModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round h-full">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Scan Outcomes</h5>
            <div class="flex justify-center align-items-center" style="position: relative; height: 300px;">
                <ng-container *ngIf="hasData; else noData">
                    <p-chart type="doughnut" [data]="scanOutcomesData" [options]="pieChartOptions" width="100%" height="300"></p-chart>
                </ng-container>
                <ng-template #noData>
                    <div class="flex flex-col items-center justify-center h-full text-surface-400">
                        <i class="pi pi-chart-pie text-5xl mb-3"></i>
                        <span class="text-base">No scan data yet</span>
                    </div>
                </ng-template>
            </div>
        </div>
    `
})
export class AdminScanOutcomesWidget implements OnInit, OnChanges {
    @Input() threatBreakdown: any = null;

    scanOutcomesData: any;
    pieChartOptions: any;
    hasData = false;

    ngOnInit() {
        this.buildChart();
    }

    ngOnChanges() {
        this.buildChart();
    }

    buildChart() {
        const documentStyle = getComputedStyle(document.documentElement);
        const textColor = documentStyle.getPropertyValue('--text-color') || '#495057';
        const greenColor = documentStyle.getPropertyValue('--green-500')?.trim() || '#22c55e';
        const yellowColor = documentStyle.getPropertyValue('--yellow-500')?.trim() || '#eab308';
        const redColor = documentStyle.getPropertyValue('--red-500')?.trim() || '#ef4444';

        let labels: string[];
        let data: number[];

        if (this.threatBreakdown) {
            const tb = this.threatBreakdown;
            labels = ['Safe', 'Suspicious', 'Critical'];
            data = [tb.safe ?? tb.SAFE ?? 0, tb.suspicious ?? tb.SUSPICIOUS ?? 0, tb.critical ?? tb.CRITICAL ?? 0];
        } else {
            labels = ['Safe', 'Suspicious', 'Critical'];
            data = [0, 0, 0];
        }

        this.hasData = data.some(v => v > 0);

        this.scanOutcomesData = {
            labels,
            datasets: [{
                data,
                backgroundColor: [greenColor, yellowColor, redColor],
                borderWidth: 0
            }]
        };

        this.pieChartOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { usePointStyle: true, color: textColor, padding: 20, font: { size: 14 } }
                }
            }
        };
    }
}
