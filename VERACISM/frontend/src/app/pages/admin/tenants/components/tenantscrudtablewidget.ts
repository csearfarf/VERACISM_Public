import { Component, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TooltipModule } from 'primeng/tooltip';
import { SelectModule } from 'primeng/select';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../../../services/config.service';

interface TenantUser {
    id: string;
    auth0UserId: string;
    email: string;
    displayName: string;
    role: string;
    roleCode: string;
    isActive: boolean;
    createdAt: string;
    lastLoginAt: string | null;
    tenantId: number;
    tenantName: string;
    profileImage: string | null;
}

@Component({
    selector: 'app-tenants-crud-table-widget',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TagModule, InputTextModule, ProgressSpinnerModule, TooltipModule, SelectModule, FormsModule],
    template: `
        <div *ngIf="loading" class="flex justify-center items-center p-8">
            <p-progressSpinner />
        </div>

        <div *ngIf="!loading" class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round mb-4">
            <div class="flex flex-wrap items-end gap-4">
                <div class="flex flex-col gap-2">
                    <label class="font-semibold text-sm">Organization</label>
                    <p-select
                        [options]="organizationOptions"
                        [(ngModel)]="selectedOrganization"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="All organizations"
                        [showClear]="true"
                        [style]="{ minWidth: '14rem' }">
                    </p-select>
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-semibold text-sm">Name</label>
                    <input
                        type="text"
                        pInputText
                        [(ngModel)]="filterName"
                        placeholder="Search by name or email..."
                        style="min-width: 14rem" />
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-semibold text-sm">Role</label>
                    <p-select
                        [options]="roleOptions"
                        [(ngModel)]="selectedRole"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="All roles"
                        [showClear]="true"
                        [style]="{ minWidth: '10rem' }">
                    </p-select>
                </div>
                <div class="flex flex-col gap-2">
                    <label class="font-semibold text-sm">Status</label>
                    <p-select
                        [options]="statusOptions"
                        [(ngModel)]="selectedStatus"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="All"
                        [showClear]="true"
                        [style]="{ minWidth: '10rem' }">
                    </p-select>
                </div>
                <div class="flex items-end">
                    <p-button label="Apply" icon="pi pi-search" (onClick)="applyFilters()" />
                </div>
                <div class="flex items-end ml-auto">
                    <p-button label="New Tenant User" icon="pi pi-plus" severity="secondary" (onClick)="addUser.emit()" />
                </div>
            </div>
        </div>

        <p-table
            *ngIf="!loading"
            [value]="filteredUsers"
            [rows]="10"
            [paginator]="true"
            [tableStyle]="{ 'min-width': '75rem' }"
            [rowHover]="true"
            dataKey="id"
            currentPageReportTemplate="Showing {first} to {last} of {totalRecords} tenant users"
            [showCurrentPageReport]="true"
            [rowsPerPageOptions]="[10, 20, 30]"
        >
            <ng-template #header>
                <tr>
                    <th pSortableColumn="tenantName" style="min-width:10rem; max-width:150px">
                        Organization
                        <p-sortIcon field="tenantName" />
                    </th>
                    <th pSortableColumn="displayName" style="min-width:10rem; max-width:180px">
                        Name
                        <p-sortIcon field="displayName" />
                    </th>
                    <th pSortableColumn="email" style="min-width:10rem; max-width:220px">
                        Email Address
                        <p-sortIcon field="email" />
                    </th>
                    <th pSortableColumn="roleCode" style="min-width:12rem">
                        Role
                        <p-sortIcon field="roleCode" />
                    </th>
                    <th pSortableColumn="isActive" style="min-width:10rem">
                        Status
                        <p-sortIcon field="isActive" />
                    </th>
                    <th style="min-width: 12rem">Actions</th>
                </tr>
            </ng-template>
            <ng-template #body let-user>
                <tr>
                    <td style="max-width:150px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap"
                        [pTooltip]="user.tenantName || 'N/A'" tooltipPosition="top">
                        {{ user.tenantName || 'N/A' }}
                    </td>
                    <td style="max-width:180px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap"
                        [pTooltip]="user.displayName" tooltipPosition="top">
                        {{ user.displayName }}
                    </td>
                    <td style="max-width:220px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap"
                        [pTooltip]="user.email" tooltipPosition="top">
                        {{ user.email }}
                    </td>
                    <td>
                        <p-tag [value]="user.roleCode || 'TENANT'" severity="info" />
                    </td>
                    <td>
                        <p-tag
                            [value]="user.isActive ? 'Active' : 'Inactive'"
                            [severity]="user.isActive ? 'success' : 'danger'" />
                    </td>
                    <td>
                        <p-button
                            icon="pi pi-pencil"
                            class="mr-2"
                            [rounded]="true"
                            [outlined]="true"
                            (click)="onEditUser(user.id)" />
                        <p-button
                            icon="pi pi-trash"
                            severity="danger"
                            [rounded]="true"
                            [outlined]="true"
                            (click)="onDeleteUser(user.id)" />
                    </td>
                </tr>
            </ng-template>
        </p-table>
    `
})
export class TenantsCrudTableWidget implements OnInit {
    private http = inject(HttpClient);
    private configService = inject(ConfigService);

