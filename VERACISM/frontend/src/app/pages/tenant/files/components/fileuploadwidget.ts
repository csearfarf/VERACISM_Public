import { Component, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProgressBarModule } from 'primeng/progressbar';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MessageModule } from 'primeng/message';

const ACCEPTED_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.csv';

@Component({
    selector: 'app-file-upload-widget',
    standalone: true,
    imports: [CommonModule, FormsModule, ProgressBarModule, InputTextModule, ButtonModule, DialogModule, MessageModule],
    template: `
        <div class="h-full flex flex-col">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round flex-1 flex flex-col">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Upload Files</h5>

                <!-- Hidden native file input -->
                <input
                    #fileInput
                    type="file"
                    multiple
                    [accept]="acceptedExtensions"
                    style="display:none"
                    (change)="onNativeFileChange($event)" />

                <!-- New Version banner -->
                @if (parentReportId != null) {
                    <div class="mb-3 flex items-center gap-2 px-3 py-2 border-round bg-blue-50 dark:bg-blue-900 border border-blue-300">
                        <i class="pi pi-history text-blue-500"></i>
                        <span class="text-sm text-blue-700 dark:text-blue-200 font-medium">Uploading new version of: <strong>{{ documentLabel || 'document #' + parentReportId }}</strong></span>
                        <button pButton icon="pi pi-times" class="p-button-text p-button-sm p-button-rounded ml-auto" pTooltip="Cancel new version mode" (click)="clearVersionMode()"></button>
                    </div>
                }

                <!-- Rejected files messages -->
                @for (msg of rejectedFileMessages; track msg) {
                    <p-message severity="error" class="mb-2" [text]="msg" />
                }

                <!-- Clickable / droppable zone -->
                <div
                    class="flex-1 flex flex-col items-center justify-center p-8 border-2 border-dashed border-round transition-colors duration-150"
                    [class.border-primary-400]="isDragging && !uploading"
                    [class.bg-primary-50]="isDragging && !uploading"
                    [class.border-surface-300]="!isDragging || uploading"
                    [class.dark:border-surface-600]="!isDragging || uploading"
                    [class.opacity-50]="uploading"
                    [style.cursor]="uploading ? 'not-allowed' : 'pointer'"
                    [style.pointer-events]="uploading ? 'none' : 'auto'"
                    style="min-height:220px"
                    (click)="fileInput.click()"
                    (dragover)="onDragOver($event)"
                    (dragleave)="onDragLeave($event)"
                    (drop)="onDrop($event)">
                    <i class="pi pi-cloud-upload text-6xl mb-4"
                        [class.text-primary-400]="isDragging && !uploading"
                        [class.text-400]="!isDragging || uploading"></i>
                    <p class="text-xl mb-2 text-900 dark:text-surface-0 select-none">
                        {{ uploading ? 'Upload in progress...' : (isDragging ? 'Drop files here' : 'Drag and drop files here to upload') }}
                    </p>
                    <p class="text-600 dark:text-surface-400 select-none">
                        {{ uploading ? 'Please wait until the current upload completes.' : 'or click to browse (max 5 MB per file)' }}
                    </p>
                    <small class="text-500 dark:text-surface-500 mt-2 select-none">Accepted formats: PDF, Word, Excel, PowerPoint, images (JPG, PNG, GIF, WebP), CSV, plain text</small>
                </div>

                @if (uploading) {
                    <div class="mt-4">
                        <div class="flex justify-between mb-2">
                            <span class="text-900 dark:text-surface-0">{{ uploadStatus }}</span>
                            <span class="text-900 dark:text-surface-0">{{ uploadProgress }}%</span>
                        </div>
                        <p-progressbar [value]="uploadProgress"></p-progressbar>
                    </div>
                }
            </div>
        </div>

        <!-- Student Number Dialog -->
        <p-dialog
            [(visible)]="showStudentDialog"
            [modal]="true"
            [style]="{width: '450px'}"
            header="Enter Student Number">
            <div class="flex flex-col gap-4">
                <div>
                    <label for="studentNumber" class="block text-900 font-medium mb-2">Student Number (Optional)</label>
                    <input
                        pInputText
                        id="studentNumber"
                        [(ngModel)]="studentNumber"
                        placeholder="Enter student number"
                        class="w-full" />
                    <small class="text-600">Leave blank if not associated with a specific student</small>
                </div>
                <div class="text-600">
                    <p class="mb-2"><strong>Selected Files:</strong></p>
                    <ul class="list-disc list-inside">
                        @for (file of selectedFiles; track file.name) {
                            <li class="text-sm">{{ file.name }} ({{ formatFileSize(file.size) }})</li>
                        }
                    </ul>
                </div>
            </div>
            <ng-template pTemplate="footer">
                <button pButton label="Cancel" icon="pi pi-times" class="p-button-text" (click)="showStudentDialog = false"></button>
                <button pButton label="Upload & Scan" icon="pi pi-upload" (click)="confirmUpload()" [disabled]="uploading"></button>
            </ng-template>
        </p-dialog>
    `
})
export class FileUploadWidget {
    private readonly maxSize = 5_242_880;

