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
import { DividerModule } from 'primeng/divider';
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
        RippleModule,
        DividerModule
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

    // Core state
    cid = signal<string>('');
    loading = signal<boolean>(true);
    errorMessage = signal<string>('');
    verificationLogs = signal<VerificationLogEntry[]>([]);
    qrCodeDataUrl = signal<string>('');
    isAuthenticated = signal<boolean>(false);

    // canVerify: null = still loading, true = can verify, false = no access
    canVerify = signal<boolean | null>(null);

    // Public report info (metadata from DB, no auth)
    reportInfo = signal<any>(null);
    reportInfoLoading = signal<boolean>(true);

    // Live check state
    checkResult = signal<any>(null);
    isChecking = signal<boolean>(false);

    // Preview state
    previewBlobUrl = signal<string>('');
    previewContentType = signal<string>('');
    viewLoading = signal<boolean>(false);
    downloadLoading = signal<boolean>(false);

    // ── Computed ────────────────────────────────────────────────────

    latestLog = computed<VerificationLogEntry | null>(() => {
        const logs = this.verificationLogs();
        return logs.length > 0 ? logs[0] : null;
    });

    truncatedCid = computed(() => {
        const c = this.cid();
        if (c.length <= 20) return c;
        return c.substring(0, 12) + '...' + c.substring(c.length - 6);
    });

    /** Overall status driven by live checkResult if available, else latest log */
    overallStatus = computed<'verified' | 'mismatch' | 'unavailable' | 'pending' | 'unknown'>(() => {
        const check = this.checkResult();
        if (check) {
            if (!check.found && !check.inLighthouse) return 'unknown';
            if (!check.inLighthouse) return 'unavailable';
            if (check.sha256Match === true)  return 'verified';
            if (check.sha256Match === false) return 'mismatch';
            return 'pending';
        }
        const log = this.latestLog();
        if (!log) return 'pending';
        if (log.isMatch) return 'verified';
        return 'mismatch';
    });

    statusBannerClass = computed(() => {
        switch (this.overallStatus()) {
            case 'verified':    return 'bg-green-50 border border-green-200';
            case 'mismatch':    return 'bg-red-50 border border-red-200';
            case 'unavailable': return 'bg-orange-50 border border-orange-200';
            default:            return 'bg-yellow-50 border border-yellow-200';
        }
    });

    statusIconClass = computed(() => {
        switch (this.overallStatus()) {
            case 'verified':    return 'pi pi-verified text-green-600';
            case 'mismatch':    return 'pi pi-exclamation-triangle text-red-600';
            case 'unavailable': return 'pi pi-exclamation-circle text-orange-500';
            default:            return 'pi pi-clock text-yellow-500';
        }
    });

    statusTextClass = computed(() => {
        switch (this.overallStatus()) {
            case 'verified':    return 'text-green-800';
            case 'mismatch':    return 'text-red-800';
            case 'unavailable': return 'text-orange-800';
            default:            return 'text-yellow-800';
        }
    });

    statusTitle = computed(() => {
        switch (this.overallStatus()) {
            case 'verified':    return 'DOCUMENT VERIFIED';
            case 'mismatch':    return 'VERIFICATION FAILED';
            case 'unavailable': return 'DOCUMENT UNAVAILABLE';
            default:            return 'Not Yet Verified';
        }
    });

    statusSubtitle = computed(() => {
        const check = this.checkResult();
        switch (this.overallStatus()) {
            case 'verified':
                return 'The document integrity has been confirmed — SHA-256 hash matches the original stored value.';
            case 'mismatch':
                return 'The computed SHA-256 hash does not match the stored hash. This document may have been tampered with.';
            case 'unavailable':
                return check?.lighthouseError
                    ? `The file could not be retrieved from decentralized storage: ${check.lighthouseError}`
                    : 'The file could not be retrieved from decentralized storage. Integrity cannot be confirmed.';
            default:
                return 'No verification record found for this document yet.';
        }
    });

    /** Filfox status message */
    filfoxMessage = computed(() => {
        const check = this.checkResult();
        if (!check) {
            const log = this.latestLog();
            if (!log) return null;
            return log.filfoxRef ? null : 'Deal storage CID push to miners in progress.';
        }
        if (check.filfoxIndexed && check.filfoxRef) return null;
        if (check.found || check.inLighthouse) return 'Deal storage CID push to miners in progress.';
        return null;
    });

    filfoxUrl = computed(() => {
        const check = this.checkResult();
        if (check?.filfoxRef) return check.filfoxRef;
        return this.latestLog()?.filfoxRef ?? null;
    });

    sha256Display = computed(() => {
        const check = this.checkResult();
        if (check?.storedSha256) return check.storedSha256;
        if (check?.computedSha256) return check.computedSha256;
        return this.latestLog()?.sha256Checked ?? null;
    });

    previewIsPdf = computed(() => this.previewContentType() === 'application/pdf');
    previewIsImage = computed(() => this.previewContentType().startsWith('image/'));

    safeBlobUrl(): SafeResourceUrl | null {
        const url = this.previewBlobUrl();
        if (!url) return null;
        return this.sanitizer.bypassSecurityTrustResourceUrl(url);
    }

    formatBytes(bytes: number): string {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
    }

    threatLevelSeverity(level: string): string {
        switch (level?.toUpperCase()) {
            case 'SAFE':     return 'success';
            case 'LOW':      return 'info';
            case 'MEDIUM':   return 'warn';
            case 'HIGH':
            case 'CRITICAL': return 'danger';
            default:         return 'secondary';
        }
    }

    // ── Lifecycle ───────────────────────────────────────────────────

    ngOnInit(): void {
        this.route.paramMap.subscribe(params => {
            const cidParam = params.get('cid') || '';
            this.cid.set(cidParam);
            if (cidParam) {
                this.loadVerificationLog();
                this.loadReportInfo();
                this.generateQRCode();
            } else {
                this.loading.set(false);
                this.reportInfoLoading.set(false);
                this.errorMessage.set('No CID provided in the URL.');
            }
        });

        this.auth0.isAuthenticated$.pipe(take(1)).subscribe(isAuth => {
            this.isAuthenticated.set(isAuth);
            if (isAuth && this.cid()) {
                this.loadVerifyAccess();
            } else if (!isAuth) {
                this.canVerify.set(false);
            }
        });
    }

    ngOnDestroy(): void {
        this.revokePreviewUrl();
    }

    // ── Data loaders ────────────────────────────────────────────────

    loadVerificationLog(): void {
        this.loading.set(true);

        this.fileService.getVerificationLog(this.cid()).subscribe({
            next: (logs) => {
                const sorted = [...logs].sort((a, b) =>
                    new Date(b.verifiedAt).getTime() - new Date(a.verifiedAt).getTime()
                );
                this.verificationLogs.set(sorted);
                this.loading.set(false);
            },
            error: () => {
                // Non-fatal — page still works; user can click Verify Now
                this.verificationLogs.set([]);
                this.loading.set(false);
            }
        });
    }

    loadReportInfo(): void {
        this.reportInfoLoading.set(true);
        this.fileService.getPublicReportInfo(this.cid()).subscribe({
            next: (info) => { this.reportInfo.set(info); this.reportInfoLoading.set(false); },
            error: ()    => { this.reportInfo.set(null);  this.reportInfoLoading.set(false); }
        });
    }

    loadVerifyAccess(): void {
        this.fileService.getVerifyAccess(this.cid()).subscribe({
            next: (res) => this.canVerify.set(res.canVerify),
            error: ()   => this.canVerify.set(false)
        });
    }

    handleVerifyNow(): void {
        this.isChecking.set(true);
        this.checkResult.set(null);

        this.fileService.checkVerification(this.cid()).subscribe({
            next: (result) => {
                this.checkResult.set(result);
                this.isChecking.set(false);
                // Refresh the log list so the new entry appears
                this.loadVerificationLog();
                if (!result.inLighthouse) {
                    this.messageService.add({
                        severity: 'warn', summary: 'File Unavailable',
                        detail: 'Could not retrieve the file from decentralized storage.', life: 5000
                    });
                } else if (result.sha256Match === false) {
                    this.messageService.add({
                        severity: 'error', summary: 'Hash Mismatch',
                        detail: 'SHA-256 does not match the stored value. The document may have been altered.', life: 7000
                    });
                } else if (result.sha256Match === true) {
                    this.messageService.add({
                        severity: 'success', summary: 'Verified',
                        detail: 'Document integrity confirmed.', life: 4000
                    });
                }
            },
            error: (err) => {
                this.isChecking.set(false);
                this.messageService.add({
                    severity: 'error', summary: 'Verification Error',
                    detail: err.error?.error || 'Verification failed. Please try again.', life: 6000
                });
            }
        });
    }

    async generateQRCode(): Promise<void> {
        try {
            // Encode the full verification page URL so QR codes work on mobile
            const verifyUrl = `${window.location.origin}/verify/${this.cid()}`;
            const dataUrl = await QRCode.toDataURL(verifyUrl, {
                width: 220,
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

        const filename = this.reportInfo()?.filename;
        this.fileService.viewDocument(this.cid(), filename).subscribe({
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
        const filename = this.reportInfo()?.filename ?? this.cid();

        this.fileService.downloadEncryptedFile(this.cid(), filename).subscribe({
            next: (blob) => {
                const downloadUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = downloadUrl;
                a.download = filename;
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
