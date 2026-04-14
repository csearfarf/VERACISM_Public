import { Component, OnInit, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { ToolbarModule } from 'primeng/toolbar';
import { TagModule } from 'primeng/tag';
import { TabsModule } from 'primeng/tabs';
import { TableModule } from 'primeng/table';
import { YaraStatusWidget } from './components/yarastatuswidget';
import { YaraRulesHeaderWidget } from './components/yararulesheaderwidget';
import { YaraRulesTableWidget } from './components/yararulestablewidget';
import { FileService } from '../../../../services/file.service';
import { TourFabComponent } from '../../../../components/tour-fab/tour-fab.component';
import { AdminYaraTourService } from '../../../../services/admin-yara-tour.service';

@Component({
    selector: 'app-yara-settings',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ToastModule,
        ConfirmDialogModule,
        DialogModule,
        ButtonModule,
        TextareaModule,
        ToolbarModule,
        TagModule,
        TabsModule,
        TableModule,
        YaraStatusWidget,
        YaraRulesHeaderWidget,
        YaraRulesTableWidget,
        TourFabComponent
    ],
    providers: [MessageService, ConfirmationService],
    template: `
        <p-toast />
        <p-confirmdialog [style]="{ width: '450px' }" />
        <app-tour-fab (clicked)="startTour()" />

        <!-- Hidden file inputs -->
        <input #yaraUploadInput  type="file" accept=".yar,.yara" style="display:none" (change)="onUploadFileSelected($event)" />
        <input #yaraTestFileInput type="file" style="display:none" (change)="onTestFileSelected($event)" />

        <div class="grid grid-cols-12 gap-8 p-4">
            <div id="yara-page-header" class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">YARA Rules Setup</h1>
                <p class="text-lg text-600 mb-5">Manage YARA scanning rules and rulesets</p>
            </div>

            <app-yara-status-widget
                class="contents"
                [status]="yaraStatus"
                [loading]="yaraStatusLoading" />

            <app-yara-rules-header-widget
                class="contents"
                [yaraOnline]="yaraStatus?.available ?? true"
                [enabling]="enablingYara"
                (enableYara)="handleEnableYara()"
                (testSample)="openTestDialog()"
                (uploadRuleset)="yaraUploadInput.click()" />

            <app-yara-rules-table-widget
                class="contents"
                [rules]="rules"
                [loading]="loading"
                (toggleRule)="onToggleRule($event)"
                (deleteRule)="onConfirmDelete($event)" />
        </div>

        <!-- ─── Test with Sample Dialog ─────────────────────────────── -->
        <p-dialog
            header="Test with Sample"
            [(visible)]="testDialogVisible"
            [modal]="true"
            [style]="{ width: '640px' }"
            [closable]="!testing">

            <ng-template #content>
                <div class="flex flex-col gap-5">

                    <!-- File picker row -->
                    <div>
                        <label class="block font-bold mb-2">Upload a file to test</label>
                        <div class="flex items-center gap-3">
                            <p-button
                                label="Choose File"
                                icon="pi pi-paperclip"
                                severity="secondary"
                                [outlined]="true"
                                (click)="yaraTestFileInput.click()" />
                            <span class="text-600 text-sm">
                                {{ testFile ? testFile.name : 'No file chosen' }}
                            </span>
                            <p-button
                                *ngIf="testFile"
                                icon="pi pi-times"
                                severity="danger"
                                [text]="true"
                                size="small"
                                (click)="testFile = null" />
                        </div>
                    </div>

                    <div class="flex items-center gap-3">
                        <div class="flex-1 border-t border-surface-200"></div>
                        <span class="text-surface-400 text-sm font-medium">OR</span>
                        <div class="flex-1 border-t border-surface-200"></div>
                    </div>

                    <!-- Text input -->
                    <div>
                        <label class="block font-bold mb-2">Paste text content to test</label>
                        <textarea
                            pTextarea
                            [(ngModel)]="testText"
                            [rows]="6"
                            [autoResize]="false"
                            placeholder="Paste file content or suspicious text here…"
                            class="w-full font-mono text-sm"
                            [disabled]="testing">
                        </textarea>
                    </div>

                    <!-- Test results -->
                    <div *ngIf="testResult">
                        <div class="flex items-center gap-2 mb-3">
                            <span class="font-bold text-lg">Results</span>
                            <p-tag
                                [value]="testResult.isMatch ? 'MATCH FOUND' : 'CLEAN'"
                                [severity]="testResult.isMatch ? 'danger' : 'success'" />
                            <span class="text-600 text-sm ml-auto">
                                {{ testResult.rulesScanned }} ruleset(s) scanned · {{ testResult.testedAs }}
                            </span>
                        </div>

                        <p-table
                            *ngIf="testResult.matches?.length"
                            [value]="testResult.matches"
                            [tableStyle]="{ 'min-width': '100%' }"
                            styleClass="p-datatable-sm">
                            <ng-template #header>
                                <tr>
                                    <th>Rule Name</th>
                                    <th>Rule File</th>
                                </tr>
                            </ng-template>
                            <ng-template #body let-m>
                                <tr>
                                    <td class="font-mono text-sm font-medium text-red-600">{{ m.ruleName }}</td>
                                    <td class="text-600 text-sm">{{ m.ruleFile }}</td>
                                </tr>
                            </ng-template>
                        </p-table>

                        <div *ngIf="!testResult.matches?.length" class="text-600 text-sm">
                            No YARA rules matched this sample. The content appears clean.
                        </div>

                        <div *ngIf="testResult.message" class="mt-2 text-sm text-orange-600">
                            {{ testResult.message }}
                        </div>
                    </div>
                </div>
            </ng-template>

            <ng-template #footer>
                <p-button label="Close" icon="pi pi-times" [text]="true" (click)="closeTestDialog()" [disabled]="testing" />
                <p-button
                    label="Run Test"
                    icon="pi pi-play"
                    [loading]="testing"
                    [disabled]="!testFile && !testText.trim()"
                    (click)="runTest()" />
            </ng-template>
        </p-dialog>
    `
})
export class YaraSettings implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);
    private tourService = inject(AdminYaraTourService);

    startTour(): void { this.tourService.startTour(); }

    rules: any[] = [];
    loading = false;

    // YARA engine status
    yaraStatus: any = null;
    yaraStatusLoading = true;
    enablingYara = false;

    // Upload state
    uploading = false;

    // Test dialog state
    testDialogVisible = false;
    testing = false;
    testFile: File | null = null;
    testText = '';
    testResult: any = null;

    ngOnInit() {
        this.loadRules();
        this.loadYaraStatus();
    }

    loadRules() {
        this.loading = true;
        this.fileService.getYaraRules().subscribe({
            next: (rules) => {
                this.rules = rules;
                this.loading = false;
            },
            error: () => {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load YARA rulesets', life: 4000 });
                this.loading = false;
            }
        });
    }

    loadYaraStatus() {
        this.yaraStatusLoading = true;
        this.fileService.getYaraStatus().subscribe({
            next: (s) => { this.yaraStatus = s; this.yaraStatusLoading = false; },
            error: () => { this.yaraStatus = null; this.yaraStatusLoading = false; }
        });
    }

    handleEnableYara() {
        this.enablingYara = true;
        this.fileService.enableYaraEngine().subscribe({
            next: (res: any) => {
                this.enablingYara = false;
                this.messageService.add({ severity: 'success', summary: 'YARA Online', detail: res.message ?? 'YARA engine is available.', life: 5000 });
                this.loadYaraStatus();
            },
            error: (err) => {
                this.enablingYara = false;
                this.messageService.add({ severity: 'error', summary: 'YARA Unavailable', detail: err?.error?.error || 'YARA binary not found at configured path.', life: 7000 });
                this.loadYaraStatus();
            }
        });
    }

    // ── Upload ───────────────────────────────────────────────────────
    onUploadFileSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (!input.files?.length) return;
        const file = input.files[0];
        input.value = '';

        this.uploading = true;
        this.messageService.add({ severity: 'info', summary: 'Uploading…', detail: `Uploading ${file.name}`, life: 2000 });

        this.fileService.uploadYaraRuleset(file).subscribe({
            next: () => {
                this.uploading = false;
                this.messageService.add({ severity: 'success', summary: 'Uploaded', detail: 'YARA ruleset uploaded successfully', life: 4000 });
                this.loadRules();
            },
            error: (err) => {
                this.uploading = false;
                this.messageService.add({ severity: 'error', summary: 'Upload Failed', detail: err?.error?.error || 'Failed to upload ruleset', life: 5000 });
            }
        });
    }

    // ── Toggle (enable / disable) ────────────────────────────────────
    onToggleRule(rule: any) {
        rule._toggling = true;
        this.fileService.toggleYaraRule(rule.filename).subscribe({
            next: (res) => {
                rule._toggling = false;
                this.messageService.add({ severity: 'success', summary: res.status, detail: res.message, life: 3000 });
                this.loadRules();
            },
            error: (err) => {
                rule._toggling = false;
                this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.error || 'Failed to update ruleset', life: 5000 });
            }
        });
    }

    // ── Delete ───────────────────────────────────────────────────────
    onConfirmDelete(rule: any) {
        this.confirmationService.confirm({
            message: `Permanently delete ruleset <strong>${rule.name}</strong>? This cannot be undone.`,
            header: 'Delete Ruleset',
            icon: 'pi pi-exclamation-triangle',
            acceptButtonStyleClass: 'p-button-danger',
            accept: () => this.doDelete(rule)
        });
    }

    private doDelete(rule: any) {
        rule._deleting = true;
        this.fileService.deleteYaraRule(rule.filename).subscribe({
            next: () => {
                rule._deleting = false;
                this.messageService.add({ severity: 'success', summary: 'Deleted', detail: `Ruleset "${rule.name}" deleted`, life: 3000 });
                this.loadRules();
            },
            error: (err) => {
                rule._deleting = false;
                this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.error || 'Failed to delete ruleset', life: 5000 });
            }
        });
    }

    // ── Test dialog ──────────────────────────────────────────────────
    openTestDialog() {
        this.testFile   = null;
        this.testText   = '';
        this.testResult = null;
        this.testDialogVisible = true;
    }

    closeTestDialog() {
        this.testDialogVisible = false;
    }

    onTestFileSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (!input.files?.length) return;
        this.testFile = input.files[0];
        this.testText = '';     // clear text if file chosen
        input.value  = '';
    }

    runTest() {
        if (!this.testFile && !this.testText.trim()) return;

        const formData = new FormData();
        if (this.testFile) {
            formData.append('sampleFile', this.testFile, this.testFile.name);
        } else {
            formData.append('textContent', this.testText);
        }

        this.testing    = true;
        this.testResult = null;

        this.fileService.testYaraSample(formData).subscribe({
            next: (result) => {
                this.testing    = false;
                this.testResult = result;
            },
            error: (err) => {
                this.testing = false;
                const detail = err?.error?.error || 'YARA test failed. The engine may not be available.';
                this.messageService.add({ severity: 'error', summary: 'Test Failed', detail, life: 6000 });
            }
        });
    }
}
