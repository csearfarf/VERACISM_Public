import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Table, TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToolbarModule } from 'primeng/toolbar';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { InputIconModule } from 'primeng/inputicon';
import { IconFieldModule } from 'primeng/iconfield';
import { MessageModule } from 'primeng/message';
import { TooltipModule } from 'primeng/tooltip';
import { FileService } from '../../../services/file.service';
import { TourFabComponent } from '../../../components/tour-fab/tour-fab.component';
import { TenantUsersTourService } from '../../../services/tenant-users-tour.service';
import { forkJoin, EMPTY } from 'rxjs';
import { expand, reduce } from 'rxjs/operators';

const AVAILABLE_SCOPES = [
    { label: 'read:reports', value: 'read:reports' },
    { label: 'write:reports', value: 'write:reports' },
    { label: 'read:students', value: 'read:students' },
    { label: 'write:students', value: 'write:students' }
];

@Component({
    selector: 'app-tenant-users',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ToastModule,
        ConfirmDialogModule,
        ToolbarModule,
        ButtonModule,
        DialogModule,
        InputTextModule,
        MultiSelectModule,
        TagModule,
        InputIconModule,
        IconFieldModule,
        MessageModule,
        TooltipModule,
        TourFabComponent
    ],
    template: `
        <p-toast />
        <p-confirmdialog [style]="{ width: '450px' }" />
        <app-tour-fab (clicked)="startTour()" />

        <div class="p-4">
            <div id="users-header" class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">User Management</h1>
                <p class="text-lg text-600 mb-0">Manage API integrator users in your tenant</p>
            </div>

            <p-toolbar id="users-toolbar" styleClass="mb-6">
                <ng-template #start>
                    <p-button label="Create User" icon="pi pi-plus" severity="secondary" (onClick)="openCreateDialog()" />
                </ng-template>
            </p-toolbar>

            <p-table
                id="users-table"
                #dt
                [value]="users"
                [loading]="loading"
                [rows]="10"
                [paginator]="true"
                [globalFilterFields]="['email', 'displayName']"
                [tableStyle]="{ 'min-width': '60rem' }"
                [rowHover]="true"
                dataKey="id"
                currentPageReportTemplate="Showing {first} to {last} of {totalRecords} users"
                [showCurrentPageReport]="true"
                [rowsPerPageOptions]="[10, 25, 50]"
            >
                <ng-template #caption>
                    <div class="flex items-center justify-between">
                        <h5 class="m-0">Users</h5>
                        <p-iconfield>
                            <p-inputicon styleClass="pi pi-search" />
                            <input pInputText type="text" (input)="onGlobalFilter($event)" placeholder="Search..." />
                        </p-iconfield>
                    </div>
                </ng-template>

                <ng-template #header>
                    <tr>
                        <th pSortableColumn="email" style="min-width:16rem">
                            Email
                            <p-sortIcon field="email" />
                        </th>
                        <th pSortableColumn="displayName" style="min-width:14rem">
                            Name
                            <p-sortIcon field="displayName" />
                        </th>
                        <th style="min-width:20rem">Scopes</th>
                        <th style="min-width:10rem">Actions</th>
                    </tr>
                </ng-template>

                <ng-template #body let-user>
                    <tr>
                        <td>{{ user.email }}</td>
                        <td>{{ user.displayName || '—' }}</td>
                        <td>
                            <div class="flex flex-wrap gap-1">
                                <p-tag *ngFor="let scope of user.scopes" [value]="scope" severity="secondary" />
                                <span *ngIf="!user.scopes || user.scopes.length === 0" class="text-surface-400">—</span>
                            </div>
                        </td>
                        <td>
                            <p-button icon="pi pi-pencil" class="mr-2" [rounded]="true" [outlined]="true" (click)="openEditDialog(user)" />
                            <p-button icon="pi pi-trash" severity="danger" [rounded]="true" [outlined]="true" (click)="confirmDelete(user)" />
                        </td>
                    </tr>
                </ng-template>

                <ng-template #emptymessage>
                    <tr>
                        <td colspan="4" class="text-center py-8 text-600">
                            No users found. Click "Create User" to add one.
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <!-- Create Dialog -->
        <p-dialog
            header="Create User"
            [(visible)]="createDialogVisible"
            [modal]="true"
            [style]="{ width: '480px' }"
            [closable]="!saving"
        >
            <ng-template #content>
                <div class="flex flex-col gap-6">
                    <div>
                        <label for="new-email" class="block font-bold mb-3">Email <span class="text-red-500">*</span></label>
                        <input pInputText type="email" id="new-email" [(ngModel)]="newUser.email" placeholder="user@example.com" fluid />
                        <small *ngIf="createSubmitted && !newUser.email" class="text-red-500">Email is required.</small>
                    </div>
                    <div>
                        <label for="new-name" class="block font-bold mb-3">Name <span class="text-red-500">*</span></label>
                        <input pInputText type="text" id="new-name" [(ngModel)]="newUser.displayName" placeholder="Full name" fluid />
                        <small *ngIf="createSubmitted && !newUser.displayName" class="text-red-500">Name is required.</small>
                    </div>
                    <div>
                        <label for="new-scopes" class="block font-bold mb-3">Scopes <span class="text-red-500">*</span></label>
                        <p-multiselect
                            id="new-scopes"
                            [options]="availableScopes"
                            [(ngModel)]="newUser.scopes"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="Select permissions"
                            display="chip"
                            styleClass="w-full"
                            appendTo="body"
                        />
                        <small *ngIf="createSubmitted && newUser.scopes.length === 0" class="text-red-500">At least one scope is required.</small>
                    </div>
                </div>
            </ng-template>
            <ng-template #footer>
                <p-button label="Cancel" icon="pi pi-times" text (click)="createDialogVisible = false" [disabled]="saving" />
                <p-button label="Create" icon="pi pi-check" [loading]="saving" (click)="createUser()" />
            </ng-template>
        </p-dialog>

        <!-- Edit Dialog -->
        <p-dialog
            header="Edit User"
            [(visible)]="editDialogVisible"
            [modal]="true"
            [style]="{ width: '480px' }"
            [closable]="!saving"
        >
            <ng-template #content>
                <div class="flex flex-col gap-6">
                    <div>
                        <label for="edit-email" class="block font-bold mb-3">Email <span class="text-red-500">*</span></label>
                        <input pInputText type="email" id="edit-email" [(ngModel)]="editUserModel.email" placeholder="user@example.com" fluid />
                        <small *ngIf="editSubmitted && !editUserModel.email" class="text-red-500">Email is required.</small>
                    </div>
                    <div>
                        <label for="edit-name" class="block font-bold mb-3">Name <span class="text-red-500">*</span></label>
                        <input pInputText type="text" id="edit-name" [(ngModel)]="editUserModel.displayName" placeholder="Full name" fluid />
                        <small *ngIf="editSubmitted && !editUserModel.displayName" class="text-red-500">Name is required.</small>
                    </div>
                    <div>
                        <label for="edit-scopes" class="block font-bold mb-3">Scopes <span class="text-red-500">*</span></label>
                        <p-multiselect
                            id="edit-scopes"
                            [options]="availableScopes"
                            [(ngModel)]="editUserModel.scopes"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="Select permissions"
                            display="chip"
                            styleClass="w-full"
                            appendTo="body"
                        />
                        <small *ngIf="editSubmitted && editUserModel.scopes.length === 0" class="text-red-500">At least one scope is required.</small>
                    </div>
                </div>
            </ng-template>
            <ng-template #footer>
                <p-button label="Cancel" icon="pi pi-times" text (click)="editDialogVisible = false" [disabled]="saving" />
                <p-button label="Save" icon="pi pi-check" [loading]="saving" (click)="saveEdit()" />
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
    `,
    providers: [MessageService, ConfirmationService]
})
export class TenantUsers implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);
    private tourService = inject(TenantUsersTourService);

    startTour(): void { this.tourService.startTour(); }

    @ViewChild('dt') dt!: Table;

    users: any[] = [];
    loading = false;
    saving = false;

    availableScopes = AVAILABLE_SCOPES;

    createDialogVisible = false;
    createSubmitted = false;
    newUser = { email: '', displayName: '', scopes: [] as string[] };

    showKeyDialog = false;
    generatedKey = '';
    keyCopied = false;

    editDialogVisible = false;
    editSubmitted = false;
    editUserModel = { id: '', email: '', displayName: '', scopes: [] as string[] };

    ngOnInit() {
        this.loadUsers();
    }

    onGlobalFilter(event: Event) {
        this.dt.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    loadUsers() {
        this.loading = true;
        const pageSize = 100;

        const allClients$ = this.fileService.getApiClients(undefined, 1, pageSize).pipe(
            expand((response: any) => {
                const page: number = response?.page ?? 1;
                const total: number = response?.total ?? 0;
                const effectivePageSize: number = response?.pageSize ?? pageSize;
                return page * effectivePageSize < total
                    ? this.fileService.getApiClients(undefined, page + 1, pageSize)
                    : EMPTY;
            }),
            reduce((acc: any[], response: any) => {
                const items = Array.isArray(response) ? response : (response?.data ?? []);
                acc.push(...items);
                return acc;
            }, [])
        );

        forkJoin({
            users: this.fileService.getTenantUsers(true),
            clients: allClients$
        }).subscribe({
            next: ({ users, clients }: any) => {
                const clientsByName = new Map<string, any>(
                    (clients as any[]).map((c: any) => [c.name, c])
                );
                this.users = users.map((u: any) => {
                    const client = clientsByName.get(u.displayName);
                    const scopes: string[] = client?.scopeJson
                        ? (typeof client.scopeJson === 'string' ? JSON.parse(client.scopeJson) : client.scopeJson)
                        : [];
                    return { ...u, scopes };
                });
                this.loading = false;
            },
            error: () => {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load users.' });
                this.loading = false;
            }
        });
    }

    openCreateDialog() {
        this.newUser = { email: '', displayName: '', scopes: [] };
        this.createSubmitted = false;
        this.createDialogVisible = true;
    }

    createUser() {
        this.createSubmitted = true;
        if (!this.newUser.email || !this.newUser.displayName || this.newUser.scopes.length === 0) return;

        this.saving = true;
        this.fileService.inviteTenantUser({
            email: this.newUser.email,
            displayName: this.newUser.displayName,
            scopes: this.newUser.scopes
        }).subscribe({
            next: (result: any) => {
                this.createDialogVisible = false;
                this.saving = false;

                if (result?.apiKey) {
                    this.generatedKey = result.apiKey;
                    this.keyCopied = false;
                    this.showKeyDialog = true;
                } else {
                    this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User created and invitation sent.', life: 4000 });
                }

                this.loadUsers();
            },
            error: (err: any) => {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.error || 'Failed to create user.', life: 5000 });
                this.saving = false;
            }
        });
    }

    openEditDialog(user: any) {
        this.editUserModel = {
            id: user.id,
            email: user.email,
            displayName: user.displayName || '',
            scopes: [...(user.scopes || [])]
        };
        this.editSubmitted = false;
        this.editDialogVisible = true;
    }

    saveEdit() {
        this.editSubmitted = true;
        if (!this.editUserModel.email || !this.editUserModel.displayName || this.editUserModel.scopes.length === 0) return;

        this.saving = true;
        this.fileService.updateTenantUser(this.editUserModel.id, {
            email: this.editUserModel.email,
            displayName: this.editUserModel.displayName,
            scopes: this.editUserModel.scopes
        }).subscribe({
            next: () => {
                this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User updated.', life: 3000 });
                this.editDialogVisible = false;
                this.saving = false;
                this.loadUsers();
            },
            error: (err: any) => {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.error || 'Failed to update user.', life: 5000 });
                this.saving = false;
            }
        });
    }

    confirmDelete(user: any) {
        this.confirmationService.confirm({
            message: `Delete user <strong>${user.email}</strong>? This will also remove their API client access.`,
            header: 'Delete User',
            icon: 'pi pi-exclamation-triangle',
            acceptButtonStyleClass: 'p-button-danger',
            accept: () => this.deleteUser(user)
        });
    }

    private deleteUser(user: any) {
        this.fileService.deleteTenantUser(user.id).subscribe({
            next: () => {
                this.messageService.add({ severity: 'success', summary: 'Deleted', detail: 'User deleted.', life: 3000 });
                this.loadUsers();
            },
            error: (err: any) => {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.error || 'Failed to delete user.', life: 5000 });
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
}
