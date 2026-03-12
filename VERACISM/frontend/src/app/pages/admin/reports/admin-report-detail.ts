import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { TableModule } from 'primeng/table';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { FileService, VerificationLogEntry } from '../../../services/file.service';
import { FileViewerModalComponent } from '../../../components/file-viewer-modal/file-viewer-modal.component';

interface PdfAnalysisData {
    riskScore?: number;
    isSuspicious?: boolean;
    suspiciousIndicators?: string[];
    extractedUrls?: string[];
    suspiciousKeywords?: string[];
}

@Component({
    selector: 'app-admin-report-detail',
    standalone: true,
    imports: [
        CommonModule,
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
    templateUrl: './admin-report-detail.html'
})
export class AdminReportDetail implements OnInit {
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

    loadReport(reportId: number) {
        this.loading = true;
        this.errorMessage = '';

        this.fileService.getReportDetail(reportId).subscribe({
            next: (report) => {
                this.report = report;
                this.loading = false;

                // Load verification log if CID exists
                if (report.cid) {
                    this.loadVerificationLog(report.cid);
                }
            },
            error: (err) => {
                console.error('Error loading report:', err);
                this.loading = false;

                // Fallback: try loading from tenant reports
                this.loadReportFallback(reportId);
            }
        });
    }

    /**
     * Fallback: if getReportDetail fails (endpoint may not exist),
     * load all reports for the user and find the matching one.
     */
    private loadReportFallback(reportId: number) {
        this.loading = true;
        this.fileService.getMyReports(1, 500).subscribe({
            next: (response) => {
                const found = response.reports.find(r => r.reportId === reportId);
                if (found) {
                    this.report = found;
                    this.loading = false;
                    if (found.cid) {
                        this.loadVerificationLog(found.cid);
                    }
                } else {
                    this.loading = false;
                    this.errorMessage = `Report #${reportId} not found.`;
                }
            },
            error: (err) => {
                console.error('Fallback report load error:', err);
                this.loading = false;
                this.errorMessage = 'Failed to load report details. Please try again.';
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
        // Navigate back intelligently based on current route
        if (this.router.url.startsWith('/admin')) {
            this.router.navigate(['/admin/reports']);
        } else {
            this.router.navigate(['/tenant/files']);
        }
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
