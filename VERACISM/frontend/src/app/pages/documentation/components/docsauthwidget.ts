import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-docs-auth-widget',
    standalone: true,
    imports: [CommonModule, TagModule],
    template: `
        <section id="auth" class="card">
            <h2 class="text-3xl font-bold mb-4 text-900 dark:text-surface-0">Authentication</h2>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                VERACISM uses API keys for authentication. Include your API key in the <code class="bg-surface-100 dark:bg-surface-700 px-2 py-1 rounded">X-API-Key</code> header with every request.
            </p>
            
            <div id="api-keys" class="mb-6">
                <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">API Keys</h3>
                <p class="text-600 dark:text-surface-400 mb-4">
                    You can generate API keys from your dashboard at <code class="bg-surface-100 dark:bg-surface-700 px-2 py-1 rounded">/admin/settings/api-keys</code> or <code class="bg-surface-100 dark:bg-surface-700 px-2 py-1 rounded">/tenant/settings</code>.
                </p>
                <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round mb-4">
                    <h4 class="font-semibold mb-2 text-900 dark:text-surface-0">Example Request Header</h4>
                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>X-API-Key: vcsm_live_abc123def456ghi789jkl012mno345pqr678</code></pre>
                </div>
            </div>

            <div id="scopes" class="mb-6">
                <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Scopes & Permissions</h3>
                <p class="text-600 dark:text-surface-400 mb-4">
                    API keys can be scoped to limit access to specific operations:
                </p>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round">
                        <p-tag value="read:reports" severity="info" styleClass="mb-2"></p-tag>
                        <p class="text-sm text-600 dark:text-surface-400">View scan reports and results</p>
                    </div>
                    <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round">
                        <p-tag value="write:reports" severity="warn" styleClass="mb-2"></p-tag>
                        <p class="text-sm text-600 dark:text-surface-400">Upload and scan new files</p>
                    </div>
                    <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round">
                        <p-tag value="read:storage" severity="info" styleClass="mb-2"></p-tag>
                        <p class="text-sm text-600 dark:text-surface-400">Check IPFS storage status</p>
                    </div>
                    <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round">
                        <p-tag value="download:files" severity="warn" styleClass="mb-2"></p-tag>
                        <p class="text-sm text-600 dark:text-surface-400">Download verified files</p>
                    </div>
                </div>
            </div>
        </section>
    `
})
export class DocsAuthWidget {}
