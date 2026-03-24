import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-docs-overview-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <section id="overview" class="card">
            <h2 class="text-3xl font-bold mb-4 text-900 dark:text-surface-0">API Overview</h2>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                The VERACISM API provides a comprehensive file verification platform that combines malware scanning, 
                immutable storage, and cryptographic verification. All API endpoints are accessed via HTTPS at 
                <code class="bg-surface-100 dark:bg-surface-700 px-2 py-1 rounded">https://sb-api.ismanila.org/Veracism/api/v1/</code>.
            </p>
            <div class="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 mb-4">
                <h4 class="text-lg font-semibold mb-2 text-blue-900 dark:text-blue-300">Base URL</h4>
                <code class="text-blue-800 dark:text-blue-200">https://sb-api.ismanila.org/Veracism/api/v1/</code>
            </div>
            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Key Features</h3>
            <ul class="list-disc list-inside space-y-2 text-600 dark:text-surface-400">
                <li>RESTful API design with JSON responses</li>
                <li>API key authentication with role-based access</li>
                <li>Multi-layer malware scanning (YARA + ClamAV)</li>
                <li>IPFS immutable storage with Content IDs (CID)</li>
                <li>SHA-256 cryptographic verification</li>
                <li>Comprehensive rate limiting and error handling</li>
            </ul>
        </section>
    `
})
export class DocsOverviewWidget {}
