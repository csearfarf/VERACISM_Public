import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, inject, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '@auth0/auth0-angular';
import QRCode from 'qrcode';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-file-viewer-modal',
  standalone: true,
  imports: [CommonModule, DialogModule, ButtonModule],
  template: `
    <p-dialog 
      [(visible)]="visible" 
      [modal]="true" 
      [style]="{width: '90vw', height: '90vh'}"
      [header]="filename"
      (onHide)="onClose.emit()">
      
      <div class="flex flex-col h-full relative">
        <!-- File Viewer -->
        <div class="flex-1 overflow-auto bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
          @if (loading) {
            <div class="flex items-center justify-center h-full">
              <i class="pi pi-spin pi-spinner text-4xl text-primary"></i>
              <span class="ml-3 text-lg">Decrypting file...</span>
            </div>
          } @else if (error) {
            <div class="flex items-center justify-center h-full">
              <div class="text-center">
                <i class="pi pi-exclamation-triangle text-4xl text-red-500 mb-4"></i>
                <p class="text-lg font-semibold text-red-600">Error loading file</p>
                <p class="text-sm text-gray-600 mt-2">{{ error }}</p>
              </div>
            </div>
          } @else if (fileUrl) {
            <!-- PDF Viewer -->
            @if (isPdf) {
              <iframe 
                #mediaViewer
                class="w-full h-full border-0 rounded"
                style="min-height: 600px;"
                sandbox="allow-same-origin allow-scripts allow-popups">
              </iframe>
            }
            <!-- Image Viewer -->
            @else if (isImage) {
              <div class="flex items-center justify-center h-full">
                <img #mediaViewer [alt]="filename" class="max-w-full max-h-full object-contain rounded" />
              </div>
            }
            <!-- Text Viewer -->
            @else if (isText) {
              <pre class="p-4 bg-white dark:bg-gray-800 rounded border overflow-auto max-h-full">{{ textContent }}</pre>
            }
            <!-- Video Viewer -->
            @else if (isVideo) {
              <div class="flex items-center justify-center h-full">
                <video #mediaViewer controls class="max-w-full max-h-full rounded" style="max-height: 70vh;">
                  Your browser does not support the video tag.
                </video>
              </div>
            }
            <!-- Audio Viewer -->
            @else if (isAudio) {
              <div class="flex items-center justify-center h-full">
                <div class="text-center">
                  <i class="pi pi-volume-up text-6xl text-primary mb-4"></i>
                  <p class="text-lg font-semibold mb-4">{{ filename }}</p>
                  <audio #mediaViewer controls class="w-full max-w-md">
                    Your browser does not support the audio tag.
                  </audio>
                </div>
              </div>
            }
            <!-- Office Documents -->
            @else if (isDocument) {
              <div class="flex items-center justify-center h-full">
                <div class="text-center">
                  <i class="pi pi-file-word text-6xl text-blue-500 mb-4"></i>
                  <p class="text-lg font-semibold mb-2">{{ filename }}</p>
                  <p class="text-sm text-gray-600 mb-2">MIME Type: {{ mimeType }}</p>
                  <p class="text-sm text-gray-600 mb-4">Office documents require download to view</p>
                  <button pButton label="Download File" icon="pi pi-download" (click)="downloadFile()"></button>
                </div>
              </div>
            }
            <!-- Other Files -->
            @else {
              <div class="flex items-center justify-center h-full">
                <div class="text-center">
                  <i class="pi pi-file text-6xl text-gray-400 mb-4"></i>
                  <p class="text-lg font-semibold mb-2">{{ filename }}</p>
                  @if (mimeType) {
                    <p class="text-sm text-gray-600 mb-2">MIME Type: {{ mimeType }}</p>
                  }
                  <p class="text-sm text-gray-600 mb-4">Preview not available for this file type</p>
                  <button pButton label="Download File" icon="pi pi-download" (click)="downloadFile()"></button>
                </div>
              </div>
            }
          }
        </div>

        <!-- QR Code (Bottom Right) -->
        @if (qrCodeDataUrl && !loading) {
          <div class="absolute bottom-4 right-4 bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border-2 border-primary">
            <img [src]="qrCodeDataUrl" alt="CID QR Code" class="w-32 h-32" />
            <p class="text-xs text-center mt-2 text-gray-600">Scan to view CID</p>
          </div>
        }
      </div>

      <ng-template pTemplate="footer">
        <div class="flex justify-between items-center w-full">
          <div class="text-sm text-gray-600">
            <strong>CID:</strong> <code class="text-xs">{{ cid }}</code>
          </div>
          <div class="flex gap-2">
            <button pButton label="Download" icon="pi pi-download" (click)="downloadFile()" class="p-button-outlined"></button>
            <button pButton label="Copy CID" icon="pi pi-copy" (click)="copyCid()" class="p-button-outlined"></button>
            <button pButton label="Close" icon="pi pi-times" (click)="visible = false; onClose.emit()"></button>
          </div>
        </div>
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    :host ::ng-deep .p-dialog {
      max-height: 95vh;
    }
    :host ::ng-deep .p-dialog-content {
      flex: 1;
      overflow: hidden;
    }
  `]
})
export class FileViewerModalComponent implements OnInit, OnChanges, AfterViewChecked {
  @Input() visible: boolean = false;
  @Input() cid: string = '';
  @Input() filename: string = '';
  @Input() mimeType: string = '';
  @Output() onClose = new EventEmitter<void>();

