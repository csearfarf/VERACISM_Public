import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { InputTextModule } from 'primeng/inputtext';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { FileService, ReportResponse } from '../../../services/file.service';
import { TourFabComponent } from '../../../components/tour-fab/tour-fab.component';
import { AdminReportsTourService } from '../../../services/admin-reports-tour.service';

@Component({
    selector: 'app-admin-reports',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        TagModule,
        TooltipModule,
        SelectModule,
        MultiSelectModule,
        InputTextModule,
        ProgressSpinnerModule,
        MessageModule,
        ToastModule,
        TourFabComponent
    ],
    providers: [MessageService],
    template: `
        <p-toast />
        <app-tour-fab (clicked)="startTour()" />

        <div class="p-4">
            <!-- Header -->
            <div id="reports-header" class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Reports</h1>
                <p class="text-lg text-600 mb-0">View and manage all document scan reports</p>
            </div>

            <!-- Filter Bar -->
            <div id="reports-filters" class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round mb-4">
                <div class="flex flex-wrap items-end gap-4">
                    <!-- Tenant Dropdown -->
                    <div class="flex flex-col gap-2">
                        <label for="tenant-select" class="font-semibold text-sm text-700">Tenant</label>
                        <p-select
                            id="tenant-select"
                            [options]="tenantOptions"
                            [(ngModel)]="selectedTenantId"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="Select a tenant"
                            [style]="{ minWidth: '14rem' }"
                            (onChange)="onTenantChange()">
                        </p-select>
                    </div>

                    <!-- Threat Level Multi-Select -->
                    <div class="flex flex-col gap-2">
                        <label for="threat-select" class="font-semibold text-sm text-700">Threat Level</label>
                        <p-multiselect
                            id="threat-select"
                            [options]="threatLevelOptions"
                            [(ngModel)]="selectedThreatLevels"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="All levels"
                            [style]="{ minWidth: '14rem' }">
                        </p-multiselect>
                    </div>

                    <!-- Status Multi-Select -->
                    <div class="flex flex-col gap-2">
                        <label for="status-select" class="font-semibold text-sm text-700">Status</label>
                        <p-multiselect
                            id="status-select"
                            [options]="statusOptions"
                            [(ngModel)]="selectedStatuses"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="All statuses"
                            [style]="{ minWidth: '14rem' }">
                        </p-multiselect>
                    </div>

                    <!-- Filename Search -->
                    <div class="flex flex-col gap-2">
                        <label for="search-input" class="font-semibold text-sm text-700">Filename</label>
                        <input
                            id="search-input"
                            type="text"
                            pInputText
                            [(ngModel)]="searchFilename"
                            placeholder="Search by filename..."
                            [style]="{ minWidth: '14rem' }" />
                    </div>

                    <!-- Apply Button -->
                    <div class="flex items-end">
                        <p-button
                            label="Apply"
                            icon="pi pi-search"
                            (onClick)="applyFilters()"
                            [disabled]="loading">
                        </p-button>
                    </div>
                </div>
            </div>

            <!-- Loading Spinner -->
            @if (loading) {
                <div class="flex items-center justify-center p-8">
                    <p-progressSpinner
                        [style]="{ width: '50px', height: '50px' }"
                        strokeWidth="4">
                    </p-progressSpinner>
                    <span class="ml-3 text-lg text-600">Loading reports...</span>
                </div>
            }

            <!-- Error Message -->
            @if (errorMessage && !loading) {
                <p-message severity="error" [text]="errorMessage" class="mb-4 w-full" />
            }

            <!-- No Tenant Selected -->
            @if (!selectedTenantId && !loading && !errorMessage) {
                <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-8 border-round text-center">
                    <i class="pi pi-building text-6xl text-400 mb-4"></i>
                    <p class="text-xl font-semibold text-900 dark:text-surface-0 mb-2">Select a Tenant</p>
                    <p class="text-600">Choose a tenant from the dropdown above to view their reports.</p>
                </div>
            }

            <!-- Reports Table -->
            @if (!loading && !errorMessage && selectedTenantId) {
                <div id="reports-table" class="bg-surface-0 dark:bg-surface-800 shadow-2 border-round">
                    <p-table
                        [value]="filteredReports"
                        [paginator]="true"
                        [rows]="15"
                        [rowsPerPageOptions]="[10, 15, 25, 50]"
                        responsiveLayout="scroll"
                        [globalFilterFields]="['filename']"
                        [showCurrentPageReport]="true"
                        currentPageReportTemplate="Showing {first} to {last} of {totalRecords} reports">
                        <ng-template pTemplate="header">
                            <tr>
                                <th pSortableColumn="filename">Filename <p-sortIcon field="filename" /></th>
                                <th>Tenant</th>
                                <th pSortableColumn="createdByName">Uploaded By <p-sortIcon field="createdByName" /></th>
                                <th pSortableColumn="threatLevel">Threat Level <p-sortIcon field="threatLevel" /></th>
                                <th pSortableColumn="status">Status <p-sortIcon field="status" /></th>
                                <th>CID</th>
                                <th pSortableColumn="createdAt">Date <p-sortIcon field="createdAt" /></th>
                                <th>Actions</th>
                            </tr>
                        </ng-template>
                        <ng-template pTemplate="body" let-report>
                            <tr>
                                <td>
                                    <div class="flex items-center gap-2">
                                        <i [class]="'pi ' + getFileIcon(report.filename)"></i>
                                        <span class="font-medium text-900 dark:text-surface-0">{{ report.filename }}</span>
                                    </div>
                                </td>
                                <td>
                                    <span class="text-700">{{ getTenantName(report.tenantId) }}</span>
                                </td>
                                <td>
                                    <span class="text-700">{{ report.createdByName || report.createdByEmail || '---' }}</span>
                                </td>
                                <td>
                                    <p-tag
                                        [value]="report.threatLevel || 'Pending'"
                                        [severity]="getThreatSeverity(report.threatLevel)">
                                    </p-tag>
                                </td>
                                <td>
                                    <p-tag
                                        [value]="getStatusLabel(report.status)"
                                        [severity]="getStatusSeverity(report.status)">
                                    </p-tag>
                                </td>
                                <td>
                                    @if (report.cid) {
                                        <code class="text-xs text-600 dark:text-surface-400" [pTooltip]="report.cid">{{ report.cid.substring(0, 12) }}...</code>
                                    } @else {
                                        <span class="text-400">---</span>
                                    }
                                </td>
                                <td>
                                    <span class="text-700">{{ report.createdAt | date:'medium' }}</span>
                                </td>
                                <td>
                                    <p-button
                                        icon="pi pi-eye"
                                        [rounded]="true"
                                        [text]="true"
                                        pTooltip="View Report"
                                        (onClick)="viewReport(report)">
                                    </p-button>
                                </td>
                            </tr>
                        </ng-template>
                        <ng-template pTemplate="emptymessage">
                            <tr>
                                <td colspan="8">
                                    <div class="flex flex-col items-center justify-center p-8 text-center">
                                        <i class="pi pi-inbox text-6xl text-400 mb-4"></i>
                                        <p class="text-xl font-semibold text-900 dark:text-surface-0 mb-2">No reports found</p>
                                        <p class="text-600 dark:text-surface-400">No reports match the current filters.</p>
                                    </div>
                                </td>
                            </tr>
                        </ng-template>
                    </p-table>
                </div>
            }
        </div>
    `
})
export class AdminReports implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private router = inject(Router);
    private tourService = inject(AdminReportsTourService);

    startTour(): void { this.tourService.startTour(); }

    // State
    loading = false;
    errorMessage = '';

    // Filter state
    tenantOptions: { label: string; value: number }[] = [];
    selectedTenantId: number | null = null;
    threatLevelOptions = [
        { label: 'SAFE', value: 'SAFE' },
        { label: 'LOW', value: 'LOW' },
        { label: 'MEDIUM', value: 'MEDIUM' },
        { label: 'HIGH', value: 'HIGH' },
        { label: 'CRITICAL', value: 'CRITICAL' }
    ];
    selectedThreatLevels: string[] = [];
    statusOptions = [
        { label: 'Processing', value: 1 },
        { label: 'Completed', value: 2 },
        { label: 'Failed', value: 3 },
        { label: 'Deleted', value: 4 }
    ];
    selectedStatuses: number[] = [];
    searchFilename = '';

    // Data
    allReports: any[] = [];
    filteredReports: any[] = [];
    private tenantsMap: Record<number, string> = {};

    ngOnInit() {
        this.loadTenants();
    }

    loadTenants() {
        this.loading = true;
        this.fileService.getTenants().subscribe({
            next: (tenants) => {
                this.tenantOptions = tenants.map((t: any) => ({
                    label: t.name || t.code || `Tenant ${t.tenantId}`,
                    value: t.tenantId ?? t.id
                }));
                // Build lookup map
                this.tenantOptions.forEach(opt => {
                    this.tenantsMap[opt.value] = opt.label;
                });
                // Auto-select first tenant
                if (this.tenantOptions.length > 0) {
                    this.selectedTenantId = this.tenantOptions[0].value;
                    this.loadReports();
                } else {
                    this.loading = false;
                }
            },
            error: (err) => {
                console.error('Error loading tenants:', err);
                this.loading = false;
                this.errorMessage = 'Failed to load tenants. Please try again.';
            }
        });
    }

    onTenantChange() {
        if (this.selectedTenantId) {
            this.loadReports();
        }
    }

    loadReports() {
        if (!this.selectedTenantId) return;

        this.loading = true;
        this.errorMessage = '';

        this.fileService.getReportsByTenant(this.selectedTenantId, 1, 500).subscribe({
            next: (response: ReportResponse) => {
                this.allReports = response.reports || [];
                this.applyFilters();
                this.loading = false;
            },
            error: (err) => {
                console.error('Error loading reports:', err);
                this.loading = false;
                this.errorMessage = 'Failed to load reports. Please try again.';
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: 'Failed to load reports',
                    life: 5000
                });
            }
        });
    }

    applyFilters() {
        let reports = [...this.allReports];

        if (this.selectedThreatLevels.length > 0) {
            reports = reports.filter(r => this.selectedThreatLevels.includes(r.threatLevel));
        }

        if (this.selectedStatuses.length > 0) {
            reports = reports.filter(r => this.selectedStatuses.includes(r.status));
        }

        if (this.searchFilename.trim()) {
            const term = this.searchFilename.trim().toLowerCase();
            reports = reports.filter(r => r.filename?.toLowerCase().includes(term));
        }

        this.filteredReports = reports;
    }

    viewReport(report: any) {
        this.router.navigate(['/admin/reports', report.reportId]);
    }

    getTenantName(tenantId: number): string {
        return this.tenantsMap[tenantId] || `Tenant ${tenantId}`;
    }

    getThreatSeverity(threatLevel: string): 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
        switch (threatLevel) {
            case 'SAFE': return 'success';
            case 'LOW': return 'info';
            case 'MEDIUM': return 'warning';
            case 'HIGH':
            case 'CRITICAL': return 'danger';
            default: return 'secondary';
        }
    }

    getStatusLabel(status: number): string {
        switch (status) {
            case 1: return 'Processing';
            case 2: return 'Completed';
            case 3: return 'Failed';
            case 4: return 'Deleted';
            default: return 'Unknown';
        }
    }

    getStatusSeverity(status: number): 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
        switch (status) {
            case 1: return 'warn';
            case 2: return 'success';
            case 3: return 'danger';
            case 4: return 'contrast';
            default: return 'secondary';
        }
    }

    getFileIcon(filename: string): string {
        const ext = filename?.split('.').pop()?.toLowerCase();
        switch (ext) {
            case 'pdf': return 'pi-file-pdf';
            case 'doc':
            case 'docx': return 'pi-file-word';
            case 'xls':
            case 'xlsx': return 'pi-file-excel';
            case 'jpg':
            case 'jpeg':
            case 'png':
            case 'gif': return 'pi-image';
            default: return 'pi-file';
        }
    }
}
