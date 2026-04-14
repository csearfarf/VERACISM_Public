import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-admin-stats-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div id="admin-tour-stats" class="col-span-12 md:col-span-6 lg:col-span-3">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Total Uploads</span>
                        <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ totalUploads | number }}</div>
                    </div>
                    <div class="flex items-center justify-center bg-violet-100 dark:bg-violet-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-cloud-upload text-violet-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-500">documents scanned</span>
            </div>
        </div>

        <div class="col-span-12 md:col-span-6 lg:col-span-3">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Passed Scans</span>
                        <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ passedScans | number }}</div>
                    </div>
                    <div class="flex items-center justify-center bg-green-100 dark:bg-green-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-file-check text-green-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-green-500 font-medium">{{ passRate }}% </span>
                <span class="text-500">success rate</span>
            </div>
        </div>

        <div class="col-span-12 md:col-span-6 lg:col-span-3">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Flagged Scans</span>
                        <div class="text-red-500 font-bold text-3xl">{{ flaggedScans | number }}</div>
                    </div>
                    <div class="flex items-center justify-center bg-red-100 dark:bg-red-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-exclamation-triangle text-red-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-red-500 font-medium">{{ flagRate }}% </span>
                <span class="text-500">of total scans</span>
            </div>
        </div>

        <div class="col-span-12 md:col-span-6 lg:col-span-3">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Active Tenants</span>
                        <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ activeTenants | number }}</div>
                    </div>
                    <div class="flex items-center justify-center bg-blue-100 dark:bg-blue-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-users text-blue-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-500">institutions registered</span>
            </div>
        </div>
    `
})
export class AdminStatsWidget implements OnChanges {
    @Input() stats: any = null;

    totalUploads = 15847;
    passedScans = 15609;
    flaggedScans = 238;
    activeTenants = 42;
    passRate = 98.5;
    flagRate = 1.5;

    ngOnChanges() {
        if (!this.stats) return;
        const tb = this.stats.threatBreakdown || {};
        this.totalUploads = this.stats.totalDocuments ?? this.totalUploads;
        this.activeTenants = this.stats.activeTenants ?? this.activeTenants;
        const flagged = (tb.critical ?? tb.CRITICAL ?? 0) + (tb.suspicious ?? tb.SUSPICIOUS ?? 0);
        const safe = tb.safe ?? tb.SAFE ?? 0;
        const total = safe + flagged || 1;
        this.passedScans = safe;
        this.flaggedScans = flagged;
        this.passRate = Math.round((safe / total) * 1000) / 10;
        this.flagRate = Math.round((flagged / total) * 1000) / 10;
    }
}
