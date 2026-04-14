import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class TenantDashboardTourService {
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
                        title: '👋 Welcome to Your Dashboard!',
                        description:
                            'This is your VERACISM Tenant Dashboard. Here you can monitor your document uploads, scan results, storage health, and recent activity. Let\'s take a quick look.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#layout-topbar',
                    popover: {
                        title: 'Top Navigation Bar',
                        description:
                            'Use the menu button to toggle the sidebar. The VERACISM logo links back to the public home page.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#layout-sidebar',
                    popover: {
                        title: 'Navigation Sidebar',
                        description:
                            'Jump to your Dashboard, Files (upload & manage documents), Students, and Users from here. Your logged-in profile and role are shown at the bottom.',
                        side: 'right',
                        align: 'start'
                    }
                },
                {
                    element: '#tenant-tour-header',
                    popover: {
                        title: 'Tenant Dashboard',
                        description:
                            'Your activity summary for this institution. Every widget here reflects data scoped exclusively to your tenant — no other institution\'s data is visible.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#tenant-tour-stats',
                    popover: {
                        title: 'Activity Snapshot',
                        description:
                            'Four key numbers at a glance: total files uploaded, verified files (with success rate), flagged items (with flag rate), and the number of students in your tenant.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#tenant-tour-upload-trends',
                    popover: {
                        title: 'Upload Activity Chart',
                        description:
                            'A week-by-week line chart of your document upload volumes for the current period. Spot trends or quiet weeks at a glance.',
                        side: 'top',
                        align: 'start'
                    }
                },
                {
                    element: '#tenant-tour-scan-outcomes',
                    popover: {
                        title: 'Scan Outcomes',
                        description:
                            'A doughnut chart breaking down your scan results into Safe, Suspicious, and Critical categories — so you immediately know the health of your document pool.',
                        side: 'left',
                        align: 'center'
                    }
                },
                {
                    element: '#tenant-tour-storage',
                    popover: {
                        title: 'IPFS Storage Status',
                        description:
                            'Tracks the IPFS pinning status of your documents: Pinned (permanently stored on Filecoin), Pending Verification (awaiting IPFS confirmation), and Failed (requires your attention).',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    element: '#tenant-tour-recent-reports',
                    popover: {
                        title: 'Recent Reports',
                        description:
                            'Your latest uploaded documents with their scan status and upload timestamps. Use this table to quickly check on in-progress scans or review completed reports.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "You're ready to go! 🎉",
                        description:
                            'Head to Files to upload and manage documents, Students to manage student records, or click Verify Document on the home page to publicly verify any document by CID.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
