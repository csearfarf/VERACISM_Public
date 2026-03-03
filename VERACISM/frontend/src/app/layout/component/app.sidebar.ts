import { Component, ElementRef, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppMenu } from './app.menu';
import { AppAdminMenu } from './app.adminmenu';
import { AppTenantMenu } from './app.tenantmenu';

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, AppMenu, AppAdminMenu, AppTenantMenu],
    template: ` <div class="layout-sidebar">
        <app-admin-menu *ngIf="menuType === 'admin'"></app-admin-menu>
        <app-tenant-menu *ngIf="menuType === 'tenant'"></app-tenant-menu>
        <app-menu *ngIf="menuType !== 'admin' && menuType !== 'tenant'"></app-menu>
    </div>`
})
export class AppSidebar {
    @Input() menuType: string = '';
    
    constructor(public el: ElementRef) {}
}
