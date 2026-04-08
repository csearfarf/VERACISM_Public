import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';

interface ServiceStatus {
    name: string;
    key: string;
    status: 'healthy' | 'degraded' | 'unreachable' | 'unknown';
    icon: string;
    description: string;
    latencyMs: number | null;
}

@Component({
    selector: 'app-admin-service-health-widget',
    standalone: true,
    imports: [CommonModule, TagModule],
    template: `
        <div class="card">
            <div class="flex items-center gap-2 mb-2">
                <i class="pi pi-server text-xl text-primary"></i>
                <h5 class="text-lg font-semibold m-0 text-900 dark:text-surface-0">Service Health</h5>
            </div>
            <div class="grid grid-cols-12 gap-4">
                <div *ngFor="let svc of services" class="col-span-12 sm:col-span-6 lg:col-span-3">
                    <div class="border border-surface rounded-border p-4 flex flex-col items-center gap-3 h-full">
                        <div
                            class="flex items-center justify-center rounded-border"
                            style="width: 2.5rem; height: 2.5rem"
                            [ngClass]="{
                                'bg-green-100 dark:bg-green-400/10': svc.status === 'healthy',
                                'bg-yellow-100 dark:bg-yellow-400/10': svc.status === 'degraded',
                                'bg-red-100 dark:bg-red-400/10': svc.status === 'unreachable',
                                'bg-gray-100 dark:bg-gray-400/10': svc.status === 'unknown'
                            }">
                            <i
                                [class]="svc.icon + ' text-xl!'"
                                [ngClass]="{
                                    'text-green-500': svc.status === 'healthy',
                                    'text-yellow-500': svc.status === 'degraded',
                                    'text-red-500': svc.status === 'unreachable',
                                    'text-gray-400': svc.status === 'unknown'
                                }">
                            </i>
                        </div>
                        <span class="font-semibold text-900 dark:text-surface-0">{{ svc.name }}</span>
                        <p-tag
                            [value]="getTagLabel(svc.status)"
                            [severity]="getTagSeverity(svc.status)"
                        />
                        <span *ngIf="svc.latencyMs !== null" class="text-500 text-xs">
                            {{ svc.latencyMs }}ms
                        </span>
                        <span class="text-500 text-xs text-center">{{ svc.description }}</span>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class AdminServiceHealthWidget implements OnChanges {
    @Input() serviceHealth: any = null;

    services: ServiceStatus[] = [
        { name: 'ClamAV', key: 'clamav', status: 'unknown', icon: 'pi pi-shield', description: 'Antivirus scan engine', latencyMs: null },
        { name: 'YARA', key: 'yara', status: 'unknown', icon: 'pi pi-search', description: 'Rule-based threat detection', latencyMs: null },
        { name: 'Lighthouse', key: 'lighthouse', status: 'unknown', icon: 'pi pi-cloud', description: 'Decentralized file storage', latencyMs: null },
        { name: 'Database', key: 'database', status: 'unknown', icon: 'pi pi-database', description: 'SQL Server data store', latencyMs: null }
    ];

    ngOnChanges() {
        if (!this.serviceHealth) {
            this.services.forEach(s => {
                s.status = 'unknown';
                s.latencyMs = null;
            });
            return;
        }
        for (const svc of this.services) {
            const val = this.serviceHealth[svc.key];
            if (!val) {
                svc.status = 'unknown';
                svc.latencyMs = null;
                continue;
            }
            // Support both old string format ("available"/"unavailable") and new object format
            if (typeof val === 'string') {
                svc.status = val === 'available' ? 'healthy' : val === 'unavailable' ? 'unreachable' : 'unknown';
                svc.latencyMs = null;
            } else {
                svc.status = this.normalizeStatus(val.status);
                svc.latencyMs = val.latencyMs ?? null;
            }
        }
    }

    getTagLabel(status: string): string {
        switch (status) {
            case 'healthy': return 'Healthy';
            case 'degraded': return 'Degraded';
            case 'unreachable': return 'Unreachable';
            default: return 'Checking...';
        }
    }

    getTagSeverity(status: string): 'success' | 'warn' | 'danger' | 'secondary' {
        switch (status) {
            case 'healthy': return 'success';
            case 'degraded': return 'warn';
            case 'unreachable': return 'danger';
            default: return 'secondary';
        }
    }

    private normalizeStatus(raw: string): 'healthy' | 'degraded' | 'unreachable' | 'unknown' {
        switch (raw) {
            case 'healthy': return 'healthy';
            case 'degraded': return 'degraded';
            case 'unreachable': return 'unreachable';
            // Backward compat with old string values
            case 'available': return 'healthy';
            case 'unavailable': return 'unreachable';
            default: return 'unknown';
        }
    }
}
