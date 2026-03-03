import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { DocumentationNav } from './components/documentation-nav';
import { ApiOverview } from './components/api-overview';
import { ApiAuthentication } from './components/api-authentication';
import { ApiEndpoint, CodeExample, Parameter } from './components/api-endpoint';
import { RateLimits } from './components/rate-limits';
import { ErrorCodes } from './components/error-codes';

@Component({
    selector: 'app-documentation',
    standalone: true,
    imports: [CommonModule, DocumentationNav, ApiOverview, ApiAuthentication, ApiEndpoint, RateLimits, ErrorCodes],
    template: `
        <div class="grid grid-cols-12 gap-4 mt-4 mb-4">
            <div class="col-span-12 lg:col-span-3">
                <app-documentation-nav 
                    [activeSection]="activeSection" 
                    (sectionSelected)="selectSection($event)">
                </app-documentation-nav>
            </div>

            <div class="col-span-12 lg:col-span-9">
                <div class="flex flex-col gap-6">
                    <app-api-overview></app-api-overview>
                    <app-api-authentication></app-api-authentication>

                    <app-api-endpoint
                        sectionId="post-reports"
                        method="POST"
                        endpoint="/reports"
                        description="Upload a file for scanning and storage. The file will be scanned with YARA rules and ClamAV, then stored on IPFS if clean."
                        [parameters]="postReportsParams"
                        parameterType="Request"
                        [responseExample]="postReportsResponse"
                        [codeExamples]="postReportsCode"
                        noteTitle="Rate Limit"
                        noteText="100 uploads per hour per API key">
                    </app-api-endpoint>

                    <app-api-endpoint
                        sectionId="get-report"
                        method="GET"
                        endpoint="/reports/{cid}"
                        description="Retrieve detailed scan report for a specific file by its Content ID (CID)."
                        [parameters]="getReportParams"
                        parameterType="Path"
                        [responseExample]="getReportResponse"
                        [codeExamples]="getReportCode">
                    </app-api-endpoint>

                    <app-api-endpoint
                        sectionId="verify"
                        method="GET"
                        endpoint="/verify"
                        description="Quick verification endpoint to check if a file with a specific CID exists and is verified in the system."
                        [parameters]="verifyParams"
                        parameterType="Query"
                        [responseExample]="verifyResponse"
                        [codeExamples]="verifyCode"
                        noteTitle="Public Endpoint"
                        noteText="This endpoint can be accessed without authentication for public verification."
                        noteClass="bg-blue-50 dark:bg-blue-900/20 border-blue-500"
                        noteTextClass="text-blue-900 dark:text-blue-300"
                        noteBodyClass="text-blue-800 dark:text-blue-200">
                    </app-api-endpoint>

                    <app-api-endpoint
                        sectionId="download"
                        method="GET"
                        endpoint="/reports/{cid}/download"
                        description="Download the original file from IPFS storage using its Content ID."
                        [parameters]="downloadParams"
                        parameterType="Path"
                        [responseExample]="downloadResponse"
                        [codeExamples]="downloadCode">
                    </app-api-endpoint>

                    <app-api-endpoint
                        sectionId="storage-status"
                        method="GET"
                        endpoint="/storage/{cid}/status"
                        description="Check IPFS storage status and pinning information for a specific file."
                        [parameters]="storageStatusParams"
                        parameterType="Path"
                        [responseExample]="storageStatusResponse"
                        [codeExamples]="storageStatusCode">
                    </app-api-endpoint>

                    <app-rate-limits></app-rate-limits>
                    <app-error-codes></app-error-codes>
                </div>
            </div>
        </div>
    `
})
export class Documentation {
    activeSection: string = 'overview';

