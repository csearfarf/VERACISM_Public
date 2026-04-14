import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';

@Component({
    selector: 'app-clamav-status-cards-widget',
    standalone: true,
    imports: [CommonModule, TagModule, SkeletonModule],
    template: `
        <!-- Engine Status -->
        <div id="clamav-status" class="col-span-12 md:col-span-6">
            <div class="card mb-0 h-full">
                <h5 class="text-lg font-semibold mb-4 text-900 dark:text-surface-0">Engine Status</h5>
                <div class="flex flex-col gap-3">
                    @if (loading) {
                        <p-skeleton height="1.5rem" styleClass="mb-1" />
                        <p-skeleton height="1.5rem" styleClass="mb-1" />
                        <p-skeleton height="1.5rem" />
                    } @else if (status) {
                        <div class="flex justify-between items-center">
                            <span class="text-500">Status</span>
                            <p-tag [value]="status.engine.status"
                                   [severity]="status.engine.clamdRunning ? 'success' : 'danger'" />
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-500">Version</span>
                            <span class="font-medium text-900 dark:text-surface-0">{{ status.engine.version }}</span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-500">TCP Port</span>
                            <span class="font-medium text-900 dark:text-surface-0">3310</span>
                        </div>
                    } @else {
                        <span class="text-500 text-sm">Unable to load engine status.</span>
                    }
                </div>
            </div>
        </div>

        <!-- Signature Database -->
        <div class="col-span-12 md:col-span-6">
            <div class="card mb-0 h-full">
                <h5 class="text-lg font-semibold mb-4 text-900 dark:text-surface-0">Signature Database</h5>
                <div class="flex flex-col gap-3">
                    @if (loading) {
                        <p-skeleton height="1.5rem" styleClass="mb-1" />
                        <p-skeleton height="1.5rem" styleClass="mb-1" />
                        <p-skeleton height="1.5rem" />
                    } @else if (status) {
                        <div class="flex justify-between items-center">
                            <span class="text-500">Daily Version</span>
                            <span class="font-medium text-900 dark:text-surface-0">{{ status.signatureDatabase.dailyVersion | number }}</span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-500">Last Updated</span>
                            <span class="font-medium text-900 dark:text-surface-0">
                                {{ status.signatureDatabase.lastUpdated ? (status.signatureDatabase.lastUpdated | date:'mediumDate') : 'N/A' }}
                            </span>
                        </div>
                        <div class="flex justify-between items-center">
                            <span class="text-500">Total Signatures</span>
                            <span class="font-medium text-900 dark:text-surface-0">{{ status.signatureDatabase.totalSignatures | number }}</span>
                        </div>
                    } @else {
                        <span class="text-500 text-sm">Unable to load database info.</span>
                    }
                </div>
            </div>
        </div>

        <!-- Total Scans -->
        <div class="col-span-12 md:col-span-4">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Total Scans</span>
                        @if (loading) {
                            <p-skeleton height="2rem" width="5rem" />
                        } @else {
                            <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ totalScans | number }}</div>
                        }
                    </div>
                    <div class="flex items-center justify-center bg-violet-100 dark:bg-violet-400/10 rounded-border"
                         style="width:2.5rem;height:2.5rem">
                        <i class="pi pi-server text-violet-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-500">documents scanned by ClamAV</span>
            </div>
        </div>

        <!-- Passed Scans -->
        <div class="col-span-12 md:col-span-4">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Passed Scans</span>
                        @if (loading) {
                            <p-skeleton height="2rem" width="5rem" />
                        } @else {
                            <div class="text-900 dark:text-surface-0 font-bold text-3xl">{{ cleanFiles | number }}</div>
                        }
                    </div>
                    <div class="flex items-center justify-center bg-green-100 dark:bg-green-400/10 rounded-border"
                         style="width:2.5rem;height:2.5rem">
                        <i class="pi pi-file-check text-green-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-green-500 font-medium">{{ passRate }}% </span>
                <span class="text-500">success rate</span>
            </div>
        </div>

        <!-- Flagged Scans -->
        <div class="col-span-12 md:col-span-4">
            <div class="card mb-0">
                <div class="flex justify-between mb-4">
                    <div>
                        <span class="block text-500 font-medium mb-3">Flagged Scans</span>
                        @if (loading) {
                            <p-skeleton height="2rem" width="5rem" />
                        } @else {
                            <div class="text-red-500 font-bold text-3xl">{{ threatsFound | number }}</div>
                        }
                    </div>
                    <div class="flex items-center justify-center bg-red-100 dark:bg-red-400/10 rounded-border"
                         style="width:2.5rem;height:2.5rem">
                        <i class="pi pi-exclamation-triangle text-red-500 text-xl!"></i>
                    </div>
                </div>
                <span class="text-red-500 font-medium">{{ flagRate }}% </span>
                <span class="text-500">of total scans</span>
            </div>
        </div>
    `
})
export class ClamavStatusCardsWidget implements OnChanges {
    @Input() status: any = null;
    @Input() loading = true;

    totalScans   = 0;
    cleanFiles   = 0;
    threatsFound = 0;
    passRate     = 0;
    flagRate     = 0;

    ngOnChanges() {
        const s = this.status?.scanStats;
        if (!s) return;
        const critical   = s.critical   ?? 0;
        const suspicious = s.suspicious ?? 0;
        const safe       = s.safe       ?? 0;
        const flagged    = critical + suspicious;
        const total      = critical + suspicious + safe;
        this.totalScans   = total;
        this.cleanFiles   = safe;
        this.threatsFound = flagged;
        this.passRate = total > 0 ? Math.round((safe    / total) * 1000) / 10 : 0;
        this.flagRate = total > 0 ? Math.round((flagged / total) * 1000) / 10 : 0;
    }
}
