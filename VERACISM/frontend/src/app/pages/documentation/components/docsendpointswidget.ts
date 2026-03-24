import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-docs-endpoints-widget',
    standalone: true,
    imports: [CommonModule, TabsModule, TagModule],
    template: `
        <!-- POST /reports -->
        <section id="post-reports" class="card">
            <div class="flex items-center gap-3 mb-4">
                <p-tag value="POST" severity="success" styleClass="font-mono"></p-tag>
                <h2 class="text-2xl font-bold text-900 dark:text-surface-0 m-0">/reports</h2>
            </div>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                Upload a file for scanning and storage. The file will be scanned with YARA rules and ClamAV, then stored on IPFS if clean.
            </p>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Request Parameters</h3>
            <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round mb-4">
                <table class="w-full text-sm">
                    <tbody>
                        <tr class="border-b border-surface-200 dark:border-surface-700">
                            <td class="py-2 font-mono">file</td>
                            <td class="py-2"><p-tag value="required" severity="danger" styleClass="text-xs"></p-tag></td>
                            <td class="py-2 text-600 dark:text-surface-400">Binary file (max 100MB)</td>
                        </tr>
                        <tr>
                            <td class="py-2 font-mono">filename</td>
                            <td class="py-2"><p-tag value="optional" severity="secondary" styleClass="text-xs"></p-tag></td>
                            <td class="py-2 text-600 dark:text-surface-400">Original filename</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <p-tabs value="javascript">
                <p-tablist>
                    <p-tab value="javascript">JavaScript</p-tab>
                    <p-tab value="python">Python</p-tab>
                    <p-tab value="dotnet">.NET</p-tab>
                </p-tablist>
                <p-tabpanels>
                    <p-tabpanel value="javascript">
                        <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ javascriptExample }}</code></pre>
                    </p-tabpanel>
                    <p-tabpanel value="python">
                        <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ pythonExample }}</code></pre>
                    </p-tabpanel>
                    <p-tabpanel value="dotnet">
                        <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ dotnetExample }}</code></pre>
                    </p-tabpanel>
                </p-tabpanels>
            </p-tabs>

            <h3 class="text-xl font-semibold mb-3 mt-6 text-900 dark:text-surface-0">Response</h3>
            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ responseExample }}</code></pre>

            <div class="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500 p-4 mt-4">
                <h4 class="text-lg font-semibold mb-2 text-yellow-900 dark:text-yellow-300">Rate Limit</h4>
                <p class="text-yellow-800 dark:text-yellow-200">100 uploads per hour per API key</p>
            </div>
        </section>

        <!-- GET /reports/cid -->
        <section id="get-report" class="card">
            <div class="flex items-center gap-3 mb-4">
                <p-tag value="GET" severity="info" styleClass="font-mono"></p-tag>
                <h2 class="text-2xl font-bold text-900 dark:text-surface-0 m-0">/reports/{{ '{' }}cid{{ '}' }}</h2>
            </div>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                Retrieve detailed scan report for a specific file by its Content ID (CID).
            </p>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Path Parameters</h3>
            <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round mb-4">
                <table class="w-full text-sm">
                    <tbody>
                        <tr>
                            <td class="py-2 font-mono">cid</td>
                            <td class="py-2"><p-tag value="required" severity="danger" styleClass="text-xs"></p-tag></td>
                            <td class="py-2 text-600 dark:text-surface-400">IPFS Content ID</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto mb-4"><code>{{ getReportExample }}</code></pre>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Response</h3>
            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ getReportResponse }}</code></pre>
        </section>

        <!-- GET /verify -->
        <section id="verify" class="card">
            <div class="flex items-center gap-3 mb-4">
                <p-tag value="GET" severity="info" styleClass="font-mono"></p-tag>
                <h2 class="text-2xl font-bold text-900 dark:text-surface-0 m-0">/verify</h2>
            </div>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                Quick verification endpoint to check if a file with a specific CID exists and is verified in the system.
            </p>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Query Parameters</h3>
            <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round mb-4">
                <table class="w-full text-sm">
                    <tbody>
                        <tr>
                            <td class="py-2 font-mono">cid</td>
                            <td class="py-2"><p-tag value="required" severity="danger" styleClass="text-xs"></p-tag></td>
                            <td class="py-2 text-600 dark:text-surface-400">IPFS Content ID to verify</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto mb-4"><code>{{ verifyExample }}</code></pre>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Response</h3>
            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ verifyResponse }}</code></pre>

            <div class="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 mt-4">
                <h4 class="text-lg font-semibold mb-2 text-blue-900 dark:text-blue-300">Public Endpoint</h4>
                <p class="text-blue-800 dark:text-blue-200">This endpoint can be accessed without authentication for public verification.</p>
            </div>
        </section>

        <!-- GET /reports/cid/download -->
        <section id="download" class="card">
            <div class="flex items-center gap-3 mb-4">
                <p-tag value="GET" severity="info" styleClass="font-mono"></p-tag>
                <h2 class="text-2xl font-bold text-900 dark:text-surface-0 m-0">/reports/{{ '{' }}cid{{ '}' }}/download</h2>
            </div>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                Download the original file from IPFS storage using its Content ID.
            </p>

            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto mb-4"><code>{{ downloadExample }}</code></pre>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Response Headers</h3>
            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ downloadResponse }}</code></pre>
        </section>

        <!-- GET /storage/cid/status -->
        <section id="storage-status" class="card">
            <div class="flex items-center gap-3 mb-4">
                <p-tag value="GET" severity="info" styleClass="font-mono"></p-tag>
                <h2 class="text-2xl font-bold text-900 dark:text-surface-0 m-0">/storage/{{ '{' }}cid{{ '}' }}/status</h2>
            </div>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                Check IPFS storage status and pinning information for a specific file.
            </p>

            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto mb-4"><code>{{ storageExample }}</code></pre>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Response</h3>
            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ storageResponse }}</code></pre>
        </section>
    `
})
export class DocsEndpointsWidget {
    javascriptExample = `const formData = new FormData();
formData.append('file', fileInput.files[0]);

const response = await fetch('https://sb-api.ismanila.org/Veracism/api/v1//reports', {
  method: 'POST',
  headers: { 'X-API-Key': 'your-api-key' },
  body: formData
});

const data = await response.json();
console.log('CID:', data.cid);`;

