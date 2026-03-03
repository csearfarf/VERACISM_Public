import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FileService } from '../../services/file.service';
import { HttpEventType } from '@angular/common/http';

@Component({
    selector: 'app-simple-file-test',
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="p-4">
      <h3>Simple File Upload Test</h3>
      
      <div class="my-4">
        <input 
          type="file" 
          #fileInput
          multiple 
          (change)="onFileChange($event)"
          class="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer"
        />
      </div>

      <div class="my-4">
        <label class="block mb-2">Student Number (Optional):</label>
        <input 
          type="text" 
          [(ngModel)]="studentNumber"
          placeholder="Enter student number"
          class="border border-gray-300 rounded px-3 py-2"
        />
      </div>

      <button 
        (click)="uploadFiles()"
        [disabled]="!selectedFiles || selectedFiles.length === 0 || uploading"
        class="px-4 py-2 bg-blue-500 text-white rounded disabled:bg-gray-300">
        {{ uploading ? 'Uploading...' : 'Upload' }}
      </button>

      <div *ngIf="uploading" class="my-4">
        <p>Progress: {{ progress }}%</p>
        <div class="w-full bg-gray-200 rounded-full h-2.5">
          <div class="bg-blue-600 h-2.5 rounded-full" [style.width.%]="progress"></div>
        </div>
      </div>

      <div *ngIf="result" class="my-4 p-4 border rounded">
        <h4 class="font-bold">Result:</h4>
        <pre class="text-xs overflow-auto">{{ result | json }}</pre>
      </div>

      <div *ngIf="error" class="my-4 p-4 border border-red-500 rounded bg-red-50">
        <h4 class="font-bold text-red-600">Error:</h4>
        <pre class="text-xs overflow-auto text-red-600">{{ error | json }}</pre>
      </div>
    </div>
  `
})
export class SimpleFileTestComponent {
    private fileService = inject(FileService);

    selectedFiles: File[] = [];
    studentNumber: string = '';
    uploading: boolean = false;
    progress: number = 0;
    result: any = null;
    error: any = null;

    onFileChange(event: any) {
        this.selectedFiles = Array.from(event.target.files as FileList);
        console.log('Selected files:', this.selectedFiles);
    }

    uploadFiles() {
        if (!this.selectedFiles || this.selectedFiles.length === 0) {
            alert('Please select files first');
            return;
        }

        this.uploading = true;
        this.progress = 0;
        this.result = null;
        this.error = null;

        const request = {
            files: this.selectedFiles,
            studentNumber: this.studentNumber || undefined
        };

        this.fileService.uploadFiles(request).subscribe({
            next: (event) => {
                if (event.type === HttpEventType.UploadProgress) {
                    if (event.total) {
                        this.progress = Math.round((100 * event.loaded) / event.total);
                    }
                } else if (event.type === HttpEventType.Response) {
                    this.result = event.body;
                    this.uploading = false;
                    console.log('Upload success:', this.result);
                }
            },
            error: (error) => {
                this.error = error;
                this.uploading = false;
                console.error('Upload error:', error);
            }
        });
    }
}
