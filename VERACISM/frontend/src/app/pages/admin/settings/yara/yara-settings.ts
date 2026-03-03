import { Component, OnInit } from '@angular/core';
import { YaraRulesHeaderWidget } from './components/yararulesheaderwidget';
import { YaraRulesTableWidget } from './components/yararulestablewidget';

@Component({
    selector: 'app-yara-settings',
    standalone: true,
    imports: [YaraRulesHeaderWidget, YaraRulesTableWidget],
    template: `
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">YARA Rules Setup</h1>
                <p class="text-lg text-600 mb-5">Manage YARA scanning rules and rulesets</p>
            </div>

            <app-yara-rules-header-widget 
                class="contents"
                (testSample)="onTestSample()"
                (uploadRuleset)="onUploadRuleset()" />

            <app-yara-rules-table-widget 
                class="contents"
                [rules]="rules" />
        </div>
    `
})
export class YaraSettings implements OnInit {
    rules: any[] = [];

    ngOnInit() {
        this.loadRules();
    }

    loadRules() {
        this.rules = [
            { name: 'Malware Detection', description: 'Core malware signature detection rules', status: 'Enabled', lastUpdated: '2 days ago' },
            { name: 'Ransomware Patterns', description: 'Detect common ransomware patterns', status: 'Enabled', lastUpdated: '1 week ago' },
            { name: 'Suspicious Scripts', description: 'Identify potentially malicious scripts', status: 'Enabled', lastUpdated: '3 days ago' },
            { name: 'Custom Rules', description: 'Organization-specific detection rules', status: 'Disabled', lastUpdated: '1 month ago' }
        ];
    }

    onTestSample() {
        console.log('Test with sample clicked');
    }

    onUploadRuleset() {
        console.log('Upload ruleset clicked');
    }
}
