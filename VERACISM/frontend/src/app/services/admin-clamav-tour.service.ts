import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class AdminClamavTourService {
    startTour(): void {
        const driverObj = driver({
            animate: true,
            showProgress: true,
            showButtons: ['next', 'previous', 'close'],
            nextBtnText: 'Next →',
            prevBtnText: '← Back',
            doneBtnText: 'Done',
            progressText: '{{current}} of {{total}}',
            steps: [
                {
                    popover: {
                        title: '🦠 ClamAV Setup',
                        description:
                            'ClamAV is the open-source antivirus engine that scans every uploaded file for known malware signatures. This page lets you monitor its health and manage the daemon.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#clamav-page-header',
                    popover: {
                        title: 'ClamAV Antivirus Engine',
                        description:
                            'ClamAV runs as a background daemon (clamd). Every uploaded file is streamed to it over TCP for scanning before being stored on IPFS.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#clamav-status',
                    popover: {
                        title: 'Engine & Database Status',
                        description:
                            'Shows the daemon running state, current virus definition database version, last update time, and total signatures loaded. Green = healthy.',
                        side: 'bottom',
                        align: 'center'
                    }
                },
                {
                    element: '#clamav-actions',
                    popover: {
                        title: 'Engine Controls',
                        description:
                            'Start or restart the clamd daemon, trigger a signature database update via freshclam, schedule automatic updates, run a test scan on any file, or view the raw engine logs.',
                        side: 'bottom',
                        align: 'center'
                    }
                },
                {
                    element: '#clamav-activity',
                    popover: {
                        title: 'Recent Activity',
                        description:
                            'A rolling log of recent ClamAV events — daemon starts, signature updates, and scan events — to help you debug issues or verify the engine is processing files.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "ClamAV configured! 🎉",
                        description:
                            'Keep signatures up-to-date by running "Update Signatures" regularly. Use "Test Scan" to verify a suspicious file in isolation without triggering a full document upload.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
