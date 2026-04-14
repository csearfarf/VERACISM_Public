import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class DocsTourService {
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
                        title: '📖 VERACISM API Docs',
                        description:
                            'This is the interactive API reference for VERACISM. Browse every available endpoint, see request parameters, response codes, and ready-to-copy code samples in cURL, JavaScript, Python, and PHP.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#docs-sidebar',
                    popover: {
                        title: 'Endpoint Navigator',
                        description:
                            'The left sidebar groups all API endpoints by resource type (Scan, Reports, Verification, Tenants, Users…). Click a group to expand it and reveal individual endpoints.',
                        side: 'right',
                        align: 'start'
                    }
                },
                {
                    element: '#docs-sidebar-header',
                    popover: {
                        title: 'Back Navigation',
                        description:
                            'Use the back arrow to return to the page you came from. The "VERACISM API / v1 Reference" heading confirms you\'re reading the v1 spec.',
                        side: 'right',
                        align: 'start'
                    }
                },
                {
                    element: '#docs-center',
                    popover: {
                        title: 'Endpoint Details',
                        description:
                            'Select any endpoint from the sidebar to load its full documentation here: method, URL, auth requirement, path/query/body parameters, and all possible response codes.',
                        side: 'right',
                        align: 'start'
                    }
                },
                {
                    element: '#docs-right',
                    popover: {
                        title: 'Code Examples',
                        description:
                            'The right panel shows live code snippets for the selected endpoint in cURL, Node.js, Python, and PHP. Switch tabs to copy the sample in your preferred language.',
                        side: 'left',
                        align: 'start'
                    }
                },
                {
                    popover: {
                        title: "Start exploring! 🎉",
                        description:
                            'Click any group in the left sidebar to expand it, then click an endpoint to load its full reference. Use your API key from Settings → API Keys to authenticate requests.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