    selectSection(section: string) {
        this.activeSection = section;
        const element = document.getElementById(section);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    postReportsParams: Parameter[] = [
        { name: 'file', required: true, description: 'Binary file (max 100MB)' },
        { name: 'filename', required: false, description: 'Original filename' }
    ];

    postReportsResponse = `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "filename": "document.pdf",
  "size": 1048576,
  "scanResult": "passed",
  "yaraMatches": [],
  "clamavResult": "clean",
  "uploadedAt": "2025-01-22T10:30:45Z",
  "ipfsStatus": "pinned"
}`;

    postReportsCode: CodeExample = {
        javascript: `const formData = new FormData();
formData.append('file', fileInput.files[0]);

const response = await fetch('https://api.veracism.io/v1/reports', {
  method: 'POST',
  headers: { 'X-API-Key': 'your-api-key' },
  body: formData
});

const data = await response.json();
console.log('CID:', data.cid);`,
        python: `import requests

with open('document.pdf', 'rb') as f:
    response = requests.post(
        'https://api.veracism.io/v1/reports',
        headers={'X-API-Key': 'your-api-key'},
        files={'file': f}
    )

data = response.json()
print(f"CID: {data['cid']}")`,
        dotnet: `using System.Net.Http;

var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "your-api-key");

var content = new MultipartFormDataContent();
content.Add(new ByteArrayContent(
    File.ReadAllBytes("document.pdf")
), "file", "document.pdf");

var response = await client.PostAsync(
    "https://api.veracism.io/v1/reports",
    content
);`,
        java: `HttpClient client = HttpClient.newHttpClient();

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.veracism.io/v1/reports"))
    .header("X-API-Key", "your-api-key")
    .POST(HttpRequest.BodyPublishers.ofFile(
        Paths.get("document.pdf")
    ))
    .build();

HttpResponse<String> response = client.send(
    request,
    HttpResponse.BodyHandlers.ofString()
);`,
        php: `<?php
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, 'https://api.veracism.io/v1/reports');
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your-api-key']);

$file = new CURLFile('document.pdf');
curl_setopt($ch, CURLOPT_POSTFIELDS, ['file' => $file]);

$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response);
echo "CID: " . $data->cid;
?>`,
        curl: `curl -X POST https://api.veracism.io/v1/reports \
  -H "X-API-Key: your-api-key" \
  -F "file=@document.pdf"`
    };

    getReportParams: Parameter[] = [
        { name: 'cid', required: true, description: 'IPFS Content ID' }
    ];

    getReportResponse = `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "filename": "document.pdf",
  "size": 1048576,
  "mimeType": "application/pdf",
  "scanResult": "passed",
  "uploadedAt": "2025-01-22T10:30:45Z",
  "verificationUrl": "https://verify.veracism.io/QmYwAPJ..."
}`;

    getReportCode: CodeExample = {
        javascript: `const cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
const response = await fetch(
  \\\`https://api.veracism.io/v1/reports/\\\${cid}\\\`,
  { headers: { 'X-API-Key': 'your-api-key' } }
);
const report = await response.json();`,
        python: `import requests

cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
response = requests.get(
    f'https://api.veracism.io/v1/reports/{cid}',
    headers={'X-API-Key': 'your-api-key'}
)
report = response.json()`,
        dotnet: `var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "your-api-key");

var cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";
var response = await client.GetAsync(
    $"https://api.veracism.io/v1/reports/{cid}"
);
var report = await response.Content.ReadAsStringAsync();`,
        java: `HttpClient client = HttpClient.newHttpClient();
String cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.veracism.io/v1/reports/" + cid))
    .header("X-API-Key", "your-api-key")
    .GET()
    .build();

HttpResponse<String> response = client.send(
    request, HttpResponse.BodyHandlers.ofString()
);`,
        php: `<?php
$cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
$ch = curl_init();

curl_setopt($ch, CURLOPT_URL, "https://api.veracism.io/v1/reports/$cid");
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your-api-key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$response = curl_exec($ch);
curl_close($ch);

$report = json_decode($response);
?>`,
        curl: `curl -X GET https://api.veracism.io/v1/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG \
  -H "X-API-Key: your-api-key"`
    };

    verifyParams: Parameter[] = [
        { name: 'cid', required: true, description: 'IPFS Content ID to verify' }
    ];

    verifyResponse = `{
  "verified": true,
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "scanResult": "passed",
  "uploadedAt": "2025-01-22T10:30:45Z"
}`;

    verifyCode: CodeExample = {
        javascript: `const cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
const response = await fetch(
  \\\`https://api.veracism.io/v1/verify?cid=\\\${cid}\\\`,
  { headers: { 'X-API-Key': 'your-api-key' } }
);
const result = await response.json();`,
        python: `import requests

cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
response = requests.get(
    f'https://api.veracism.io/v1/verify?cid={cid}',
    headers={'X-API-Key': 'your-api-key'}
)
result = response.json()`,
        dotnet: `var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "your-api-key");

var cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";
var response = await client.GetAsync(
    $"https://api.veracism.io/v1/verify?cid={cid}"
);
var result = await response.Content.ReadAsStringAsync();`,
        java: `HttpClient client = HttpClient.newHttpClient();
String cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.veracism.io/v1/verify?cid=" + cid))
    .header("X-API-Key", "your-api-key")
    .GET()
    .build();

HttpResponse<String> response = client.send(
    request, HttpResponse.BodyHandlers.ofString()
);`,
        php: `<?php
$cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
$ch = curl_init();

curl_setopt($ch, CURLOPT_URL, "https://api.veracism.io/v1/verify?cid=$cid");
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your-api-key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$response = curl_exec($ch);
curl_close($ch);

$result = json_decode($response);
echo "Verified: " . $result->verified;
?>`,
        curl: `curl -X GET "https://api.veracism.io/v1/verify?cid=QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG" \
  -H "X-API-Key: your-api-key"`
    };

    downloadParams: Parameter[] = [
        { name: 'cid', required: true, description: 'IPFS Content ID' }
    ];

    downloadResponse = `Content-Type: application/pdf
Content-Disposition: attachment; filename="document.pdf"
X-Content-SHA256: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`;

    downloadCode: CodeExample = {
        javascript: `const cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
const response = await fetch(
  \\\`https://api.veracism.io/v1/reports/\\\${cid}/download\\\`,
  { headers: { 'X-API-Key': 'your-api-key' } }
);

const blob = await response.blob();
const url = window.URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'document.pdf';
a.click();`,
        python: `import requests

cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
response = requests.get(
    f'https://api.veracism.io/v1/reports/{cid}/download',
    headers={'X-API-Key': 'your-api-key'},
    stream=True
)

with open('document.pdf', 'wb') as f:
    for chunk in response.iter_content(chunk_size=8192):
        f.write(chunk)`,
        dotnet: `var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "your-api-key");

var cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";
var response = await client.GetAsync(
    $"https://api.veracism.io/v1/reports/{cid}/download"
);

var bytes = await response.Content.ReadAsByteArrayAsync();
File.WriteAllBytes("document.pdf", bytes);`,
        java: `HttpClient client = HttpClient.newHttpClient();
String cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.veracism.io/v1/reports/" + cid + "/download"))
    .header("X-API-Key", "your-api-key")
    .GET()
    .build();

HttpResponse<Path> response = client.send(
    request,
    HttpResponse.BodyHandlers.ofFile(Paths.get("document.pdf"))
);`,
        php: `<?php
$cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
$ch = curl_init();

curl_setopt($ch, CURLOPT_URL, "https://api.veracism.io/v1/reports/$cid/download");
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your-api-key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$fileContent = curl_exec($ch);
curl_close($ch);

file_put_contents('document.pdf', $fileContent);
?>`,
        curl: `curl -X GET https://api.veracism.io/v1/reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/download \
  -H "X-API-Key: your-api-key" \
  -o document.pdf`
    };

    storageStatusParams: Parameter[] = [
        { name: 'cid', required: true, description: 'IPFS Content ID' }
    ];

    storageStatusResponse = `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "status": "pinned",
  "pinnedAt": "2025-01-22T10:30:50Z",
  "replicationCount": 3,
  "size": 1048576,
  "accessible": true
}`;

    storageStatusCode: CodeExample = {
        javascript: `const cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
const response = await fetch(
  \\\`https://api.veracism.io/v1/storage/\\\${cid}/status\\\`,
  { headers: { 'X-API-Key': 'your-api-key' } }
);
const status = await response.json();
console.log('Status:', status.status);`,
        python: `import requests

cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'
response = requests.get(
    f'https://api.veracism.io/v1/storage/{cid}/status',
    headers={'X-API-Key': 'your-api-key'}
)
status = response.json()
print('Status:', status['status'])`,
        dotnet: `var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "your-api-key");

var cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";
var response = await client.GetAsync(
    $"https://api.veracism.io/v1/storage/{cid}/status"
);
var status = await response.Content.ReadAsStringAsync();`,
        java: `HttpClient client = HttpClient.newHttpClient();
String cid = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://api.veracism.io/v1/storage/" + cid + "/status"))
    .header("X-API-Key", "your-api-key")
    .GET()
    .build();

HttpResponse<String> response = client.send(
    request, HttpResponse.BodyHandlers.ofString()
);`,
        php: `<?php
$cid = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
$ch = curl_init();

curl_setopt($ch, CURLOPT_URL, "https://api.veracism.io/v1/storage/$cid/status");
curl_setopt($ch, CURLOPT_HTTPHEADER, ['X-API-Key: your-api-key']);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$response = curl_exec($ch);
curl_close($ch);

$status = json_decode($response);
echo "Status: " . $status->status;
?>`,
        curl: `curl -X GET https://api.veracism.io/v1/storage/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/status \
  -H "X-API-Key: your-api-key"`
    };
}
