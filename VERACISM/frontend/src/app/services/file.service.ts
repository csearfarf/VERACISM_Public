import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpEvent, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '@auth0/auth0-angular';
import { switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface VerificationLogEntry {
    verifyId: number;
    reportId: number;
    cidChecked: string;
    sha256Checked: string;
    filfoxRef: string | null;
    isMatch: boolean;
    verifiedBy: string;
    verifiedAt: string;
}

export interface ScanRequest {
    files: File[];
    studentNumber?: string;
}

export interface ScanResult {
    requestId: string;
    results: Array<{
        file: string;
        reportId: number;
        studentId?: number;
        studentName?: string;
        clamav: {
            infected: boolean;
            signature: string | null;
            raw: string;
        };
        yara: {
            isMatch: boolean;
            matches: Array<{
                ruleName: string;
                severity: string;
                category: string;
                description: string;
            }>;
        } | null;
        pdfAnalysis: {
            isSuspicious: boolean;
            riskScore: number;
            suspiciousIndicators: string[];
            extractedUrls: string[];
            suspiciousKeywords: string[];
        } | null;
        threatLevel: string;
        lighthouse: {
            uploaded: boolean;
            cid: string | null;
        };
        sha256: string;
    }>;
}

export interface ReportResponse {
    userId: string;
    userEmail: string;
    userName: string;
    page: number;
    pageSize: number;
    count: number;
    reports: Array<{
        reportId: number;
        tenantId: number;
        studentId?: number;
        studentNumber?: string;
        studentName?: string;
        sourceSystem: string;
        filename: string;
        mimeType: string;
        byteSize: number;
        sha256: string;
        cid: string | null;
        lighthouseTx: string | null;
        status: number;
        statusText: string;
        createdAt: string;
        finalizedAt: string | null;
        createdBy: string;
        createdByEmail: string;
        createdByName: string;
        scanResults: Array<{
            scanId: number;
            engine: string;
            result: string;
            ruleName: string | null;
            details: string | null;
            scannedAt: string;
        }>;
        threatLevel: string;
    }>;
}

@Injectable({
    providedIn: 'root'
})
export class FileService {
    private readonly apiUrl = environment.apiUrl;
    private http = inject(HttpClient);
    private auth = inject(AuthService);

    /**
     * Upload and scan files
     */
    uploadFiles(request: ScanRequest): Observable<HttpEvent<ScanResult>> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                console.log('📤 Upload request:', request);
                console.log('📁 Files to upload:', request.files);
                console.log('👤 Student number:', request.studentNumber);

                const formData = new FormData();

                // Add files
                if (!request.files || request.files.length === 0) {
                    console.error('❌ No files provided to upload!');
                } else {
                    request.files.forEach((file, index) => {
                        console.log(`📄 Adding file ${index + 1}:`, file.name, file.size, 'bytes');
                        formData.append('FILES', file, file.name);
                    });
                }

                // Add studentNumber if provided
                if (request.studentNumber) {
                    console.log('🎓 Adding student number:', request.studentNumber);
                    formData.append('studentNumber', request.studentNumber);
                }

                // Log FormData contents
                console.log('📦 FormData contents:');
                formData.forEach((value, key) => {
                    console.log(`  ${key}:`, value);
                });

                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`
                });

                console.log('🚀 Sending to:', `${this.apiUrl}/scan/scan-upload`);

                return this.http.post<ScanResult>(
                    `${this.apiUrl}/scan/scan-upload`,
                    formData,
                    {
                        headers,
                        reportProgress: true,
                        observe: 'events'
                    }
                );
            })
        );
    }

    /**
     * Get reports for current user
     */
    getMyReports(page: number = 1, pageSize: number = 20): Observable<ReportResponse> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });

                return this.http.get<ReportResponse>(
                    `${this.apiUrl}/Reports/my-reports?page=${page}&pageSize=${pageSize}`,
                    { headers }
                );
            })
        );
    }

    /**
     * Get reports by tenant ID
     */
    getReportsByTenant(tenantId: number, page: number = 1, pageSize: number = 20): Observable<ReportResponse> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });

                return this.http.get<ReportResponse>(
                    `${this.apiUrl}/Reports/tenant/${tenantId}?page=${page}&pageSize=${pageSize}`,
                    { headers }
                );
            })
        );
    }

    /**
     * Get verification log for a CID (public, no auth required)
     */
    getVerificationLog(cid: string): Observable<VerificationLogEntry[]> {
        return this.http.get<VerificationLogEntry[]>(
            `${this.apiUrl}/Verify/log/${cid}`
        );
    }

    /**
     * View encrypted file — returns full HttpResponse so caller can read custom headers
     */
    viewDocument(cid: string, filename?: string): Observable<HttpResponse<Blob>> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                let url = `${this.apiUrl}/Verify/cid/${cid}`;
                if (filename) url += `?filename=${encodeURIComponent(filename)}`;
                return this.http.get(url, { headers, responseType: 'blob', observe: 'response' });
            })
        );
    }

    /**
     * Download encrypted file from Lighthouse via API
     */
    downloadEncryptedFile(cid: string, filename: string): Observable<Blob> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`
                });

                return this.http.get(
                    `${this.apiUrl}/Verify/download/${cid}?filename=${encodeURIComponent(filename)}`,
                    {
                        headers,
                        responseType: 'blob'
                    }
                );
            })
        );
    }
}
