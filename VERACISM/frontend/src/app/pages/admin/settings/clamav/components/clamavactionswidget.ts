import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-clamav-actions-widget',
    standalone: true,
    imports: [CommonModule, ButtonModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <h5 class="text-xl font-semibold mb-4 text-900 dark:text-surface-0">Actions</h5>
                <div class="flex flex-wrap gap-3">
                    <button pButton label="Update Signatures" icon="pi pi-refresh" class="flex-1" (click)="updateSignatures.emit()"></button>
                    <button pButton label="Schedule Updates" icon="pi pi-calendar" class="flex-1 p-button-outlined" (click)="scheduleUpdates.emit()"></button>
                    <button pButton label="Test Scan" icon="pi pi-play" class="flex-1 p-button-outlined" (click)="testScan.emit()"></button>
                    <button pButton label="View Logs" icon="pi pi-file" class="flex-1 p-button-outlined" (click)="viewLogs.emit()"></button>
                </div>
            </div>
        </div>
    `
})
export class ClamavActionsWidget {
    @Output() updateSignatures = new EventEmitter<void>();
    @Output() scheduleUpdates = new EventEmitter<void>();
    @Output() testScan = new EventEmitter<void>();
    @Output() viewLogs = new EventEmitter<void>();
}
