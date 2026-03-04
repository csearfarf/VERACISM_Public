import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';

@Component({
    selector: 'app-tenant-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        <ng-container *ngFor="let item of model; let i = index">
            <li app-menuitem *ngIf="!item.separator" [item]="item" [index]="i" [root]="true"></li>
            <li *ngIf="item.separator" class="menu-separator"></li>
        </ng-container>
    </ul> `
})
export class AppTenantMenu implements OnInit {
    model: MenuItem[] = [];

    ngOnInit() {
        this.model = [
            {
                label: 'Tenant',
                items: [
                    { 
                        label: 'Dashboard', 
                        icon: 'pi pi-fw pi-home', 
                        routerLink: ['/tenant'] 
                    },
                    {
                        label: 'Files',
                        icon: 'pi pi-fw pi-file',
                        routerLink: ['/tenant/files']
                    },
                    {
                        label: 'Students',
                        icon: 'pi pi-fw pi-id-card',
                        routerLink: ['/tenant/students']
                    },
                    {
                        label: 'Users',
                        icon: 'pi pi-fw pi-users',
                        routerLink: ['/tenant/users']
                    }
                ]
            },
            {
                separator: true
            },
            {
                label: 'Resources',
                items: [
                    {
                        label: 'API Documentation',
                        icon: 'pi pi-fw pi-book',
                        routerLink: ['/docs']
                    },
                    {
                        label: 'Logout',
                        icon: 'pi pi-fw pi-sign-out',
                        routerLink: ['/auth/logout']
                    }
                ]
            }
        ];
    }
}
