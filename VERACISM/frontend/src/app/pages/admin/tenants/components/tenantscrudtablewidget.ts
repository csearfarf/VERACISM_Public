import { Component, Input, Output, EventEmitter, ViewChild, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { InputIconModule } from 'primeng/inputicon';
import { IconFieldModule } from 'primeng/iconfield';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TooltipModule } from 'primeng/tooltip';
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
    imports: [CommonModule, TableModule, ButtonModule, TagModule, InputTextModule, InputIconModule, IconFieldModule, ProgressSpinnerModule, TooltipModule],
    template: `
        <div *ngIf="loading" class="flex justify-center items-center p-8">
            <p-progressSpinner />
        </div>

        <p-table
            *ngIf="!loading"
            #dt
            [value]="filteredUsers"
            [rows]="10"
            [paginator]="true"
            [globalFilterFields]="['tenantName', 'displayName', 'email', 'roleCode']"
            [tableStyle]="{ 'min-width': '75rem' }"
            [rowHover]="true"
            dataKey="id"
            currentPageReportTemplate="Showing {first} to {last} of {totalRecords} tenant users"
            [showCurrentPageReport]="true"
            [rowsPerPageOptions]="[10, 20, 30]"
        >
            <ng-template #caption>
                <div class="flex items-center justify-between">
                    <h5 class="m-0">Manage Tenant Users</h5>
                    <p-iconfield>
                        <p-inputicon styleClass="pi pi-search" />
                        <input pInputText type="text" (input)="onGlobalFilter($event)" placeholder="Search..." />
                    </p-iconfield>
                </div>
            </ng-template>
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

    @ViewChild('dt') dt!: Table;

    allUsers: TenantUser[] = [];
    filteredUsers: TenantUser[] = [];
    loading: boolean = true;

    ngOnInit() {
        this.loadUsers();
    }

    loadUsers() {
        this.loading = true;
        this.http.get<TenantUser[]>(this.apiUrl + '?includeInactive=true').subscribe({
            next: (users) => {
                // Filter only role 2 (tenant accounts)
                this.allUsers = users;
                this.filteredUsers = users.filter(user => user.role === '2');
                this.loading = false;
                console.log('✅ Loaded tenant users:', this.filteredUsers);
            },
            error: (error) => {
                console.error('❌ Error loading users:', error);
                this.loading = false;
            }
        });
    }

    onGlobalFilter(event: Event) {
        this.dt.filterGlobal((event.target as HTMLInputElement).value, 'contains');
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
