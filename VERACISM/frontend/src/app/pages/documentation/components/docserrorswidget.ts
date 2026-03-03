import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-docs-errors-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <section id="errors" class="card">
            <h2 class="text-3xl font-bold mb-4 text-900 dark:text-surface-0">Error Codes</h2>
            <p class="text-lg text-600 dark:text-surface-400 mb-4">
                VERACISM uses standard HTTP status codes and returns detailed error messages in JSON format.
            </p>

            <div class="space-y-4">
                <div class="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-red-900 dark:text-red-300">400 Bad Request</h4>
                    <p class="text-red-800 dark:text-red-200 mb-2">Invalid request parameters or missing required fields.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error400 }}</code></pre>
                </div>

                <div class="bg-orange-50 dark:bg-orange-900/20 border-l-4 border-orange-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-orange-900 dark:text-orange-300">401 Unauthorized</h4>
                    <p class="text-orange-800 dark:text-orange-200 mb-2">Invalid or missing API key.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error401 }}</code></pre>
                </div>

                <div class="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-yellow-900 dark:text-yellow-300">403 Forbidden</h4>
                    <p class="text-yellow-800 dark:text-yellow-200 mb-2">API key lacks required permissions.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error403 }}</code></pre>
                </div>

                <div class="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-blue-900 dark:text-blue-300">404 Not Found</h4>
                    <p class="text-blue-800 dark:text-blue-200 mb-2">Requested resource does not exist.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error404 }}</code></pre>
                </div>

                <div class="bg-purple-50 dark:bg-purple-900/20 border-l-4 border-purple-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-purple-900 dark:text-purple-300">413 Payload Too Large</h4>
                    <p class="text-purple-800 dark:text-purple-200 mb-2">File exceeds maximum size limit.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error413 }}</code></pre>
                </div>

                <div class="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-red-900 dark:text-red-300">422 Unprocessable Entity</h4>
                    <p class="text-red-800 dark:text-red-200 mb-2">File failed malware scan.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error422 }}</code></pre>
                </div>

                <div class="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-yellow-900 dark:text-yellow-300">429 Too Many Requests</h4>
                    <p class="text-yellow-800 dark:text-yellow-200 mb-2">Rate limit exceeded.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error429 }}</code></pre>
                </div>

                <div class="bg-gray-50 dark:bg-gray-900/20 border-l-4 border-gray-500 p-4">
                    <h4 class="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-300">500 Internal Server Error</h4>
                    <p class="text-gray-800 dark:text-gray-200 mb-2">Server error occurred.</p>
                    <pre class="bg-surface-900 text-white p-2 border-round text-xs overflow-auto"><code>{{ error500 }}</code></pre>
                </div>
            </div>
        </section>
    `
})
export class DocsErrorsWidget {
    error400 = `{
  "error": "bad_request",
  "message": "File parameter is required",
  "code": "MISSING_FILE"
}`;

    error401 = `{
  "error": "unauthorized",
  "message": "Invalid API key",
  "code": "INVALID_API_KEY"
}`;

    error403 = `{
  "error": "forbidden",
  "message": "Insufficient permissions for this operation",
  "code": "INSUFFICIENT_SCOPE"
}`;

    error404 = `{
  "error": "not_found",
  "message": "Report with CID not found",
  "code": "REPORT_NOT_FOUND"
}`;

    error413 = `{
  "error": "payload_too_large",
  "message": "File size exceeds 100MB limit",
  "code": "FILE_TOO_LARGE"
}`;

    error422 = `{
  "error": "scan_failed",
  "message": "File contains malware",
  "code": "MALWARE_DETECTED",
  "details": {
    "yaraMatches": ["malware.generic"],
    "clamavResult": "Win.Trojan.Generic"
  }
}`;

    error429 = `{
  "error": "rate_limit_exceeded",
  "message": "API rate limit exceeded",
  "code": "RATE_LIMIT",
  "retryAfter": 3600
}`;

    error500 = `{
  "error": "internal_error",
  "message": "An unexpected error occurred",
  "code": "INTERNAL_ERROR",
  "requestId": "req_abc123xyz"
}`;
}
