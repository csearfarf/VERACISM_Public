import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-yara-rules-header-widget',
    standalone: true,
    imports: [CommonModule, ButtonModule],
    template: `
        <div class="col-span-12">
            <div class="flex justify-content-between mb-4">
                <h3 class="text-xl font-bold text-900 dark:text-surface-0">Active Rulesets</h3>
                <div class="flex gap-2">
                    <button pButton label="Test with Sample" icon="pi pi-play" class="p-button-outlined" (click)="testSample.emit()"></button>
                    <button pButton label="Upload Ruleset" icon="pi pi-upload" (click)="uploadRuleset.emit()"></button>
                </div>
            </div>
        </div>
    `
})
export class YaraRulesHeaderWidget {
    @Output() testSample = new EventEmitter<void>();
    @Output() uploadRuleset = new EventEmitter<void>();
}
