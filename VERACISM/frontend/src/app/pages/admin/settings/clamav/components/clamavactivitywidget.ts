import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-clamav-activity-widget',
    standalone: true,
    imports: [CommonModule, TagModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Recent Activity</h5>
                <div class="flex flex-col gap-3">
                    @for (activity of activities; track activity.id) {
                        <div class="flex items-center justify-between p-3 border-1 border-surface-200 dark:border-surface-700 border-round">
                            <div class="flex-1">
                                <div class="font-semibold text-900 dark:text-surface-0 mb-1">{{ activity.action }}</div>
                                <div class="text-sm text-600 dark:text-surface-400">{{ activity.timestamp }}</div>
                            </div>
                            <p-tag 
                                [value]="activity.status" 
                                [severity]="getStatusSeverity(activity.status)"
                            ></p-tag>
                        </div>
                    }
                </div>
            </div>
        </div>
    `
})
export class ClamavActivityWidget {
    @Input() activities: any[] = [
        { id: 1, action: 'Signature database updated', timestamp: '2025-01-22 14:30', status: 'Success' },
        { id: 2, action: 'Test scan completed', timestamp: '2025-01-22 12:15', status: 'Success' },
        { id: 3, action: 'Threat detected in upload', timestamp: '2025-01-22 10:45', status: 'Warning' },
        { id: 4, action: 'Scheduled update executed', timestamp: '2025-01-22 08:00', status: 'Success' },
        { id: 5, action: 'Scan failed - file timeout', timestamp: '2025-01-21 16:20', status: 'Error' }
    ];

    getStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' {
        switch (status) {
            case 'Success': return 'success';
            case 'Warning': return 'warn';
            case 'Error': return 'danger';
            default: return 'info';
        }
    }
}
