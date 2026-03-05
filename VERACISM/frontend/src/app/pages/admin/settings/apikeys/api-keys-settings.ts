import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { ToolbarModule } from 'primeng/toolbar';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TooltipModule } from 'primeng/tooltip';
import { FileService } from '../../../../services/file.service';

const AVAILABLE_SCOPES = [
    { label: 'Read Reports', value: 'read:reports' },
    { label: 'Write Reports', value: 'write:reports' },
    { label: 'Read Students', value: 'read:students' },
    { label: 'Write Students', value: 'write:students' }
];

@Component({
    selector: 'app-api-keys-settings',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        DialogModule,
        InputTextModule,
        MultiSelectModule,
        TagModule,
        ToolbarModule,
        ToastModule,
        ConfirmDialogModule,
        MessageModule,
        ProgressSpinnerModule,
        TooltipModule
    ],
    providers: [MessageService, ConfirmationService],
    template: `
        <p-toast />
        <p-confirmdialog [style]="{ width: '450px' }" />

        <div class="p-4">
            <div class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">API Keys</h1>
                <p class="text-lg text-600 mb-0">Manage programmatic API access for your tenant</p>
            </div>

            <p-toolbar styleClass="mb-6">
                <ng-template #start>
                    <p-button label="New API Key" icon="pi pi-plus" severity="secondary" (onClick)="openNew()" />
                </ng-template>
            </p-toolbar>

            <div *ngIf="loading" class="flex justify-center py-8">
                <p-progressSpinner strokeWidth="4" />
            </div>

            <p-table
                *ngIf="!loading"
                [value]="clients"
                [rows]="10"
                [paginator]="clients.length > 10"
                [tableStyle]="{ 'min-width': '60rem' }"
                [rowHover]="true"
                dataKey="clientId"
            >
                <ng-template #header>
                    <tr>
                        <th style="min-width:16rem">Name</th>
                        <th style="min-width:14rem">Key Prefix</th>
                        <th style="min-width:18rem">Scopes</th>
                        <th style="min-width:10rem">Created</th>
                        <th style="min-width:8rem">Status</th>
                        <th style="min-width:8rem"></th>
                    </tr>
                </ng-template>
                <ng-template #body let-client>
                    <tr>
                        <td>{{ client.name }}</td>
                        <td>
                            <code class="text-xs bg-surface-100 dark:bg-surface-700 px-2 py-1 rounded border border-surface-200 dark:border-surface-600">
                                {{ client.apiKeyPrefix || '—' }}...
                            </code>
                        </td>
                        <td>
                            <div class="flex flex-wrap gap-1">
                                <p-tag *ngFor="let scope of client.scopes" [value]="scope" severity="secondary" />
                            </div>
                        </td>
                        <td>{{ client.createdAt | date:'mediumDate' }}</td>
                        <td>
                            <p-tag [value]="client.isActive ? 'Active' : 'Revoked'"
                                [severity]="client.isActive ? 'success' : 'danger'" />
                        </td>
                        <td>
                            <p-button icon="pi pi-trash" [rounded]="true" [outlined]="true" severity="danger"
                                size="small" pTooltip="Revoke key" (click)="revokeClient(client)" />
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr>
                        <td colspan="6" class="text-center py-8 text-600">
                            No API keys yet. Click "New API Key" to create one.
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <!-- Create dialog -->
        <p-dialog [(visible)]="showCreateDialog" header="New API Key" [modal]="true" [style]="{ width: '480px' }" [closable]="!saving">
            <ng-template #content>
                <div class="flex flex-col gap-5">
                    <div>
                        <label class="block font-bold mb-2">Name</label>
                        <input pInputText [(ngModel)]="newName" placeholder="e.g. Student Portal Integration" class="w-full" />
                        <small class="text-red-500" *ngIf="submitted && !newName">Name is required.</small>
                    </div>
                    <div>
                        <label class="block font-bold mb-2">Scopes</label>
                        <p-multiselect [options]="availableScopes" [(ngModel)]="newScopes"
                            optionLabel="label" optionValue="value"
                            placeholder="Select permissions" styleClass="w-full" appendTo="body" />
                        <small class="text-red-500" *ngIf="submitted && !newScopes.length">At least one scope is required.</small>
                    </div>
                </div>
            </ng-template>
            <ng-template #footer>
                <p-button label="Cancel" icon="pi pi-times" text (click)="closeCreateDialog()" [disabled]="saving" />
                <p-button label="Create" icon="pi pi-check" [loading]="saving" (click)="createClient()" />
            </ng-template>
        </p-dialog>

        <!-- Key reveal dialog — shown once after creation -->
        <p-dialog
            [(visible)]="showKeyDialog"
            header="API Key Created"
            [modal]="true"
            [closable]="false"
            [style]="{ width: '540px' }"
        >
            <ng-template #content>
                <div class="flex flex-col gap-4">
                    <!-- Warning banner -->
                    <div class="flex items-start gap-3 p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700">
                        <i class="pi pi-exclamation-triangle text-yellow-600 dark:text-yellow-400 text-xl mt-0.5"></i>
                        <div>
                            <p class="font-bold text-yellow-800 dark:text-yellow-300 mb-1">Copy this key now</p>
                            <p class="text-sm text-yellow-700 dark:text-yellow-400 m-0">
                                This API key will <strong>not be shown again</strong>. Store it securely before closing.
                            </p>
                        </div>
                    </div>

                    <!-- Key display -->
                    <div>
                        <label class="block font-bold mb-2 text-900 dark:text-surface-0">Your API Key</label>
                        <div class="flex gap-2">
                            <code class="flex-1 block p-3 rounded border border-surface-300 dark:border-surface-600 bg-surface-50 dark:bg-surface-800 text-sm font-mono break-all select-all text-primary-700 dark:text-primary-300">{{ generatedKey }}</code>
                            <p-button
                                [icon]="keyCopied ? 'pi pi-check' : 'pi pi-copy'"
                                [severity]="keyCopied ? 'success' : 'secondary'"
                                [outlined]="true"
                                pTooltip="Copy to clipboard"
                                (click)="copyKey()"
                                style="flex-shrink:0"
                            />
                        </div>
                    </div>

                    <!-- Usage hint -->
                    <div class="p-3 rounded bg-surface-100 dark:bg-surface-700 border border-surface-200 dark:border-surface-600">
                        <p class="text-xs text-600 m-0 font-mono">X-API-Key: {{ generatedKey }}</p>
                    </div>

                    <p class="text-sm text-600 m-0">
                        Use the <strong>X-API-Key</strong> header in your requests. See <a class="text-primary-500 underline cursor-pointer" href="/docs" target="_blank">API Documentation</a> for examples.
                    </p>
                </div>
            </ng-template>
            <ng-template #footer>
                <p-button
                    label="I've saved my key"
                    icon="pi pi-check"
                    (click)="closeKeyDialog()"
                />
            </ng-template>
        </p-dialog>
    `
})
export class ApiKeysSettings implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);

    clients: any[] = [];
    loading = false;
    showCreateDialog = false;
    showKeyDialog = false;
    submitted = false;
    saving = false;

    newName = '';
    newScopes: string[] = [];
    availableScopes = AVAILABLE_SCOPES;

    generatedKey = '';
    keyCopied = false;

    ngOnInit() {
        this.loadClients();
    }

    loadClients() {
        this.loading = true;
        this.fileService.getApiClients().subscribe({
            next: (data: any[]) => {
                this.clients = data;
                this.loading = false;
            },
            error: () => {
                this.clients = [];
                this.loading = false;
            }
        });
    }

    openNew() {
        this.newName = '';
        this.newScopes = [];
        this.submitted = false;
        this.showCreateDialog = true;
    }

    closeCreateDialog() {
        this.showCreateDialog = false;
        this.submitted = false;
    }

    createClient() {
        this.submitted = true;
        if (!this.newName.trim() || !this.newScopes.length) return;

        this.saving = true;
        this.fileService.createApiClient({ name: this.newName.trim(), scopes: this.newScopes }).subscribe({
            next: (result: any) => {
                this.saving = false;
                this.showCreateDialog = false;

                if (result?.apiKey) {
                    this.generatedKey = result.apiKey;
                    this.keyCopied = false;
                    this.showKeyDialog = true;
                } else {
                    this.messageService.add({ severity: 'success', summary: 'Created', detail: 'API key created', life: 3000 });
                }

                this.loadClients();
            },
            error: (err: any) => {
                this.saving = false;
                this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.error || 'Failed to create API key', life: 4000 });
            }
        });
    }

    async copyKey() {
        try {
            await navigator.clipboard.writeText(this.generatedKey);
            this.keyCopied = true;
            setTimeout(() => this.keyCopied = false, 3000);
        } catch {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to copy to clipboard', life: 2000 });
        }
    }

    closeKeyDialog() {
        this.showKeyDialog = false;
        this.generatedKey = '';
    }

    revokeClient(client: any) {
        this.confirmationService.confirm({
            message: `Revoke API key "${client.name}"? This cannot be undone.`,
            header: 'Confirm Revoke',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.fileService.deleteApiClient(client.clientId).subscribe({
                    next: () => {
                        this.messageService.add({ severity: 'success', summary: 'Revoked', detail: 'API key revoked', life: 3000 });
                        this.loadClients();
                    },
                    error: () => {
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to revoke API key', life: 3000 });
                    }
                });
            }
        });
    }
}
