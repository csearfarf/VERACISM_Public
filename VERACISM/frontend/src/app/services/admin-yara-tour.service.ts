import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class AdminYaraTourService {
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
                        title: '🛡️ YARA Rules Setup',
                        description:
                            'YARA is a pattern-matching engine used to detect malware and suspicious content in uploaded files. This page lets you manage rules, test samples, and upload rulesets.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#yara-page-header',
                    popover: {
                        title: 'YARA Rules Management',
                        description:
                            'YARA rules define what "suspicious" looks like. They match byte patterns, strings, and conditions inside files — far more powerful than simple antivirus signatures.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#yara-status',
                    popover: {
                        title: 'Engine Status',
                        description:
                            'Shows whether the YARA engine is online, how many rules are loaded, and key engine metrics like total scan count and last scan time.',
                        side: 'bottom',
                        align: 'center'
                    }
                },
                {
                    element: '#yara-header-actions',
                    popover: {
                        title: 'YARA Actions',
                        description:
                            'Three key actions: Enable/disable the YARA engine, run a Test Sample to validate a file against current rules, or Upload Ruleset to deploy a new `.yar` rule file.',
                        side: 'bottom',
                        align: 'center'
                    }
                },
                {
                    element: '#yara-rules-table',
                    popover: {
                        title: 'Rules Table',
                        description:
                            'All currently loaded YARA rules are listed here with their name, threat level, and active status. Toggle a rule on or off without removing it, or delete rules you no longer need.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "YARA is ready! 🎉",
                        description:
                            'Upload a `.yar` ruleset file or use "Test with Sample" to verify your rules are matching what you expect before going live.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
