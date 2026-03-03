import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-clamav-status-cards-widget',
    standalone: true,
    imports: [CommonModule, TagModule],
    template: `
        <div class="col-span-12 md:col-span-4">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Engine Status</h5>
                <div class="flex flex-col gap-3">
                    <div class="flex justify-content-between">
                        <span class="text-600">Status:</span>
                        <p-tag value="Active" severity="success"></p-tag>
                    </div>
                    <div class="flex justify-content-between">
                        <span class="text-600">Version:</span>
                        <span class="font-medium text-900 dark:text-surface-0">0.105.1</span>
                    </div>
                    <div class="flex justify-content-between">
                        <span class="text-600">Uptime:</span>
                        <span class="font-medium text-900 dark:text-surface-0">15 days</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="col-span-12 md:col-span-4">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Signature Database</h5>
                <div class="flex flex-col gap-3">
                    <div class="flex justify-content-between">
                        <span class="text-600">Version:</span>
                        <span class="font-medium text-900 dark:text-surface-0">27420</span>
                    </div>
                    <div class="flex justify-content-between">
                        <span class="text-600">Last Update:</span>
                        <span class="font-medium text-900 dark:text-surface-0">2 hours ago</span>
                    </div>
                    <div class="flex justify-content-between">
                        <span class="text-600">Signatures:</span>
                        <span class="font-medium text-900 dark:text-surface-0">8,642,514</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="col-span-12 md:col-span-4">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Scan Statistics</h5>
                <div class="flex flex-col gap-3">
                    <div class="flex justify-content-between">
                        <span class="text-600">Total Scans:</span>
                        <span class="font-medium text-900 dark:text-surface-0">15,847</span>
                    </div>
                    <div class="flex justify-content-between">
                        <span class="text-600">Threats Found:</span>
                        <span class="font-medium text-red-500">238</span>
                    </div>
                    <div class="flex justify-content-between">
                        <span class="text-600">Clean Files:</span>
                        <span class="font-medium text-green-500">15,609</span>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class ClamavStatusCardsWidget {}
