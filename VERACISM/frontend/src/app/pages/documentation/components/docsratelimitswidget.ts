import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-docs-rate-limits-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <section id="rate-limits" class="card">
            <h2 class="text-3xl font-bold mb-4 text-900 dark:text-surface-0">Rate Limits</h2>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                API rate limits are enforced per API key and vary by plan tier.
            </p>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div class="card mb-0 border-2 border-surface-200 dark:border-surface-700">
                    <h3 class="text-lg font-semibold mb-3 text-900 dark:text-surface-0">Starter Plan</h3>
                    <ul class="space-y-2 text-600 dark:text-surface-400">
                        <li>• 100 uploads/hour</li>
                        <li>• 1,000 requests/hour</li>
                        <li>• 10,000 requests/day</li>
                    </ul>
                </div>
                <div class="card mb-0 border-2 border-primary">
                    <h3 class="text-lg font-semibold mb-3 text-900 dark:text-surface-0">Professional Plan</h3>
                    <ul class="space-y-2 text-600 dark:text-surface-400">
                        <li>• 500 uploads/hour</li>
                        <li>• 5,000 requests/hour</li>
                        <li>• 50,000 requests/day</li>
                    </ul>
                </div>
                <div class="card mb-0 border-2 border-surface-200 dark:border-surface-700">
                    <h3 class="text-lg font-semibold mb-3 text-900 dark:text-surface-0">Enterprise Plan</h3>
                    <ul class="space-y-2 text-600 dark:text-surface-400">
                        <li>• Custom limits</li>
                        <li>• Dedicated capacity</li>
                        <li>• Priority support</li>
                    </ul>
                </div>
            </div>

            <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Rate Limit Headers</h3>
            <p class="text-600 dark:text-surface-400 mb-3">All API responses include rate limit information:</p>
            <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 987
X-RateLimit-Reset: 1642856400</code></pre>
        </section>
    `
})
export class DocsRateLimitsWidget {}
