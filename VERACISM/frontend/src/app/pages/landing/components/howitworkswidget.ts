import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'how-it-works-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="py-12 px-6 lg:px-20 mx-0 lg:mx-20 bg-surface-50 dark:bg-surface-900">
            <div class="text-center mb-12">
                <h2 class="text-4xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                    How It Works
                </h2>
                <p class="text-xl text-muted-color">
                    Three simple steps to secure and verify your files
                </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                <!-- Step 1: Scan -->
                <div class="text-center">
                    <div class="relative mb-6">
                        <div class="flex items-center justify-center bg-blue-500 text-white mx-auto border-round-3xl" style="width: 6rem; height: 6rem;">
                            <i class="pi pi-search text-2xl!"></i>
                        </div>
                        <div class="absolute top-0 right-0 bg-blue-600 text-white border-circle flex items-center justify-center font-bold" style="width: 2rem; height: 2rem;">
                            1
                        </div>
                    </div>
                    <h3 class="text-2xl font-semibold text-surface-900 dark:text-surface-0 mb-3">
                        Scan
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300">
                        Upload your file and it's automatically scanned with YARA rules and ClamAV antivirus. 
                        Malware and suspicious patterns are detected instantly.
                    </p>
                </div>

                <!-- Step 2: Store -->
                <div class="text-center">
                    <div class="relative mb-6">
                        <div class="flex items-center justify-center bg-green-500 text-white mx-auto border-round-3xl" style="width: 6rem; height: 6rem;">
                            <i class="pi pi-cloud-upload text-3xl!"></i>
                        </div>
                        <div class="absolute top-0 right-0 bg-green-600 text-white border-circle flex items-center justify-center font-bold" style="width: 2rem; height: 2rem;">
                            2
                        </div>
                    </div>
                    <h3 class="text-2xl font-semibold text-surface-900 dark:text-surface-0 mb-3">
                        Store
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300">
                        Clean files are stored on IPFS with immutable content addressing. 
                        Your file receives a unique Content ID (CID) that proves its authenticity.
                    </p>
                </div>

                <!-- Step 3: Verify -->
                <div class="text-center">
                    <div class="relative mb-6">
                        <div class="flex items-center justify-center bg-purple-500 text-white mx-auto border-round-3xl" style="width: 6rem; height: 6rem;">
                            <i class="pi pi-check-circle text-2xl!"></i>
                        </div>
                        <div class="absolute top-0 right-0 bg-purple-600 text-white border-circle flex items-center justify-center font-bold" style="width: 2rem; height: 2rem;">
                            3
                        </div>
                    </div>
                    <h3 class="text-2xl font-semibold text-surface-900 dark:text-surface-0 mb-3">
                        Verify
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300">
                        Anyone can verify the file's authenticity using the CID. 
                        Access scan reports, download files, and share verification links or QR codes.
                    </p>
                </div>
            </div>
        </div>
    `
})
export class HowItWorksWidget { }
