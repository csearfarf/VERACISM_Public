import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { ClamavStatusCardsWidget } from './components/clamavstatuscardswidget';
import { ClamavActionsWidget } from './components/clamavactionswidget';
import { ClamavActivityWidget } from './components/clamavactivitywidget';
import { FileService } from '../../../../services/file.service';
import { TourFabComponent } from '../../../../components/tour-fab/tour-fab.component';
import { AdminClamavTourService } from '../../../../services/admin-clamav-tour.service';

@Component({
    selector: 'app-clamav-settings',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ToastModule,
        DialogModule,
        ButtonModule,
        TagModule,
        TableModule,
        TabsModule,
        ClamavStatusCardsWidget,
        ClamavActionsWidget,
        ClamavActivityWidget,
        TourFabComponent
    ],
    providers: [MessageService],
    template: `
        <p-toast />
        <app-tour-fab (clicked)="startTour()" />

        <!-- Hidden file input for test scan -->
        <input #testFileInput type="file" style="display:none" (change)="onTestFileSelected($event)" />

        <div class="grid grid-cols-12 gap-8 p-4">
            <div id="clamav-page-header" class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">ClamAV Setup</h1>
                <p class="text-lg text-600 mb-5">Configure and manage ClamAV antivirus engine</p>
            </div>

            <app-clamav-status-cards-widget
                class="contents"
                [status]="status"
                [loading]="statusLoading" />

            <app-clamav-actions-widget class="contents"
                [clamdRunning]="status?.engine?.clamdRunning ?? false"
                [starting]="starting"
                (startDaemon)="handleStartDaemon()"
                (updateSignatures)="handleUpdateSignatures()"
                (scheduleUpdates)="handleScheduleUpdates()"
                (testScan)="openTestDialog()"
                (viewLogs)="openLogsDialog()" />

            <app-clamav-activity-widget
                class="contents"
                [entries]="logEntries"
                [loading]="logsLoading" />
        </div>

        <!-- Test Scan Dialog -->
        <p-dialog
            header="Test Scan"
            [(visible)]="testDialogVisible"
            [modal]="true"
            [style]="{ width: '600px' }"
            [closable]="!testing">

            <ng-template #content>
                <div class="flex flex-col gap-5">
                    <div>
                        <label class="block font-bold mb-2">Choose a file to scan</label>
                        <div class="flex items-center gap-3">
                            <p-button
                                label="Choose File"
                                icon="pi pi-paperclip"
                                severity="secondary"
                                [outlined]="true"
                                (click)="testFileInput.click()" />
                            <span class="text-600 text-sm">{{ testFile ? testFile.name : 'No file chosen' }}</span>
                            @if (testFile) {
                                <p-button
                                    icon="pi pi-times"
                                    severity="danger"
                                    [text]="true"
                                    size="small"
                                    (click)="testFile = null" />
                            }
                        </div>
                    </div>

                    @if (testResult) {
                        <div>
                            <div class="flex items-center gap-2 mb-3">
                                <span class="font-bold text-lg">Result</span>
                                <p-tag
                                    [value]="testResult.infected ? 'INFECTED' : 'CLEAN'"
                                    [severity]="testResult.infected ? 'danger' : 'success'" />
                            </div>
                            <div class="flex flex-col gap-2 text-sm">
                                <div class="flex gap-2">
                                    <span class="text-600 w-28 shrink-0">File:</span>
                                    <span class="font-mono">{{ testResult.filename }}</span>
                                </div>
                                @if (testResult.signature) {
                                    <div class="flex gap-2">
                                        <span class="text-600 w-28 shrink-0">Signature:</span>
                                        <span class="font-mono text-red-600 font-semibold">{{ testResult.signature }}</span>
                                    </div>
                                }
                                <div class="flex gap-2">
                                    <span class="text-600 w-28 shrink-0">Raw Response:</span>
                                    <span class="font-mono text-xs break-all">{{ testResult.rawResponse }}</span>
                                </div>
                            </div>
                        </div>
                    }
                </div>
            </ng-template>

            <ng-template #footer>
                <p-button label="Close" icon="pi pi-times" [text]="true" (click)="testDialogVisible = false" [disabled]="testing" />
                <p-button
                    label="Run Scan"
                    icon="pi pi-play"
                    [loading]="testing"
                    [disabled]="!testFile"
                    (click)="runTestScan()" />
            </ng-template>
        </p-dialog>

        <!-- Logs Dialog -->
        <p-dialog
            header="ClamAV Logs"
            [(visible)]="logsDialogVisible"
            [modal]="true"
            [style]="{ width: '800px', maxHeight: '80vh' }"
            [closable]="true">

            <ng-template #content>
                <p-tabs [value]="0">
                    <p-tablist>
                        <p-tab [value]="0">clamd.log</p-tab>
                        <p-tab [value]="1">freshclam.log</p-tab>
                    </p-tablist>
                    <p-tabpanels>
                        <p-tabpanel [value]="0">
                            <div class="font-mono text-xs overflow-auto max-h-96 flex flex-col gap-1 mt-3">
                                @if (logsDialogLoading) {
                                    <span class="text-600">Loading...</span>
                                } @else {
                                    @for (entry of fullLogs.clamdLog; track $index) {
                                        <div class="flex gap-2 items-start">
                                            <span class="text-600 shrink-0">{{ entry.timestamp | date:'short' }}</span>
                                            <span class="break-all">{{ entry.message }}</span>
                                        </div>
                                    }
                                    @if (fullLogs.clamdLog?.length === 0) {
                                        <span class="text-600">No log entries.</span>
                                    }
                                }
                            </div>
                        </p-tabpanel>
                        <p-tabpanel [value]="1">
                            <div class="font-mono text-xs overflow-auto max-h-96 flex flex-col gap-1 mt-3">
                                @if (logsDialogLoading) {
                                    <span class="text-600">Loading...</span>
                                } @else {
                                    @for (entry of fullLogs.freshclamLog; track $index) {
                                        <div>{{ entry.raw }}</div>
                                    }
                                    @if (fullLogs.freshclamLog?.length === 0) {
                                        <span class="text-600">No log entries.</span>
                                    }
                                }
                            </div>
                        </p-tabpanel>
                    </p-tabpanels>
                </p-tabs>
            </ng-template>
        </p-dialog>
    `
})
export class ClamavSettings implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private tourService = inject(AdminClamavTourService);

    startTour(): void { this.tourService.startTour(); }

    // Status
    status: any = null;
    statusLoading = true;
    starting = false;

    // Activity widget
    logEntries: any[] = [];
    logsLoading = true;

    // Test scan dialog
    testDialogVisible = false;
    testing = false;
    testFile: File | null = null;
    testResult: any = null;

    // Logs dialog
    logsDialogVisible = false;
    logsDialogLoading = false;
    fullLogs: any = { clamdLog: [], freshclamLog: [] };

    ngOnInit() {
        this.loadStatus();
        this.loadActivityLogs();
    }

    loadStatus() {
        this.statusLoading = true;
        this.fileService.getClamavStatus().subscribe({
            next: (s) => { this.status = s; this.statusLoading = false; },
            error: () => { this.status = null; this.statusLoading = false; }
        });
    }

    loadActivityLogs() {
        this.logsLoading = true;
        this.fileService.getClamavLogs('clamd', 20).subscribe({
            next: (data) => {
                this.logEntries = data.clamdLog ?? [];
                this.logsLoading = false;
            },
            error: () => { this.logEntries = []; this.logsLoading = false; }
        });
    }

    handleStartDaemon() {
        if (this.starting) return;
        this.starting = true;
        this.messageService.add({ severity: 'info', summary: 'Starting…', detail: 'Launching clamd.exe — loading signatures, please wait up to 20s…', life: 5000 });
        this.fileService.startClamavDaemon().subscribe({
            next: (res: any) => {
                this.starting = false;
                if (res?.started) {
                    const detail = res.alreadyRunning ? 'ClamAV daemon was already running.' : 'ClamAV daemon started successfully.';
                    this.messageService.add({ severity: 'success', summary: 'Online', detail, life: 5000 });
                } else {
                    this.messageService.add({ severity: 'warn', summary: 'Still Initializing', detail: res?.message ?? 'clamd launched but not yet reachable. Refresh status shortly.', life: 7000 });
                }
                this.loadStatus();
            },
            error: (err) => {
                this.starting = false;
                const detail = err?.error?.error || 'Failed to start ClamAV daemon.';
                this.messageService.add({ severity: 'error', summary: 'Start Failed', detail, life: 6000 });
            }
        });
    }

    handleUpdateSignatures() {
        this.messageService.add({ severity: 'info', summary: 'Updating...', detail: 'Running freshclam, this may take a minute...', life: 3000 });
        this.fileService.triggerClamavUpdate().subscribe({
            next: (res: any) => {
                const detail = res?.message ?? 'Signatures updated.';
                const severity = res?.success !== false ? 'success' : 'warn';
                this.messageService.add({ severity, summary: 'Done', detail, life: 5000 });
                // Refresh status cards after update
                setTimeout(() => this.loadStatus(), 2000);
            },
            error: (err) => {
                const detail = err?.error?.error || 'Failed to trigger signature update.';
                this.messageService.add({ severity: 'error', summary: 'Error', detail, life: 6000 });
            }
        });
    }

    handleScheduleUpdates() {
        this.messageService.add({
            severity: 'info',
            summary: 'Schedule Updates',
            detail: 'To configure the update schedule, edit the "Checks" value in freshclam.conf (checks per day). Default is 12.',
            life: 8000
        });
    }

    openTestDialog() {
        this.testFile   = null;
        this.testResult = null;
        this.testDialogVisible = true;
    }

    onTestFileSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (!input.files?.length) return;
        this.testFile = input.files[0];
        input.value   = '';
    }

    runTestScan() {
        if (!this.testFile) return;
        this.testing    = true;
        this.testResult = null;
        this.fileService.testClamavScan(this.testFile).subscribe({
            next: (result) => { this.testing = false; this.testResult = result; },
            error: (err) => {
                this.testing = false;
                const detail = err?.error?.error || 'Test scan failed. Ensure ClamAV daemon is running.';
                this.messageService.add({ severity: 'error', summary: 'Scan Failed', detail, life: 6000 });
            }
        });
    }

    openLogsDialog() {
        this.logsDialogVisible  = true;
        this.logsDialogLoading  = true;
        this.fullLogs = { clamdLog: [], freshclamLog: [] };
        this.fileService.getClamavLogs('all', 200).subscribe({
            next: (data) => { this.fullLogs = data; this.logsDialogLoading = false; },
            error: () => { this.logsDialogLoading = false; }
        });
    }
}
