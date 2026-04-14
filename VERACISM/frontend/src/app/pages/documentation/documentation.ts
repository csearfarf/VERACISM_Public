import { CommonModule } from '@angular/common';
import { Component, signal, computed, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Location } from '@angular/common';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DividerModule } from 'primeng/divider';
import { TooltipModule } from 'primeng/tooltip';
import { TourFabComponent } from '../../components/tour-fab/tour-fab.component';
import { DocsTourService } from '../../services/docs-tour.service';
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
    // ── Upload ────────────────────────────────────────────────────────────────
    {
        tag: 'Upload',
        icon: 'pi pi-upload',
        endpoints: [
            {
                id: 'v1-scan-upload',
                method: 'POST',
                path: '/scan-upload',
                summary: 'Upload and scan a document',
                description: 'Uploads one or more documents via API key. Runs the full multi-layer scan pipeline (ClamAV, YARA, PDF phishing analysis). Files that pass are encrypted and stored on Lighthouse/IPFS. Requires the write:reports scope.',
                auth: true,
                params: [
                    { name: 'FILES', in: 'body', required: true, type: 'binary', description: 'One or more files sent as multipart/form-data under the field name FILES (max 200 MB each).' },
                    { name: 'studentNumber', in: 'body', required: false, type: 'string', description: 'Student number to associate the document with. Must belong to your tenant.' }
                ],
                responseCodes: [
                    { code: 200, description: 'Scan complete — results array with per-file CID, threat level, and scan details' },
                    { code: 400, description: 'No files provided, invalid file size, or student not found' },
                    { code: 401, description: 'Missing or invalid API key' },
                    { code: 403, description: 'API key does not have the write:reports scope' },
                    { code: 413, description: 'File exceeds the 200 MB size limit' }
                ],
                sampleResponse: `{
  "requestId": "a1b2c3d4e5f6...",
  "tenantId": 1,
  "results": [
    {
      "file": "transcript_2025.pdf",
      "reportId": 43,
      "studentId": 15,
      "clamav": { "infected": false, "signature": null },
      "yara": { "isMatch": false, "matches": [] },
      "pdfAnalysis": { "isSuspicious": false, "riskScore": 0 },
      "threatLevel": "SAFE",
      "lighthouse": {
        "uploaded": true,
        "cid": "QmNewCidFromUpload..."
      },
      "sha256": "b5bb9d8014a0f9b1d61e21e796d78dc...",
      "verificationUrl": "/verify/QmNewCidFromUpload..."
    }
  ]
}`,
                codeExamples: {
                    curl: `curl -X POST "${BASE_URL}/scan-upload" \\
  -H "X-API-Key: your_api_key" \\
  -F "FILES=@transcript_2025.pdf" \\
  -F "studentNumber=2023-00123"`,
                    javascript: `const formData = new FormData();
formData.append('FILES', fileInput.files[0]);
formData.append('studentNumber', '2023-00123');

const res = await fetch('${BASE_URL}/scan-upload', {
  method: 'POST',
  headers: { 'X-API-Key': 'your_api_key' },
  body: formData
});
const report = await res.json();`,
                    python: `import requests

with open('transcript_2025.pdf', 'rb') as f:
    resp = requests.post(
        '${BASE_URL}/scan-upload',
        headers={'X-API-Key': 'your_api_key'},
        files={'FILES': f},
        data={'studentNumber': '2023-00123'}
    )
report = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/scan-upload');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, [
    'FILES' => new CURLFile('transcript_2025.pdf'),
    'studentNumber' => '2023-00123'
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$report = json_decode($response, true);`
                }
            }
        ]
    },
    // ── Reports ───────────────────────────────────────────────────────────────
    {
        tag: 'Reports',
        icon: 'pi pi-file',
        endpoints: [
            {
                id: 'v1-reports-cid',
                method: 'GET',
                path: '/reports/{cid}',
                summary: 'Get report by CID',
                description: 'Returns the scan report for a document identified by its Lighthouse CID. Only returns reports belonging to your tenant. Requires the read:reports scope.',
                auth: true,
                params: [
                    { name: 'cid', in: 'path', required: true, type: 'string', description: 'The Lighthouse IPFS Content Identifier returned when the document was uploaded.' }
                ],
                responseCodes: [
                    { code: 200, description: 'Report metadata and scan summary' },
                    { code: 401, description: 'Missing or invalid API key' },
                    { code: 403, description: 'API key does not have the read:reports scope' },
                    { code: 404, description: 'No report found for this CID in your tenant' }
                ],
                sampleResponse: `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "filename": "transcript_2025.pdf",
  "size": 1048576,
  "mimeType": "application/pdf",
  "threatLevel": "SAFE",
  "status": "complete",
  "uploadedAt": "2025-06-15T08:22:10Z",
  "verificationUrl": "/verify/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const report = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
    headers={'X-API-Key': 'your_api_key'}
)
report = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$report = json_decode($response, true);`
                }
            },
            {
                id: 'v1-reports-download',
                method: 'GET',
                path: '/reports/{cid}/download',
                summary: 'Download document by CID',
                description: 'Proxy-decrypts and streams the original document from Lighthouse storage. The file is returned with its original filename and MIME type. Only documents belonging to your tenant can be downloaded. Requires the read:reports scope.',
                auth: true,
                params: [
                    { name: 'cid', in: 'path', required: true, type: 'string', description: 'The Lighthouse IPFS Content Identifier.' }
                ],
                responseCodes: [
                    { code: 200, description: 'Raw file stream with original Content-Type and Content-Disposition headers' },
                    { code: 401, description: 'Missing or invalid API key' },
                    { code: 403, description: 'API key does not have the read:reports scope' },
                    { code: 404, description: 'No report found for this CID in your tenant' },
                    { code: 502, description: 'Lighthouse storage retrieval failed' }
                ],
                sampleResponse: `/* Binary file stream — save directly to disk */`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/download" \\
  -H "X-API-Key: your_api_key" \\
  -o transcript_2025.pdf`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/download',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const blob = await res.blob();
const url = URL.createObjectURL(blob);`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/download',
    headers={'X-API-Key': 'your_api_key'},
    stream=True
)
with open('transcript_2025.pdf', 'wb') as f:
    for chunk in resp.iter_content(chunk_size=8192):
        f.write(chunk)`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/download');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$file = curl_exec($ch);
curl_close($ch);
file_put_contents('transcript_2025.pdf', $file);`
                }
            },
            {
                id: 'v1-storage-status',
                method: 'GET',
                path: '/storage/{cid}/status',
                summary: 'IPFS storage status',
                description: 'Returns the Lighthouse/IPFS pinning status for a document. Use this to confirm a document is fully pinned and accessible on the decentralized storage network. Requires the read:reports scope.',
                auth: true,
                params: [
                    { name: 'cid', in: 'path', required: true, type: 'string', description: 'The Lighthouse IPFS Content Identifier.' }
                ],
                responseCodes: [
                    { code: 200, description: 'Storage status object' },
                    { code: 401, description: 'Missing or invalid API key' },
                    { code: 403, description: 'API key does not have the read:reports scope' },
                    { code: 404, description: 'No report found for this CID in your tenant' }
                ],
                sampleResponse: `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "status": "pinned",
  "accessible": true,
  "size": 1048576,
  "pinnedAt": "2025-06-15T08:22:50Z"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/storage/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/status" \\
  -H "X-API-Key: your_api_key"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/storage/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/status',
  { headers: { 'X-API-Key': 'your_api_key' } }
);
const status = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/storage/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/status',
    headers={'X-API-Key': 'your_api_key'}
)
status = resp.json()`,
                    php: `<?php
$ch = curl_init('${BASE_URL}/storage/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/status');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your_api_key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
$status = json_decode($response, true);`
                }
            }
        ]
    },
    // ── Verify ────────────────────────────────────────────────────────────────
    {
        tag: 'Verify',
        icon: 'pi pi-verified',
        endpoints: [
            {
                id: 'v1-verify',
                method: 'GET',
                path: '/verify',
                summary: 'Verify a document by CID',
                description: 'Public endpoint — no API key required. Confirms whether a document CID exists in the platform and returns its verification status, SHA-256 hash, and threat level. Useful for embedding verification checks in external systems.',
                auth: false,
                params: [
                    { name: 'cid', in: 'query', required: true, type: 'string', description: 'The Lighthouse IPFS Content Identifier to verify.' }
                ],
                responseCodes: [
                    { code: 200, description: 'Verification result — verified: true means the document is on record and fully processed' },
                    { code: 400, description: 'cid query parameter is missing' }
                ],
                sampleResponse: `{
  "verified": true,
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "threatLevel": "SAFE",
  "uploadedAt": "2025-06-15T08:22:10Z"
}`,
                codeExamples: {
                    curl: `curl -X GET "${BASE_URL}/verify?cid=QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"`,
                    javascript: `const res = await fetch(
  '${BASE_URL}/verify?cid=QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
);
const result = await res.json();`,
                    python: `import requests

resp = requests.get(
    '${BASE_URL}/verify',
    params={'cid': 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'}
)
result = resp.json()`,
                    php: `<?php
$cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
$ch = curl_init('${BASE_URL}/verify?cid=' . urlencode($cid));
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
    imports: [CommonModule, TagModule, ButtonModule, DividerModule, TooltipModule, RouterModule, TourFabComponent],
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
        <app-tour-fab (clicked)="startTour()" />
        <div class="docs-layout">
            <!-- ===================== LEFT SIDEBAR ===================== -->
            <aside id="docs-sidebar" class="docs-sidebar">
                <div id="docs-sidebar-header" class="docs-sidebar-header">
                    <button pButton [text]="true" [rounded]="true" icon="pi pi-arrow-left" size="small"
                            (click)="goBack()" class="mb-2 -ml-1" pTooltip="Go back" tooltipPosition="right"></button>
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
            <main id="docs-center" class="docs-center">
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
            <aside id="docs-right" class="docs-right">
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

    private tourService = inject(DocsTourService);

    constructor(private location: Location) {}

    startTour(): void { this.tourService.startTour(); }

    goBack(): void {
        this.location.back();
    }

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
