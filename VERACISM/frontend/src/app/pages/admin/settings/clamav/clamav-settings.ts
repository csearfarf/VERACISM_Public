import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ClamavStatusCardsWidget } from './components/clamavstatuscardswidget';
import { ClamavActionsWidget } from './components/clamavactionswidget';
import { ClamavActivityWidget } from './components/clamavactivitywidget';
import { FileService } from '../../../../services/file.service';

@Component({
    selector: 'app-clamav-settings',
    standalone: true,
    imports: [ClamavStatusCardsWidget, ClamavActionsWidget, ClamavActivityWidget, ToastModule],
    providers: [MessageService],
    template: `
        <p-toast />
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">ClamAV Setup</h1>
                <p class="text-lg text-600 mb-5">Configure and manage ClamAV antivirus engine</p>
            </div>

            <app-clamav-status-cards-widget class="contents" />
            <app-clamav-actions-widget class="contents"
                (updateSignatures)="handleUpdateSignatures()"
                (scheduleUpdates)="handleScheduleUpdates()"
                (testScan)="handleTestScan()"
                (viewLogs)="handleViewLogs()" />
            <app-clamav-activity-widget class="contents" />
        </div>
    `
})
export class ClamavSettings {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private router = inject(Router);

    handleUpdateSignatures() {
        this.messageService.add({ severity: 'info', summary: 'Updating...', detail: 'Initiating virus definition update', life: 2000 });
        this.fileService.triggerClamavUpdate().subscribe({
            next: () => {
                this.messageService.add({ severity: 'success', summary: 'Updated', detail: 'Virus signatures updated successfully', life: 4000 });
            },
            error: (err) => {
                if (err.status === 404) {
                    this.messageService.add({ severity: 'warn', summary: 'Not Available', detail: 'Signature update endpoint is not yet configured on this server', life: 5000 });
                } else {
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to trigger signature update', life: 5000 });
                }
            }
        });
    }

    handleScheduleUpdates() {
        this.messageService.add({ severity: 'info', summary: 'Coming Soon', detail: 'Scheduled update configuration is not yet available', life: 3000 });
    }

    handleTestScan() {
        this.messageService.add({ severity: 'info', summary: 'Coming Soon', detail: 'Test scan feature is not yet available', life: 3000 });
    }

    handleViewLogs() {
        this.router.navigate(['/admin/settings/audit']);
    }
}
