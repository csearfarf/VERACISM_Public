import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Table, TableModule, TableLazyLoadEvent } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { FileService } from '../../../../services/file.service';
import { TourFabComponent } from '../../../../components/tour-fab/tour-fab.component';
import { AdminAuditTourService } from '../../../../services/admin-audit-tour.service';

@Component({
    selector: 'app-audit-settings',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        SelectModule,
        DatePickerModule,
        TagModule,
        MessageModule,
        ProgressSpinnerModule,
        IconFieldModule,
        InputIconModule,
        TourFabComponent
    ],
    template: `
        <app-tour-fab (clicked)="startTour()" />
        <div class="p-4">
            <div id="audit-header" class="mb-6">
                <div class="flex justify-between items-start">
                    <div>
                        <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Audit Logs</h1>
                        <p class="text-lg text-600 mb-0">View all system activity and security events</p>
                    </div>
                    <div id="audit-exports" class="flex gap-2">
                        <p-button
                            label="Export CSV" 
                            icon="pi pi-file-excel" 
                            severity="secondary"
                            [outlined]="true"
                            (onClick)="exportCsv()"
                            [loading]="exporting === 'csv'"
                            [disabled]="exporting !== null" />
                        <p-button 
                            label="Export PDF" 
                            icon="pi pi-file-pdf" 
                            severity="secondary"
                            [outlined]="true"
                            (onClick)="exportPdf()"
                            [loading]="exporting === 'pdf'"
                            [disabled]="exporting !== null" />
                    </div>
                </div>
            </div>

            <!-- Filters -->
            <div id="audit-filters" class="bg-surface-0 dark:bg-surface-800 shadow-sm p-4 rounded-xl mb-6">
                <div class="flex flex-wrap gap-3" style="align-items: flex-end;">
                    <div class="flex-1" style="min-width: 200px;">
                        <label class="block mb-2 text-sm font-medium">Date Range</label>
                        <p-datepicker [(ngModel)]="dateRange" selectionMode="range" [readonlyInput]="true"
                            placeholder="Select date range" styleClass="w-full" />
                    </div>
                    <div class="flex-1" style="min-width: 160px;">
                        <label class="block mb-2 text-sm font-medium">Tenant</label>
                        <p-select [options]="tenantOptions" [(ngModel)]="selectedTenantId"
                            optionLabel="label" optionValue="value" placeholder="All Tenants" styleClass="w-full" />
                    </div>
                    <div class="flex-1" style="min-width: 160px;">
                        <label class="block mb-2 text-sm font-medium">Action Type</label>
                        <p-select [options]="actionOptions" [(ngModel)]="selectedAction"
                            placeholder="All Actions" styleClass="w-full" />
                    </div>
                    <div class="flex-1" style="min-width: 160px;">
                        <label class="block mb-2 text-sm font-medium">Actor (UPN)</label>
                        <input pInputText [(ngModel)]="actorFilter" placeholder="Search actor..." class="w-full" />
                    </div>
                    <div>
                        <p-button label="Apply" icon="pi pi-filter" (onClick)="applyFilters()" />
                    </div>
                </div>
            </div>

            <!-- Not available notice -->
            <p-message *ngIf="notAvailable && !loading" severity="error"
                text="Could not load audit logs. Please try again."
                styleClass="mb-4 w-full" />

            <!-- Table -->
            <p-table
                id="audit-table"
                [loading]="loading"
                #dt
                [value]="logs"
                [rows]="pageSize"
                [totalRecords]="totalCount"
                [paginator]="true"
                [lazy]="true"
                (onLazyLoad)="onLazyLoad($event)"
                [tableStyle]="{ 'min-width': '70rem' }"
                [rowHover]="true"
                dataKey="eventId"
                currentPageReportTemplate="Showing {first} to {last} of {totalRecords} events"
                [showCurrentPageReport]="true"
                [rowsPerPageOptions]="[20, 50, 100]"
            >
                <ng-template #header>
                    <tr>
                        <th style="min-width:12rem">Timestamp</th>
                        <th style="min-width:14rem">Actor</th>
                        <th style="min-width:12rem">Action</th>
                        <th style="min-width:10rem">Entity Type</th>
                        <th style="min-width:8rem">Entity ID</th>
                        <th style="min-width:10rem">Tenant</th>
                    </tr>
                </ng-template>
                <ng-template #body let-log>
                    <tr>
                        <td>{{ log.occurredAt | date:'medium' }}</td>
                        <td>
                            <div class="text-sm">{{ log.actorUpn }}</div>
                            <div class="text-xs text-surface-400" *ngIf="log.actorClient">{{ log.actorClient }}</div>
                        </td>
                        <td><p-tag [value]="log.action" severity="secondary" /></td>
                        <td>{{ log.entityType }}</td>
                        <td>{{ log.entityId || '—' }}</td>
                        <td>{{ log.tenantId || '—' }}</td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr>
                        <td colspan="6" class="text-center py-8 text-600">
                            No audit events found.
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>
    `
})
export class AuditSettings implements OnInit {
    private fileService = inject(FileService);
    private tourService = inject(AdminAuditTourService);

