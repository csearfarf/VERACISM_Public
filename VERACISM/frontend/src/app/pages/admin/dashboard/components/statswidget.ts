import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-admin-stats-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="col-span-12 md:col-span-6 lg:col-span-3">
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
                <span class="text-green-500 font-medium">+24% </span>
                <span class="text-500">since last week</span>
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
                <span class="text-green-500 font-medium">98.5% </span>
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
                <span class="text-red-500 font-medium">1.5% </span>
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
                <span class="text-green-500 font-medium">+3 </span>
                <span class="text-500">new this month</span>
            </div>
        </div>
    `
})
export class AdminStatsWidget {
    totalUploads: number = 15847;
    passedScans: number = 15609;
    flaggedScans: number = 238;
    activeTenants: number = 42;
}
