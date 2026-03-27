import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { TableModule } from 'primeng/table';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { FileService, VerificationLogEntry, VersionHistoryResponse } from '../../../services/file.service';
import { FileViewerModalComponent } from '../../../components/file-viewer-modal/file-viewer-modal.component';

interface PdfAnalysisData {
    riskScore?: number;
    isSuspicious?: boolean;
    suspiciousIndicators?: string[];
    extractedUrls?: string[];
    suspiciousKeywords?: string[];
}

@Component({
    selector: 'app-tenant-report-detail',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        CardModule,
        ButtonModule,
        TagModule,
        TooltipModule,
        TableModule,
        ProgressSpinnerModule,
        MessageModule,
        ToastModule,
        FileViewerModalComponent
    ],
    providers: [MessageService],
    templateUrl: './tenant-report-detail.html'
})
export class TenantReportDetail implements OnInit {
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private fileService = inject(FileService);
    private messageService = inject(MessageService);

    // Report state
    report: any = null;
    loading = false;
    errorMessage = '';

    // Verification log state
    verificationLogs: VerificationLogEntry[] = [];
    verificationLoading = false;
    verificationError = '';

    // Version history state
    versionHistory: VersionHistoryResponse | null = null;
    versionHistoryLoading = false;

    // File viewer modal
    showViewerModal = false;

    ngOnInit() {
        const reportId = Number(this.route.snapshot.paramMap.get('reportId'));
        if (reportId) {
            this.loadReport(reportId);
        } else {
            this.errorMessage = 'Invalid report ID.';
        }
    }

    /**
     * Tenant users load their report from getMyReports endpoint.
     */
    loadReport(reportId: number) {
        this.loading = true;
        this.errorMessage = '';

        this.fileService.getMyReports(1, 500).subscribe({
            next: (response) => {
                const found = response.reports.find(r => r.reportId === reportId);
                if (found) {
                    this.report = found;
                    this.loading = false;
                    if (found.cid) {
                        this.loadVerificationLog(found.cid);
                    }
                    this.loadVersionHistory(reportId);
                } else {
                    this.loading = false;
                    this.errorMessage = `Report #${reportId} not found.`;
                }
            },
            error: (err) => {
                console.error('Error loading report:', err);
                this.loading = false;
                this.errorMessage = 'Failed to load report details. Please try again.';
            }
        });
    }

    loadVersionHistory(reportId: number) {
        this.versionHistoryLoading = true;
        this.fileService.getVersionHistory(reportId).subscribe({
            next: (history) => {
                this.versionHistory = history;
                this.versionHistoryLoading = false;
            },
            error: () => {
                this.versionHistoryLoading = false;
            }
        });
    }

    loadVerificationLog(cid: string) {
        this.verificationLoading = true;
        this.verificationError = '';

        this.fileService.getVerificationLog(cid).subscribe({
            next: (logs) => {
                this.verificationLogs = logs || [];
                this.verificationLoading = false;
            },
            error: (err) => {
                console.error('Error loading verification log:', err);
                this.verificationLoading = false;
                this.verificationError = 'Failed to load verification log.';
            }
        });
    }

    goBack() {
        this.router.navigate(['/tenant/files']);
    }

    openViewer() {
        if (!this.report?.cid) return;
        this.showViewerModal = true;
    }

    closeViewer() {
        this.showViewerModal = false;
    }

    openVerifyPage() {
        if (!this.report?.cid) return;
        window.open(`/verify/${this.report.cid}`, '_blank');
    }

    async copyCid() {
        if (!this.report?.cid) return;
        try {
            await navigator.clipboard.writeText(this.report.cid);
            this.messageService.add({
                severity: 'success',
                summary: 'Copied',
                detail: 'CID copied to clipboard',
                life: 2000
            });
        } catch (err) {
            console.error('Failed to copy CID:', err);
        }
    }

    // -------------------------------------------------------
    // Scan result helpers
    // -------------------------------------------------------

    getClamavResults(): any[] {
        return (this.report?.scanResults || []).filter((s: any) =>
            s.engine?.toUpperCase() === 'CLAMAV'
        );
    }

    getYaraResults(): any[] {
        return (this.report?.scanResults || []).filter((s: any) =>
            s.engine?.toUpperCase() === 'YARA'
        );
    }

    getPdfAnalysisResults(): any[] {
        return (this.report?.scanResults || []).filter((s: any) =>
            s.engine?.toUpperCase() === 'PDF_ANALYSIS' || s.engine?.toUpperCase() === 'PDFANALYSIS'
        );
    }

    parsePdfDetails(details: string | null): PdfAnalysisData | null {
        if (!details) return null;
        try {
            return JSON.parse(details) as PdfAnalysisData;
        } catch {
            return null;
        }
    }

    // -------------------------------------------------------
    // Formatting helpers
    // -------------------------------------------------------

    formatBytes(bytes: number): string {
        if (!bytes || bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    getThreatSeverity(threatLevel: string): 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
        switch (threatLevel) {
            case 'SAFE': return 'success';
            case 'LOW': return 'info';
            case 'MEDIUM': return 'warning';
            case 'HIGH':
            case 'CRITICAL': return 'danger';
            default: return 'secondary';
        }
    }

    getStatusSeverity(status: string): 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
        switch (status?.toLowerCase()) {
            case 'completed':
            case 'complete': return 'success';
            case 'processing': return 'info';
            case 'failed': return 'danger';
            default: return 'secondary';
        }
    }

    getScanResultSeverity(result: string): 'success' | 'warning' | 'danger' | 'secondary' {
        switch (result?.toLowerCase()) {
            case 'clean':
            case 'no_match':
            case 'safe': return 'success';
            case 'suspicious':
            case 'infected':
            case 'matched':
            case 'failed': return 'danger';
            default: return 'secondary';
        }
    }
}
