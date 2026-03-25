import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';

@Component({
    selector: 'app-admin-top-tenants-widget',
    standalone: true,
    imports: [CommonModule, TagModule, TableModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Recent Reports</h5>
            <p-table [value]="reports" [rows]="10" [tableStyle]="{ 'min-width': '40rem' }" [rowHover]="true">
                <ng-template #header>
                    <tr>
                        <th style="min-width:20rem">Filename</th>
                        <th style="min-width:10rem">Status</th>
                        <th style="min-width:14rem">Uploaded</th>
                    </tr>
                </ng-template>
                <ng-template #body let-report>
                    <tr>
                        <td class="font-mono text-sm">{{ report.filename }}</td>
                        <td>
                            <p-tag [value]="getStatusLabel(report.status)"
                                   [severity]="getStatusSeverity(report.status)" />
                        </td>
                        <td>{{ report.createdAt | date:'medium' }}</td>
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
export class AdminTopTenantsWidget implements OnChanges {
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

    getStatusSeverity(status: number): 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
        switch (status) {
            case 1: return 'warn';
            case 2: return 'success';
            case 3: return 'danger';
            case 4: return 'contrast';
            default: return 'secondary';
        }
    }
}
