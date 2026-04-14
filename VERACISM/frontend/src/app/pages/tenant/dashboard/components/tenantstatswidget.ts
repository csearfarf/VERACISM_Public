import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-tenant-stats-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div id="tenant-tour-stats" class="col-span-12 md:col-span-6 lg:col-span-3">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Files Uploaded</span>
                        <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ filesUploaded | number }}</div>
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
                        <span class="block text-500 font-medium mb-3">Files Verified</span>
                        <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ filesVerified | number }}</div>
                    </div>
                    <div class="flex items-center justify-center bg-green-100 dark:bg-green-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-check-circle text-green-500 text-xl!"></i>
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
                        <span class="block text-500 font-medium mb-3">Flagged Items</span>
                        <div class="text-red-500 font-bold text-3xl">{{ flaggedItems | number }}</div>
                    </div>
                    <div class="flex items-center justify-center bg-red-100 dark:bg-red-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-exclamation-triangle text-red-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-red-500 font-medium">{{ flagRate }}% </span>
                <span class="text-500">of total files</span>
            </div>
        </div>

        <div class="col-span-12 md:col-span-6 lg:col-span-3">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Students</span>
                        <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ studentCount | number }}</div>
                    </div>
                    <div class="flex items-center justify-center bg-gray-100 dark:bg-gray-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-id-card text-gray-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-500">in your tenant</span>
            </div>
        </div>
    `
})
export class TenantStatsWidget implements OnChanges {
    @Input() stats: any = null;

    filesUploaded = 0;
    filesVerified = 0;
    flaggedItems = 0;
    studentCount = 0;
    passRate = 0;
    flagRate = 0;

    ngOnChanges() {
        if (!this.stats) return;
        const tb = this.stats.threatBreakdown || {};
        const total = this.stats.totalDocuments ?? 0;
        const flagged = (tb.critical ?? tb.CRITICAL ?? 0) + (tb.suspicious ?? tb.SUSPICIOUS ?? 0);
        this.filesUploaded = total;
        this.filesVerified = this.stats.filesVerified ?? 0;
        this.flaggedItems = flagged;
        this.studentCount = this.stats.totalStudents ?? 0;
        this.passRate = total > 0 ? Math.round((this.filesVerified / total) * 100) : 0;
        this.flagRate = total > 0 ? Math.round((flagged / total) * 100) : 0;
    }
}
