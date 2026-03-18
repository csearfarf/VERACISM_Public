import { CommonModule } from '@angular/common';
import { Component, signal, computed } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DividerModule } from 'primeng/divider';
import { TooltipModule } from 'primeng/tooltip';
// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

interface EndpointParam {
    name: string;
    in: 'path' | 'query' | 'header' | 'body';
    required: boolean;
    type: string;
    description: string;
}

interface ResponseCode {
    code: number;
    description: string;
}

interface Endpoint {
    id: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    path: string;
    summary: string;
    description: string;
    auth: boolean;
    params: EndpointParam[];
    responseCodes: ResponseCode[];
    sampleResponse: string;
    codeExamples: Record<string, string>;
}

interface EndpointGroup {
    tag: string;
    icon: string;
    endpoints: Endpoint[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BASE_URL = 'https://sb-api.ismanila.org/Veracism/api/v1';

const LANGUAGES: { key: string; label: string }[] = [
    { key: 'curl', label: 'cURL' },
    { key: 'javascript', label: 'Node' },
    { key: 'python', label: 'Python' },
    { key: 'php', label: 'PHP' }
];

// ---------------------------------------------------------------------------
// Endpoint Data
// ---------------------------------------------------------------------------

const ENDPOINT_GROUPS: EndpointGroup[] = [
    {
        tag: 'Reports',
        icon: 'pi pi-file',
        endpoints: [
            {
                id: 'reports-tenant',
                method: 'GET',
                path: '/api/Reports/tenant/{tenantId}',
                summary: 'List reports by tenant',
                description: 'Returns a paginated list of scan reports belonging to the specified tenant. Admin users can query any tenant; tenant users can only access their own.',
                auth: true,
                params: [
                    { name: 'tenantId', in: 'path', required: true, type: 'integer', description: 'The numeric tenant identifier' },
                    { name: 'page', in: 'query', required: false, type: 'integer', description: 'Page number (default: 1)' },
                    { name: 'pageSize', in: 'query', required: false, type: 'integer', description: 'Items per page (default: 10, max: 100)' }
                ],
                responseCodes: [
                    { code: 200, description: 'Paginated list of reports' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 403, description: 'Not authorized for this tenant' }
                ],
                sampleResponse: `{
  "data": [
    {
      "id": 42,
      "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "filename": "transcript_2025.pdf",
      "status": 2,
      "createdAt": "2025-06-15T08:22:10Z"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 87
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Reports/tenant/1?page=1&pageSize=10" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Reports/tenant/1?page=1&pageSize=10',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const data = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Reports/tenant/1',
    params={'page': 1, 'pageSize': 10},
    headers={'X-API-Key': 'your_api_key'}
)
data = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Reports/tenant/1?page=1&pageSize=10');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$data = json_decode($response, true);`
                }
            },
            {
                id: 'reports-user',
                method: 'GET',
                path: '/api/Reports/user/{userId}',
                summary: 'List reports by user',
                description: 'Returns scan reports uploaded by a specific user.',
                auth: true,
                params: [
                    { name: 'userId', in: 'path', required: true, type: 'string (GUID)', description: 'The user identifier' }
                ],
                responseCodes: [
                    { code: 200, description: 'List of reports' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 403, description: 'Not authorized to view this user\'s reports' }
                ],
                sampleResponse: `{
  "data": [
    {
      "id": 12,
      "cid": "QmT5NvUtoM5nWFfrQdVrFtvGfKFmG7AHE8P34isapyhCxX",
      "sha256": "a1b2c3d4e5f6...",
      "filename": "diploma.pdf",
      "status": 2,
      "createdAt": "2025-05-20T14:10:00Z"
    }
  ]
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Reports/user/abc-def-123" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Reports/user/abc-def-123',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const data = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Reports/user/abc-def-123',
    headers={'X-API-Key': 'your_api_key'}
)
data = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Reports/user/abc-def-123');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$data = json_decode($response, true);`
                }
            },
            {
                id: 'reports-my',
                method: 'GET',
                path: '/api/Reports/my-reports',
                summary: 'My reports',
                description: 'Returns the currently authenticated user\'s own scan reports with pagination.',
                auth: true,
                params: [
                    { name: 'page', in: 'query', required: false, type: 'integer', description: 'Page number (default: 1)' },
                    { name: 'pageSize', in: 'query', required: false, type: 'integer', description: 'Items per page (default: 10, max: 100)' }
                ],
                responseCodes: [
                    { code: 200, description: 'Paginated list of your reports' },
                    { code: 401, description: 'Missing or invalid credentials' }
                ],
                sampleResponse: `{
  "data": [
    {
      "id": 5,
      "cid": "QmRzg7fcXFq7v8pHTab3vhWYEzNNBJpKDG9A1ZxfWaNfEh",
      "sha256": "f8e2a1b9c3d4...",
      "filename": "grades_sem1.pdf",
      "status": 2,
      "createdAt": "2025-07-01T09:15:30Z"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 3
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Reports/my-reports?page=1&pageSize=10" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Reports/my-reports?page=1&pageSize=10',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const data = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Reports/my-reports',
    params={'page': 1, 'pageSize': 10},
    headers={'X-API-Key': 'your_api_key'}
)
data = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Reports/my-reports?page=1&pageSize=10');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$data = json_decode($response, true);`
                }
            },
            {
                id: 'reports-detail',
                method: 'GET',
                path: '/api/Reports/{reportId}',
                summary: 'Get report detail',
                description: 'Returns the full scan report including all scan results (ClamAV, YARA, PDF phishing analysis), file metadata, and storage CID.',
                auth: true,
                params: [
                    { name: 'reportId', in: 'path', required: true, type: 'integer', description: 'The report identifier' }
                ],
                responseCodes: [
                    { code: 200, description: 'Full report object' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 403, description: 'Not authorized to view this report' },
                    { code: 404, description: 'Report not found' }
                ],
                sampleResponse: `{
  "id": 42,
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "filename": "transcript_2025.pdf",
  "fileSize": 1048576,
  "mimeType": "application/pdf",
  "status": 2,
  "threatLevel": "SAFE",
  "scanResults": [
    { "engine": "ClamAV", "result": "clean", "details": null },
    { "engine": "YARA", "result": "clean", "ruleName": null },
    { "engine": "PdfPhishing", "result": "clean", "details": null }
  ],
  "createdAt": "2025-06-15T08:22:10Z",
  "createdBy": "user@example.com"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Reports/42" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Reports/42',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const report = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Reports/42',
    headers={'X-API-Key': 'your_api_key'}
)
report = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Reports/42');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$report = json_decode($response, true);`
                }
            }
        ]
    },
    {
        tag: 'Scan',
        icon: 'pi pi-shield',
        endpoints: [
            {
                id: 'scan-upload',
                method: 'POST',
                path: '/api/scan/scan-upload',
                summary: 'Upload and scan a document',
                description: 'Uploads a document for multi-layer security scanning (ClamAV, YARA, PDF phishing analysis). If the file passes, it is encrypted and stored on Lighthouse/IPFS. Returns the scan report with CID.',
                auth: true,
                params: [
                    { name: 'file', in: 'body', required: true, type: 'binary', description: 'The document file (multipart/form-data, max 200 MB)' },
                    { name: 'studentId', in: 'body', required: false, type: 'integer', description: 'Student record to associate with this document' }
                ],
                responseCodes: [
                    { code: 200, description: 'Scan report with CID and results' },
                    { code: 400, description: 'No file provided or invalid form data' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 413, description: 'File exceeds size limit' },
                    { code: 422, description: 'Malware detected — file rejected' }
                ],
                sampleResponse: `{
  "id": 43,
  "cid": "QmNewCidFromUpload...",
  "sha256": "b5bb9d8014a0f9b1d61e21e796d78dc...",
  "filename": "certificate.pdf",
  "fileSize": 524288,
  "status": 1,
  "threatLevel": "SAFE",
  "scanResults": [
    { "engine": "ClamAV", "result": "clean" },
    { "engine": "YARA", "result": "clean" },
    { "engine": "PdfPhishing", "result": "clean" }
  ],
  "createdAt": "2025-07-10T12:00:00Z"
}`,
                codeExamples: {
                    curl: `curl -X POST "${BASE_URL}/api/scan/scan-upload" \\
  -H "X-API-Key: your_api_key" \\
  -F "file=@certificate.pdf" \\
  -F "studentId=15"`,
                    javascript: `const formData = new FormData();
formData.append('file', fileInput.files[0]);
formData.append('studentId', '15');

const res = await fetch('${BASE_URL}/api/scan/scan-upload', {
  method: 'POST',
  headers: { 'X-API-Key': 'your_api_key' },
  body: formData
});
const report = await res.json();`,
                    python: `import requests

with open('certificate.pdf', 'rb') as f:
    resp = requests.post(
        '${BASE_URL}/api/scan/scan-upload',
        headers={'X-API-Key': 'your_api_key'},
        files={'file': f},
        data={'studentId': 15}
    )
report = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/scan/scan-upload');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, [
    'file' => new CURLFile('certificate.pdf'),
    'studentId' => 15
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$report = json_decode($response, true);`
                }
            }
        ]
    },
    {
        tag: 'Verify',
        icon: 'pi pi-verified',
        endpoints: [
            {
                id: 'verify-info',
                method: 'GET',
                path: '/api/Verify/info/{cid}',
                summary: 'Public report metadata',
                description: 'Returns public metadata for a document by its CID. No authentication required. Used by the public verification portal.',
                auth: false,
                params: [
                    { name: 'cid', in: 'path', required: true, type: 'string', description: 'IPFS Content Identifier' }
                ],
                responseCodes: [
                    { code: 200, description: 'Report metadata' },
                    { code: 404, description: 'No report found for this CID' }
                ],
                sampleResponse: `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "filename": "transcript_2025.pdf",
  "mimeType": "application/pdf",
  "fileSize": 1048576,
  "threatLevel": "SAFE",
  "status": 2,
  "createdAt": "2025-06-15T08:22:10Z",
  "tenantName": "UP Open University"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Verify/info/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Verify/info/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
);
const info = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Verify/info/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
)
info = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Verify/info/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$info = json_decode($response, true);`
                }
            },
            {
                id: 'verify-log',
                method: 'GET',
                path: '/api/Verify/log/{cid}',
                summary: 'Verification history',
                description: 'Returns the verification log entries for a document. Each entry records a verification check including SHA-256 comparison and optional Filfox blockchain cross-reference.',
                auth: false,
                params: [
                    { name: 'cid', in: 'path', required: true, type: 'string', description: 'IPFS Content Identifier' }
                ],
                responseCodes: [
                    { code: 200, description: 'Array of verification log entries' },
                    { code: 404, description: 'No log found for this CID' }
                ],
                sampleResponse: `[
  {
    "id": 1,
    "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
    "sha256Checked": true,
    "isMatch": true,
    "filfoxRef": "bafy2bzace...",
    "checkedAt": "2025-07-01T10:00:00Z",
    "checkedBy": "public"
  }
]`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Verify/log/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Verify/log/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
);
const logs = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Verify/log/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
)
logs = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Verify/log/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$logs = json_decode($response, true);`
                }
            },
            {
                id: 'verify-deals',
                method: 'GET',
                path: '/api/Verify/deals/{cid}',
                summary: 'Lighthouse deal status',
                description: 'Returns the Lighthouse/Filecoin storage deal status for the document. Shows pinning and replication information from the decentralized storage network.',
                auth: false,
                params: [
                    { name: 'cid', in: 'path', required: true, type: 'string', description: 'IPFS Content Identifier' }
                ],
                responseCodes: [
                    { code: 200, description: 'Deal status object' },
                    { code: 404, description: 'No deals found for this CID' }
                ],
                sampleResponse: `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "status": "pinned",
  "dealId": "12345",
  "miner": "f01234",
  "size": 1048576,
  "createdAt": "2025-06-15T08:22:50Z"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Verify/deals/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Verify/deals/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
);
const deals = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Verify/deals/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
)
deals = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Verify/deals/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$deals = json_decode($response, true);`
                }
            },
            {
                id: 'verify-check',
                method: 'GET',
                path: '/api/Verify/check/{cid}',
                summary: 'Live SHA-256 verification',
                description: 'Performs a live integrity check by re-downloading the document from Lighthouse, computing its SHA-256 hash, and comparing it against the stored hash. Requires authentication.',
                auth: true,
                params: [
                    { name: 'cid', in: 'path', required: true, type: 'string', description: 'IPFS Content Identifier' }
                ],
                responseCodes: [
                    { code: 200, description: 'Verification result with match status' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 404, description: 'No report found for this CID' }
                ],
                sampleResponse: `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "storedHash": "e3b0c44298fc1c149afbf4c8996fb924...",
  "computedHash": "e3b0c44298fc1c149afbf4c8996fb924...",
  "isMatch": true,
  "verifiedAt": "2025-07-10T14:30:00Z"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Verify/check/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/api/Verify/check/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const result = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Verify/check/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
    headers={'X-API-Key': 'your_api_key'}
)
result = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Verify/check/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$result = json_decode($response, true);`
                }
            }
        ]
    }
];

/* Tenants, Users, Roles removed — internal/admin only, not part of public API
const _REMOVED: any[] = [
    {
        tag: 'Tenants',
        icon: 'pi pi-building',
        endpoints: [
            {
                id: 'tenants-list',
                method: 'GET',
                path: '/api/Tenants',
                summary: 'List all tenants',
                description: 'Returns the list of all registered tenants (institutions). Restricted to admin users only.',
                auth: true,
                params: [],
                responseCodes: [
                    { code: 200, description: 'Array of tenant objects' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 403, description: 'Admin role required' }
                ],
                sampleResponse: `[
  {
    "id": 1,
    "code": "UPOU",
    "name": "UP Open University",
    "isActive": true
  },
  {
    "id": 2,
    "code": "UPD",
    "name": "UP Diliman",
    "isActive": true
  }
]`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Tenants" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch('${BASE_URL}/api/Tenants', {
  headers: { 'X-API-Key': 'your_api_key' }
});
const tenants = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Tenants',
    headers={'X-API-Key': 'your_api_key'}
)
tenants = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Tenants');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$tenants = json_decode($response, true);`
                }
            },
            {
                id: 'tenants-detail',
                method: 'GET',
                path: '/api/Tenants/{id}',
                summary: 'Get tenant detail',
                description: 'Returns details of a specific tenant by ID.',
                auth: true,
                params: [
                    { name: 'id', in: 'path', required: true, type: 'integer', description: 'The tenant identifier' }
                ],
                responseCodes: [
                    { code: 200, description: 'Tenant object' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 404, description: 'Tenant not found' }
                ],
                sampleResponse: `{
  "id": 1,
  "code": "UPOU",
  "name": "UP Open University",
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Tenants/1" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch('${BASE_URL}/api/Tenants/1', {
  headers: { 'X-API-Key': 'your_api_key' }
});
const tenant = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Tenants/1',
    headers={'X-API-Key': 'your_api_key'}
)
tenant = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Tenants/1');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$tenant = json_decode($response, true);`
                }
            }
        ]
    },
    {
        tag: 'Users',
        icon: 'pi pi-users',
        endpoints: [
            {
                id: 'users-list',
                method: 'GET',
                path: '/api/users',
                summary: 'List users',
                description: 'Returns the list of registered platform users. Admin users see all users; tenant users see only users in their tenant.',
                auth: true,
                params: [],
                responseCodes: [
                    { code: 200, description: 'Array of user objects' },
                    { code: 401, description: 'Missing or invalid credentials' }
                ],
                sampleResponse: `[
  {
    "id": "a1b2c3d4-...",
    "email": "admin@upou.edu.ph",
    "displayName": "Admin User",
    "role": "Admin",
    "tenantId": 1
  }
]`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/users" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch('${BASE_URL}/api/users', {
  headers: { 'X-API-Key': 'your_api_key' }
});
const users = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/users',
    headers={'X-API-Key': 'your_api_key'}
)
users = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/users');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$users = json_decode($response, true);`
                }
            },
            {
                id: 'users-register',
                method: 'POST',
                path: '/api/users/register',
                summary: 'Register user',
                description: 'Registers a new user on the platform. Typically called after Auth0 signup to sync the user record locally.',
                auth: true,
                params: [
                    { name: 'email', in: 'body', required: true, type: 'string', description: 'User email address' },
                    { name: 'displayName', in: 'body', required: true, type: 'string', description: 'User display name' },
                    { name: 'role', in: 'body', required: true, type: 'string', description: 'Role: Admin, TenantAdmin, TenantUser' },
                    { name: 'tenantId', in: 'body', required: true, type: 'integer', description: 'Tenant to assign the user to' }
                ],
                responseCodes: [
                    { code: 200, description: 'Created user object' },
                    { code: 400, description: 'Invalid registration data' },
                    { code: 401, description: 'Missing or invalid credentials' },
                    { code: 409, description: 'User already exists' }
                ],
                sampleResponse: `{
  "id": "e5f6g7h8-...",
  "email": "newuser@upou.edu.ph",
  "displayName": "New User",
  "role": "TenantUser",
  "tenantId": 1,
  "createdAt": "2025-07-10T12:00:00Z"
}`,
                codeExamples: {
                    curl: `curl -X POST "${BASE_URL}/api/users/register" \\
  -H "X-API-Key: your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "newuser@upou.edu.ph",
    "displayName": "New User",
    "role": "TenantUser",
    "tenantId": 1
  }'`,
                    javascript: `const res = await fetch('${BASE_URL}/api/users/register', {
  method: 'POST',
  headers: {
    'X-API-Key': 'your_api_key',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email: 'newuser@upou.edu.ph',
    displayName: 'New User',
    role: 'TenantUser',
    tenantId: 1
  })
});
const user = await res.json();`,
                    python: `import requests

resp = requests.post(
    '${BASE_URL}/api/users/register',
    headers={
        'X-API-Key': 'your_api_key',
        'Content-Type': 'application/json'
    },
    json={
        'email': 'newuser@upou.edu.ph',
        'displayName': 'New User',
        'role': 'TenantUser',
        'tenantId': 1
    }
)
user = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/users/register');
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'X-API-Key: your_api_key',
    'Content-Type: application/json'
]);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
    'email' => 'newuser@upou.edu.ph',
    'displayName' => 'New User',
    'role' => 'TenantUser',
    'tenantId' => 1
]));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$user = json_decode($response, true);`
                }
            }
        ]
    },
    {
        tag: 'Roles',
        icon: 'pi pi-lock',
        endpoints: [
            {
                id: 'roles-list',
                method: 'GET',
                path: '/api/Roles',
                summary: 'List roles',
                description: 'Returns all available platform roles and their descriptions.',
                auth: true,
                params: [],
                responseCodes: [
                    { code: 200, description: 'Array of role objects' },
                    { code: 401, description: 'Missing or invalid credentials' }
                ],
                sampleResponse: `[
  { "id": 1, "code": "Admin", "description": "Full platform administrator" },
  { "id": 2, "code": "TenantAdmin", "description": "Tenant-level administrator" },
  { "id": 3, "code": "TenantUser", "description": "Standard tenant user" }
]`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/api/Roles" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch('${BASE_URL}/api/Roles', {
  headers: { 'X-API-Key': 'your_api_key' }
});
const roles = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/api/Roles',
    headers={'X-API-Key': 'your_api_key'}
)
roles = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/api/Roles');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$roles = json_decode($response, true);`
                }
            }
        ]
    }
]; */

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

