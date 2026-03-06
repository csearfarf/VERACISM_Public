import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { ToolbarModule } from 'primeng/toolbar';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { FileService } from '../../../services/file.service';
import { forkJoin } from 'rxjs';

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
        ToastModule,
        ConfirmDialogModule,
        TableModule,
        ButtonModule,
        ToolbarModule,
        DialogModule,
        InputTextModule,
        MultiSelectModule,
        TagModule
    ],
    template: `
        <div class="p-4">
            <div class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">User Management</h1>
                <p class="text-lg text-600 mb-0">Manage users in your tenant account</p>
            </div>

            <p-toolbar styleClass="mb-4">
                <ng-template pTemplate="start">
                    <p-button
                        label="Create User"
                        icon="pi pi-plus"
                        severity="success"
                        (onClick)="openCreateDialog()"
                    />
                </ng-template>
            </p-toolbar>

            <p-table
                [value]="users"
                [loading]="loading"
                [paginator]="true"
                [rows]="10"
                [rowsPerPageOptions]="[10, 25, 50]"
                styleClass="p-datatable-gridlines"
                [tableStyle]="{ 'min-width': '60rem' }"
            >
                <ng-template pTemplate="header">
                    <tr>
                        <th>Email</th>
                        <th>Name</th>
                        <th>Scopes</th>
                        <th style="width: 10rem">Actions</th>
                    </tr>
                </ng-template>
                <ng-template pTemplate="body" let-user>
                    <tr>
                        <td>{{ user.email }}</td>
                        <td>{{ user.displayName || '—' }}</td>
                        <td>
                            <span *ngFor="let scope of user.scopes" class="mr-1">
                                <p-tag [value]="scope" severity="info" />
                            </span>
                            <span *ngIf="!user.scopes || user.scopes.length === 0" class="text-500">—</span>
                        </td>
                        <td>
                            <p-button
                                icon="pi pi-pencil"
                                [rounded]="true"
                                [outlined]="true"
                                severity="info"
                                (onClick)="openEditDialog(user)"
                                styleClass="mr-2"
                            />
                            <p-button
                                icon="pi pi-trash"
                                [rounded]="true"
                                [outlined]="true"
                                severity="danger"
                                (onClick)="confirmDelete(user)"
                            />
                        </td>
                    </tr>
                </ng-template>
                <ng-template pTemplate="emptymessage">
                    <tr>
                        <td colspan="4" class="text-center py-4 text-500">No users found.</td>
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
            <div class="flex flex-col gap-4 pt-2">
                <div class="flex flex-col gap-1">
                    <label class="font-semibold">Email <span class="text-red-500">*</span></label>
                    <input pInputText type="email" [(ngModel)]="newUser.email" placeholder="user@example.com" />
                    <small *ngIf="createSubmitted && !newUser.email" class="text-red-500">Email is required.</small>
                </div>
                <div class="flex flex-col gap-1">
                    <label class="font-semibold">Name <span class="text-red-500">*</span></label>
                    <input pInputText type="text" [(ngModel)]="newUser.displayName" placeholder="Full name" />
                    <small *ngIf="createSubmitted && !newUser.displayName" class="text-red-500">Name is required.</small>
                </div>
                <div class="flex flex-col gap-1">
                    <label class="font-semibold">Scopes <span class="text-red-500">*</span></label>
                    <p-multiselect
                        [options]="availableScopes"
                        [(ngModel)]="newUser.scopes"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Select scopes"
                        display="chip"
                        styleClass="w-full"
                        appendTo="body"
                    />
                    <small *ngIf="createSubmitted && newUser.scopes.length === 0" class="text-red-500">At least one scope is required.</small>
                </div>
            </div>
            <ng-template pTemplate="footer">
                <p-button label="Cancel" severity="secondary" [outlined]="true" (onClick)="createDialogVisible = false" [disabled]="saving" />
                <p-button label="Create" icon="pi pi-check" (onClick)="createUser()" [loading]="saving" />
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
            <div class="flex flex-col gap-4 pt-2">
                <div class="flex flex-col gap-1">
                    <label class="font-semibold">Email <span class="text-red-500">*</span></label>
                    <input pInputText type="email" [(ngModel)]="editUser.email" placeholder="user@example.com" />
                    <small *ngIf="editSubmitted && !editUser.email" class="text-red-500">Email is required.</small>
                </div>
                <div class="flex flex-col gap-1">
                    <label class="font-semibold">Name <span class="text-red-500">*</span></label>
                    <input pInputText type="text" [(ngModel)]="editUser.displayName" placeholder="Full name" />
                    <small *ngIf="editSubmitted && !editUser.displayName" class="text-red-500">Name is required.</small>
                </div>
                <div class="flex flex-col gap-1">
                    <label class="font-semibold">Scopes <span class="text-red-500">*</span></label>
                    <p-multiselect
                        [options]="availableScopes"
                        [(ngModel)]="editUser.scopes"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Select scopes"
                        display="chip"
                        styleClass="w-full"
                        appendTo="body"
                    />
                    <small *ngIf="editSubmitted && editUser.scopes.length === 0" class="text-red-500">At least one scope is required.</small>
                </div>
            </div>
            <ng-template pTemplate="footer">
                <p-button label="Cancel" severity="secondary" [outlined]="true" (onClick)="editDialogVisible = false" [disabled]="saving" />
                <p-button label="Save" icon="pi pi-check" (onClick)="saveEdit()" [loading]="saving" />
            </ng-template>
        </p-dialog>

        <p-confirmdialog [style]="{ width: '450px' }" />
        <p-toast />
    `,
    providers: [MessageService, ConfirmationService]
})
export class TenantUsers implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);

    users: any[] = [];
    loading = false;
    saving = false;

    availableScopes = AVAILABLE_SCOPES;

    createDialogVisible = false;
    createSubmitted = false;
    newUser = { email: '', displayName: '', scopes: [] as string[] };

    editDialogVisible = false;
    editSubmitted = false;
    editUser = { id: '', email: '', displayName: '', scopes: [] as string[] };

    ngOnInit() {
        this.loadUsers();
    }

    loadUsers() {
        this.loading = true;
        forkJoin({
            users: this.fileService.getTenantUsers(true),
            clients: this.fileService.getApiClients()
        }).subscribe({
            next: ({ users, clients }) => {
                this.users = users.map((u: any) => {
                    const client = clients.find((c: any) => c.name === u.displayName);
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
            next: () => {
                this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User created and invitation sent.', life: 4000 });
                this.createDialogVisible = false;
                this.saving = false;
                this.loadUsers();
            },
            error: (err: any) => {
                const msg = err?.error?.error || 'Failed to create user.';
                this.messageService.add({ severity: 'error', summary: 'Error', detail: msg, life: 5000 });
                this.saving = false;
            }
        });
    }

    openEditDialog(user: any) {
        this.editUser = {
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
        if (!this.editUser.email || !this.editUser.displayName || this.editUser.scopes.length === 0) return;

        this.saving = true;
        this.fileService.updateTenantUser(this.editUser.id, {
            email: this.editUser.email,
            displayName: this.editUser.displayName,
            scopes: this.editUser.scopes
        }).subscribe({
            next: () => {
                this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User updated.', life: 3000 });
                this.editDialogVisible = false;
                this.saving = false;
                this.loadUsers();
            },
            error: (err: any) => {
                const msg = err?.error?.error || 'Failed to update user.';
                this.messageService.add({ severity: 'error', summary: 'Error', detail: msg, life: 5000 });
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
                const msg = err?.error?.error || 'Failed to delete user.';
                this.messageService.add({ severity: 'error', summary: 'Error', detail: msg, life: 5000 });
            }
        });
    }
}