    startTour(): void { this.tourService.startTour(); }

    @ViewChild('dt') dt!: Table;

    logs: any[] = [];
    loading = false;
    notAvailable = false;
    totalCount = 0;
    page = 1;
    pageSize = 20;
    exporting: 'csv' | 'pdf' | null = null;

    dateRange: Date[] = [];
    selectedTenantId: number | null = null;
    selectedAction: string | null = null;
    actorFilter = '';

    tenantOptions: { label: string; value: number | null }[] = [{ label: 'All Tenants', value: null }];
    actionOptions: string[] = [
        'document.uploaded', 'document.verified',
        'user.registered', 'user.approved', 'user.updated', 'user.deactivated', 'user.activated', 'user.deleted',
        'tenant_user.invited', 'tenant_user.updated', 'tenant_user.deleted',
        'tenant.created', 'tenant.updated'
    ];

    ngOnInit() {
        this.fileService.getTenants().subscribe({
            next: (tenants: any[]) => {
                const mapped = tenants.map(t => ({ label: t.name || t.code, value: t.tenantId ?? t.id }));
                this.tenantOptions = [{ label: 'All Tenants', value: null }, ...mapped];
            },
            error: () => { }
        });
        this.loadLogs();
    }

    loadLogs() {
        this.loading = true;
        this.notAvailable = false;
        this.fileService.getAuditLogs(
            this.page,
            this.pageSize,
            this.selectedTenantId ?? undefined,
            this.actorFilter || undefined,
            this.selectedAction ?? undefined
        ).subscribe({
            next: (response: any) => {
                this.logs = response.events ?? response.data ?? [];
                this.totalCount = response.totalCount ?? 0;
                this.loading = false;
            },
            error: (err) => {
                this.loading = false;
                this.logs = [];
                this.notAvailable = true;
            }
        });
    }

    onLazyLoad(event: TableLazyLoadEvent) {
        this.page = Math.floor((event.first || 0) / (event.rows || this.pageSize)) + 1;
        this.pageSize = event.rows || this.pageSize;
        this.loadLogs();
    }

    applyFilters() {
        this.page = 1;
        this.loadLogs();
    }

    exportCsv() {
        this.exporting = 'csv';
        this.fileService.exportAuditLogsCsv(
            this.selectedTenantId ?? undefined,
            this.actorFilter || undefined,
            this.selectedAction ?? undefined,
            5000 // Export up to 5000 records
        ).subscribe({
            next: (blob) => {
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                this.exporting = null;
            },
            error: (err) => {
                console.error('Export CSV failed:', err);
                alert('Failed to export audit logs as CSV. Please try again.');
                this.exporting = null;
            }
        });
    }

    exportPdf() {
        this.exporting = 'pdf';
        this.fileService.exportAuditLogsPdf(
            this.selectedTenantId ?? undefined,
            this.actorFilter || undefined,
            this.selectedAction ?? undefined,
            5000 // Export up to 5000 records
        ).subscribe({
            next: (blob) => {
                const pdfBlob = new Blob([blob], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(pdfBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.pdf`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                this.exporting = null;
            },
            error: (err) => {
                console.error('Export PDF failed:', err);
                alert('Failed to export audit logs as PDF. Please try again.');
                this.exporting = null;
            }
        });
    }
}
