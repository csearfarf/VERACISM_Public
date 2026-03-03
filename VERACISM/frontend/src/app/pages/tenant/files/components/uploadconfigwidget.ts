import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-upload-config-widget',
    standalone: true,
    imports: [CommonModule, TagModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Upload Configuration</h5>
                <div class="grid grid-cols-3 gap-4">
                    <div>
                        <div class="flex items-center gap-2 mb-2">
                            <i class="pi pi-shield text-green-500"></i>
                            <span class="font-medium text-900 dark:text-surface-0">YARA Rules</span>
                            <p-tag value="Active" severity="success" styleClass="ml-2"></p-tag>
                        </div>
                        <p class="text-sm text-600 dark:text-surface-400 m-0">4 active rulesets configured</p>
                    </div>
                    <div>
                        <div class="flex items-center gap-2 mb-2">
                            <i class="pi pi-shield text-green-500"></i>
                            <span class="font-medium text-900 dark:text-surface-0">ClamAV</span>
                            <p-tag value="Active" severity="success" styleClass="ml-2"></p-tag>
                        </div>
                        <p class="text-sm text-600 dark:text-surface-400 m-0">Signatures updated 2 hours ago</p>
                    </div>
                    <div>
                        <div class="flex items-center gap-2 mb-2">
                            <i class="pi pi-info-circle text-blue-500"></i>
                            <span class="font-medium text-900 dark:text-surface-0">File Limits</span>
                        </div>
                        <p class="text-sm text-600 dark:text-surface-400 m-0">Max 100MB per file</p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class UploadConfigWidget {}
