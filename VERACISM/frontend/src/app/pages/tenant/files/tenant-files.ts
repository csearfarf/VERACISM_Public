import { Component, OnInit, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UploadConfigWidget } from './components/uploadconfigwidget';
import { FileUploadWidget } from './components/fileuploadwidget';
import { FilesTableWidget } from './components/filestablewidget';
import { IntegrationGuideWidget } from './components/integrationguidewidget';
import { FileViewerModalComponent } from '../../../components/file-viewer-modal/file-viewer-modal.component';
import { FileService } from '../../../services/file.service';
import { HttpEventType } from '@angular/common/http';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { HasPendingUpload } from '../../../guards/pending-upload.guard';
import { TourFabComponent } from '../../../components/tour-fab/tour-fab.component';
import { TenantFilesTourService } from '../../../services/tenant-files-tour.service';

@Component({
    selector: 'app-tenant-files',
    standalone: true,
    imports: [CommonModule, UploadConfigWidget, FileUploadWidget, FilesTableWidget, IntegrationGuideWidget, ToastModule, ConfirmDialogModule, FileViewerModalComponent, TourFabComponent],
    providers: [MessageService, ConfirmationService],
    template: `
        <p-toast></p-toast>
        <p-confirmdialog></p-confirmdialog>
        <app-file-viewer-modal 
            [visible]="showViewerModal" 
            [cid]="selectedFileCid" 
            [filename]="selectedFilename"
            [mimeType]="selectedFileMimeType"
            (onClose)="closeViewer()">
        </app-file-viewer-modal>
        
        <app-tour-fab (clicked)="startTour()" />
        <div class="grid grid-cols-12 gap-8 p-4">
            <div id="files-page-header" class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">File Management</h1>
                <p class="text-lg text-600 mb-5">Upload, scan, and manage your files</p>
            </div>

            <!-- Row 1: Upload (8) + Integration Guide (4) -->
            <div class="col-span-12 lg:col-span-8 flex flex-col gap-8 h-full">
                <div id="files-upload-config"><app-upload-config-widget /></div>
                <app-file-upload-widget
                    id="files-upload-widget"
                    class="flex-1 min-h-0 flex flex-col"
                    [uploading]="uploading"
                    [uploadProgress]="uploadProgress"
                    [uploadStatus]="uploadStatus"
                    [parentReportId]="versionModeParentId"
                    [documentLabel]="versionModeLabel"
                    (onUpload)="handleFileUpload($event)"
                    (onClearVersionMode)="clearVersionMode()" />
            </div>
            <div class="col-span-12 lg:col-span-4">
                <div id="files-integration-guide"><app-integration-guide-widget /></div>
            </div>

            <!-- Row 2: Files table full width -->
            <div id="files-table" class="col-span-12">
                <app-files-table-widget
                    [files]="files"
                    [currentUserTenantId]="currentUserTenantId"
                    (onViewFile)="viewFile($event)"
                    (onDownloadFile)="downloadFile($event)"
                    (onDeleteFile)="deleteFile($event)"
                    (onUploadNewVersion)="startVersionMode($event)" />
            </div>
        </div>
    `
})
export class TenantFiles implements OnInit, HasPendingUpload {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);
    private tourService = inject(TenantFilesTourService);

    startTour(): void { this.tourService.startTour(); }

    files: any[] = [];
    uploading: boolean = false;

    /** Satisfies the HasPendingUpload interface for the pendingUploadGuard. */
    get uploadInProgress(): boolean {
        return this.uploading;
    }

    @HostListener('window:beforeunload', ['$event'])
    onBeforeUnload(event: BeforeUnloadEvent): void {
        if (this.uploading) {
            event.preventDefault();
            event.returnValue = '';
        }
    }
    uploadProgress: number = 0;
    uploadStatus: string = 'Uploading files...';

    // File viewer modal
    showViewerModal: boolean = false;
    selectedFileCid: string = '';
    selectedFilename: string = '';
    selectedFileMimeType: string = '';

    // Version mode
    versionModeParentId?: number;
    versionModeLabel?: string;

    // Current user context (for ownership guard)
    currentUserTenantId: number = 0;

    ngOnInit() {
        this.loadFiles();
        this.fileService.getMe().subscribe({
            next: (user) => { this.currentUserTenantId = user.tenantId ?? 0; },
            error: () => {} // non-critical; button guard defaults to permissive when 0
        });
    }

    loadFiles() {
        this.fileService.getMyReports().subscribe({
            next: (response) => {
                // Map report data to table format
                this.files = response.reports.map(report => ({
                    reportId: report.reportId,
                    tenantId: report.tenantId,
                    filename: report.filename,
                    mimeType: report.mimeType,
                    sha256: report.sha256,
                    cid: report.cid,
                    threatLevel: report.threatLevel,
                    status: report.statusText,
                    studentNumber: report.studentNumber,
                    studentName: report.studentName,
                    createdAt: report.createdAt,
                    createdByEmail: report.createdByEmail,
                    createdByName: report.createdByName,
                    scanResults: report.scanResults,
                    parentReportId: report.parentReportId,
                    versionNumber: report.versionNumber ?? 1,
                    documentLabel: report.documentLabel,
                    totalVersions: report.totalVersions ?? 1,
                    isLatestVersion: report.isLatestVersion ?? true
                }));
            },
            error: (error) => {
                console.error('Error loading files:', error);
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: 'Failed to load files'
                });
            }
        });
    }

    handleFileUpload(event: { files: File[], studentNumber: string, parentReportId?: number, documentLabel?: string }) {
        this.uploading = true;
        this.uploadProgress = 0;
        this.uploadStatus = 'Preparing upload...';

        const request = {
            files: event.files,
            studentNumber: event.studentNumber || undefined,
            parentReportId: event.parentReportId,
            documentLabel: event.documentLabel
        };

        this.fileService.uploadFiles(request).subscribe({
            next: (event) => {
                if (event.type === HttpEventType.UploadProgress) {
                    // Calculate progress
                    if (event.total) {
                        this.uploadProgress = Math.round((100 * event.loaded) / event.total);
                        this.uploadStatus = `Uploading... ${this.uploadProgress}%`;
                    }
                } else if (event.type === HttpEventType.Response) {
                    // Upload complete
                    this.uploadProgress = 100;
                    this.uploadStatus = 'Processing complete!';

                    const result = event.body;
                    if (result && result.results) {
                        let successCount = 0;
                        let rejectedCount = 0;
                        const rejectedReasons = new Set<string>();

                        const reasonLabel = (reason: string): string => {
                            switch (reason) {
                                case 'unsupported_file_type': return 'unsupported file type';
                                case 'file_too_large':        return 'file too large';
                                case 'virus_detected':        return 'virus detected';
                                default: return reason || 'unknown error';
                            }
                        };

                        // Show toast for each scanned file
                        result.results.forEach(fileResult => {
                            // Check for server-side per-file rejection
                            if (fileResult.ok === false) {
                                rejectedCount++;
                                rejectedReasons.add(fileResult.reason || 'unknown error');
                                const detail = fileResult.reason === 'unsupported_file_type'
                                    ? `${fileResult.file} could not be uploaded: unsupported file type. Allowed types: PDF, Word, Excel, PowerPoint, images, CSV, and plain text.`
                                    : `${fileResult.file} could not be uploaded: ${reasonLabel(fileResult.reason ?? '')}.`;
                                this.messageService.add({
                                    severity: 'error',
                                    summary: 'File Rejected',
                                    detail,
                                    life: 6000
                                });
                                return;
                            }

                            successCount++;

                            // A file is unsafe if any engine flagged it, regardless of threatLevel label
                            const isUnsafe =
                                fileResult.clamav?.infected === true ||
                                fileResult.yara?.isMatch === true ||
                                (fileResult.yara?.matches?.length ?? 0) > 0 ||
                                fileResult.pdfAnalysis?.isSuspicious === true;

                            // Override SAFE label when engines say otherwise
                            const effectiveThreat = isUnsafe && fileResult.threatLevel === 'SAFE'
                                ? 'UNSAFE'
                                : fileResult.threatLevel;

                            const severity = isUnsafe ? 'error' :
                                effectiveThreat === 'SAFE' || effectiveThreat === 'LOW' ? 'success' :
                                    effectiveThreat === 'MEDIUM' ? 'warn' : 'error';

                            this.messageService.add({
                                severity,
                                summary: `${fileResult.file} - ${effectiveThreat}`,
                                detail: fileResult.lighthouse?.uploaded ?
                                    `Scan complete. Stored in Lighthouse: ${fileResult.lighthouse.cid}` :
                                    `Scan complete. File not stored due to threat level.`,
                                life: 5000
                            });
                        });

                        // Show summary when there is a mix of successes and rejections
                        if (rejectedCount > 0) {
                            const reasonSummary = rejectedReasons.size > 0
                                ? [...rejectedReasons].map(r => reasonLabel(r)).join(', ')
                                : 'unknown error';

                            if (successCount > 0) {
                                this.messageService.add({
                                    severity: 'warn',
                                    summary: 'Upload Summary',
                                    detail: `${successCount} file(s) uploaded successfully. ${rejectedCount} file(s) rejected (${reasonSummary}).`,
                                    life: 6000
                                });
                            } else {
                                this.messageService.add({
                                    severity: 'error',
                                    summary: 'All Files Rejected',
                                    detail: `${rejectedCount} file(s) were rejected (${reasonSummary}). No files were uploaded.`,
                                    life: 6000
                                });
                            }
                        }
                    }

                    // Reload file list and clear version mode
                    setTimeout(() => {
                        this.uploading = false;
                        this.uploadProgress = 0;
                        this.clearVersionMode();
                        this.loadFiles();
                    }, 1000);
                }
            },
            error: (error) => {
                console.error('Upload error:', error);
                this.uploading = false;
                this.uploadProgress = 0;

                this.messageService.add({
                    severity: 'error',
                    summary: 'Upload Failed',
                    detail: error.error?.details || error.message || 'Failed to upload files',
                    life: 5000
                });
            }
        });
    }

    startVersionMode(file: any) {
        this.versionModeParentId = file.reportId;
        this.versionModeLabel = file.documentLabel || file.filename;
        this.messageService.add({
            severity: 'info',
            summary: 'New Version Mode',
            detail: `Select a file to upload as a new version of "${this.versionModeLabel}"`,
            life: 4000
        });
    }

    clearVersionMode() {
        this.versionModeParentId = undefined;
        this.versionModeLabel = undefined;
    }

    viewFile(file: any) {
        console.log('View file:', file);
        if (!file.cid) {
            this.messageService.add({
                severity: 'warn',
                summary: 'No CID',
                detail: 'This file has not been stored in Lighthouse yet',
                life: 3000
            });
            return;
        }

        this.selectedFileCid = file.cid;
        this.selectedFilename = file.filename;
        this.selectedFileMimeType = file.mimeType || '';
        this.showViewerModal = true;
    }

    closeViewer() {
        this.showViewerModal = false;
        this.selectedFileCid = '';
        this.selectedFilename = '';
        this.selectedFileMimeType = '';
    }

    async downloadFile(file: any) {
        if (!file.cid) {
            this.messageService.add({
                severity: 'warn',
                summary: 'No CID',
                detail: 'This file has not been stored in Lighthouse yet',
                life: 3000
            });
            return;
        }

        try {
            // This will be handled through FileService which has auth token
            this.fileService.downloadEncryptedFile(file.cid, file.filename).subscribe({
                next: (blob) => {
                    const downloadUrl = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = downloadUrl;
                    a.download = file.filename;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(downloadUrl);

                    this.messageService.add({
                        severity: 'success',
                        summary: 'Download Started',
                        detail: `Downloading ${file.filename}`,
                        life: 3000
                    });
                },
                error: (error: any) => {
                    console.error('Download error:', error);
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Download Failed',
                        detail: error.error?.details || error.message || 'Failed to download file',
                        life: 5000
                    });
                }
            });
        } catch (error: any) {
            console.error('Download error:', error);
            this.messageService.add({
                severity: 'error',
                summary: 'Download Failed',
                detail: error.message || 'Failed to download file',
                life: 5000
            });
        }
    }

    deleteFile(file: any) {
        const totalVersions = file.totalVersions ?? 1;
        const label = file.documentLabel || file.filename;

        if (totalVersions > 1) {
            this.confirmationService.confirm({
                header: 'Delete All Versions',
                message: `This document has ${totalVersions} versions. Deleting "${label}" will mark all ${totalVersions} versions as deleted. This action cannot be undone. Are you sure?`,
                icon: 'pi pi-exclamation-triangle',
                acceptButtonStyleClass: 'p-button-danger',
                acceptLabel: 'Delete All Versions',
                rejectLabel: 'Cancel',
                accept: () => this.performDelete(file)
            });
        } else {
            this.confirmationService.confirm({
                header: 'Delete File',
                message: `Are you sure you want to delete "${file.filename}"? This action cannot be undone.`,
                icon: 'pi pi-exclamation-triangle',
                acceptButtonStyleClass: 'p-button-danger',
                acceptLabel: 'Delete',
                rejectLabel: 'Cancel',
                accept: () => this.performDelete(file)
            });
        }
    }

    private performDelete(file: any) {
        this.fileService.deleteReport(file.reportId).subscribe({
            next: () => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Deleted',
                    detail: `"${file.filename}" has been deleted`,
                    life: 4000
                });
                this.loadFiles();
            },
            error: (error: any) => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Delete Failed',
                    detail: error.error?.error || 'Failed to delete the file',
                    life: 5000
                });
            }
        });
    }
}
