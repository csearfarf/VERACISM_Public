import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-docs-sidebar-widget',
    standalone: true,
    imports: [CommonModule, RouterModule],
    template: `
        <div class="col-span-12 lg:col-span-3">
            <div class="card sticky top-4">
                <h4 class="text-xl font-bold mb-4 text-900 dark:text-surface-0">Documentation</h4>
                <nav class="flex flex-col gap-2">
                    <a 
                        (click)="selectSection('overview')" 
                        [class.bg-primary]="activeSection === 'overview'"
                        [class.text-primary-contrast]="activeSection === 'overview'"
                        class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        <i class="pi pi-book mr-2"></i>
                        Overview
                    </a>
                    <a 
                        (click)="selectSection('auth')" 
                        [class.bg-primary]="activeSection === 'auth'"
                        [class.text-primary-contrast]="activeSection === 'auth'"
                        class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        <i class="pi pi-key mr-2"></i>
                        Authentication
                    </a>
                    <div class="ml-4 flex flex-col gap-1">
                        <a 
                            (click)="selectSection('api-keys')" 
                            [class.bg-primary]="activeSection === 'api-keys'"
                            [class.text-primary-contrast]="activeSection === 'api-keys'"
                            class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                            API Keys
                        </a>
                        <a 
                            (click)="selectSection('scopes')" 
                            [class.bg-primary]="activeSection === 'scopes'"
                            [class.text-primary-contrast]="activeSection === 'scopes'"
                            class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                            Scopes & Permissions
                        </a>
                    </div>
                    <a 
                        (click)="selectSection('endpoints')" 
                        [class.bg-primary]="activeSection === 'endpoints'"
                        [class.text-primary-contrast]="activeSection === 'endpoints'"
                        class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        <i class="pi pi-sitemap mr-2"></i>
                        API Endpoints
                    </a>
                    <div class="ml-4 flex flex-col gap-1">
                        <a 
                            (click)="selectSection('post-reports')" 
                            [class.bg-primary]="activeSection === 'post-reports'"
                            [class.text-primary-contrast]="activeSection === 'post-reports'"
                            class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                            POST /reports
                        </a>
                        <a 
                            (click)="selectSection('get-report')" 
                            [class.bg-primary]="activeSection === 'get-report'"
                            [class.text-primary-contrast]="activeSection === 'get-report'"
                            class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                            GET /reports/{{ '{' }}cid{{ '}' }}
                        </a>
                        <a 
                            (click)="selectSection('verify')" 
                            [class.bg-primary]="activeSection === 'verify'"
                            [class.text-primary-contrast]="activeSection === 'verify'"
                            class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                            GET /verify
                        </a>
                        <a 
                            (click)="selectSection('download')" 
                            [class.bg-primary]="activeSection === 'download'"
                            [class.text-primary-contrast]="activeSection === 'download'"
                            class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                            GET /reports/{{ '{' }}cid{{ '}' }}/download
                        </a>
                        <a 
                            (click)="selectSection('storage-status')" 
                            [class.bg-primary]="activeSection === 'storage-status'"
                            [class.text-primary-contrast]="activeSection === 'storage-status'"
                            class="p-2 text-sm border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                            GET /storage/{{ '{' }}cid{{ '}' }}/status
                        </a>
                    </div>
                    <a 
                        (click)="selectSection('rate-limits')" 
                        [class.bg-primary]="activeSection === 'rate-limits'"
                        [class.text-primary-contrast]="activeSection === 'rate-limits'"
                        class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        <i class="pi pi-clock mr-2"></i>
                        Rate Limits
                    </a>
                    <a 
                        (click)="selectSection('errors')" 
                        [class.bg-primary]="activeSection === 'errors'"
                        [class.text-primary-contrast]="activeSection === 'errors'"
                        class="p-3 border-round cursor-pointer hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
                        <i class="pi pi-exclamation-circle mr-2"></i>
                        Error Codes
                    </a>
                </nav>
            </div>
        </div>
    `
})
export class DocsSidebarWidget {
    activeSection: string = 'overview';

    selectSection(section: string) {
        this.activeSection = section;
        // Scroll to section
        const element = document.getElementById(section);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
}
