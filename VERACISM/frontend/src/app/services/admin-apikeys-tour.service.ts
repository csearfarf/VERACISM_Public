import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class AdminApiKeysTourService {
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
                        title: '🔑 API Keys Management',
                        description:
                            'API keys allow external systems (e.g. student information systems, ERPs) to integrate with VERACISM programmatically. Each key is scoped to a specific tenant and set of permissions.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#apikeys-header',
                    popover: {
                        title: 'API Keys',
                        description:
                            'Manage all programmatic API credentials across every tenant from this single admin view. You can filter by tenant, name, scopes, or status.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#apikeys-filters',
                    popover: {
                        title: 'Filter & Create',
                        description:
                            'Filter the table by Tenant, Name, Scopes, or Status. The "New API Key" button creates a fresh key — you\'ll only see the raw key once at creation time.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#apikeys-table',
                    popover: {
                        title: 'API Keys Table',
                        description:
                            'Lists all keys with their tenant, name, key prefix (for identification), assigned scopes, creation date, and status. Revoke a key with the delete icon — this is irreversible.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "API Keys managed! 🎉",
                        description:
                            'When you create a new key, copy it immediately from the reveal dialog — it is shown only once and cannot be recovered.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
