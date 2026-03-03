import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-tenant-stats-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="col-span-12 md:col-span-6 lg:col-span-3">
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
                <span class="text-green-500 font-medium">+12% </span>
                <span class="text-500">this month</span>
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
                <span class="text-green-500 font-medium">98% </span>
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
                <span class="text-red-500 font-medium">2% </span>
                <span class="text-500">of total files</span>
            </div>
        </div>

        <div class="col-span-12 md:col-span-6 lg:col-span-3">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Storage Used</span>
                        <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ storageUsed }} GB</div>
                    </div>
                    <div class="flex items-center justify-center bg-gray-100 dark:bg-gray-400/10 rounded-border" style="width: 2.5rem; height: 2.5rem">
                        <i class="pi pi-database text-gray-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-500">of {{ storageLimit }} GB</span>
            </div>
        </div>
    `
})
export class TenantStatsWidget {
    filesUploaded: number = 3500;
    filesVerified: number = 3430;
    flaggedItems: number = 70;
    storageUsed: number = 24.5;
    storageLimit: number = 100;
}
