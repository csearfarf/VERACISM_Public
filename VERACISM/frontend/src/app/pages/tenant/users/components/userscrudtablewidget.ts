import { Component, Input, Output, EventEmitter, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { InputIconModule } from 'primeng/inputicon';
import { IconFieldModule } from 'primeng/iconfield';
import { TooltipModule } from 'primeng/tooltip';

@Component({
    selector: 'app-users-crud-table-widget',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TagModule, InputTextModule, InputIconModule, IconFieldModule, TooltipModule],
    template: `
        <p-table
            #dt
            [value]="users"
            [rows]="10"
            [paginator]="true"
            [globalFilterFields]="['name', 'email', 'role', 'status']"
            [tableStyle]="{ 'min-width': '75rem' }"
            [rowHover]="true"
            dataKey="id"
            currentPageReportTemplate="Showing {first} to {last} of {totalRecords} users"
            [showCurrentPageReport]="true"
            [rowsPerPageOptions]="[10, 20, 30]"
        >
            <ng-template #caption>
                <div class="flex items-center justify-between">
                    <h5 class="m-0">Tenant Users</h5>
                    <p-iconfield>
                        <p-inputicon styleClass="pi pi-search" />
                        <input pInputText type="text" (input)="onGlobalFilter($event)" placeholder="Search..." />
                    </p-iconfield>
                </div>
            </ng-template>
            <ng-template #header>
                <tr>
                    <th pSortableColumn="name" style="min-width:16rem">
                        Name
                        <p-sortIcon field="name" />
                    </th>
                    <th pSortableColumn="email" style="min-width:16rem">
                        Email
                        <p-sortIcon field="email" />
                    </th>
                    <th pSortableColumn="role" style="min-width:10rem">
                        Role
                        <p-sortIcon field="role" />
                    </th>
                    <th pSortableColumn="status" style="min-width:12rem">
                        Status
                        <p-sortIcon field="status" />
                    </th>
                    <th pSortableColumn="lastLogin" style="min-width:12rem">
                        Last Login
                        <p-sortIcon field="lastLogin" />
                    </th>
                    <th style="min-width: 8rem"></th>
                </tr>
            </ng-template>
            <ng-template #body let-user>
                <tr>
                    <td style="min-width: 16rem">
                        <div class="flex items-center gap-2">
                            <img
                                *ngIf="user.profileImage"
                                [src]="user.profileImage"
                                [alt]="user.name"
                                class="w-8 h-8 rounded-full"
                            />
                            <span
                                *ngIf="!user.profileImage"
                                class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                                style="background-color: var(--p-primary-100); color: var(--p-primary-700);"
                            >
                                {{ getInitials(user.name) }}
                            </span>
                            {{ user.name }}
                        </div>
                    </td>
                    <td style="min-width: 16rem">{{ user.email }}</td>
                    <td>
                        <p-tag [value]="user.role" [severity]="getRoleSeverity(user.role)" />
                    </td>
                    <td>
                        <p-tag [value]="user.status" [severity]="user.isActive ? 'success' : 'danger'" />
                    </td>
                    <td>{{ user.lastLogin }}</td>
                    <td>
                        <p-button
                            [icon]="user.isActive ? 'pi pi-ban' : 'pi pi-check-circle'"
                            [severity]="user.isActive ? 'warn' : 'success'"
                            [rounded]="true"
                            [outlined]="true"
                            [pTooltip]="user.isActive ? 'Deactivate' : 'Activate'"
                            (click)="toggleStatus.emit(user)"
                        />
                    </td>
                </tr>
            </ng-template>
            <ng-template #emptymessage>
                <tr>
                    <td colspan="6" class="text-center py-8 text-600">
                        No users found in your tenant.
                    </td>
                </tr>
            </ng-template>
        </p-table>
    `
})
export class UsersCrudTableWidget {
    @Input() users: any[] = [];
    @Output() toggleStatus = new EventEmitter<any>();

    @ViewChild('dt') dt!: Table;

    onGlobalFilter(event: Event) {
        this.dt.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    getInitials(name: string): string {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    }

    getRoleSeverity(role: string): 'info' | 'secondary' | 'warn' | 'success' {
        switch (role?.toUpperCase()) {
            case 'SUPER_ADMIN':
            case 'ADMIN':
                return 'info';
            case 'IT_OFFICE':
                return 'warn';
            case 'AUDITOR':
                return 'secondary';
            default:
                return 'secondary';
        }
    }
}
