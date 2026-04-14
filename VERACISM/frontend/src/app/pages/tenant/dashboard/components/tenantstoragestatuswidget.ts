import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-tenant-storage-status-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div id="tenant-tour-storage" class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
            <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Storage Status for Tenant CIDs</h5>
            <div class="flex flex-col gap-3">
                <div class="p-3 bg-green-50 dark:bg-surface-700 border-round flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                    <div>
                        <div class="font-medium text-900 dark:text-surface-0">IPFS Pinned</div>
                        <div class="text-sm text-600">Files permanently stored</div>
                    </div>
                    <span class="text-2xl font-bold text-green-600 dark:text-green-400">{{ ipfsPinned | number }}</span>
                </div>
                <div class="p-3 bg-orange-50 dark:bg-surface-700 border-round flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                    <div>
                        <div class="font-medium text-900 dark:text-surface-0">Pending Verification</div>
                        <div class="text-sm text-600">Awaiting IPFS confirmation</div>
                    </div>
                    <span class="text-2xl font-bold text-orange-600 dark:text-orange-400">{{ pendingVerification | number }}</span>
                </div>
                <div class="p-3 bg-red-50 dark:bg-surface-700 border-round flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                    <div>
                        <div class="font-medium text-900 dark:text-surface-0">Failed Storage</div>
                        <div class="text-sm text-600">Requires attention</div>
                    </div>
                    <span class="text-2xl font-bold text-red-600 dark:text-red-400">{{ failedStorage | number }}</span>
                </div>
            </div>
        </div>
    `
})
export class TenantStorageStatusWidget implements OnChanges {
    @Input() storageStatus: any = null;

    ipfsPinned = 0;
    pendingVerification = 0;
    failedStorage = 0;

    ngOnChanges() {
        if (!this.storageStatus) return;
        this.ipfsPinned = this.storageStatus.pinned ?? 0;
        this.pendingVerification = this.storageStatus.pending ?? 0;
        this.failedStorage = this.storageStatus.failed ?? 0;
    }
}
