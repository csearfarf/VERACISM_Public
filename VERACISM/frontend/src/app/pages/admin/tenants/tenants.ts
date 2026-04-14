import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ApiConfig } from '../../../services/api.config';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TenantsCrudTableWidget } from './components/tenantscrudtablewidget';
import { TenantUserEditDialog } from './components/tenant-user-edit-dialog';
import { NewTenantUserDialog } from './components/new-tenant-user-dialog';
import { TourFabComponent } from '../../../components/tour-fab/tour-fab.component';
import { AdminTenantsTourService } from '../../../services/admin-tenants-tour.service';

@Component({
    selector: 'app-tenants',
    standalone: true,
    imports: [
        CommonModule,
        ToastModule,
        ConfirmDialogModule,
        TenantsCrudTableWidget,
        TenantUserEditDialog,
        NewTenantUserDialog,
        TourFabComponent
    ],
    template: `
        <app-tour-fab (clicked)="startTour()" />
        <div class="p-4">
            <div id="tenants-header" class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Tenants Management</h1>
                <p class="text-lg text-600 mb-0">Manage all tenant accounts and their settings</p>
            </div>

            <div id="tenants-table">
                <app-tenants-crud-table-widget
                    (editUser)="onEditUser($event)"
                    (deleteUser)="onDeleteUser($event)"
                    (addUser)="showNewUserDialog = true"
                />
            </div>

        <app-tenant-user-edit-dialog
            [(visible)]="showEditDialog"
            [userId]="selectedUserId"
            (userSaved)="onUserSaved()"
        />

        <app-new-tenant-user-dialog
            [(visible)]="showNewUserDialog"
            (userInvited)="onUserInvited()"
        />

        <p-confirmdialog [style]="{ width: '450px' }" />
        <p-toast />
    `,
    providers: [MessageService, ConfirmationService]
})
export class Tenants implements OnInit {
    private http = inject(HttpClient);
    private readonly apiUrl = ApiConfig.getEndpoint('Users');
    private tourService = inject(AdminTenantsTourService);

    startTour(): void { this.tourService.startTour(); }

    @ViewChild(TenantsCrudTableWidget) tableWidget!: TenantsCrudTableWidget;

    showEditDialog = false;
    showNewUserDialog = false;
    selectedUserId = '';

    constructor(
        private messageService: MessageService,
        private confirmationService: ConfirmationService
    ) {}

    ngOnInit() {}

    onEditUser(userId: string) {
        this.selectedUserId = userId;
        this.showEditDialog = true;
    }

    onDeleteUser(userId: string) {
        this.confirmationService.confirm({
            message: 'Are you sure you want to delete this user?',
            header: 'Confirm Delete',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.http.delete(`${this.apiUrl}/${userId}`).subscribe({
                    next: () => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Success',
                            detail: 'User deleted successfully',
                            life: 3000
                        });
                        this.tableWidget.refreshTable();
                    },
                    error: () => {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: 'Failed to delete user',
                            life: 3000
                        });
                    }
                });
            }
        });
    }

    onUserSaved() {
        this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'User updated successfully',
            life: 3000
        });
        this.tableWidget.refreshTable();
    }

    onUserInvited() {
        this.messageService.add({
            severity: 'success',
            summary: 'Invitation Sent',
            detail: 'Tenant user invited successfully. They will receive an email shortly.',
            life: 5000
        });
        this.tableWidget.refreshTable();
    }
}
