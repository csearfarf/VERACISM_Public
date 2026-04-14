import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';

@Component({
    selector: 'app-yara-status-widget',
    standalone: true,
    imports: [CommonModule, TagModule, SkeletonModule],
    template: `
        <div id="yara-status" class="col-span-12">
            <div class="card mb-0">
                <h5 class="text-lg font-semibold mb-4 text-900 dark:text-surface-0">YARA Engine Status</h5>
                <div class="grid grid-cols-2 md:grid-cols-4 gap-6">
                    @if (loading) {
                        <p-skeleton height="1.5rem" />
                        <p-skeleton height="1.5rem" />
                        <p-skeleton height="1.5rem" />
                        <p-skeleton height="1.5rem" />
                    } @else if (status) {
                        <div class="flex flex-col gap-1">
                            <span class="text-500 text-sm">Status</span>
                            <p-tag [value]="status.available ? 'Online' : 'Offline'"
                                   [severity]="status.available ? 'success' : 'danger'" />
                        </div>
                        <div class="flex flex-col gap-1">
                            <span class="text-500 text-sm">Version</span>
                            <span class="font-medium text-900 dark:text-surface-0 text-sm">{{ status.version || 'N/A' }}</span>
                        </div>
                        <div class="flex flex-col gap-1">
                            <span class="text-500 text-sm">Enabled Rules</span>
                            <span class="font-medium text-900 dark:text-surface-0 text-sm">{{ status.enabledRulesCount }}</span>
                        </div>
                        <div class="flex flex-col gap-1">
                            <span class="text-500 text-sm">Rules Directory</span>
                            <span class="font-medium text-900 dark:text-surface-0 text-sm text-truncate" [title]="status.rulesDir">
                                {{ rulesDirName }}
                            </span>
                        </div>
                    } @else {
                        <span class="text-500 text-sm col-span-4">Unable to load YARA engine status.</span>
                    }
                </div>
            </div>
        </div>
    `
})
export class YaraStatusWidget {
    @Input() status: any = null;
    @Input() loading = true;

    get rulesDirName(): string {
        const dir: string = this.status?.rulesDir ?? '';
        const sep = dir.includes('\\') ? '\\' : '/';
        const parts = dir.split(sep);
        return parts[parts.length - 1] || dir;
    }
}