  @ViewChild('mediaViewer') mediaViewer!: ElementRef<HTMLIFrameElement | HTMLImageElement | HTMLVideoElement | HTMLAudioElement>;

  private auth = inject(AuthService);

  loading: boolean = false;
  error: string = '';
  fileUrl: string | null = null;
  private fileUrlApplied: boolean = false;
  textContent: string = '';
  qrCodeDataUrl: string = '';
  private apiUrl = environment.apiUrl;
  private lastLoadedCid: string = '';

  get isPdf(): boolean {
    // Check MIME type first, fallback to extension
    if (this.mimeType) {
      return this.mimeType === 'application/pdf';
    }
    return this.filename.toLowerCase().endsWith('.pdf');
  }

  get isImage(): boolean {
    // Check MIME type first, fallback to extension
    if (this.mimeType) {
      return this.mimeType.startsWith('image/');
    }
    const ext = this.filename.toLowerCase();
    return ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.png') || ext.endsWith('.gif') || ext.endsWith('.bmp') || ext.endsWith('.webp');
  }

  get isText(): boolean {
    // Check MIME type first, fallback to extension
    if (this.mimeType) {
      return this.mimeType.startsWith('text/') ||
        this.mimeType === 'application/json' ||
        this.mimeType === 'application/xml' ||
        this.mimeType === 'application/javascript';
    }
    const ext = this.filename.toLowerCase();
    return ext.endsWith('.txt') || ext.endsWith('.json') || ext.endsWith('.xml') || ext.endsWith('.csv') || ext.endsWith('.js') || ext.endsWith('.ts');
  }

  get isVideo(): boolean {
    if (this.mimeType) {
      return this.mimeType.startsWith('video/');
    }
    const ext = this.filename.toLowerCase();
    return ext.endsWith('.mp4') || ext.endsWith('.webm') || ext.endsWith('.ogg') || ext.endsWith('.avi') || ext.endsWith('.mov');
  }

  get isAudio(): boolean {
    if (this.mimeType) {
      return this.mimeType.startsWith('audio/');
    }
    const ext = this.filename.toLowerCase();
    return ext.endsWith('.mp3') || ext.endsWith('.wav') || ext.endsWith('.ogg') || ext.endsWith('.m4a');
  }

  get isDocument(): boolean {
    if (this.mimeType) {
      return this.mimeType === 'application/msword' ||
        this.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        this.mimeType === 'application/vnd.ms-excel' ||
        this.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        this.mimeType === 'application/vnd.ms-powerpoint' ||
        this.mimeType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    }
    const ext = this.filename.toLowerCase();
    return ext.endsWith('.doc') || ext.endsWith('.docx') || ext.endsWith('.xls') || ext.endsWith('.xlsx') || ext.endsWith('.ppt') || ext.endsWith('.pptx');
  }

  ngOnInit() {
    // Initial load if modal is visible
    if (this.visible && this.cid) {
      this.resetAndLoad();
    }
  }

