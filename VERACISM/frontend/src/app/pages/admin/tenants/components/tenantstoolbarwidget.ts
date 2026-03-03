import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { ToolbarModule } from 'primeng/toolbar';

@Component({
    selector: 'app-tenants-toolbar-widget',
    standalone: true,
    imports: [CommonModule, ButtonModule, ToolbarModule],
    template: `
        <p-toolbar styleClass="mb-6">
            <ng-template #start>
                <p-button label="New Tenant" icon="pi pi-plus" severity="secondary" (onClick)="addTenant.emit()" />
            </ng-template>
        </p-toolbar>
    `
})
export class TenantsToolbarWidget {
    @Output() addTenant = new EventEmitter<void>();
}
