import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-clamav-actions-widget',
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
        .icon-green  { background: #dcfce7; color: #16a34a; }
        .icon-red    { background: #fee2e2; color: #dc2626; }
        .icon-blue   { background: #dbeafe; color: #2563eb; }
        .icon-purple { background: #ede9fe; color: #7c3aed; }
        .icon-orange { background: #ffedd5; color: #ea580c; }
    `],
    template: `
        <div id="clamav-actions" class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Actions</h5>
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4">

                    <!-- Start / Restart -->
                    <div class="flex flex-col items-center gap-3 p-4 border border-surface-200 dark:border-surface-700 rounded-lg text-center">
                        <div class="action-icon-wrap" [class]="clamdRunning ? 'icon-green' : 'icon-red'">
                            <i class="pi pi-power-off"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold text-900 dark:text-surface-0 text-sm mb-1">
                                {{ clamdRunning ? 'Restart' : 'Start ClamAV' }}
                            </div>
                            <div class="text-xs text-600">
                                {{ clamdRunning ? 'Daemon is online' : 'Daemon is offline' }}
                            </div>
                        </div>
                        <p-button
                            [label]="starting ? 'Starting…' : (clamdRunning ? 'Restart' : 'Start')"
                            [loading]="starting"
                            class="w-full" styleClass="w-full"
                            (click)="startDaemon.emit()" />
                    </div>

                    <!-- Update Signatures -->
                    <div class="flex flex-col items-center gap-3 p-4 border border-surface-200 dark:border-surface-700 rounded-lg text-center">
                        <div class="action-icon-wrap icon-blue">
                            <i class="pi pi-refresh"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold text-900 dark:text-surface-0 text-sm mb-1">Update Signatures</div>
                            <div class="text-xs text-600">Fetch latest virus definitions</div>
                        </div>
                        <p-button
                            label="Update"
                            class="w-full" styleClass="w-full"
                            (click)="updateSignatures.emit()" />
                    </div>

                    <!-- Test Scan -->
                    <div class="flex flex-col items-center gap-3 p-4 border border-surface-200 dark:border-surface-700 rounded-lg text-center">
                        <div class="action-icon-wrap icon-purple">
                            <i class="pi pi-play"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold text-900 dark:text-surface-0 text-sm mb-1">Test Scan</div>
                            <div class="text-xs text-600">Scan a file against rules</div>
                        </div>
                        <p-button
                            label="Run Test"
                            class="w-full" styleClass="w-full"
                            (click)="testScan.emit()" />
                    </div>

                    <!-- View Logs -->
                    <div class="flex flex-col items-center gap-3 p-4 border border-surface-200 dark:border-surface-700 rounded-lg text-center">
                        <div class="action-icon-wrap icon-orange">
                            <i class="pi pi-file-edit"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold text-900 dark:text-surface-0 text-sm mb-1">View Logs</div>
                            <div class="text-xs text-600">Inspect clamd &amp; freshclam</div>
                        </div>
                        <p-button
                            label="View Logs"
                            class="w-full" styleClass="w-full"
                            (click)="viewLogs.emit()" />
                    </div>

                </div>
            </div>
        </div>
    `
})
export class ClamavActionsWidget {
    @Input() clamdRunning = false;
    @Input() starting = false;
    @Output() startDaemon      = new EventEmitter<void>();
    @Output() updateSignatures = new EventEmitter<void>();
    @Output() scheduleUpdates  = new EventEmitter<void>();
    @Output() testScan         = new EventEmitter<void>();
    @Output() viewLogs         = new EventEmitter<void>();
}
