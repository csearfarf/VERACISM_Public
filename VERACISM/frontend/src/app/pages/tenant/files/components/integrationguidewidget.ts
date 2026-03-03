import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsModule } from 'primeng/tabs';

@Component({
    selector: 'app-integration-guide-widget',
    standalone: true,
    imports: [CommonModule, TabsModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round sticky top-4">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Integration Guide</h5>
                <h4 class="mt-0 mb-3 text-900 dark:text-surface-0">How to integrate VERACISM</h4>
                
                <p-tabs value="javascript">
                    <p-tablist>
                        <p-tab value="javascript">JavaScript</p-tab>
                        <p-tab value="python">Python</p-tab>
                        <p-tab value="dotnet">.NET</p-tab>
                        <p-tab value="java">Java</p-tab>
                        <p-tab value="php">PHP</p-tab>
                    </p-tablist>
                    <p-tabpanels>
                        <p-tabpanel value="javascript">
                            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>// Upload file
const formData = new FormData();
formData.append('file', file);

const response = await fetch(
  'https://api.veracism.io/reports',
  &#123;
    method: 'POST',
    headers: &#123;
      'X-API-Key': 'your-api-key'
    &#125;,
    body: formData
  &#125;
);

const data = await response.json();
console.log('CID:', data.cid);</code></pre>
                        </p-tabpanel>
                        <p-tabpanel value="python">
                            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>import requests

# Upload file
with open('file.pdf', 'rb') as f:
    response = requests.post(
        'https://api.veracism.io/reports',
        headers=&#123;
            'X-API-Key': 'your-api-key'
        &#125;,
        files=&#123;'file': f&#125;
    )

data = response.json()
print('CID:', data['cid'])</code></pre>
                        </p-tabpanel>
                        <p-tabpanel value="dotnet">
                            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>using System.Net.Http;

var client = new HttpClient();
client.DefaultRequestHeaders.Add(
    "X-API-Key", "your-api-key"
);

var content = new MultipartFormDataContent();
content.Add(new ByteArrayContent(
    File.ReadAllBytes("file.pdf")
), "file", "file.pdf");

var response = await client.PostAsync(
    "https://api.veracism.io/reports",
    content
);

var data = await response
    .Content.ReadAsStringAsync();</code></pre>
                        </p-tabpanel>
                        <p-tabpanel value="java">
                            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>HttpClient client = HttpClient
    .newHttpClient();
    
HttpRequest request = HttpRequest
    .newBuilder()
    .uri(URI.create(
        "https://api.veracism.io/reports"
    ))
    .header("X-API-Key", "your-api-key")
    .POST(HttpRequest.BodyPublishers
        .ofFile(Paths.get("file.pdf"))
    )
    .build();

HttpResponse&lt;String&gt; response = 
    client.send(request, 
        HttpResponse.BodyHandlers
            .ofString()
    );</code></pre>
                        </p-tabpanel>
                        <p-tabpanel value="php">
                            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>&lt;?php
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL,
    "https://api.veracism.io/reports"
);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "X-API-Key: your-api-key"
]);

$file = new CURLFile('file.pdf');
curl_setopt($ch, CURLOPT_POSTFIELDS, [
    'file' => $file
]);

$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response);
echo "CID: " . $data->cid;
?&gt;</code></pre>
                        </p-tabpanel>
                    </p-tabpanels>
                </p-tabs>
            </div>
        </div>
    `
})
export class IntegrationGuideWidget {}
