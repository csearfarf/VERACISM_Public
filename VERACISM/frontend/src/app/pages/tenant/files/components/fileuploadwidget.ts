import { Component, Output, EventEmitter, Input, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FileUpload, FileUploadModule } from 'primeng/fileupload';
import { ProgressBarModule } from 'primeng/progressbar';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';

@Component({
    selector: 'app-file-upload-widget',
    standalone: true,
    imports: [CommonModule, FormsModule, FileUploadModule, ProgressBarModule, InputTextModule, ButtonModule, DialogModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Upload Files</h5>
                <p-fileupload 
                    #fileUpload
                    name="files[]" 
                    [multiple]="true"
                    accept=".pdf,.doc,.docx,image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    [maxFileSize]="5242880"
                    [showUploadButton]="false"
                    [showCancelButton]="false"
                    [auto]="false"
                    chooseLabel="Choose Files"
                    invalidFileSizeMessageSummary="{0}: Invalid file size, "
                    invalidFileSizeMessageDetail="maximum upload size is 5 MB."
                    styleClass="w-full"
                    (onSelect)="onFilesSelected($event)">
                    <ng-template #content>
                        <div class="flex flex-col items-center justify-center p-8 border-2 border-dashed border-surface-300 dark:border-surface-600 border-round">
                            <i class="pi pi-cloud-upload text-6xl text-400 mb-4"></i>
                            <p class="text-xl mb-2 text-900 dark:text-surface-0">Drag and drop files here to upload</p>
                            <p class="text-600 dark:text-surface-400">or click to browse (max 5 MB per file)</p>
                        </div>
                    </ng-template>
                </p-fileupload>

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
    @ViewChild('fileUpload') fileUploadComponent!: FileUpload;

    private readonly allowedMime = new Set([
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);

    private readonly allowedExt = new Set(['pdf', 'doc', 'docx']);
    private readonly maxSize = 5242880;

    @Input() uploading: boolean = false;
    @Input() uploadProgress: number = 0;
    @Input() uploadStatus: string = 'Uploading files...';
    @Output() onUpload = new EventEmitter<{ files: File[], studentNumber: string }>();

    showStudentDialog: boolean = false;
    selectedFiles: File[] = [];
    studentNumber: string = '';

    onFilesSelected(event: any) {
        console.log('🔍 PrimeNG onSelect event:', event);
        console.log('🔍 event.currentFiles:', event.currentFiles);
        console.log('🔍 event.files:', event.files);
        console.log('🔍 event.originalEvent:', event.originalEvent);

        // Try multiple ways to get the files
        let files = event.currentFiles || event.files || [];

        // If still no files, try to get from originalEvent
        if (files.length === 0 && event.originalEvent) {
            console.log('🔍 Trying event.originalEvent.target.files');
            const target = event.originalEvent.target || event.originalEvent.srcElement;
            if (target && target.files) {
                files = Array.from(target.files);
                console.log('✅ Found files in originalEvent:', files);
            }
        }

        // Convert to array if needed
        if (files && files.length > 0) {
            this.selectedFiles = Array.isArray(files) ? files : Array.from(files as any);
            console.log('✅ Files selected:', this.selectedFiles);
            console.log('✅ File count:', this.selectedFiles.length);
            this.selectedFiles.forEach((file, i) => {
                console.log(`  File ${i + 1}:`, file.name, file.size, 'bytes', file.type);
            });
        } else {
            this.selectedFiles = [];
            console.error('❌ No files found in event');
            console.error('❌ Event keys:', Object.keys(event));
            return;
        }

        this.studentNumber = '';
        this.showStudentDialog = true;
    }

    confirmUpload() {
        console.log('🚀 confirmUpload called');
        console.log('📁 selectedFiles:', this.selectedFiles);

        // Double-check files from the FileUpload component itself
        if (this.fileUploadComponent && this.fileUploadComponent.files) {
            console.log('📦 Files from FileUpload component:', this.fileUploadComponent.files);
            // Use files from component if selectedFiles is empty
            if (this.selectedFiles.length === 0 && this.fileUploadComponent.files.length > 0) {
                this.selectedFiles = this.fileUploadComponent.files;
                console.log('✅ Used files from FileUpload component');
            }
        }

        if (this.selectedFiles.length === 0) {
            console.error('❌ No files to upload!');
            alert('Please select files first');
            return;
        }

        this.showStudentDialog = false;
        this.onUpload.emit({
            files: this.selectedFiles,
            studentNumber: this.studentNumber
        });

        console.log('✅ Emitted upload event with', this.selectedFiles.length, 'files');
    }

    formatFileSize(bytes: number): string {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }
}
