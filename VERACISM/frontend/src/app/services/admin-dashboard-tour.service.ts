import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class AdminDashboardTourService {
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
                        title: '👋 Welcome, Admin!',
                        description:
                            'This is your VERACISM Admin Dashboard. You have full visibility across all tenants, scan activity, and system health. Let\'s walk through each section.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#layout-topbar',
                    popover: {
                        title: 'Top Navigation Bar',
                        description:
                            'Access the main menu toggle to collapse or expand the sidebar. Click the VERACISM logo at any time to return to the home page.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#layout-sidebar',
                    popover: {
                        title: 'Admin Navigation Sidebar',
                        description:
                            'Navigate between Dashboard, Reports, Tenants, and Settings. The bottom card shows your logged-in profile and role.',
                        side: 'right',
                        align: 'start'
                    }
                },
                {
                    element: '#admin-tour-header',
                    popover: {
                        title: 'Admin Dashboard',
                        description:
                            'Your command centre. This page gives you a real-time overview of scan volumes, flagged items, service health, and tenant activity across the entire platform.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#admin-tour-filters',
                    popover: {
                        title: 'Dashboard Filters',
                        description:
                            'Narrow your stats to a specific date range or a single tenant. Hit "Apply Filters" to refresh all widgets with the selected scope.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#admin-tour-stats',
                    popover: {
                        title: 'Key Metrics',
                        description:
                            'At a glance: total uploads, passed scans (with success rate), flagged scans (with flag rate), and the number of active tenant institutions.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#admin-tour-service-health',
                    popover: {
                        title: 'Service Health Monitor',
                        description:
                            'Live status of each critical backend service — ClamAV (antivirus), YARA (rule-based detection), Lighthouse (IPFS storage), and the SQL Server database. Latency figures help you spot degraded services early.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    element: '#admin-tour-upload-trends',
                    popover: {
                        title: 'Upload Trends',
                        description:
                            'A time-series line chart showing document upload volumes over your selected period. Useful for spotting spikes or drops in institutional activity.',
                        side: 'top',
                        align: 'start'
                    }
                },
                {
                    element: '#admin-tour-scan-outcomes',
                    popover: {
                        title: 'Scan Outcomes Breakdown',
                        description:
                            'A doughnut chart showing the proportion of Safe, Suspicious, and Critical scan results. Use this to gauge the overall threat landscape across all tenants.',
                        side: 'left',
                        align: 'center'
                    }
                },
                {
                    element: '#admin-tour-recent-reports',
                    popover: {
                        title: 'Recent Reports',
                        description:
                            'The latest uploaded documents across all tenants — showing filename, scan status, and upload timestamp. Click any row to drill into the full scan report.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "You're all set! 🎉",
                        description:
                            'You now know your way around the Admin Dashboard. Explore Reports for detailed logs, Tenants to manage institutions, and Settings to configure YARA, ClamAV, and API keys.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
