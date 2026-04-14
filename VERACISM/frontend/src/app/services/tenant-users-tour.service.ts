import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class TenantUsersTourService {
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
                        title: '👥 User Management',
                        description:
                            'Manage API integrator users for your institution. These are machine-to-machine credentials used by your internal systems to interact with the VERACISM API programmatically.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#users-header',
                    popover: {
                        title: 'User Management',
                        description:
                            'API integrator users are scoped to your tenant and restricted to the specific permissions (scopes) you assign. They cannot log in to the dashboard — they only have API access.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#users-toolbar',
                    popover: {
                        title: 'Create a User',
                        description:
                            'Click "Create User" to add a new API integrator. You\'ll provide an email, display name, and the set of permission scopes (read:reports, write:reports, read:students, write:students).',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#users-table',
                    popover: {
                        title: 'Users Table',
                        description:
                            'Lists all API users in your tenant with their email, name, and assigned scopes. Use the edit icon to update permissions or the delete icon to revoke access.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "Users configured! 🎉",
                        description:
                            'After creating a user, an API key is generated and shown once. Copy it immediately and store it securely — it cannot be retrieved again.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
