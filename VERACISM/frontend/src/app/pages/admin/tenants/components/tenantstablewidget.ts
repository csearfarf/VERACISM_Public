import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

@Component({
    selector: 'app-tenants-table-widget',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TagModule, TooltipModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <p-table 
                    [value]="tenants" 
                    [paginator]="true" 
                    [rows]="10"
                    [rowsPerPageOptions]="[10, 25, 50]"
                    [globalFilterFields]="['name', 'adminEmail', 'status']"
                    responsiveLayout="scroll">
                    <ng-template pTemplate="header">
                        <tr>
                            <th pSortableColumn="name">Tenant <p-sortIcon field="name" /></th>
                            <th pSortableColumn="users">Users <p-sortIcon field="users" /></th>
                            <th pSortableColumn="files">Files <p-sortIcon field="files" /></th>
                            <th pSortableColumn="lastActivity">Last Activity <p-sortIcon field="lastActivity" /></th>
                            <th pSortableColumn="status">Status <p-sortIcon field="status" /></th>
                            <th>Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template pTemplate="body" let-tenant>
                        <tr>
                            <td>
                                <div class="font-medium">{{ tenant.name }}</div>
                                <div class="text-sm text-600">{{ tenant.adminEmail }}</div>
                            </td>
                            <td>{{ tenant.users }}</td>
                            <td>{{ tenant.files }}</td>
                            <td>{{ tenant.lastActivity }}</td>
                            <td>
                                <p-tag 
                                    [value]="tenant.status" 
                                    [severity]="tenant.status === 'Active' ? 'success' : tenant.status === 'Suspended' ? 'danger' : 'warning'">
                                </p-tag>
                            </td>
                            <td>
                                <button pButton icon="pi pi-eye" class="p-button-text mr-2" pTooltip="View"></button>
                                <button pButton icon="pi pi-users" class="p-button-text mr-2" pTooltip="Manage Users"></button>
                                <button pButton icon="pi pi-ban" class="p-button-text p-button-danger" pTooltip="Suspend"></button>
                            </td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>
        </div>
    `
})
export class TenantsTableWidget {
    @Input() tenants: any[] = [];
}
