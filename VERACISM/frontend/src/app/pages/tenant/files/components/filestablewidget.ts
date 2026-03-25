import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { TooltipModule } from 'primeng/tooltip';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';

@Component({
    selector: 'app-files-table-widget',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, TableModule, ButtonModule, TagModule, BadgeModule, TooltipModule,
        InputTextModule, SelectModule, IconFieldModule, InputIconModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h5 class="text-xl font-semibold text-900 dark:text-surface-0 m-0">Your Files</h5>
                    <div class="flex flex-wrap items-center gap-2">
                        <p-iconfield>
                            <p-inputicon styleClass="pi pi-search" />
                            <input pInputText [(ngModel)]="searchValue" placeholder="Search filename, uploader, CID..." class="w-64" />
                        </p-iconfield>
                        <p-select
                            [options]="threatLevelOptions"
                            [(ngModel)]="selectedThreatLevel"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="Threat Level"
                            [showClear]="true"
                            class="w-36">
                        </p-select>
                        <p-select
                            [options]="statusOptions"
                            [(ngModel)]="selectedStatus"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="Status"
                            [showClear]="true"
                            class="w-32">
                        </p-select>
                        @if (searchValue || selectedThreatLevel || selectedStatus) {
                            <button pButton icon="pi pi-times" label="Clear" class="p-button-outlined p-button-secondary p-button-sm" (click)="clearFilters()"></button>
                        }
                    </div>
                </div>
                <p-table
                    [value]="filteredFiles"
                    [paginator]="true"
                    [rows]="10"
                    responsiveLayout="scroll">
                    <ng-template pTemplate="header">
                        <tr>
                            <th>Filename</th>
                            <th>SHA-256</th>
                            <th>CID</th>
                            <th>Scan Result</th>
                            <th>Status</th>
                            <th>Uploaded By</th>
                            <th>Version</th>
                            <th>Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template pTemplate="body" let-file>
                        <tr>
                            <td style="max-width: 220px;">
                                <div class="flex items-center gap-2">
                                    <i [class]="'pi ' + getFileIcon(file.filename)" class="shrink-0"></i>
                                    <span class="font-medium text-900 dark:text-surface-0 overflow-hidden text-ellipsis whitespace-nowrap block" [title]="file.filename">{{ file.filename }}</span>
                                </div>
                            </td>
                            <td>
                                <code class="text-xs text-600 dark:text-surface-400">{{ file.sha256?.substring(0, 16) || 'N/A' }}...</code>
                            </td>
                            <td>
                                @if (file.cid) {
                                    <code class="text-xs text-600 dark:text-surface-400">{{ file.cid.substring(0, 12) }}...</code>
                                } @else {
                                    <span class="text-xs text-400">Pending</span>
                                }
                            </td>
                            <td>
                                <p-tag 
                                    [value]="getThreatLabel(file.threatLevel)" 
                                    [severity]="getThreatSeverity(file.threatLevel)">
                                </p-tag>
                            </td>
                            <td>
                                <p-tag 
                                    [value]="file.status || 'Pending'" 
                                    [severity]="getStatusSeverity(file.status)">
                                </p-tag>
                            </td>
                            <td>
                                <div class="flex flex-col">
                                    <span class="text-sm text-900 dark:text-surface-0">{{ file.createdByName || '---' }}</span>
                                    @if (file.createdByEmail) {
                                        <span class="text-xs text-500">{{ file.createdByEmail }}</span>
                                    }
                                </div>
                            </td>
                            <td>
                                @if ((file.totalVersions || 1) > 1) {
                                    <p-badge [value]="'v' + (file.versionNumber || 1)" severity="info"></p-badge>
                                } @else {
                                    <span class="text-xs text-400">v1</span>
                                }
                            </td>
                            <td style="white-space: nowrap;">
                                <div class="flex items-center gap-2">
                                    <button pButton icon="pi pi-eye" pTooltip="View File"
                                        [disabled]="!file.cid"
                                        (click)="onViewFile.emit(file)"
                                        style="width:2.2rem;height:2.2rem;border-radius:50%;background:#f8fafc;border:1.5px solid #e2e8f0;color:#64748b;box-shadow:none;padding:0;display:inline-flex;align-items:center;justify-content:center;">
                                    </button>
                                    @if (file.cid) {
                                        <button pButton icon="pi pi-history" pTooltip="Version History"
                                            (click)="viewHistory(file)"
                                            style="width:2.2rem;height:2.2rem;border-radius:50%;background:#f0f9ff;border:1.5px solid #bae6fd;color:#0284c7;box-shadow:none;padding:0;display:inline-flex;align-items:center;justify-content:center;">
                                        </button>
                                    }
                                    <button pButton icon="pi pi-upload" pTooltip="Upload New Version"
                                        [disabled]="currentUserTenantId !== 0 && file.tenantId !== currentUserTenantId"
                                        (click)="onUploadNewVersion.emit(file)"
                                        style="width:2.2rem;height:2.2rem;border-radius:50%;background:#f8fafc;border:1.5px solid #e2e8f0;color:#64748b;box-shadow:none;padding:0;display:inline-flex;align-items:center;justify-content:center;">
                                    </button>
                                    <button pButton icon="pi pi-trash" pTooltip="Delete"
                                        (click)="onDeleteFile.emit(file)"
                                        style="width:2.2rem;height:2.2rem;border-radius:50%;background:#fff5f5;border:1.5px solid #fecaca;color:#ef4444;box-shadow:none;padding:0;display:inline-flex;align-items:center;justify-content:center;">
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </ng-template>
                    <ng-template pTemplate="emptymessage">
                        <tr>
                            <td colspan="8">
                                <div class="flex flex-col items-center justify-center p-8 text-center">
                                    <i class="pi pi-inbox text-6xl text-400 mb-4"></i>
                                    <p class="text-xl font-semibold text-900 dark:text-surface-0 mb-2">No files found</p>
                                    <p class="text-600 dark:text-surface-400">Upload your first file to get started</p>
                                </div>
                            </td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>
        </div>
    `
})
export class FilesTableWidget {
    private router = inject(Router);

    @Input() files: any[] = [];
    @Input() currentUserTenantId: number = 0;
    @Output() onViewFile = new EventEmitter<any>();
    @Output() onDownloadFile = new EventEmitter<any>();
    @Output() onDeleteFile = new EventEmitter<any>();
    @Output() onUploadNewVersion = new EventEmitter<any>();

    searchValue = '';
    selectedThreatLevel: string | null = null;
    selectedStatus: string | null = null;

    threatLevelOptions = [
        { label: 'Safe', value: 'SAFE' },
        { label: 'Low', value: 'LOW' },
        { label: 'Medium', value: 'MEDIUM' },
        { label: 'High', value: 'HIGH' },
        { label: 'Critical', value: 'CRITICAL' }
    ];

    statusOptions = [
        { label: 'Completed', value: 'Completed' },
        { label: 'Processing', value: 'Processing' },
        { label: 'Failed', value: 'Failed' }
    ];

    get filteredFiles(): any[] {
        let result = this.files;
        if (this.searchValue.trim()) {
            const q = this.searchValue.trim().toLowerCase();
            result = result.filter(f =>
                f.filename?.toLowerCase().includes(q) ||
                f.createdByEmail?.toLowerCase().includes(q) ||
                f.createdByName?.toLowerCase().includes(q) ||
                f.cid?.toLowerCase().includes(q) ||
                f.studentNumber?.toLowerCase().includes(q) ||
                f.studentName?.toLowerCase().includes(q)
            );
        }
        if (this.selectedThreatLevel) {
            result = result.filter(f => f.threatLevel === this.selectedThreatLevel);
        }
        if (this.selectedStatus) {
            result = result.filter(f => f.status === this.selectedStatus);
        }
        return result;
    }

    clearFilters() {
        this.searchValue = '';
        this.selectedThreatLevel = null;
        this.selectedStatus = null;
    }

    viewHistory(file: any) {
        this.router.navigate(['/tenant/files', file.reportId]);
    }

    async copyCid(cid: string) {
        try {
            await navigator.clipboard.writeText(cid);
        } catch {
            // clipboard API not available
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

    getThreatLabel(threatLevel: string): string {
        return threatLevel || 'Pending';
    }

    getThreatSeverity(threatLevel: string): 'success' | 'warning' | 'danger' | 'info' {
        switch (threatLevel) {
            case 'SAFE': return 'success';
            case 'LOW': return 'info';
            case 'MEDIUM': return 'warning';
            case 'HIGH':
            case 'CRITICAL': return 'danger';
            default: return 'info';
        }
    }

    getStatusSeverity(status: string): 'success' | 'warning' | 'danger' | 'info' {
        switch (status) {
            case 'Completed': return 'success';
            case 'Processing': return 'info';
            case 'Failed': return 'danger';
            default: return 'warning';
        }
    }
}
