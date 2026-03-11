import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { FileService } from '../../../../services/file.service';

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
                            <i class="pi pi-shield" [ngClass]="yaraActive ? 'text-green-500' : 'text-red-500'"></i>
                            <span class="font-medium text-900 dark:text-surface-0">YARA Rules</span>
                            <p-tag 
                                [value]="yaraActive ? 'Active' : 'Inactive'" 
                                [severity]="yaraActive ? 'success' : 'danger'" 
                                styleClass="ml-2">
                            </p-tag>
                        </div>
                        <p class="text-sm text-600 dark:text-surface-400 m-0">
                            {{ yaraActive ? yaraRulesCount + ' active ruleset(s) configured' : 'YARA service is offline' }}
                        </p>
                    </div>
                    <div>
                        <div class="flex items-center gap-2 mb-2">
                            <i class="pi pi-shield" [ngClass]="clamavActive ? 'text-green-500' : 'text-red-500'"></i>
                            <span class="font-medium text-900 dark:text-surface-0">ClamAV</span>
                            <p-tag 
                                [value]="clamavActive ? 'Active' : 'Inactive'" 
                                [severity]="clamavActive ? 'success' : 'danger'" 
                                styleClass="ml-2">
                            </p-tag>
                        </div>
                        <p class="text-sm text-600 dark:text-surface-400 m-0">
                            {{ clamavActive ? 'ClamAV engine is online' : 'ClamAV engine is offline' }}
                        </p>
                    </div>
                    <div>
                        <div class="flex items-center gap-2 mb-2">
                            <i class="pi pi-info-circle text-blue-500"></i>
                            <span class="font-medium text-900 dark:text-surface-0">File Limits</span>
                        </div>
                        <p class="text-sm text-600 dark:text-surface-400 m-0">Max {{ maxFileSizeMB }}MB per file</p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class UploadConfigWidget implements OnInit {
    private fileService = inject(FileService);

    yaraActive = false;
    yaraRulesCount = 0;
    clamavActive = false;
    maxFileSizeMB = 5;

    ngOnInit() {
        this.fileService.getFileUploadConfig().subscribe({
            next: (config) => {
                this.yaraActive = config.yara.active;
                this.yaraRulesCount = config.yara.enabledRulesCount;
                this.clamavActive = config.clamav.active;
                this.maxFileSizeMB = config.fileLimits.maxFileSizeMB;
            },
            error: (err) => {
                console.error('Failed to load upload config:', err);
                // Leave defaults (inactive) on error
            }
        });
    }
}