  /**
   * Apply blob URL directly to the DOM element via native API.
   * This avoids bypassSecurityTrustResourceUrl and Angular sanitizer bypass.
   */
  ngAfterViewChecked() {
    if (this.fileUrl && this.mediaViewer && !this.fileUrlApplied) {
      const el = this.mediaViewer.nativeElement;
      // Only set if it's a blob: URL (locally created, validated MIME)
      if (this.fileUrl.startsWith('blob:')) {
        el.src = this.fileUrl;
        this.fileUrlApplied = true;
      }
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    // Check if CID or visibility changed
    const cidChanged = changes['cid'] && !changes['cid'].firstChange &&
      changes['cid'].currentValue !== changes['cid'].previousValue;
    const visibilityChanged = changes['visible'] &&
      changes['visible'].currentValue === true;

    // Reset and load if:
    // 1. Modal becomes visible with a new/different CID, or
    // 2. CID changes while modal is visible
    if (this.visible && this.cid) {
      if (cidChanged || (visibilityChanged && this.cid !== this.lastLoadedCid)) {
        console.log('File changed, resetting viewer:', {
          previousCid: this.lastLoadedCid,
          newCid: this.cid,
          filename: this.filename
        });
        this.resetAndLoad();
      }
    }

    // Clear state when modal is closed
    if (changes['visible'] && changes['visible'].currentValue === false) {
      this.resetState();
    }
  }

  private resetState() {
    // Clean up object URLs to prevent memory leaks
    if (this.fileUrl && this.fileUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.fileUrl);
    }

    this.loading = false;
    this.error = '';
    this.fileUrl = null;
    this.fileUrlApplied = false;
    this.textContent = '';
    this.qrCodeDataUrl = '';
  }

  private resetAndLoad() {
    this.resetState();
    this.lastLoadedCid = this.cid;
    this.loadFile();
    this.generateQRCode();
  }

  async loadFile() {
    this.loading = true;
    this.error = '';

    try {
      // Get Auth0 token
      const token = await this.auth.getAccessTokenSilently().toPromise();

      // Call API endpoint instead of direct Lighthouse service
      const url = `${this.apiUrl}/Verify/cid/${this.cid}?filename=${encodeURIComponent(this.filename)}`;

      console.log('Loading file:', {
        cid: this.cid,
        filename: this.filename,
        mimeType: this.mimeType,
        isPdf: this.isPdf,
        isImage: this.isImage,
        isText: this.isText,
        isVideo: this.isVideo,
        isAudio: this.isAudio,
        isDocument: this.isDocument
      });

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to decrypt file: ${response.statusText} - ${errorText}`);
      }

      // For text files, load as text
      if (this.isText) {
        this.textContent = await response.text();
        console.log('Loaded as text, length:', this.textContent.length);
      } else {
        // For all other files (PDF, images, video, audio, documents), load as blob
        const blob = await response.blob();
        console.log('Loaded as blob:', blob.type, blob.size, 'bytes');

        // Validate MIME type against allowed types to prevent XSS
        const allowedMimeTypes = [
          'application/pdf',
          'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
          'video/mp4', 'video/webm',
          'audio/mpeg', 'audio/wav', 'audio/ogg',
          'application/octet-stream'
        ];
        const effectiveMime = this.mimeType || blob.type || 'application/octet-stream';
        const isMimeAllowed = allowedMimeTypes.includes(effectiveMime);
        if (!isMimeAllowed) {
          throw new Error(`Unsupported file type: ${effectiveMime}`);
        }

        // Create object URL with the validated MIME type
        const safeBlob = new Blob([blob], { type: effectiveMime });
        const objectUrl = URL.createObjectURL(safeBlob);
        this.fileUrl = objectUrl;
        this.fileUrlApplied = false;
      }
    } catch (err: any) {
      console.error('Error loading file:', err);
      this.error = err.message || 'Failed to load file';
    } finally {
      this.loading = false;
    }
  }

  async generateQRCode() {
    try {
      const verifyUrl = `${window.location.origin}/verify/${this.cid}`;
      this.qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: 200,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
    } catch (err) {
      console.error('Error generating QR code:', err);
    }
  }

  async downloadFile() {
    try {
      // Get Auth0 token
      const token = await this.auth.getAccessTokenSilently().toPromise();

      // Call API endpoint instead of direct Lighthouse service
      const url = `${this.apiUrl}/Verify/download/${this.cid}?filename=${encodeURIComponent(this.filename)}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);

      // Sanitize filename to prevent path traversal or injection
      const sanitizedFilename = this.filename
        .replace(/[<>:"\/\\|?*\x00-\x1f]/g, '_')  // Remove dangerous & control chars
        .replace(/\.\./g, '_');                      // Prevent path traversal

      // Use window.open + revokeObjectURL as a safer alternative to appendChild
      // This avoids injecting unsanitized remote data into the DOM
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = sanitizedFilename;
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      a.click();
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('Error downloading file:', err);
      alert('Failed to download file');
    }
  }

  async copyCid() {
    try {
      await navigator.clipboard.writeText(this.cid);
      alert('CID copied to clipboard!');
    } catch (err) {
      console.error('Error copying CID:', err);
      alert('Failed to copy CID');
    }
  }
}
