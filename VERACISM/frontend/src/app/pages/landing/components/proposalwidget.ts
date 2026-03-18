import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'proposal-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="py-20 px-6 lg:px-24" style="background: #f8f9fa;">
            <div class="text-center mb-16 max-w-3xl mx-auto">
                <span class="text-sm font-semibold uppercase tracking-widest mb-4 block text-primary">Platform Overview</span>
                <h2 class="text-4xl lg:text-5xl font-bold mb-6"
                    style="color: #0f1b2d;">
                    What is VERACISM?
                </h2>
                <p class="text-lg" style="color: #64748b;">
                    A comprehensive file verification platform that combines malware scanning,
                    immutable storage, and cryptographic verification to ensure file authenticity and security.
                </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-screen-xl mx-auto">
                <!-- Multi-Layer Scanning -->
                <div class="bg-white rounded-xl p-6 transition-all duration-300 hover:-translate-y-1"
                     style="border-top: 4px solid #3b82f6; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04);">
                    <div class="flex items-center justify-center mb-5 rounded-xl mx-auto"
                         style="width: 3.5rem; height: 3.5rem; background: #eff6ff;">
                        <i class="pi pi-shield " style="font-size: 2rem; color: #3b82f6;"></i>
                    </div>
                    <h3 class="text-lg font-bold mb-3" style="color: #0f1b2d;">
                        Multi-Layer Scanning
                    </h3>
                    <p class="text-sm leading-relaxed" style="color: #64748b;">
                        Files are scanned with both YARA rules and ClamAV antivirus engine for comprehensive threat detection.
                    </p>
                </div>

                <!-- IPFS Storage -->
                <div class="bg-white rounded-xl p-6 transition-all duration-300 hover:-translate-y-1"
                     style="border-top: 4px solid #22c55e; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04);">
                    <div class="flex items-center justify-center mb-5 rounded-xl mx-auto"
                         style="width: 3.5rem; height: 3.5rem; background: #f0fdf4;">
                        <i class="pi pi-database " style="font-size: 2rem; color: #22c55e;"></i>
                    </div>
                    <h3 class="text-lg font-bold mb-3" style="color: #0f1b2d;">
                        IPFS Storage
                    </h3>
                    <p class="text-sm leading-relaxed" style="color: #64748b;">
                        Immutable storage on IPFS ensures files cannot be tampered with after verification.
                    </p>
                </div>

                <!-- Cryptographic Verification -->
                <div class="bg-white rounded-xl p-6 transition-all duration-300 hover:-translate-y-1"
                     style="border-top: 4px solid #a855f7; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04);">
                    <div class="flex items-center justify-center mb-5 rounded-xl mx-auto"
                         style="width: 3.5rem; height: 3.5rem; background: #faf5ff;">
                        <i class="pi pi-verified " style="font-size: 2rem; color: #a855f7;"></i>
                    </div>
                    <h3 class="text-lg font-bold mb-3" style="color: #0f1b2d;">
                        Cryptographic Verification
                    </h3>
                    <p class="text-sm leading-relaxed" style="color: #64748b;">
                        Every file gets a unique Content ID (CID) that serves as cryptographic proof of authenticity.
                    </p>
                </div>

                <!-- API-First Platform -->
                <div class="bg-white rounded-xl p-6 transition-all duration-300 hover:-translate-y-1"
                     style="border-top: 4px solid #f97316; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04);">
                    <div class="flex items-center justify-center mb-5 rounded-xl mx-auto"
                         style="width: 3.5rem; height: 3.5rem; background: #fff7ed;">
                        <i class="pi pi-code " style="font-size: 2rem; color: #f97316;"></i>
                    </div>
                    <h3 class="text-lg font-bold mb-3" style="color: #0f1b2d;">
                        API-First Platform
                    </h3>
                    <p class="text-sm leading-relaxed" style="color: #64748b;">
                        Easy integration with your existing systems through our comprehensive REST API.
                    </p>
                </div>
            </div>
        </div>
    `
})
export class ProposalWidget {}