    private get apiUrl(): string {
        return `${this.configService.apiUrl}/Users`;
    }

    @Output() editUser = new EventEmitter<string>();
    @Output() deleteUser = new EventEmitter<string>();
    @Output() addUser = new EventEmitter<void>();

    allUsers: TenantUser[] = [];
    filteredUsers: TenantUser[] = [];
    loading: boolean = true;
    filterName: string = '';

    organizationOptions: { label: string; value: string | null }[] = [];
    roleOptions: { label: string; value: string | null }[] = [];
    statusOptions = [
        { label: 'Active', value: true },
        { label: 'Inactive', value: false },
    ];
    selectedOrganization: string | null = null;
    selectedRole: string | null = null;
    selectedStatus: boolean | null = null;

    ngOnInit() {
        this.loadUsers();
    }

    loadUsers() {
        this.loading = true;
        this.http.get<TenantUser[]>(this.apiUrl + '?includeInactive=true').subscribe({
            next: (users) => {
                this.allUsers = users;
                this.loading = false;

                const tenantUsers = users.filter(user => user.role === '2');
                const uniqueOrgs = [...new Set(tenantUsers.map(u => u.tenantName).filter(Boolean))].sort();
                this.organizationOptions = uniqueOrgs.map(o => ({ label: o, value: o }));

                const uniqueRoles = [...new Set(tenantUsers.map(u => u.roleCode).filter(Boolean))].sort();
                this.roleOptions = uniqueRoles.map(r => ({ label: r, value: r }));

                this.applyFilters();

                console.log('Loaded tenant users:', this.filteredUsers);
            },
            error: (error) => {
                console.error('Error loading users:', error);
                this.loading = false;
            }
        });
    }

    applyFilters() {
        let result = this.allUsers.filter((user: any) => user.role === '2');

        if (this.selectedOrganization) {
            result = result.filter((u: any) => u.tenantName === this.selectedOrganization);
        }

        if (this.filterName?.trim()) {
            const term = this.filterName.trim().toLowerCase();
            result = result.filter((u: any) =>
                u.displayName?.toLowerCase().includes(term) ||
                u.email?.toLowerCase().includes(term)
            );
        }

        if (this.selectedRole) {
            result = result.filter((u: any) => u.roleCode === this.selectedRole);
        }

        if (this.selectedStatus !== null && this.selectedStatus !== undefined) {
            result = result.filter((u: any) => u.isActive === this.selectedStatus);
        }

        this.filteredUsers = result;
    }

    onEditUser(userId: string) {
        this.editUser.emit(userId);
    }

    onDeleteUser(userId: string) {
        this.deleteUser.emit(userId);
    }

    refreshTable() {
        this.loadUsers();
    }
}
