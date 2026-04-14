import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';

@Component({
    selector: 'app-tenant-api-usage-widget',
    standalone: true,
    imports: [CommonModule, TagModule, TableModule],
    template: `
        <div id="tenant-tour-recent-reports" class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Recent Reports</h5>
            <p-table [value]="reports" [rows]="10" [tableStyle]="{ 'min-width': '30rem' }" [rowHover]="true">
                <ng-template #header>
                    <tr>
                        <th style="min-width:18rem">Filename</th>
                        <th style="min-width:10rem">Status</th>
                        <th style="min-width:12rem">Uploaded</th>
                    </tr>
                </ng-template>
                <ng-template #body let-report>
                    <tr>
                        <td class="font-mono text-sm">{{ report.filename }}</td>
                        <td>
                            <p-tag [value]="getStatusLabel(report.status)"
                                   [severity]="getStatusSeverity(report.status)" />
                        </td>
                        <td>{{ report.createdAt | date:'mediumDate' }}</td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr>
                        <td colspan="3" class="text-center py-6 text-600">No recent reports.</td>
                    </tr>
                </ng-template>
            </p-table>
        </div>
    `
})
export class TenantApiUsageWidget implements OnChanges {
    @Input() recentReports: any[] = [];

    reports: any[] = [];

    ngOnChanges() {
        this.reports = this.recentReports ?? [];
    }

    getStatusLabel(status: number): string {
        switch (status) {
            case 1: return 'Processing';
            case 2: return 'Complete';
            case 3: return 'Failed';
            case 4: return 'Deleted';
            default: return 'Unknown';
        }
    }

    getStatusSeverity(status: number): 'success' | 'warn' | 'danger' | 'contrast' | 'secondary' {
        switch (status) {
            case 1: return 'warn';
            case 2: return 'success';
            case 3: return 'danger';
            case 4: return 'contrast';
            default: return 'secondary';
        }
    }
}
