import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-docs-rate-limits-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <section id="rate-limits" class="card">
            <h2 class="text-3xl font-bold mb-4 text-900 dark:text-surface-0">Rate Limits</h2>
            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Rate Limit Headers</h3>
            <p class="text-600 dark:text-surface-400 mb-3">All API responses include rate limit information:</p>
            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 987
X-RateLimit-Reset: 1642856400</code></pre>
        </section>
    `
})
export class DocsRateLimitsWidget {}
