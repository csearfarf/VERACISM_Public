import { Component, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProgressBarModule } from 'primeng/progressbar';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';

@Component({
    selector: 'app-file-upload-widget',
    standalone: true,
    imports: [CommonModule, FormsModule, ProgressBarModule, InputTextModule, ButtonModule, DialogModule],
    template: `
        <div class="h-full flex flex-col">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round flex-1 flex flex-col">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Upload Files</h5>

                <!-- Hidden native file input -->
                <input
                    #fileInput
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,image/*"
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

                <!-- Clickable / droppable zone -->
                <div
                    class="flex-1 flex flex-col items-center justify-center p-8 border-2 border-dashed border-round transition-colors duration-150"
                    [class.border-primary-400]="isDragging"
                    [class.bg-primary-50]="isDragging"
                    [class.border-surface-300]="!isDragging"
                    [class.dark:border-surface-600]="!isDragging"
                    style="min-height:220px; cursor:pointer"
                    (click)="fileInput.click()"
                    (dragover)="onDragOver($event)"
                    (dragleave)="onDragLeave($event)"
                    (drop)="onDrop($event)">
                    <i class="pi pi-cloud-upload text-6xl mb-4"
                        [class.text-primary-400]="isDragging"
                        [class.text-400]="!isDragging"></i>
                    <p class="text-xl mb-2 text-900 dark:text-surface-0 select-none">
                        {{ isDragging ? 'Drop files here' : 'Drag and drop files here to upload' }}
                    </p>
                    <p class="text-600 dark:text-surface-400 select-none">or click to browse (max 5 MB per file)</p>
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

    private openDialog(files: File[]) {
        const valid = files.filter(f => f.size <= this.maxSize);
        if (!valid.length) return;
        this.selectedFiles = valid;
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
