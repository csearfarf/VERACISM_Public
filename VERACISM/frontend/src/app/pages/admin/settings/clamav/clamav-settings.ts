import { Component } from '@angular/core';
import { ClamavStatusCardsWidget } from './components/clamavstatuscardswidget';
import { ClamavActionsWidget } from './components/clamavactionswidget';
import { ClamavActivityWidget } from './components/clamavactivitywidget';

@Component({
    selector: 'app-clamav-settings',
    standalone: true,
    imports: [ClamavStatusCardsWidget, ClamavActionsWidget, ClamavActivityWidget],
    template: `
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">ClamAV Setup</h1>
                <p class="text-lg text-600 mb-5">Configure and manage ClamAV antivirus engine</p>
            </div>

            <app-clamav-status-cards-widget class="contents" />
            <app-clamav-actions-widget class="contents" (updateSignatures)="handleUpdateSignatures()" (scheduleUpdates)="handleScheduleUpdates()" (testScan)="handleTestScan()" (viewLogs)="handleViewLogs()" />
            <app-clamav-activity-widget class="contents" />
        </div>
    `
})
export class ClamavSettings {
    handleUpdateSignatures() {
        console.log('Updating signatures...');
        // Implement signature update logic
    }

    handleScheduleUpdates() {
        console.log('Opening schedule dialog...');
        // Implement schedule dialog logic
    }

    handleTestScan() {
        console.log('Running test scan...');
        // Implement test scan logic
    }

    handleViewLogs() {
        console.log('Opening logs...');
        // Implement view logs logic
    }
}
