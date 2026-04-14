import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class AdminTenantsTourService {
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
                        title: '🏢 Tenants Management',
                        description:
                            'This page is where you manage all institutional tenant accounts and their users. Add new institutions, edit users, or deactivate accounts.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#tenants-header',
                    popover: {
                        title: 'Tenants Management',
                        description:
                            'Each tenant represents an educational institution onboarded to VERACISM. Tenants are isolated — users and documents belong to a single institution.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#tenants-table',
                    popover: {
                        title: 'Tenants & Users Table',
                        description:
                            'Lists all tenant users across institutions. You can edit a user\'s details, change their role, or delete the account. Use the Add User button to onboard new institutional users.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "Tenants managed! 🎉",
                        description:
                            'Click the "+" button in the table toolbar to add a new tenant user, or use the edit/delete icons on any row to manage existing accounts.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
