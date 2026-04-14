import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class LandingTourService {
    startTour(): void {
        const driverObj = driver({
            animate: true,
            showProgress: true,
            showButtons: ['next', 'previous', 'close'],
            nextBtnText: 'Next →',
            prevBtnText: '← Back',
            doneBtnText: 'Done',
            progressText: '{{current}} of {{total}}',
            popoverClass: 'veracism-tour-popover',
            steps: [
                {
                    popover: {
                        title: '👋 Welcome to VERACISM',
                        description:
                            'VERACISM is a permanent, decentralized, blockchain-backed platform for storing and verifying immutable academic documents. Let\'s take a quick tour!',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#tour-brand',
                    popover: {
                        title: 'VERACISM Platform',
                        description:
                            'The VERACISM platform is built for educational institutions to securely scan, store, and verify academic documents on IPFS/Filecoin.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#tour-nav-docs',
                    popover: {
                        title: 'Documentation',
                        description:
                            'Browse API documentation and integration guides to connect your institution\'s systems with VERACISM.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#tour-verify-btn',
                    popover: {
                        title: 'Verify a Document',
                        description:
                            'Anyone can publicly verify the authenticity of a document using its Content ID (CID). No login required.',
                        side: 'bottom',
                        align: 'end'
                    }
                },
                {
                    element: '#tour-hero-heading',
                    popover: {
                        title: 'Immutable & Tamper-Evident',
                        description:
                            'Every uploaded file is hashed with SHA-256 and stored on IPFS — making it permanently verifiable and tamper-evident.',
                        side: 'right',
                        align: 'start'
                    }
                },
                {
                    element: '#tour-login-btn',
                    popover: {
                        title: 'Tenant Login',
                        description:
                            'Institutions log in to access the dashboard, upload student documents, and manage their scan reports.',
                        side: 'right',
                        align: 'start'
                    }
                },
                {
                    element: '#tour-how-scan',
                    popover: {
                        title: 'Step 1 — Scan',
                        description:
                            'Uploaded files are automatically scanned using YARA rules and ClamAV antivirus to detect malware and suspicious patterns.',
                        side: 'right',
                        align: 'center'
                    }
                },
                {
                    element: '#tour-how-store',
                    popover: {
                        title: 'Step 2 — Store',
                        description:
                            'Clean files are encrypted and stored on IPFS via Lighthouse. A unique Content ID (CID) is assigned — this is your tamper-proof fingerprint.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    element: '#tour-how-verify',
                    popover: {
                        title: 'Step 3 — Verify',
                        description:
                            'Anyone can verify a file\'s authenticity using the CID. Access scan reports, download documents, and share QR verification links.',
                        side: 'left',
                        align: 'center'
                    }
                },
                {
                    element: '#tour-security',
                    popover: {
                        title: 'Enterprise Security',
                        description:
                            'VERACISM features role-based access control, comprehensive audit logs, and strict multi-tenant data isolation — built for institutional compliance.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "You're all set! 🎉",
                        description:
                            'Ready to get started? Log in to your tenant dashboard or verify a document right now.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
