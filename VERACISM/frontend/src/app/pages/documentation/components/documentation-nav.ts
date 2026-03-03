import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
    selector: 'app-documentation-nav',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="card sticky top-4">
            <h4 class="text-xl font-bold mb-4 text-900 dark:text-surface-0">Documentation</h4>
            <nav class="flex flex-col gap-2">
                <a 
                    (click)="onSelectSection('overview')" 
                    [class.bg-primary]="activeSection === 'overview'"
                    [class.text-primary-contrast]="activeSection === 'overview'"
                    class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                    <i class="pi pi-book mr-2"></i>
                    Overview
                </a>
                <a 
                    (click)="onSelectSection('auth')" 
                    [class.bg-primary]="activeSection === 'auth'"
                    [class.text-primary-contrast]="activeSection === 'auth'"
                    class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                    <i class="pi pi-key mr-2"></i>
                    Authentication
                </a>
                <div class="ml-4 flex flex-col gap-1">
                    <a 
                        (click)="onSelectSection('api-keys')" 
                        [class.bg-primary]="activeSection === 'api-keys'"
                        [class.text-primary-contrast]="activeSection === 'api-keys'"
                        class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        API Keys
                    </a>
                    <a 
                        (click)="onSelectSection('scopes')" 
                        [class.bg-primary]="activeSection === 'scopes'"
                        [class.text-primary-contrast]="activeSection === 'scopes'"
                        class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        Scopes & Permissions
                    </a>
                </div>
                <a 
                    (click)="onSelectSection('endpoints')" 
                    [class.bg-primary]="activeSection === 'endpoints'"
                    [class.text-primary-contrast]="activeSection === 'endpoints'"
                    class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                    <i class="pi pi-sitemap mr-2"></i>
                    API Endpoints
                </a>
                <div class="ml-4 flex flex-col gap-1">
                    <a 
                        (click)="onSelectSection('post-reports')" 
                        [class.bg-primary]="activeSection === 'post-reports'"
                        [class.text-primary-contrast]="activeSection === 'post-reports'"
                        class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        POST /reports
                    </a>
                    <a 
                        (click)="onSelectSection('get-report')" 
                        [class.bg-primary]="activeSection === 'get-report'"
                        [class.text-primary-contrast]="activeSection === 'get-report'"
                        class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        GET /reports/{{ '{' }}cid{{ '}' }}
                    </a>
                    <a 
                        (click)="onSelectSection('verify')" 
                        [class.bg-primary]="activeSection === 'verify'"
                        [class.text-primary-contrast]="activeSection === 'verify'"
                        class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        GET /verify
                    </a>
                    <a 
                        (click)="onSelectSection('download')" 
                        [class.bg-primary]="activeSection === 'download'"
                        [class.text-primary-contrast]="activeSection === 'download'"
                        class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        GET /reports/{{ '{' }}cid{{ '}' }}/download
                    </a>
                    <a 
                        (click)="onSelectSection('storage-status')" 
                        [class.bg-primary]="activeSection === 'storage-status'"
                        [class.text-primary-contrast]="activeSection === 'storage-status'"
                        class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        GET /storage/{{ '{' }}cid{{ '}' }}/status
                    </a>
                </div>
                <a 
                    (click)="onSelectSection('rate-limits')" 
                    [class.bg-primary]="activeSection === 'rate-limits'"
                    [class.text-primary-contrast]="activeSection === 'rate-limits'"
                    class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                    <i class="pi pi-clock mr-2"></i>
                    Rate Limits
                </a>
                <a 
                    (click)="onSelectSection('errors')" 
                    [class.bg-primary]="activeSection === 'errors'"
                    [class.text-primary-contrast]="activeSection === 'errors'"
                    class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                    <i class="pi pi-exclamation-circle mr-2"></i>
                    Error Codes
                </a>
            </nav>
        </div>
    `
})
export class DocumentationNav {
    @Input() activeSection: string = 'overview';
    @Output() sectionSelected = new EventEmitter<string>();

    onSelectSection(section: string) {
        this.sectionSelected.emit(section);
    }
}
