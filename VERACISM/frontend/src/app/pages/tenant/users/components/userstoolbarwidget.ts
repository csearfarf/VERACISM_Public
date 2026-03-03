import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { ToolbarModule } from 'primeng/toolbar';

@Component({
    selector: 'app-users-toolbar-widget',
    standalone: true,
    imports: [CommonModule, ButtonModule, ToolbarModule],
    template: `
        <p-toolbar styleClass="mb-6">
            <ng-template #start>
                <p-button label="Invite User" icon="pi pi-plus" severity="secondary" (onClick)="inviteUser.emit()" />
            </ng-template>
        </p-toolbar>
    `
})
export class UsersToolbarWidget {
    @Output() inviteUser = new EventEmitter<void>();
}
