import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-yara-rules-header-widget',
    standalone: true,
    imports: [CommonModule, ButtonModule],
    styles: [`
        .action-icon-wrap {
            width: 3.5rem;
            height: 3.5rem;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.4rem;
        }
        .icon-purple { background: #ede9fe; color: #7c3aed; }
        .icon-blue   { background: #dbeafe; color: #2563eb; }
        .icon-red    { background: #fee2e2; color: #dc2626; }
        .icon-green  { background: #dcfce7; color: #16a34a; }
    `],
    template: `
        <div id="yara-header-actions" class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Actions</h5>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-4">

                    <!-- Enable / Re-verify (always visible) -->
                    <div class="flex flex-col items-center gap-3 p-4 border border-surface-200 dark:border-surface-700 rounded-lg text-center">
                        <div class="action-icon-wrap" [class]="yaraOnline ? 'icon-green' : 'icon-red'">
                            <i class="pi pi-power-off"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold text-900 dark:text-surface-0 text-sm mb-1">
                                {{ yaraOnline ? 'Re-verify Engine' : 'Enable YARA' }}
                            </div>
                            <div class="text-xs text-600">
                                {{ yaraOnline ? 'Engine is online' : 'Engine binary not detected' }}
                            </div>
                        </div>
                        <p-button
                            [label]="enabling ? 'Checking…' : (yaraOnline ? 'Re-verify' : 'Enable')"
                            [loading]="enabling"
                            class="w-full"
                            styleClass="w-full"
                            (click)="enableYara.emit()" />
                    </div>

                    <!-- Test with Sample -->
                    <div class="flex flex-col items-center gap-3 p-4 border border-surface-200 dark:border-surface-700 rounded-lg text-center">
                        <div class="action-icon-wrap icon-purple">
                            <i class="pi pi-play"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold text-900 dark:text-surface-0 text-sm mb-1">Test with Sample</div>
                            <div class="text-xs text-600">Run a file against active rules</div>
                        </div>
                        <p-button
                            label="Test with Sample"
                            class="w-full"
                            styleClass="w-full"
                            (click)="testSample.emit()" />
                    </div>

                    <!-- Upload Ruleset -->
                    <div class="flex flex-col items-center gap-3 p-4 border border-surface-200 dark:border-surface-700 rounded-lg text-center">
                        <div class="action-icon-wrap icon-blue">
                            <i class="pi pi-upload"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold text-900 dark:text-surface-0 text-sm mb-1">Upload Ruleset</div>
                            <div class="text-xs text-600">Add or replace a .yar rules file</div>
                        </div>
                        <p-button
                            label="Upload Ruleset"
                            class="w-full"
                            styleClass="w-full"
                            (click)="uploadRuleset.emit()" />
                    </div>

                </div>
            </div>
        </div>
    `
})
export class YaraRulesHeaderWidget {
    @Input() yaraOnline = true;
    @Input() enabling = false;
    @Output() enableYara    = new EventEmitter<void>();
    @Output() testSample    = new EventEmitter<void>();
    @Output() uploadRuleset = new EventEmitter<void>();
}
