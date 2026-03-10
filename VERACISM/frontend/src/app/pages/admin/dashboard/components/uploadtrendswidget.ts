import { Component, Input, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler } from 'chart.js';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler);

@Component({
    selector: 'app-admin-upload-trends-widget',
    standalone: true,
    imports: [CommonModule, ChartModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Upload Trends</h5>
            <p-chart type="line" [data]="uploadsChartData" [options]="chartOptions" height="300"></p-chart>
        </div>
    `
})
export class AdminUploadTrendsWidget implements OnInit, OnChanges {
    @Input() uploadTrends: any[] = [];

    uploadsChartData: any;
    chartOptions: any;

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

        const labels = this.uploadTrends.length
            ? this.uploadTrends.map(t => t.date)
            : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
        const data = this.uploadTrends.length
            ? this.uploadTrends.map(t => t.count)
            : [1200, 1500, 1800, 2200, 2500, 2800, 3100];

        this.uploadsChartData = {
            labels,
            datasets: [{
                label: 'Uploads',
                data,
                fill: false,
                borderColor: documentStyle.getPropertyValue('--blue-500'),
                tension: 0.4
            }]
        };

        this.chartOptions = {
            maintainAspectRatio: false,
            aspectRatio: 0.6,
            plugins: { legend: { labels: { color: textColor } } },
            scales: {
                x: { ticks: { color: textColorSecondary }, grid: { color: surfaceBorder } },
                y: { ticks: { color: textColorSecondary }, grid: { color: surfaceBorder } }
            }
        };
    }
}
