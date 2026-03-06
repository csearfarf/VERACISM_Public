import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { take, switchMap } from 'rxjs/operators';
import { of } from 'rxjs';
import { AppMenuitem } from './app.menuitem';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { ApiIntegratorScopeService } from '../../services/api-integrator-scope.service';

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
    private authService = inject(Auth0AuthService);
    private scopeService = inject(ApiIntegratorScopeService);

    model: MenuItem[] = [];

    ngOnInit() {
        this.authService.getUserRole().pipe(
            take(1),
            switchMap(role => {
                if (role === 'api_integrator') {
                    return this.scopeService.scopes$.pipe(take(1),
                        switchMap(scopes => of({ role, scopes }))
                    );
                }
                return of({ role, scopes: [] as string[] });
            })
        ).subscribe(({ role, scopes }) => {
            this.model = this.buildMenu(role, scopes);
        });
    }

    private buildMenu(role: string | null, scopes: string[]): MenuItem[] {
        const isApiIntegrator = role === 'api_integrator';
        const hasReportScope = !isApiIntegrator || scopes.some(s => s === 'read:reports' || s === 'write:reports');
        const hasStudentScope = !isApiIntegrator || scopes.some(s => s === 'read:students' || s === 'write:students');

        const tenantItems: MenuItem[] = [
            {
                label: 'Dashboard',
                icon: 'pi pi-fw pi-home',
                routerLink: ['/tenant']
            }
        ];

        if (hasReportScope) {
            tenantItems.push({
                label: 'Files',
                icon: 'pi pi-fw pi-file',
                routerLink: ['/tenant/files']
            });
        }

        if (hasStudentScope) {
            tenantItems.push({
                label: 'Students',
                icon: 'pi pi-fw pi-id-card',
                routerLink: ['/tenant/students']
            });
        }

        // Users: Tenant role only — API Integrators cannot manage users
        if (!isApiIntegrator) {
            tenantItems.push({
                label: 'Users',
                icon: 'pi pi-fw pi-users',
                routerLink: ['/tenant/users']
            });
        }

        return [
            {
                label: 'Tenant',
                items: tenantItems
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