    pythonExample = `import requests

with open('document.pdf', 'rb') as f:
    response = requests.post(
        'https://sb-api.ismanila.org/Veracism/api/v1//reports',
        headers={'X-API-Key': 'your-api-key'},
        files={'file': f}
    )

data = response.json()
print(f"CID: {data['cid']}")`;

    dotnetExample = `using System.Net.Http;

var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "your-api-key");

var content = new MultipartFormDataContent();
content.Add(new ByteArrayContent(
    File.ReadAllBytes("document.pdf")
), "file", "document.pdf");

var response = await client.PostAsync(
    "https://sb-api.ismanila.org/Veracism/api/v1//reports",
    content
);`;

    responseExample = `{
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

    getReportExample = `GET https://sb-api.ismanila.org/Veracism/api/v1//reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG
X-API-Key: your-api-key`;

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

    verifyExample = `GET https://sb-api.ismanila.org/Veracism/api/v1//verify?cid=QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG
X-API-Key: your-api-key`;

    verifyResponse = `{
  "verified": true,
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "scanResult": "passed",
  "uploadedAt": "2025-01-22T10:30:45Z"
}`;

    downloadExample = `GET https://sb-api.ismanila.org/Veracism/api/v1//reports/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/download
X-API-Key: your-api-key`;

    downloadResponse = `Content-Type: application/pdf
Content-Disposition: attachment; filename="document.pdf"
X-Content-SHA256: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`;

    storageExample = `GET https://sb-api.ismanila.org/Veracism/api/v1//storage/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/status
X-API-Key: your-api-key`;

    storageResponse = `{
  "cid": "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "status": "pinned",
  "pinnedAt": "2025-01-22T10:30:50Z",
  "replicationCount": 3,
  "size": 1048576,
  "accessible": true
}`;
}
