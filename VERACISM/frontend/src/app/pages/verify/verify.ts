import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { MessageService } from 'primeng/api';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import QRCode from 'qrcode';
import { take } from 'rxjs/operators';

import { FileService, VerificationLogEntry } from '../../services/file.service';
import { Auth0AuthService } from '../../services/auth0-auth.service';

@Component({
    selector: 'app-verify-page',
    standalone: true,
    imports: [
        CommonModule,
        DatePipe,
        RouterModule,
        ButtonModule,
        CardModule,
        TableModule,
        TagModule,
        ToastModule,
        SkeletonModule,
        TooltipModule,
        RippleModule
    ],
    providers: [MessageService],
    templateUrl: './verify.html'
})
export class VerifyPage implements OnInit, OnDestroy {
    private route = inject(ActivatedRoute);
    private fileService = inject(FileService);
    private authService = inject(Auth0AuthService);
    private auth0 = inject(Auth0Service);
    private sanitizer = inject(DomSanitizer);
    private messageService = inject(MessageService);

    // State signals
    cid = signal<string>('');
    loading = signal<boolean>(true);
    errorMessage = signal<string>('');
    verificationLogs = signal<VerificationLogEntry[]>([]);
    qrCodeDataUrl = signal<string>('');
    isAuthenticated = signal<boolean>(false);

    // Preview state
    previewBlobUrl = signal<string>('');
    previewContentType = signal<string>('');
    viewLoading = signal<boolean>(false);
    downloadLoading = signal<boolean>(false);

    // Derived state
    latestLog = computed<VerificationLogEntry | null>(() => {
        const logs = this.verificationLogs();
        return logs.length > 0 ? logs[0] : null;
    });

    truncatedCid = computed(() => {
        const c = this.cid();
        if (c.length <= 20) return c;
        return c.substring(0, 12) + '...' + c.substring(c.length - 6);
    });

    statusBannerClass = computed(() => {
        const log = this.latestLog();
        if (!log) return 'bg-yellow-50 border border-yellow-200';
        if (log.isMatch) return 'bg-green-50 border border-green-200';
        return 'bg-red-50 border border-red-200';
    });

    statusIconClass = computed(() => {
        const log = this.latestLog();
        if (!log) return 'pi pi-clock text-yellow-500';
        if (log.isMatch) return 'pi pi-verified text-green-600';
        return 'pi pi-exclamation-triangle text-red-600';
    });

    statusTextClass = computed(() => {
        const log = this.latestLog();
        if (!log) return 'text-yellow-800';
        if (log.isMatch) return 'text-green-800';
        return 'text-red-800';
    });

    statusTitle = computed(() => {
        const log = this.latestLog();
        if (!log) return 'Not Yet Verified';
        if (log.isMatch) return 'DOCUMENT VERIFIED';
        return 'VERIFICATION FAILED';
    });

    statusSubtitle = computed(() => {
        const log = this.latestLog();
        if (!log) return 'No verification record found for this document';
        if (log.isMatch) return 'The document integrity has been confirmed — SHA-256 hash matches the original stored value';
        return 'The computed SHA-256 hash does not match the stored hash. This document may have been tampered with.';
    });

    previewIsPdf = computed(() => this.previewContentType() === 'application/pdf');
    previewIsImage = computed(() => this.previewContentType().startsWith('image/'));

    safeBlobUrl(): SafeResourceUrl | null {
        const url = this.previewBlobUrl();
        if (!url) return null;
        return this.sanitizer.bypassSecurityTrustResourceUrl(url);
    }

    ngOnInit(): void {
        this.route.paramMap.subscribe(params => {
            const cidParam = params.get('cid') || '';
            this.cid.set(cidParam);
            if (cidParam) {
                this.loadVerificationLog();
                this.generateQRCode();
            } else {
                this.loading.set(false);
                this.errorMessage.set('No CID provided in the URL.');
            }
        });

        this.auth0.isAuthenticated$.pipe(take(1)).subscribe(isAuth => {
            this.isAuthenticated.set(isAuth);
        });
    }

    ngOnDestroy(): void {
        this.revokePreviewUrl();
    }

    loadVerificationLog(): void {
        this.loading.set(true);
        this.errorMessage.set('');

        this.fileService.getVerificationLog(this.cid()).subscribe({
            next: (logs) => {
                const sorted = [...logs].sort((a, b) =>
                    new Date(b.verifiedAt).getTime() - new Date(a.verifiedAt).getTime()
                );
                this.verificationLogs.set(sorted);
                this.loading.set(false);
            },
            error: (err) => {
                if (err.status === 404) {
                    this.verificationLogs.set([]);
                    this.loading.set(false);
                } else {
                    this.errorMessage.set(err.error?.error || 'Failed to load verification data. Please try again.');
                    this.loading.set(false);
                }
            }
        });
    }

    async generateQRCode(): Promise<void> {
        try {
            const dataUrl = await QRCode.toDataURL(window.location.href, {
                width: 200,
                margin: 1,
                color: { dark: '#000000', light: '#FFFFFF' }
            });
            this.qrCodeDataUrl.set(dataUrl);
        } catch (err) {
            console.error('Error generating QR code:', err);
        }
    }

    async copyCid(): Promise<void> {
        try {
            await navigator.clipboard.writeText(this.cid());
            this.messageService.add({ severity: 'success', summary: 'Copied', detail: 'CID copied to clipboard', life: 2000 });
        } catch {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to copy CID', life: 3000 });
        }
    }

    handleViewDocument(): void {
        if (!this.isAuthenticated()) {
            this.authService.login();
            return;
        }

        this.viewLoading.set(true);
        this.revokePreviewUrl();

        this.fileService.viewDocument(this.cid()).subscribe({
            next: (response) => {
                const blob = response.body;
                if (blob) {
                    this.previewContentType.set(blob.type || 'application/octet-stream');
                    this.previewBlobUrl.set(URL.createObjectURL(blob));
                }
                this.viewLoading.set(false);
            },
            error: (err) => {
                this.messageService.add({
                    severity: 'error', summary: 'Error',
                    detail: err.error?.error || 'Failed to load document preview', life: 5000
                });
                this.viewLoading.set(false);
            }
        });
    }

    handleDownload(): void {
        if (!this.isAuthenticated()) {
            this.authService.login();
            return;
        }

        this.downloadLoading.set(true);

        this.fileService.downloadEncryptedFile(this.cid(), 'document').subscribe({
            next: (blob) => {
                const downloadUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = downloadUrl;
                a.download = `${this.cid()}.bin`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(downloadUrl);
                this.messageService.add({ severity: 'success', summary: 'Download Started', detail: 'File download initiated', life: 3000 });
                this.downloadLoading.set(false);
            },
            error: (err) => {
                this.messageService.add({
                    severity: 'error', summary: 'Download Failed',
                    detail: err.error?.error || 'Failed to download file', life: 5000
                });
                this.downloadLoading.set(false);
            }
        });
    }

    closePreview(): void {
        this.revokePreviewUrl();
        this.previewBlobUrl.set('');
        this.previewContentType.set('');
    }

    private revokePreviewUrl(): void {
        const url = this.previewBlobUrl();
        if (url) URL.revokeObjectURL(url);
    }
}
