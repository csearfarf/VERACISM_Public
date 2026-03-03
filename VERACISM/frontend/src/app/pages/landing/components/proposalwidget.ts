import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'proposal-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="py-12 px-6 lg:px-20">
            <div class="text-center mb-12 max-w-5xl mx-auto">
                <h2 class="text-4xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                    What is VERACISM?
                </h2>
                <p class="text-xl text-muted-color">
                    A comprehensive file verification platform that combines malware scanning, 
                    immutable storage, and cryptographic verification to ensure file authenticity and security.
                </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                <!-- Proposal Points -->
                <div class="p-6 bg-surface-0 dark:bg-surface-800 border-round shadow-2">
                    <div class="flex items-center justify-center bg-blue-100 dark:bg-blue-900 mb-4 border-round" style="width: 3.5rem; height: 3.5rem;">
                        <i class="pi pi-shield text-3xl text-blue-600 dark:text-blue-300"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-surface-900 dark:text-surface-0 mb-3">
                        Multi-Layer Scanning
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300">
                        Files are scanned with both YARA rules and ClamAV antivirus engine for comprehensive threat detection.
                    </p>
                </div>

                <div class="p-6 bg-surface-0 dark:bg-surface-800 border-round shadow-2">
                    <div class="flex items-center justify-center bg-green-100 dark:bg-green-900 mb-4 border-round" style="width: 3.5rem; height: 3.5rem;">
                        <i class="pi pi-database text-3xl text-green-600 dark:text-green-300"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-surface-900 dark:text-surface-0 mb-3">
                        IPFS Storage
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300">
                        Immutable storage on IPFS ensures files cannot be tampered with after verification.
                    </p>
                </div>

                <div class="p-6 bg-surface-0 dark:bg-surface-800 border-round shadow-2">
                    <div class="flex items-center justify-center bg-purple-100 dark:bg-purple-900 mb-4 border-round" style="width: 3.5rem; height: 3.5rem;">
                        <i class="pi pi-verified text-3xl text-purple-600 dark:text-purple-300"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-surface-900 dark:text-surface-0 mb-3">
                        Cryptographic Verification
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300">
                        Every file gets a unique Content ID (CID) that serves as cryptographic proof of authenticity.
                    </p>
                </div>

                <div class="p-6 bg-surface-0 dark:bg-surface-800 border-round shadow-2">
                    <div class="flex items-center justify-center bg-orange-100 dark:bg-orange-900 mb-4 border-round" style="width: 3.5rem; height: 3.5rem;">
                        <i class="pi pi-code text-3xl text-orange-600 dark:text-orange-300"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-surface-900 dark:text-surface-0 mb-3">
                        API-First Platform
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300">
                        Easy integration with your existing systems through our comprehensive REST API.
                    </p>
                </div>
            </div>
        </div>
    `
})
export class ProposalWidget {}
