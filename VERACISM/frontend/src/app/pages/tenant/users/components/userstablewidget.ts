import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

@Component({
    selector: 'app-users-table-widget',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TagModule, TooltipModule],
    template: `
        <div class="col-span-12">
            <p-table 
                [value]="users" 
                [paginator]="true" 
                [rows]="10"
                responsiveLayout="scroll">
                <ng-template pTemplate="header">
                    <tr>
                        <th pSortableColumn="name">Name <p-sortIcon field="name" /></th>
                        <th pSortableColumn="email">Email <p-sortIcon field="email" /></th>
                        <th pSortableColumn="role">Role <p-sortIcon field="role" /></th>
                        <th pSortableColumn="status">Status <p-sortIcon field="status" /></th>
                        <th pSortableColumn="lastLogin">Last Login <p-sortIcon field="lastLogin" /></th>
                        <th>Actions</th>
                    </tr>
                </ng-template>
                <ng-template pTemplate="body" let-user>
                    <tr>
                        <td class="font-medium text-900 dark:text-surface-0">{{ user.name }}</td>
                        <td class="text-900 dark:text-surface-0">{{ user.email }}</td>
                        <td>
                            <p-tag 
                                [value]="user.role" 
                                [severity]="user.role === 'Admin' ? 'info' : 'secondary'">
                            </p-tag>
                        </td>
                        <td>
                            <p-tag 
                                [value]="user.status" 
                                [severity]="user.status === 'Active' ? 'success' : 'danger'">
                            </p-tag>
                        </td>
                        <td class="text-900 dark:text-surface-0">{{ user.lastLogin }}</td>
                        <td>
                            <button pButton icon="pi pi-user-edit" class="p-button-text mr-2" pTooltip="Change Role"></button>
                            <button pButton icon="pi pi-ban" class="p-button-text p-button-danger" pTooltip="Disable"></button>
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>
    `
})
export class UsersTableWidget {
    @Input() users: any[] = [];
}
