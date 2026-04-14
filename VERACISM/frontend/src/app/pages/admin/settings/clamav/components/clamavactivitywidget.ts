import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';

@Component({
    selector: 'app-clamav-activity-widget',
    standalone: true,
    imports: [CommonModule, TagModule, SkeletonModule],
    template: `
        <div id="clamav-activity" class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Recent Activity</h5>

                @if (loading) {
                    <div class="flex flex-col gap-3">
                        @for (i of [1,2,3,4,5]; track i) {
                            <p-skeleton height="3rem" />
                        }
                    </div>
                } @else if (entries.length === 0) {
                    <div class="text-600 text-sm py-4 text-center">No log entries available.</div>
                } @else {
                    <div class="flex flex-col gap-2">
                        @for (entry of entries; track $index) {
                            <div class="flex items-start justify-between p-3 border border-surface-200 dark:border-surface-700 rounded gap-3">
                                <div class="flex-1 min-w-0">
                                    <div class="font-mono text-sm text-900 dark:text-surface-0 break-words">{{ entry.message }}</div>
                                    @if (entry.timestamp) {
                                        <div class="text-xs text-600 mt-1">{{ entry.timestamp | date:'medium' }}</div>
                                    }
                                </div>
                                <p-tag
                                    [value]="getSeverityLabel(entry.message)"
                                    [severity]="getSeverity(entry.message)"
                                    class="shrink-0" />
                            </div>
                        }
                    </div>
                }
            </div>
        </div>
    `
})
export class ClamavActivityWidget {
    @Input() entries: any[] = [];
    @Input() loading = true;

    getSeverity(message: string): 'success' | 'info' | 'warn' | 'danger' {
        const m = message?.toLowerCase() ?? '';
        if (m.includes('found') || m.includes('error') || m.includes('fail')) return 'danger';
        if (m.includes('updated') || m.includes('ok') || m.includes('pong')) return 'success';
        if (m.includes('warn') || m.includes('reload')) return 'warn';
        return 'info';
    }

    getSeverityLabel(message: string): string {
        const s = this.getSeverity(message);
        return s === 'danger' ? 'Alert' : s === 'success' ? 'OK' : s === 'warn' ? 'Warn' : 'Info';
    }
}
