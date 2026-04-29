import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TooltipModule } from 'primeng/tooltip';
import { FileService } from '../../../../services/file.service';
import { TourFabComponent } from '../../../../components/tour-fab/tour-fab.component';
import { AdminApiKeysTourService } from '../../../../services/admin-apikeys-tour.service';
import { EMPTY } from 'rxjs';
import { expand, reduce } from 'rxjs/operators';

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
        ToastModule,
        ConfirmDialogModule,
        MessageModule,
        ProgressSpinnerModule,
        TooltipModule,
        SelectModule,
        TourFabComponent
    ],
    providers: [MessageService, ConfirmationService],
    template: `
        <p-toast />
        <p-confirmdialog [style]="{ width: '450px' }" />
        <app-tour-fab (clicked)="startTour()" />

        <div class="p-4">
            <div id="apikeys-header" class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">API Keys</h1>
                <p class="text-lg text-600 mb-0">Manage programmatic API access for your tenant</p>
            </div>

            <!-- Filter Bar -->
            <div id="apikeys-filters" class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round mb-4">
                <div class="flex flex-wrap items-end gap-4">
                    <div class="flex flex-col gap-2">
                        <label class="font-semibold text-sm">Tenant</label>
                        <p-select
                            [options]="tenants"
                            [(ngModel)]="filterTenantId"
                            optionLabel="name"
                            optionValue="tenantId"
                            placeholder="All tenants"
                            [showClear]="true"
                            [style]="{ minWidth: '14rem' }"
                            (onChange)="loadClients()">
                        </p-select>
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-semibold text-sm">Name</label>
                        <input
                            type="text"
                            pInputText
                            [(ngModel)]="filterName"
                            placeholder="Search by name..."
                            style="min-width: 14rem" />
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-semibold text-sm">Scopes</label>
                        <p-multiselect
                            [options]="availableScopes"
                            [(ngModel)]="filterScopes"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="All scopes"
                            [style]="{ minWidth: '14rem' }">
                        </p-multiselect>
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="font-semibold text-sm">Status</label>
                        <p-select
                            [options]="statuses"
                            [(ngModel)]="filterStatus"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="All"
                            [showClear]="true"
                            [style]="{ minWidth: '10rem' }">
                        </p-select>
                    </div>
                    <div class="flex items-end">
                        <p-button label="Apply" icon="pi pi-search" (onClick)="applyFilters()" [disabled]="loading" />
                    </div>
                    <div class="flex items-end ml-auto">
                        <p-button label="New API Key" icon="pi pi-plus" severity="secondary" (onClick)="openNew()" />
                    </div>
                </div>
            </div>

            <div *ngIf="loading" class="flex justify-center py-8">
                <p-progressSpinner strokeWidth="4" />
            </div>

            <p-table
                id="apikeys-table"
                *ngIf="!loading"
                [value]="filteredClients"
                [rows]="10"
                [paginator]="filteredClients.length > 10"
                [tableStyle]="{ 'min-width': '60rem' }"
                [rowHover]="true"
                dataKey="clientId"
            >
                <ng-template #header>
                    <tr>
                        <th pSortableColumn="name" style="min-width:16rem">Name <p-sortIcon field="name" /></th>
                        <th style="min-width:12rem">Tenant</th>
                        <th style="min-width:14rem">Key Prefix</th>
                        <th style="min-width:18rem">Scopes</th>
                        <th pSortableColumn="createdAt" style="min-width:10rem">Created <p-sortIcon field="createdAt" /></th>
                        <th pSortableColumn="isActive" style="min-width:8rem">Status <p-sortIcon field="isActive" /></th>
                        <th style="min-width:8rem"></th>
                    </tr>
                </ng-template>
                <ng-template #body let-client>
                    <tr>
                        <td>
                            <span class="block overflow-hidden text-ellipsis whitespace-nowrap max-w-xs" [pTooltip]="client.name" tooltipPosition="top">{{ client.name }}</span>
                        </td>
                        <td>{{ getTenantName(client.tenantId) }}</td>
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
                        <td colspan="7" class="text-center py-8 text-600">
                            @if (clients.length === 0) {
                                No API keys yet. Click "New API Key" to create one.
                            } @else {
                                No API keys match your current filters.
                            }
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
                        <label class="block font-bold mb-2">Tenant <span class="text-red-500">*</span></label>
                        <p-select
                            [options]="tenants"
                            [(ngModel)]="newTenantId"
                            optionLabel="name"
                            optionValue="tenantId"
                            placeholder="Select tenant"
                            [style]="{ width: '100%' }"
                            appendTo="body"
                            [class.ng-invalid]="submitted && !newTenantId"
                            [class.ng-dirty]="submitted && !newTenantId">
                        </p-select>
                        <small class="text-red-500" *ngIf="submitted && !newTenantId">Tenant is required.</small>
                    </div>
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
            [modal]="true"
            [closable]="false"
            [draggable]="false"
            [resizable]="false"
            [style]="{ width: '500px' }"
        >
            <ng-template #header>
                <div class="flex items-center gap-3">
                    <i class="pi pi-key text-primary-500 text-2xl"></i>
                    <div>
                        <p class="font-bold text-lg m-0">Your API Key</p>
                        <p class="text-sm text-600 m-0">Make sure to copy it — this key won't be shown again after closing.</p>
                    </div>
                </div>
            </ng-template>
            <ng-template #content>
                <div class="flex gap-2 mt-2">
                    <code class="flex-1 block p-3 rounded border border-surface-300 dark:border-surface-600 bg-surface-50 dark:bg-surface-800 text-sm font-mono break-all select-all">{{ generatedKey }}</code>
                    <span style="flex-shrink:0">
                        <p-button
                            [icon]="keyCopied ? 'pi pi-check' : 'pi pi-copy'"
                            [severity]="keyCopied ? 'success' : 'secondary'"
                            [outlined]="true"
                            pTooltip="Copy to clipboard"
                            (click)="copyKey()"
                        />
                    </span>
                </div>
            </ng-template>
            <ng-template #footer>
                <p-button label="Close" icon="pi pi-times" severity="secondary" (click)="closeKeyDialog()" />
            </ng-template>
        </p-dialog>
    `
})
export class ApiKeysSettings implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);
    private tourService = inject(AdminApiKeysTourService);

    startTour(): void { this.tourService.startTour(); }

    clients: any[] = [];
    filteredClients: any[] = [];
    statuses = [
        { label: 'Active', value: true },
        { label: 'Revoked', value: false },
    ];
    loading = false;
    showCreateDialog = false;
    showKeyDialog = false;
    submitted = false;
    saving = false;

    // Tenant data
    tenants: any[] = [];

    // Filter state
    filterTenantId: number | null = null;
    filterName: string = '';
    filterScopes: string[] = [];
    filterStatus: boolean | null = null;

    // Create dialog state
    newTenantId: number | null = null;
    newName = '';
    newScopes: string[] = [];
    availableScopes = AVAILABLE_SCOPES;

    generatedKey = '';
    keyCopied = false;
    private loadClientsRequestId = 0;

    ngOnInit() {
        this.fileService.getTenants().subscribe({
            next: (data: any[]) => { this.tenants = data; },
            error: () => { this.tenants = []; }
        });
        this.loadClients();
    }

    loadClients() {
        this.loading = true;
        const pageSize = 100;
        const requestId = ++this.loadClientsRequestId;

        this.fileService.getApiClients(this.filterTenantId, 1, pageSize).pipe(
            expand((response: any) => {
                const page: number = response?.page ?? 1;
                const total: number = response?.total ?? 0;
                const effectivePageSize: number = response?.pageSize ?? pageSize;
                return page * effectivePageSize < total
                    ? this.fileService.getApiClients(this.filterTenantId, page + 1, pageSize)
                    : EMPTY;
            }),
            reduce((acc: any[], response: any) => {
                const items = Array.isArray(response) ? response : (response?.data ?? []);
                acc.push(...items);
                return acc;
            }, [])
        ).subscribe({
            next: (allClients: any[]) => {
                if (requestId !== this.loadClientsRequestId) return;
                this.clients = allClients;
                this.applyFilters();
                this.loading = false;
            },
            error: () => {
                if (requestId !== this.loadClientsRequestId) return;
                this.clients = [];
                this.filteredClients = [];
                this.loading = false;
            }
        });
    }

    applyFilters() {
        let result = [...this.clients];

        if (this.filterName?.trim()) {
            const term = this.filterName.trim().toLowerCase();
            result = result.filter(c => c.name?.toLowerCase().includes(term));
        }

        if (this.filterScopes?.length) {
            result = result.filter(c =>
                c.scopes?.some((s: string) => this.filterScopes.includes(s))
            );
        }

        if (this.filterStatus !== null && this.filterStatus !== undefined) {
            result = result.filter(c => c.isActive === this.filterStatus);
        }

        this.filteredClients = result;
    }

    openNew() {
        this.newTenantId = null;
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
        if (!this.newTenantId || !this.newName.trim() || !this.newScopes.length) return;

        this.saving = true;
        this.fileService.createApiClient({ name: this.newName.trim(), scopes: this.newScopes }, this.newTenantId).subscribe({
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

    getTenantName(tenantId: number): string {
        return this.tenants.find(t => t.tenantId === tenantId)?.name ?? '\u2014';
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
