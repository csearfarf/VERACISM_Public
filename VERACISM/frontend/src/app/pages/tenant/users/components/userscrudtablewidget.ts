import { Component, Input, Output, EventEmitter, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { InputIconModule } from 'primeng/inputicon';
import { IconFieldModule } from 'primeng/iconfield';

@Component({
    selector: 'app-users-crud-table-widget',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TagModule, InputTextModule, InputIconModule, IconFieldModule],
    template: `
        <p-table
            #dt
            [value]="users"
            [rows]="10"
            [paginator]="true"
            [globalFilterFields]="['name', 'email', 'role', 'status']"
            [tableStyle]="{ 'min-width': '75rem' }"
            [rowHover]="true"
            dataKey="email"
            currentPageReportTemplate="Showing {first} to {last} of {totalRecords} users"
            [showCurrentPageReport]="true"
            [rowsPerPageOptions]="[10, 20, 30]"
        >
            <ng-template #caption>
                <div class="flex items-center justify-between">
                    <h5 class="m-0">Manage Users</h5>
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
                    <th style="min-width: 12rem"></th>
                </tr>
            </ng-template>
            <ng-template #body let-user>
                <tr>
                    <td style="min-width: 16rem">{{ user.name }}</td>
                    <td style="min-width: 16rem">{{ user.email }}</td>
                    <td>
                        <p-tag [value]="user.role" [severity]="user.role === 'Admin' ? 'info' : 'secondary'" />
                    </td>
                    <td>
                        <p-tag [value]="user.status" [severity]="user.status === 'Active' ? 'success' : 'danger'" />
                    </td>
                    <td>{{ user.lastLogin }}</td>
                    <td>
                        <p-button icon="pi pi-pencil" class="mr-2" [rounded]="true" [outlined]="true" (click)="editUser.emit(user)" />
                        <p-button icon="pi pi-trash" severity="danger" [rounded]="true" [outlined]="true" (click)="deleteUser.emit(user)" />
                    </td>
                </tr>
            </ng-template>
        </p-table>
    `
})
export class UsersCrudTableWidget {
    @Input() users: any[] = [];
    @Output() editUser = new EventEmitter<any>();
    @Output() deleteUser = new EventEmitter<any>();
    
    @ViewChild('dt') dt!: Table;

    onGlobalFilter(event: Event) {
        this.dt.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }
}
