import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';

@Component({
    selector: 'app-files-table-widget',
    standalone: true,
    imports: [CommonModule, FormsModule, TableModule, ButtonModule, TagModule, TooltipModule,
        InputTextModule, SelectModule, IconFieldModule, InputIconModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
            <!-- Header + filters -->
            <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h5 class="text-xl font-semibold text-900 dark:text-surface-0 m-0">Your Files
                    <span class="text-sm font-normal text-600 ml-2">({{ filteredFiles.length }} of {{ files.length }})</span>
                </h5>
                <div class="flex flex-wrap items-center gap-2">
                    <!-- Text search -->
                    <p-iconfield>
                        <p-inputicon styleClass="pi pi-search" />
                        <input pInputText type="text" [(ngModel)]="searchValue"
                            placeholder="Search filename, uploader..."
                            style="width: 220px" />
                    </p-iconfield>
                    <!-- Threat level filter -->
                    <p-select
                        [(ngModel)]="selectedThreatLevel"
                        [options]="threatLevelOptions"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="All Threats"
                        [showClear]="true"
                        style="width: 150px"
                        appendTo="body" />
                    <!-- Status filter -->
                    <p-select
                        [(ngModel)]="selectedStatus"
                        [options]="statusOptions"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="All Statuses"
                        [showClear]="true"
                        style="width: 150px"
                        appendTo="body" />
                    <!-- Reset filters -->
                    @if (searchValue || selectedThreatLevel || selectedStatus) {
                        <button pButton icon="pi pi-times" severity="secondary" [text]="true"
                            pTooltip="Clear filters" (click)="clearFilters()"></button>
                    }
                </div>
            </div>

            <p-table
                [value]="filteredFiles"
                [paginator]="true"
                [rows]="10"
                [rowsPerPageOptions]="[10, 25, 50]"
                [showCurrentPageReport]="true"
                currentPageReportTemplate="Showing {first} to {last} of {totalRecords} files"
                responsiveLayout="scroll">
                <ng-template pTemplate="header">
                    <tr>
                        <th style="min-width:220px">Filename</th>
                        <th style="min-width:140px">SHA-256</th>
                        <th style="min-width:120px">CID</th>
                        <th style="min-width:110px">Scan Result</th>
                        <th style="min-width:170px">Created By</th>
                        <th style="min-width:110px">Status</th>
                        <th style="min-width:90px"></th>
                    </tr>
                </ng-template>
                <ng-template pTemplate="body" let-file>
                    <tr>
                        <td style="max-width:220px">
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
                                <code class="text-xs text-600 dark:text-surface-400" [title]="file.cid">{{ file.cid.substring(0, 12) }}...</code>
                            } @else {
                                <span class="text-xs text-400">Pending</span>
                            }
                        </td>
                        <td>
                            <p-tag [value]="getThreatLabel(file.threatLevel)" [severity]="getThreatSeverity(file.threatLevel)" />
                        </td>
                        <td>
                            <div class="flex flex-col gap-0">
                                @if (file.createdByName) {
                                    <span class="font-medium text-sm text-900 dark:text-surface-0">{{ file.createdByName }}</span>
                                }
                                @if (file.createdByEmail) {
                                    <span class="text-xs text-600 dark:text-surface-400">{{ file.createdByEmail }}</span>
                                }
                                @if (!file.createdByName && !file.createdByEmail) {
                                    <span class="text-xs text-400">System</span>
                                }
                            </div>
                        </td>
                        <td>
                            <p-tag [value]="file.status || 'Pending'" [severity]="getStatusSeverity(file.status)" />
                        </td>
                        <td style="white-space:nowrap">
                            <div class="flex items-center gap-1">
                                <button pButton icon="pi pi-eye" class="p-button-text p-button-sm p-button-rounded"
                                    pTooltip="View File" [disabled]="!file.cid" (click)="onViewFile.emit(file)"></button>
                                <button pButton icon="pi pi-trash" class="p-button-text p-button-sm p-button-rounded p-button-danger"
                                    pTooltip="Delete" (click)="onDeleteFile.emit(file)"></button>
                            </div>
                        </td>
                    </tr>
                </ng-template>
                <ng-template pTemplate="emptymessage">
                    <tr>
                        <td colspan="7">
                            <div class="flex flex-col items-center justify-center p-8 text-center">
                                <i class="pi pi-inbox text-6xl text-400 mb-4"></i>
                                <p class="text-xl font-semibold text-900 dark:text-surface-0 mb-2">No files found</p>
                                <p class="text-600 dark:text-surface-400">
                                    {{ files.length === 0 ? 'Upload your first file to get started' : 'No files match your current filters' }}
                                </p>
                            </div>
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>
    `
})
export class FilesTableWidget {
    @Input() files: any[] = [];
    @Output() onViewFile = new EventEmitter<any>();
    @Output() onDownloadFile = new EventEmitter<any>();
    @Output() onDeleteFile = new EventEmitter<any>();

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