    private readonly allowedExtensions = new Set([
        '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.webp',
        '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
        '.odt', '.ods', '.odp', '.txt', '.csv'
    ]);

    readonly acceptedExtensions = ACCEPTED_EXTENSIONS;

    @Input() uploading = false;
    @Input() uploadProgress = 0;
    @Input() uploadStatus = 'Uploading files...';
    @Input() parentReportId?: number;
    @Input() documentLabel?: string;
    @Output() onUpload = new EventEmitter<{ files: File[], studentNumber: string, parentReportId?: number, documentLabel?: string }>();
    @Output() onClearVersionMode = new EventEmitter<void>();

    isDragging = false;
    showStudentDialog = false;
    selectedFiles: File[] = [];
    studentNumber = '';
    rejectedFileMessages: string[] = [];

    onNativeFileChange(event: Event) {
        const input = event.target as HTMLInputElement;
        if (input.files?.length) {
            this.openDialog(Array.from(input.files));
            input.value = '';
        }
    }

    onDragOver(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragging = true;
    }

    onDragLeave(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragging = false;
    }

    onDrop(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragging = false;
        const files = event.dataTransfer?.files;
        if (files?.length) {
            this.openDialog(Array.from(files));
        }
    }

    private getFileExtension(filename: string): string {
        const lastDot = filename.lastIndexOf('.');
        return lastDot !== -1 ? filename.substring(lastDot).toLowerCase() : '';
    }

    private isAllowedFileType(filename: string): boolean {
        return this.allowedExtensions.has(this.getFileExtension(filename));
    }

    private openDialog(files: File[]) {
        this.rejectedFileMessages = [];

        const sizeValid = files.filter(f => f.size <= this.maxSize);
        const tooLarge = files.filter(f => f.size > this.maxSize);

        const typeValid: File[] = [];
        const typeRejected: File[] = [];

        for (const f of sizeValid) {
            if (this.isAllowedFileType(f.name)) {
                typeValid.push(f);
            } else {
                typeRejected.push(f);
            }
        }

        // Build rejection messages
        for (const f of tooLarge) {
            this.rejectedFileMessages.push(
                `${f.name} could not be uploaded: file exceeds the 5 MB size limit.`
            );
        }
        for (const f of typeRejected) {
            this.rejectedFileMessages.push(
                `${f.name} could not be uploaded: unsupported file type. Allowed types: PDF, Word, Excel, PowerPoint, images, CSV, and plain text.`
            );
        }

        if (!typeValid.length) return;
        this.selectedFiles = typeValid;
        this.studentNumber = '';
        this.showStudentDialog = true;
    }

    confirmUpload() {
        if (!this.selectedFiles.length) return;
        this.showStudentDialog = false;
        this.onUpload.emit({
            files: this.selectedFiles,
            studentNumber: this.studentNumber,
            parentReportId: this.parentReportId,
            documentLabel: this.documentLabel
        });
    }

    clearVersionMode() {
        this.onClearVersionMode.emit();
    }

    formatFileSize(bytes: number): string {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }
}
