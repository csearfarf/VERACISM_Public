import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UploadConfigWidget } from './components/uploadconfigwidget';
import { FileUploadWidget } from './components/fileuploadwidget';
import { FilesTableWidget } from './components/filestablewidget';
import { IntegrationGuideWidget } from './components/integrationguidewidget';
import { FileViewerModalComponent } from '../../../components/file-viewer-modal/file-viewer-modal.component';
import { FileService } from '../../../services/file.service';
import { HttpEventType } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';

@Component({
    selector: 'app-tenant-files',
    standalone: true,
    imports: [CommonModule, UploadConfigWidget, FileUploadWidget, FilesTableWidget, IntegrationGuideWidget, ToastModule, FileViewerModalComponent],
    providers: [MessageService],
    template: `
        <p-toast></p-toast>
        <app-file-viewer-modal 
            [visible]="showViewerModal" 
            [cid]="selectedFileCid" 
            [filename]="selectedFilename"
            [mimeType]="selectedFileMimeType"
            (onClose)="closeViewer()">
        </app-file-viewer-modal>
        
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">File Management</h1>
                <p class="text-lg text-600 mb-5">Upload, scan, and manage your files</p>
            </div>

            <!-- Row 1: Upload (8) + Integration Guide (4) -->
            <div class="col-span-12 lg:col-span-8 flex flex-col gap-8 h-full">
                <app-upload-config-widget />
                <app-file-upload-widget
                    class="flex-1 min-h-0 flex flex-col"
                    [uploading]="uploading"
                    [uploadProgress]="uploadProgress"
                    [uploadStatus]="uploadStatus"
                    (onUpload)="handleFileUpload($event)" />
            </div>
            <div class="col-span-12 lg:col-span-4">
                <app-integration-guide-widget />
            </div>

            <!-- Row 2: Files table full width -->
            <div class="col-span-12">
                <app-files-table-widget
                    [files]="files"
                    (onViewFile)="viewFile($event)"
                    (onDownloadFile)="downloadFile($event)"
                    (onDeleteFile)="deleteFile($event)" />
            </div>
        </div>
    `
})
export class TenantFiles implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);

    files: any[] = [];
    uploading: boolean = false;
    uploadProgress: number = 0;
    uploadStatus: string = 'Uploading files...';

    // File viewer modal
    showViewerModal: boolean = false;
    selectedFileCid: string = '';
    selectedFilename: string = '';
    selectedFileMimeType: string = '';

    ngOnInit() {
        this.loadFiles();
    }

    loadFiles() {
        this.fileService.getMyReports().subscribe({
            next: (response) => {
                // Map report data to table format
                this.files = response.reports.map(report => ({
                    reportId: report.reportId,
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
                    scanResults: report.scanResults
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

    handleFileUpload(event: { files: File[], studentNumber: string }) {
        this.uploading = true;
        this.uploadProgress = 0;
        this.uploadStatus = 'Preparing upload...';

        const request = {
            files: event.files,
            studentNumber: event.studentNumber || undefined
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
                        // Show toast for each scanned file
                        result.results.forEach(fileResult => {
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
                                detail: fileResult.lighthouse.uploaded ?
                                    `Scan complete. Stored in Lighthouse: ${fileResult.lighthouse.cid}` :
                                    `Scan complete. File not stored due to threat level.`,
                                life: 5000
                            });
                        });
                    }

                    // Reload file list
                    setTimeout(() => {
                        this.uploading = false;
                        this.uploadProgress = 0;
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
        console.log('Delete file:', file);
        // TODO: Implement delete functionality
        this.messageService.add({
            severity: 'info',
            summary: 'Delete',
            detail: 'Delete functionality coming soon',
            life: 3000
        });
    }
}
