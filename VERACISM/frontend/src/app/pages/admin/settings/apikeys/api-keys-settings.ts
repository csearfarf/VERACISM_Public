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
                <p class="text-lg text-600 mb-0">Manage programmatic API access for tenants</p>
            </div>

            <p-toolbar styleClass="mb-6">
                <ng-template #start>
                    <p-button label="New API Key" icon="pi pi-plus" severity="secondary" (onClick)="openNew()" />
                </ng-template>
            </p-toolbar>

            <p-message *ngIf="notAvailable && !loading" severity="info"
                text="API Keys management requires backend implementation (Phase 2.7 — ApiClientController). The UI is ready and will be functional once GET /api/apiclient is implemented."
                styleClass="mb-4 w-full" />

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
                        <th style="min-width:14rem">Name</th>
                        <th style="min-width:14rem">Client ID</th>
                        <th style="min-width:16rem">Scopes</th>
                        <th style="min-width:10rem">Created</th>
                        <th style="min-width:8rem">Status</th>
                        <th style="min-width:10rem"></th>
                    </tr>
                </ng-template>
                <ng-template #body let-client>
                    <tr>
                        <td>{{ client.name }}</td>
                        <td>
                            <code class="text-xs bg-surface-50 px-2 py-1 rounded border border-surface-200">
                                {{ truncate(client.clientId) }}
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
                            <p-button icon="pi pi-copy" [rounded]="true" [outlined]="true" severity="secondary"
                                size="small" pTooltip="Copy Client ID" (click)="copyClientId(client.clientId)" class="mr-1" />
                            <p-button icon="pi pi-trash" [rounded]="true" [outlined]="true" severity="danger"
                                size="small" pTooltip="Revoke" (click)="revokeClient(client)" />
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr>
                        <td colspan="6" class="text-center py-8 text-600">
                            No API clients yet. Click "New API Key" to create one.
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <!-- Create dialog -->
        <p-dialog [(visible)]="showDialog" header="New API Key" [modal]="true" [style]="{ width: '480px' }">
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
                <p-button label="Cancel" icon="pi pi-times" text (click)="closeDialog()" />
                <p-button label="Create" icon="pi pi-check" [loading]="saving" (click)="createClient()" />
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
    notAvailable = false;
    showDialog = false;
    submitted = false;
    saving = false;

    newName = '';
    newScopes: string[] = [];
    availableScopes = AVAILABLE_SCOPES;

    ngOnInit() {
        this.loadClients();
    }

    loadClients() {
        this.loading = true;
        this.notAvailable = false;
        this.fileService.getApiClients().subscribe({
            next: (data: any[]) => {
                this.clients = data;
                this.loading = false;
            },
            error: () => {
                this.clients = [];
                this.loading = false;
                this.notAvailable = true;
            }
        });
    }

    openNew() {
        this.newName = '';
        this.newScopes = [];
        this.submitted = false;
        this.showDialog = true;
    }

    closeDialog() {
        this.showDialog = false;
        this.submitted = false;
    }

    createClient() {
        this.submitted = true;
        if (!this.newName.trim() || !this.newScopes.length) return;

        this.saving = true;
        this.fileService.createApiClient({ name: this.newName.trim(), scopes: this.newScopes }).subscribe({
            next: (result: any) => {
                this.messageService.add({ severity: 'success', summary: 'Created', detail: 'API key created successfully', life: 4000 });
                if (result?.apiKey) {
                    navigator.clipboard.writeText(result.apiKey).catch(() => {});
                    this.messageService.add({ severity: 'info', summary: 'Key Copied', detail: 'API key copied to clipboard — store it safely, it won\'t be shown again', life: 8000 });
                }
                this.showDialog = false;
                this.saving = false;
                this.loadClients();
            },
            error: (err) => {
                this.saving = false;
                if (err.status === 404) {
                    this.messageService.add({ severity: 'warn', summary: 'Not Available', detail: 'API key creation requires backend implementation (Phase 2.7)', life: 5000 });
                } else {
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to create API key', life: 4000 });
                }
            }
        });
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

    async copyClientId(clientId: string) {
        try {
            await navigator.clipboard.writeText(clientId);
            this.messageService.add({ severity: 'success', summary: 'Copied', detail: 'Client ID copied to clipboard', life: 2000 });
        } catch {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to copy', life: 2000 });
        }
    }

    truncate(id: string): string {
        if (!id) return '';
        return id.length > 20 ? id.substring(0, 12) + '...' + id.substring(id.length - 6) : id;
    }
}
