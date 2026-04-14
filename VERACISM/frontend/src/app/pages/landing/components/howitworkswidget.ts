import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'how-it-works-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="py-20 px-6 lg:px-24 bg-white">
            <div class="text-center mb-16">
                <span class="text-sm font-semibold uppercase tracking-widest mb-4 block text-primary">Simple Process</span>
                <h2 class="text-4xl lg:text-5xl font-bold mb-4" style="color: #0f1b2d;">
                    How It Works
                </h2>
                <p class="text-lg" style="color: #64748b;">
                    Three simple steps to secure and verify your files
                </p>
            </div>

            <div class="max-w-screen-xl mx-auto relative">
                <!-- Connector line (desktop only) -->
                <div class="hidden lg:block absolute top-12 left-1/6 right-1/6 h-0.5"
                     style="background: linear-gradient(90deg, #3b82f6, #22c55e, #a855f7);"></div>

                <div class="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-8">
                    <!-- Step 1: Scan -->
                    <div id="tour-how-scan" class="text-center relative">
                        <div class="relative inline-block mb-8">
                            <div class="flex items-center justify-center mx-auto rounded-2xl"
                                 style="width: 8rem; height: 8rem; background: linear-gradient(135deg, #3b82f6, #2563eb); box-shadow: 0 8px 32px rgba(59, 130, 246, 0.3);">
                                <i class="pi pi-search text-white" style="font-size: 2rem;"></i>
                            </div>
                            <div class="absolute -top-2 -right-2 flex items-center justify-center font-bold text-white text-sm rounded-full"
                                 style="width: 2rem; height: 2rem; background: #1e40af;">
                                1
                            </div>
                        </div>
                        <h3 class="text-2xl font-bold mb-4" style="color: #0f1b2d;">
                            Scan
                        </h3>
                        <p class="text-base leading-relaxed text-center" style="color: #64748b;">
                            Upload your file and it's automatically scanned with YARA rules and ClamAV antivirus.
                            Malware and suspicious patterns are detected instantly.
                        </p>
                    </div>

                    <!-- Step 2: Store -->
                    <div id="tour-how-store" class="text-center relative">
                        <div class="relative inline-block mb-8">
                            <div class="flex items-center justify-center mx-auto rounded-2xl"
                                 style="width: 8rem; height: 8rem; background: linear-gradient(135deg, #22c55e, #16a34a); box-shadow: 0 8px 32px rgba(34, 197, 94, 0.3);">
                                <i class="pi pi-cloud-upload text-white" style="font-size: 2rem;"></i>
                            </div>
                            <div class="absolute -top-2 -right-2 flex items-center justify-center font-bold text-white text-sm rounded-full"
                                 style="width: 2rem; height: 2rem; background: #15803d;">
                                2
                            </div>
                        </div>
                        <h3 class="text-2xl font-bold mb-4" style="color: #0f1b2d;">
                            Store
                        </h3>
                        <p class="text-base leading-relaxed text-center" style="color: #64748b;">
                            Clean files are stored on IPFS with immutable content addressing.
                            Your file receives a unique Content ID (CID) that proves its authenticity.
                        </p>
                    </div>

                    <!-- Step 3: Verify -->
                    <div id="tour-how-verify" class="text-center relative">
                        <div class="relative inline-block mb-8">
                            <div class="flex items-center justify-center mx-auto rounded-2xl"
                                 style="width: 8rem; height: 8rem; background: linear-gradient(135deg, #a855f7, #9333ea); box-shadow: 0 8px 32px rgba(168, 85, 247, 0.3);">
                                <i class="pi pi-check-circle text-white" style="font-size: 2rem;"></i>
                            </div>
                            <div class="absolute -top-2 -right-2 flex items-center justify-center font-bold text-white text-sm rounded-full"
                                 style="width: 2rem; height: 2rem; background: #7e22ce;">
                                3
                            </div>
                        </div>
                        <h3 class="text-2xl font-bold mb-4" style="color: #0f1b2d;">
                            Verify
                        </h3>
                        <p class="text-base leading-relaxed text-center" style="color: #64748b;">
                            Anyone can verify the file's authenticity using the CID.
                            Access scan reports, download files, and share verification links or QR codes.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class HowItWorksWidget { }
