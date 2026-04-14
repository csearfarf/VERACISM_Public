import { Component, ElementRef, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppMenu } from './app.menu';
import { AppAdminMenu } from './app.adminmenu';
import { AppTenantMenu } from './app.tenantmenu';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { Observable, map } from 'rxjs';
import { TagModule } from 'primeng/tag';

interface SidebarUser {
    name: string;
    email: string;
    initials: string;
    roleLabel: string;
    roleSeverity: 'danger' | 'info' | 'secondary';
}

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, AppMenu, AppAdminMenu, AppTenantMenu, TagModule],
    template: ` <div id="layout-sidebar" class="layout-sidebar" style="display:flex; flex-direction:column;">
        <div style="overflow-y: auto;">
            <app-admin-menu *ngIf="menuType === 'admin'"></app-admin-menu>
            <app-tenant-menu *ngIf="menuType === 'tenant'"></app-tenant-menu>
            <app-menu *ngIf="menuType !== 'admin' && menuType !== 'tenant'"></app-menu>
        </div>
        <div style="flex: 1;"></div>
        <div *ngIf="sidebarUser$ | async as user"
             style="flex-shrink: 0; margin: 0 0 0.5rem 0; padding: 1rem; border-radius: 12px; border: 1px solid var(--p-surface-200); background: #f1f5f9; box-shadow: 0 2px 8px rgba(0,0,0,0.10);">
            <div class="flex align-items-center" style="gap: 0.875rem;">
                <div class="flex align-items-center justify-content-center flex-shrink-0"
                     style="width: 3rem; height: 3rem; border-radius: 50%; background-color: #b0b7c3; overflow: hidden;">
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: 100%;">
                        <circle cx="50" cy="38" r="22" fill="#d1d5db"/>
                        <ellipse cx="50" cy="95" rx="38" ry="30" fill="#d1d5db"/>
                    </svg>
                </div>
                <div style="min-width: 0; flex: 1;">
                    <div style="font-size: 0.9rem; font-weight: 600; color: var(--p-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{ user.name }}</div>
                    <div style="font-size: 0.75rem; color: var(--p-text-muted-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">{{ user.email }}</div>
                    <p-tag [value]="user.roleLabel" [severity]="user.roleSeverity" class="mt-1"></p-tag>
                </div>
            </div>
        </div>
    </div>`
})
export class AppSidebar {
    @Input() menuType: string = '';

    private authService = inject(Auth0AuthService);

    sidebarUser$: Observable<SidebarUser | null>;

    constructor(public el: ElementRef) {
        this.sidebarUser$ = this.authService.user$.pipe(
            map(user => {
                if (!user) return null;

                const name = user.name || user.email || 'User';
                const email = user.email || '';

                // Compute initials from name
                const parts = name.trim().split(/\s+/);
                const initials = parts.length >= 2
                    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
                    : name.substring(0, 2).toUpperCase();

                // Determine role from claims
                const roles: string[] = (user as any)['https://veracism.com/roles'] || [];
                const singleRole: string = (user as any)['https://veracism.com/role'] || '';

                const allRoles = [...roles, singleRole].map(r => r.toLowerCase().replace(/\s+/g, '_'));
                const isAdmin = allRoles.some(r => r === 'admin' || r === 'admins' || r === 'superadmin');

                let roleLabel: string;
                let roleSeverity: 'danger' | 'info' | 'secondary';

                if (isAdmin) {
                    roleLabel = 'Admin';
                    roleSeverity = 'danger';
                } else {
                    roleLabel = 'Tenant';
                    roleSeverity = 'info';
                }

                return { name, email, initials, roleLabel, roleSeverity };
            })
        );
    }
}
