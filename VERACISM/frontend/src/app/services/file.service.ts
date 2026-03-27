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
    parentReportId?: number;
    documentLabel?: string;
}

export interface ScanResult {
    requestId: string;
    results: Array<{
        file: string;
        ok?: boolean;
        reason?: string;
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
        parentReportId?: number;
        versionNumber?: number;
        documentLabel?: string;
        totalVersions?: number;
        isLatestVersion?: boolean;
    }>;
}

export interface VersionHistoryResponse {
    rootReportId: number;
    documentLabel: string | null;
    totalVersions: number;
    versions: ReportResponse['reports'];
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

                // Add versioning fields if provided
                if (request.parentReportId != null) {
                    formData.append('parentReportId', request.parentReportId.toString());
                }
                if (request.documentLabel) {
                    formData.append('documentLabel', request.documentLabel);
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
     * Get the full version history chain for a report
     */
    getVersionHistory(reportId: number): Observable<VersionHistoryResponse> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });
                return this.http.get<VersionHistoryResponse>(
                    `${this.apiUrl}/Reports/${reportId}/versions`,
                    { headers }
                );
            })
        );
    }

    /**
     * Soft-delete a report and its entire version chain (status = 4)
     */
    deleteReport(reportId: number): Observable<{ deleted: boolean; versionsAffected: number }> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`
                });
                return this.http.delete<{ deleted: boolean; versionsAffected: number }>(
                    `${this.apiUrl}/Reports/${reportId}`,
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
     * Get public document metadata for a CID — filename, sha256, size, uploadedAt
     * No auth required.
     */
    getPublicReportInfo(cid: string): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/Verify/info/${cid}`);
    }

    /**
     * Lightweight access check — does the calling user have permission to verify this CID?
     * Requires auth. Admin: always true. Tenant/integrator: true only if they own the report.
     */
    getVerifyAccess(cid: string): Observable<{ canVerify: boolean }> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.get<{ canVerify: boolean }>(
                    `${this.apiUrl}/Verify/access/${cid}`, { headers }
                );
            })
        );
    }

    /**
     * Run a live verification: fetch from Lighthouse, compute SHA-256, check Filfox.
     * Requires auth (AdminOrTenant). Tenant is restricted to their own reports.
     */
    checkVerification(cid: string): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.get<any>(
                    `${this.apiUrl}/Verify/check/${cid}`, { headers }
                );
            })
        );
    }

    /**
     * Run a public (unauthenticated) verification check.
     * Calls GET /api/Verify/public-check/{cid} — no auth token required.
     * Returns the same response shape as checkVerification().
     */
    checkVerificationPublic(cid: string): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/Verify/public-check/${cid}`);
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

    // -------------------------------------------------------
    // File Upload Config (Tenant onload)
    // -------------------------------------------------------

    /**
     * Get file upload configuration for tenant file-upload page.
     * Returns YARA/ClamAV active status and file size limits.
     * Restricted to tenant and app_integrator roles.
     */
    getFileUploadConfig(): Observable<{
        yara: { active: boolean; enabledRulesCount: number };
        clamav: { active: boolean };
        fileLimits: { maxFileSizeBytes: number; maxFileSizeMB: number };
    }> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });

                return this.http.get<any>(
                    `${this.apiUrl}/scan/file-upload-config`,
                    { headers }
                );
            })
        );
    }

    // -------------------------------------------------------
    // Tenant Users API
    // -------------------------------------------------------

    /**
     * Get users for the current user's tenant.
     * NOTE: Backend GET /api/users is currently AdminOnly.
     * Needs to be relaxed to AdminOrTenant with tenant isolation
     * for tenant users to list their own tenant's users.
     */
    getTenantUsers(includeInactive: boolean = true): Observable<any[]> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });

                return this.http.get<any[]>(
                    `${this.apiUrl}/users/my-tenant?includeInactive=${includeInactive}`,
                    { headers }
                );
            })
        );
    }

    /**
     * Activate a user by ID
     */
    activateUser(userId: string): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`
                });

                return this.http.post<any>(
                    `${this.apiUrl}/users/${userId}/activate`,
                    {},
                    { headers }
                );
            })
        );
    }

    /**
     * Deactivate a user by ID
     */
    deactivateUser(userId: string): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`
                });

                return this.http.post<any>(
                    `${this.apiUrl}/users/${userId}/deactivate`,
                    {},
                    { headers }
                );
            })
        );
    }

    // -------------------------------------------------------
    // Students API
    // -------------------------------------------------------

    /**
     * Get students for the current user's tenant (paginated)
     */
    getStudents(page: number = 1, pageSize: number = 20): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });

                return this.http.get<any>(
                    `${this.apiUrl}/students?page=${page}&pageSize=${pageSize}`,
                    { headers }
                );
            })
        );
    }

    /**
     * Create a new student
     */
    createStudent(student: { studentNumber: string; fullName: string; extRef?: string | null }): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                });

                return this.http.post<any>(
                    `${this.apiUrl}/students`,
                    student,
                    { headers }
                );
            })
        );
    }

    /**
     * Update an existing student
     */
    updateStudent(studentId: number, student: { fullName?: string; extRef?: string | null; isActive?: boolean }): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                });

                return this.http.put<any>(
                    `${this.apiUrl}/students/${studentId}`,
                    student,
                    { headers }
                );
            })
        );
    }

    // -------------------------------------------------------
    // Tenants API
    // -------------------------------------------------------

    /**
     * Get all tenants (admin only)
     */
    getTenants(): Observable<any[]> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });

                return this.http.get<any[]>(
                    `${this.apiUrl}/Tenants`,
                    { headers }
                );
            })
        );
    }

    // -------------------------------------------------------
    // Report Detail API
    // -------------------------------------------------------

    /**
     * Get a single report by ID (admin only)
     */
    getReportDetail(reportId: number): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                });

                return this.http.get<any>(
                    `${this.apiUrl}/Reports/${reportId}`,
                    { headers }
                );
            })
        );
    }

    // -------------------------------------------------------
    // Dashboard Stats API
    // -------------------------------------------------------

    getDashboardStats(from?: string, to?: string, tenantId?: number): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' });
                let url = `${this.apiUrl}/admin/dashboard/stats`;
                const params: string[] = [];
                if (from) params.push(`from=${encodeURIComponent(from)}`);
                if (to) params.push(`to=${encodeURIComponent(to)}`);
                if (tenantId) params.push(`tenantId=${tenantId}`);
                if (params.length) url += '?' + params.join('&');
                return this.http.get<any>(url, { headers });
            })
        );
    }

    getTenantDashboardStats(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' });
                return this.http.get<any>(`${this.apiUrl}/tenant/dashboard/stats`, { headers });
            })
        );
    }

    // -------------------------------------------------------
    // Admin Actions API
    // -------------------------------------------------------

    triggerClamavUpdate(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.post<any>(`${this.apiUrl}/admin/clamav/update-signatures`, {}, { headers });
            })
        );
    }

    startClamavDaemon(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.post<any>(`${this.apiUrl}/admin/clamav/start`, {}, { headers });
            })
        );
    }

    getClamavStatus(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.get<any>(`${this.apiUrl}/admin/clamav/status`, { headers });
            })
        );
    }

    testClamavScan(file: File): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                const formData = new FormData();
                formData.append('sampleFile', file, file.name);
                return this.http.post<any>(`${this.apiUrl}/admin/clamav/test-scan`, formData, { headers });
            })
        );
    }

    getClamavLogs(logType: string = 'all', lines: number = 100): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.get<any>(`${this.apiUrl}/admin/clamav/logs?logType=${logType}&lines=${lines}`, { headers });
            })
        );
    }

    uploadYaraRuleset(file: File): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                const formData = new FormData();
                formData.append('ruleset', file, file.name);
                return this.http.post<any>(`${this.apiUrl}/admin/yara/rules`, formData, { headers });
            })
        );
    }

    getYaraRules(): Observable<any[]> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.get<any[]>(`${this.apiUrl}/admin/yara/rules`, { headers });
            })
        );
    }

    toggleYaraRule(filename: string): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.put<any>(`${this.apiUrl}/admin/yara/rules/${encodeURIComponent(filename)}/toggle`, {}, { headers });
            })
        );
    }

    deleteYaraRule(filename: string): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.delete<any>(`${this.apiUrl}/admin/yara/rules/${encodeURIComponent(filename)}`, { headers });
            })
        );
    }

    testYaraSample(formData: FormData): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.post<any>(`${this.apiUrl}/admin/yara/test`, formData, { headers });
            })
        );
    }

    getYaraStatus(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.get<any>(`${this.apiUrl}/admin/yara/status`, { headers });
            })
        );
    }

    enableYaraEngine(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.post<any>(`${this.apiUrl}/admin/yara/enable`, {}, { headers });
            })
        );
    }

    // -------------------------------------------------------
    // Audit Logs API
    // -------------------------------------------------------

    getAuditLogs(page: number = 1, pageSize: number = 20, tenantId?: number, actor?: string, action?: string): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' });
                let url = `${this.apiUrl}/admin/audit?page=${page}&pageSize=${pageSize}`;
                if (tenantId) url += `&tenantId=${tenantId}`;
                if (actor) url += `&actor=${encodeURIComponent(actor)}`;
                if (action) url += `&action=${encodeURIComponent(action)}`;
                return this.http.get<any>(url, { headers });
            })
        );
    }

    exportAuditLogsCsv(tenantId?: number, actor?: string, action?: string, pageSize: number = 1000): Observable<Blob> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                let url = `${this.apiUrl}/admin/audit/export/csv?pageSize=${pageSize}`;
                if (tenantId) url += `&tenantId=${tenantId}`;
                if (actor) url += `&actor=${encodeURIComponent(actor)}`;
                if (action) url += `&action=${encodeURIComponent(action)}`;
                return this.http.get(url, { headers, responseType: 'blob' });
            })
        );
    }

    exportAuditLogsPdf(tenantId?: number, actor?: string, action?: string, pageSize: number = 1000): Observable<Blob> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                let url = `${this.apiUrl}/admin/audit/export/pdf?pageSize=${pageSize}`;
                if (tenantId) url += `&tenantId=${tenantId}`;
                if (actor) url += `&actor=${encodeURIComponent(actor)}`;
                if (action) url += `&action=${encodeURIComponent(action)}`;
                return this.http.get(url, { headers, responseType: 'blob' });
            })
        );
    }

    // -------------------------------------------------------
    // API Clients API
    // -------------------------------------------------------

    getApiClients(tenantId?: number | null, page: number = 1, pageSize: number = 20): Observable<{ data: any[], total: number, page: number, pageSize: number }> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' });
                const params: string[] = [`page=${page}`, `pageSize=${pageSize}`];
                if (tenantId) params.push(`tenantId=${tenantId}`);
                const url = `${this.apiUrl}/apiclient?${params.join('&')}`;
                return this.http.get<{ data: any[], total: number, page: number, pageSize: number }>(url, { headers });
            })
        );
    }

    getMe(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' });
                return this.http.get<any>(`${this.apiUrl}/users/me`, { headers });
            })
        );
    }

    getMyApiClient(): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' });
                return this.http.get<any>(`${this.apiUrl}/apiclient/my`, { headers });
            })
        );
    }

    createApiClient(payload: { name: string; scopes: string[] }, tenantId?: number | null): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' });
                const url = tenantId ? `${this.apiUrl}/apiclient?tenantId=${tenantId}` : `${this.apiUrl}/apiclient`;
                return this.http.post<any>(url, payload, { headers });
            })
        );
    }

    deleteApiClient(clientId: number): Observable<void> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.delete<void>(`${this.apiUrl}/apiclient/${clientId}`, { headers });
            })
        );
    }

    /**
     * Delete (soft-delete) a student
     */
    deleteStudent(studentId: number): Observable<void> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({
                    'Authorization': `Bearer ${token}`
                });

                return this.http.delete<void>(
                    `${this.apiUrl}/students/${studentId}`,
                    { headers }
                );
            })
        );
    }

    // -------------------------------------------------------
    // Tenant Users CRUD API
    // -------------------------------------------------------

    inviteTenantUser(payload: { email: string; displayName: string; scopes: string[] }): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' });
                return this.http.post<any>(`${this.apiUrl}/users/invite`, payload, { headers });
            })
        );
    }

    updateTenantUser(userId: string, payload: { email?: string; displayName?: string; scopes?: string[] }): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' });
                return this.http.put<any>(`${this.apiUrl}/users/${userId}/tenant`, payload, { headers });
            })
        );
    }

    deleteTenantUser(userId: string): Observable<void> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
                return this.http.delete<void>(`${this.apiUrl}/users/${userId}/tenant`, { headers });
            })
        );
    }

    adminInviteTenantUser(payload: { email: string; displayName: string; tenantId?: number; tenantName?: string }): Observable<any> {
        return this.auth.getAccessTokenSilently().pipe(
            switchMap(token => {
                const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' });
                return this.http.post<any>(`${this.apiUrl}/users/admin-invite`, payload, { headers });
            })
        );
    }

    checkUserExists(email: string): Observable<{ exists: boolean; isActive: boolean; role: string | null }> {
        return this.http.get<any>(`${this.apiUrl}/users/check-exists`, { params: { email } });
    }
}
