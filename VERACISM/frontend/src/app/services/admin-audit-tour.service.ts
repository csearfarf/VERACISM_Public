import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class AdminAuditTourService {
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
                        title: '📜 Audit Logs',
                        description:
                            'The audit log is an append-only, tamper-evident record of every action taken in VERACISM — uploads, verifications, setting changes, login events, and more.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#audit-header',
                    popover: {
                        title: 'Audit Logs',
                        description:
                            'Every significant action produces an audit event with a timestamp, actor (user or API client), action type, entity affected, and tenant. Suitable for compliance and forensic review.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#audit-exports',
                    popover: {
                        title: 'Export Logs',
                        description:
                            'Export the current filtered view as a CSV spreadsheet or a PDF report — useful for compliance submissions, audits, or offline review.',
                        side: 'bottom',
                        align: 'end'
                    }
                },
                {
                    element: '#audit-filters',
                    popover: {
                        title: 'Filter Events',
                        description:
                            'Narrow the log by Date Range, Tenant, Action Type (e.g. document.upload, user.login), or the Actor\'s username (UPN). Hit "Apply Filters" to refresh the table.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#audit-table',
                    popover: {
                        title: 'Audit Events Table',
                        description:
                            'Each row shows the timestamp, actor identity (and API client if applicable), the action performed, what entity was affected, its ID, and which tenant the event belongs to.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "Audit trail secured! 🎉",
                        description:
                            'Use the date range + action type filters together to quickly isolate suspicious activity. Export to PDF for formal compliance reports.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
