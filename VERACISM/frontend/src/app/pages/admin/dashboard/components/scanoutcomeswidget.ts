import { Component, Input, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';

@Component({
    selector: 'app-admin-scan-outcomes-widget',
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
export class AdminScanOutcomesWidget implements OnInit, OnChanges {
    @Input() threatBreakdown: any = null;

    scanOutcomesData: any;
    pieChartOptions: any;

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
        const blueColor = documentStyle.getPropertyValue('--blue-500')?.trim() || '#3b82f6';
        const yellowColor = documentStyle.getPropertyValue('--yellow-500')?.trim() || '#eab308';
        const redColor = documentStyle.getPropertyValue('--red-500')?.trim() || '#ef4444';

        let labels: string[];
        let data: number[];

        if (this.threatBreakdown) {
            const tb = this.threatBreakdown;
            const safe = tb.SAFE ?? 0;
            const low = tb.LOW ?? 0;
            const medium = tb.MEDIUM ?? 0;
            const highCrit = (tb.HIGH ?? 0) + (tb.CRITICAL ?? 0);
            labels = ['SAFE', 'LOW', 'MEDIUM', 'HIGH/CRITICAL'];
            data = [safe, low, medium, highCrit];
        } else {
            labels = ['Passed', 'Flagged'];
            data = [98.5, 1.5];
        }

        this.scanOutcomesData = {
            labels,
            datasets: [{
                data,
                backgroundColor: this.threatBreakdown
                    ? [greenColor, blueColor, yellowColor, redColor]
                    : [greenColor, redColor],
                borderWidth: 0
            }]
        };

        this.pieChartOptions = {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { usePointStyle: true, color: textColor, padding: 20, font: { size: 14 } }
                }
            }
        };
    }
}
