import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';

@Component({
    selector: 'app-admin-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        <ng-container *ngFor="let item of model; let i = index">
            <li app-menuitem *ngIf="!item.separator" [item]="item" [index]="i" [root]="true"></li>
            <li *ngIf="item.separator" class="menu-separator"></li>
        </ng-container>
    </ul> `
})
export class AppAdminMenu implements OnInit {
    model: MenuItem[] = [];

    ngOnInit() {
        this.model = [
            {
                label: 'Admin',
                items: [
                    {
                        label: 'Dashboard',
                        icon: 'pi pi-fw pi-home',
                        routerLink: ['/admin']
                    },
                    {
                        label: 'Reports',
                        icon: 'pi pi-fw pi-file-check',
                        routerLink: ['/admin/reports']
                    },
                    {
                        label: 'Tenants',
                        icon: 'pi pi-fw pi-users',
                        routerLink: ['/admin/tenants']
                    },
                    {
                        label: 'Settings',
                        icon: 'pi pi-fw pi-cog',
                        items: [
                            {
                                label: 'Overview',
                                icon: 'pi pi-fw pi-th-large',
                                routerLink: ['/admin/settings']
                            },
                            {
                                label: 'YARA Rules',
                                icon: 'pi pi-fw pi-shield',
                                routerLink: ['/admin/settings/yara']
                            },
                            {
                                label: 'ClamAV',
                                icon: 'pi pi-fw pi-virus-slash',
                                routerLink: ['/admin/settings/clamav']
                            },
                            {
                                label: 'API Keys',
                                icon: 'pi pi-fw pi-key',
                                routerLink: ['/admin/settings/apikeys']
                            },
                            {
                                label: 'Audit Logs',
                                icon: 'pi pi-fw pi-file-edit',
                                routerLink: ['/admin/settings/audit']
                            }
                        ]
                    }
                ]
            },
            {
                separator: true
            },
            {
                label: 'System',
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