@Component({
    selector: 'app-documentation',
    standalone: true,
    imports: [CommonModule, TagModule, ButtonModule, DividerModule, TooltipModule],
    styles: [`
        :host {
            display: block;
            height: 100vh;
            overflow: hidden;
        }

        .docs-layout {
            display: flex;
            height: 100vh;
            overflow: hidden;
            background: var(--p-surface-0);
        }

        /* ---- Left Sidebar ---- */
        .docs-sidebar {
            width: 280px;
            min-width: 280px;
            height: 100vh;
            overflow-y: auto;
            border-right: 1px solid var(--p-surface-200);
            background: var(--p-surface-50);
            padding: 0;
        }

        .docs-sidebar-header {
            padding: 1.25rem 1.25rem 1rem;
            border-bottom: 1px solid var(--p-surface-200);
        }

        .docs-sidebar-header h2 {
            font-size: 1.125rem;
            font-weight: 700;
            color: var(--p-surface-900);
            margin: 0;
        }

        .docs-sidebar-header p {
            font-size: 0.75rem;
            color: var(--p-surface-500);
            margin: 0.25rem 0 0;
        }

        .sidebar-group {
            border-bottom: 1px solid var(--p-surface-200);
        }

        .sidebar-group-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0.625rem 1.25rem;
            cursor: pointer;
            user-select: none;
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--p-surface-600);
            transition: background-color 0.15s;
        }

        .sidebar-group-header:hover {
            background: var(--p-surface-100);
        }

        .sidebar-group-header i.chevron {
            font-size: 0.625rem;
            transition: transform 0.2s;
        }

        .sidebar-group-header i.chevron.expanded {
            transform: rotate(90deg);
        }

        .sidebar-endpoint {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.4375rem 1.25rem 0.4375rem 1.5rem;
            cursor: pointer;
            font-size: 0.8125rem;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            color: var(--p-surface-700);
            border-left: 3px solid transparent;
            transition: all 0.15s;
            line-height: 1.4;
        }

        .sidebar-endpoint:hover {
            background: var(--p-surface-100);
        }

        .sidebar-endpoint.active {
            background: var(--p-primary-50);
            color: var(--p-primary-700);
            font-weight: 600;
        }

        .sidebar-endpoint.active.method-get {
            border-left-color: var(--p-green-500);
        }

        .sidebar-endpoint.active.method-post {
            border-left-color: var(--p-blue-500);
        }

        .sidebar-endpoint.active.method-delete {
            border-left-color: var(--p-red-500);
        }

        .method-badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 2.75rem;
            padding: 0.125rem 0.375rem;
            border-radius: 0.25rem;
            font-size: 0.625rem;
            font-weight: 700;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            text-transform: uppercase;
            letter-spacing: 0.02em;
            flex-shrink: 0;
        }

        .method-badge.get {
            background: var(--p-green-100);
            color: var(--p-green-700);
        }

        .method-badge.post {
            background: var(--p-blue-100);
            color: var(--p-blue-700);
        }

        .method-badge.delete {
            background: var(--p-red-100);
            color: var(--p-red-700);
        }

        .endpoint-path {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        /* ---- Center Panel ---- */
        .docs-center {
            flex: 1;
            overflow-y: auto;
            padding: 2rem 2.5rem;
            background: var(--p-surface-0);
        }

        .center-title {
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--p-surface-900);
            margin: 0 0 0.5rem;
        }

        .center-description {
            font-size: 0.9375rem;
            color: var(--p-surface-600);
            line-height: 1.6;
            margin: 0 0 1.5rem;
        }

        .url-bar {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            padding: 0.75rem 1rem;
            background: var(--p-surface-50);
            border: 1px solid var(--p-surface-200);
            border-radius: 0.5rem;
            margin-bottom: 2rem;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.875rem;
        }

        .url-bar .method-label {
            font-weight: 700;
            font-size: 0.8125rem;
            padding: 0.25rem 0.625rem;
            border-radius: 0.25rem;
        }

        .url-bar .method-label.get {
            background: var(--p-green-100);
            color: var(--p-green-700);
        }

        .url-bar .method-label.post {
            background: var(--p-blue-100);
            color: var(--p-blue-700);
        }

        .url-bar .method-label.delete {
            background: var(--p-red-100);
            color: var(--p-red-700);
        }

        .url-bar .url-text {
            color: var(--p-surface-700);
            word-break: break-all;
        }

        .section-heading {
            font-size: 0.875rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--p-surface-500);
            margin: 0 0 0.75rem;
            padding-bottom: 0.5rem;
            border-bottom: 1px solid var(--p-surface-200);
        }

        .params-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 2rem;
        }

        .params-table th {
            text-align: left;
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--p-surface-500);
            padding: 0.5rem 0.75rem;
            border-bottom: 2px solid var(--p-surface-200);
        }

        .params-table td {
            padding: 0.625rem 0.75rem;
            border-bottom: 1px solid var(--p-surface-100);
            font-size: 0.875rem;
            color: var(--p-surface-700);
            vertical-align: top;
        }

        .params-table .param-name {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-weight: 600;
            color: var(--p-surface-900);
        }

        .params-table .param-type {
            font-size: 0.75rem;
            color: var(--p-surface-500);
        }

        .response-code-row {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            padding: 0.5rem 0;
            border-bottom: 1px solid var(--p-surface-100);
        }

        .response-code-row:last-child {
            border-bottom: none;
        }

        .status-dot {
            width: 0.5rem;
            height: 0.5rem;
            border-radius: 50%;
            flex-shrink: 0;
        }

        .status-dot.success {
            background: var(--p-green-500);
        }

        .status-dot.error {
            background: var(--p-red-500);
        }

        .status-code {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-weight: 600;
            font-size: 0.875rem;
            min-width: 2.5rem;
        }

        .status-desc {
            font-size: 0.875rem;
            color: var(--p-surface-600);
        }

        .sample-response {
            background: #1e293b;
            color: #e2e8f0;
            padding: 1rem 1.25rem;
            border-radius: 0.5rem;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.8125rem;
            line-height: 1.6;
            overflow-x: auto;
            white-space: pre;
            margin-bottom: 2rem;
        }

        /* ---- Right Panel ---- */
        .docs-right {
            width: 400px;
            min-width: 400px;
            height: 100vh;
            overflow-y: auto;
            background: #1e293b;
            padding: 2rem 1.5rem;
            border-left: 1px solid var(--p-surface-700);
        }

        .lang-tabs {
            display: flex;
            gap: 0;
            margin-bottom: 0;
            border-bottom: 1px solid #334155;
        }

        .lang-tab {
            padding: 0.5rem 1rem;
            font-size: 0.8125rem;
            font-weight: 500;
            color: #94a3b8;
            cursor: pointer;
            border-bottom: 2px solid transparent;
            transition: all 0.15s;
            background: none;
            border-top: none;
            border-left: none;
            border-right: none;
            user-select: none;
        }

        .lang-tab:hover {
            color: #e2e8f0;
        }

        .lang-tab.active {
            color: #60a5fa;
            border-bottom-color: #60a5fa;
        }

        .code-block {
            background: #0f172a;
            color: #e2e8f0;
            padding: 1rem 1.25rem;
            border-radius: 0 0 0.5rem 0.5rem;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.8125rem;
            line-height: 1.6;
            overflow-x: auto;
            white-space: pre;
            margin-bottom: 1.5rem;
        }

        .right-section-label {
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #94a3b8;
            margin: 1.5rem 0 0.75rem;
        }

        .right-response-row {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.375rem 0;
        }

        .right-status-dot {
            width: 0.5rem;
            height: 0.5rem;
            border-radius: 50%;
            flex-shrink: 0;
        }

        .right-status-dot.success {
            background: #22c55e;
        }

        .right-status-dot.error {
            background: #ef4444;
        }

        .right-status-code {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-weight: 600;
            font-size: 0.8125rem;
            color: #e2e8f0;
        }

        .right-status-desc {
            font-size: 0.8125rem;
            color: #94a3b8;
        }

        .auth-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            padding: 0.25rem 0.75rem;
            border-radius: 1rem;
            font-size: 0.75rem;
            font-weight: 600;
        }

        .auth-badge.required {
            background: #fef3c7;
            color: #92400e;
        }

        .auth-badge.public {
            background: #d1fae5;
            color: #065f46;
        }

        .copy-button {
            position: absolute;
            top: 0.5rem;
            right: 0.5rem;
        }

        /* Responsive: hide right panel on smaller screens */
        @media (max-width: 1200px) {
            .docs-right {
                display: none;
            }
        }

        @media (max-width: 768px) {
            .docs-sidebar {
                display: none;
            }
        }

        /* Scrollbar styling */
        .docs-sidebar::-webkit-scrollbar,
        .docs-center::-webkit-scrollbar,
        .docs-right::-webkit-scrollbar {
            width: 6px;
        }

        .docs-sidebar::-webkit-scrollbar-thumb,
        .docs-center::-webkit-scrollbar-thumb {
            background: var(--p-surface-300);
            border-radius: 3px;
        }

        .docs-right::-webkit-scrollbar-thumb {
            background: #475569;
            border-radius: 3px;
        }

        .no-params-msg {
            font-size: 0.875rem;
            color: var(--p-surface-500);
            font-style: italic;
            margin-bottom: 2rem;
        }

        .try-button-wrapper {
            margin-bottom: 1rem;
        }
    `],
    template: `
        <div class="docs-layout">
            <!-- ===================== LEFT SIDEBAR ===================== -->
            <aside class="docs-sidebar">
                <div class="docs-sidebar-header">
                    <h2>VERACISM API</h2>
                    <p>v1 Reference</p>
                </div>

                @for (group of groups; track group.tag) {
                    <div class="sidebar-group">
                        <div class="sidebar-group-header" (click)="toggleGroup(group.tag)">
                            <span>
                                <i [class]="group.icon" style="margin-right: 0.375rem; font-size: 0.75rem;"></i>
                                {{ group.tag }}
                            </span>
                            <i class="pi pi-chevron-right chevron"
                               [class.expanded]="expandedGroups().has(group.tag)"></i>
                        </div>
                        @if (expandedGroups().has(group.tag)) {
                            @for (ep of group.endpoints; track ep.id) {
                                <div class="sidebar-endpoint"
                                     [class.active]="selectedEndpoint()?.id === ep.id"
                                     [class.method-get]="ep.method === 'GET'"
                                     [class.method-post]="ep.method === 'POST'"
                                     [class.method-delete]="ep.method === 'DELETE'"
                                     (click)="selectEndpoint(ep)">
                                    <span class="method-badge"
                                          [class.get]="ep.method === 'GET'"
                                          [class.post]="ep.method === 'POST'"
                                          [class.delete]="ep.method === 'DELETE'">
                                        {{ ep.method }}
                                    </span>
                                    <span class="endpoint-path">{{ ep.path }}</span>
                                </div>
                            }
                        }
                    </div>
                }
            </aside>

            <!-- ===================== CENTER PANEL ===================== -->
            <main class="docs-center">
                @if (selectedEndpoint(); as ep) {
                    <h1 class="center-title">{{ ep.summary }}</h1>

                    <div class="flex items-center gap-2 mb-4">
                        <span class="auth-badge" [class.required]="ep.auth" [class.public]="!ep.auth">
                            <i [class]="ep.auth ? 'pi pi-lock' : 'pi pi-lock-open'" style="font-size: 0.75rem;"></i>
                            {{ ep.auth ? 'Auth Required' : 'Public' }}
                        </span>
                    </div>

                    <p class="center-description">{{ ep.description }}</p>

                    <!-- URL Bar -->
                    <div class="url-bar">
                        <span class="method-label"
                              [class.get]="ep.method === 'GET'"
                              [class.post]="ep.method === 'POST'"
                              [class.delete]="ep.method === 'DELETE'">
                            {{ ep.method }}
                        </span>
                        <span class="url-text">{{ baseUrl }}{{ ep.path }}</span>
                    </div>

                    <!-- Path Parameters -->
                    @if (getParamsByType(ep, 'path').length > 0) {
                        <h3 class="section-heading">Path Parameters</h3>
                        <table class="params-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Required</th>
                                    <th>Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (p of getParamsByType(ep, 'path'); track p.name) {
                                    <tr>
                                        <td class="param-name">{{ p.name }}</td>
                                        <td class="param-type">{{ p.type }}</td>
                                        <td>
                                            <p-tag [value]="p.required ? 'required' : 'optional'"
                                                   [severity]="p.required ? 'danger' : 'secondary'"
                                                   styleClass="text-xs" />
                                        </td>
                                        <td>{{ p.description }}</td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                    }

                    <!-- Query Parameters -->
                    @if (getParamsByType(ep, 'query').length > 0) {
                        <h3 class="section-heading">Query Parameters</h3>
                        <table class="params-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Required</th>
                                    <th>Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (p of getParamsByType(ep, 'query'); track p.name) {
                                    <tr>
                                        <td class="param-name">{{ p.name }}</td>
                                        <td class="param-type">{{ p.type }}</td>
                                        <td>
                                            <p-tag [value]="p.required ? 'required' : 'optional'"
                                                   [severity]="p.required ? 'danger' : 'secondary'"
                                                   styleClass="text-xs" />
                                        </td>
                                        <td>{{ p.description }}</td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                    }

                    <!-- Body Parameters -->
                    @if (getParamsByType(ep, 'body').length > 0) {
                        <h3 class="section-heading">Request Body</h3>
                        <table class="params-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Required</th>
                                    <th>Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (p of getParamsByType(ep, 'body'); track p.name) {
                                    <tr>
                                        <td class="param-name">{{ p.name }}</td>
                                        <td class="param-type">{{ p.type }}</td>
                                        <td>
                                            <p-tag [value]="p.required ? 'required' : 'optional'"
                                                   [severity]="p.required ? 'danger' : 'secondary'"
                                                   styleClass="text-xs" />
                                        </td>
                                        <td>{{ p.description }}</td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                    }

                    <!-- Headers -->
                    @if (ep.auth) {
                        <h3 class="section-heading">Headers</h3>
                        <table class="params-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Required</th>
                                    <th>Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td class="param-name">X-API-Key</td>
                                    <td class="param-type">string</td>
                                    <td>
                                        <p-tag value="required" severity="danger" styleClass="text-xs" />
                                    </td>
                                    <td>Your API key for authentication</td>
                                </tr>
                            </tbody>
                        </table>
                    }

                    <!-- Response Codes -->
                    <h3 class="section-heading">Response Codes</h3>
                    <div class="mb-6">
                        @for (rc of ep.responseCodes; track rc.code) {
                            <div class="response-code-row">
                                <span class="status-dot" [class.success]="rc.code < 300" [class.error]="rc.code >= 300"></span>
                                <span class="status-code">{{ rc.code }}</span>
                                <span class="status-desc">{{ rc.description }}</span>
                            </div>
                        }
                    </div>

                    <!-- Sample Response -->
                    <h3 class="section-heading">Sample Response</h3>
                    <div class="sample-response">{{ ep.sampleResponse }}</div>
                } @else {
                    <!-- Welcome state -->
                    <div class="flex flex-col items-center justify-center" style="min-height: 60vh;">
                        <i class="pi pi-book" style="font-size: 3rem; color: var(--p-surface-300); margin-bottom: 1.5rem;"></i>
                        <h2 style="font-size: 1.5rem; font-weight: 700; color: var(--p-surface-900); margin: 0 0 0.5rem;">
                            VERACISM API Reference
                        </h2>
                        <p style="font-size: 0.9375rem; color: var(--p-surface-500); max-width: 28rem; text-align: center; line-height: 1.6;">
                            Select an endpoint from the sidebar to view its full documentation, parameters, sample responses, and code examples.
                        </p>
                        <div class="url-bar mt-6" style="max-width: 32rem;">
                            <span class="method-label get">BASE</span>
                            <span class="url-text">{{ baseUrl }}</span>
                        </div>
                    </div>
                }
            </main>

            <!-- ===================== RIGHT PANEL ===================== -->
            <aside class="docs-right">
                @if (selectedEndpoint(); as ep) {
                    <!-- Language Tabs -->
                    <div class="lang-tabs">
                        @for (lang of languages; track lang.key) {
                            <button class="lang-tab"
                                    [class.active]="selectedLang() === lang.key"
                                    (click)="selectLang(lang.key)">
                                {{ lang.label }}
                            </button>
                        }
                    </div>

                    <!-- Code Block -->
                    <div style="position: relative;">
                        <div class="code-block">{{ ep.codeExamples[selectedLang()] }}</div>
                    </div>

                    <!-- Response section -->
                    <div class="right-section-label">Responses</div>
                    @for (rc of ep.responseCodes; track rc.code) {
                        <div class="right-response-row">
                            <span class="right-status-dot" [class.success]="rc.code < 300" [class.error]="rc.code >= 300"></span>
                            <span class="right-status-code">{{ rc.code }}</span>
                            <span class="right-status-desc">{{ rc.description }}</span>
                        </div>
                    }
                } @else {
                    <!-- Empty right panel -->
                    <div class="flex flex-col items-center justify-center" style="min-height: 40vh;">
                        <i class="pi pi-code" style="font-size: 2rem; color: #475569; margin-bottom: 1rem;"></i>
                        <p style="font-size: 0.875rem; color: #94a3b8; text-align: center;">
                            Select an endpoint to see code examples
                        </p>
                    </div>
                }
            </aside>
        </div>
    `
})
export class Documentation {
    readonly groups = ENDPOINT_GROUPS;
    readonly languages = LANGUAGES;
    readonly baseUrl = BASE_URL;

    selectedEndpoint = signal<Endpoint | null>(null);
    selectedLang = signal<string>('curl');
    expandedGroups = signal<Set<string>>(new Set(ENDPOINT_GROUPS.map(g => g.tag)));

    toggleGroup(tag: string): void {
        const current = new Set(this.expandedGroups());
        if (current.has(tag)) {
            current.delete(tag);
        } else {
            current.add(tag);
        }
        this.expandedGroups.set(current);
    }

    selectEndpoint(ep: Endpoint): void {
        this.selectedEndpoint.set(ep);
    }

    selectLang(lang: string): void {
        this.selectedLang.set(lang);
    }

    getParamsByType(ep: Endpoint, type: string): EndpointParam[] {
        return ep.params.filter(p => p.in === type);
    }
}
