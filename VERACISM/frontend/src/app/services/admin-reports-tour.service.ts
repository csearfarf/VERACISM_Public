import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class AdminReportsTourService {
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
                        title: '📋 Reports Overview',
                        description:
                            'This page lists every document scan report across all tenants. You can filter, search, and drill into any report for full scan details.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#reports-header',
                    popover: {
                        title: 'Reports',
                        description:
                            'As an admin you have cross-tenant visibility — every upload from every institution is listed here.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#reports-filters',
                    popover: {
                        title: 'Filter Reports',
                        description:
                            'Narrow the list by Tenant, Threat Level (SAFE → CRITICAL), Status (Processing / Completed / Failed / Deleted), or a filename keyword. Select a tenant first to load its reports.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#reports-table',
                    popover: {
                        title: 'Reports Table',
                        description:
                            'Each row shows the filename, which tenant uploaded it, the threat level tag, current status, and the IPFS Content ID. Click the eye icon on any row to open the full report detail.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "That's Reports! 🎉",
                        description:
                            'Select a tenant in the filter bar to load its reports, then click any row to see the full ClamAV, YARA, and PDF analysis results.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
