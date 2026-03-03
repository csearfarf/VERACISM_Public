import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ApiConfig } from '../../../services/api.config';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TenantsCrudTableWidget } from './components/tenantscrudtablewidget';
import { TenantUserEditDialog } from './components/tenant-user-edit-dialog';

@Component({
    selector: 'app-tenants',
    standalone: true,
    imports: [CommonModule, ToastModule, ConfirmDialogModule, TenantsCrudTableWidget, TenantUserEditDialog],
    template: `
        <div class="p-4">
            <div class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">Tenants Management</h1>
                <p class="text-lg text-600 mb-0">Manage all tenant accounts and their settings</p>
            </div>

            <app-tenants-crud-table-widget 
                (editUser)="onEditUser($event)" 
                (deleteUser)="onDeleteUser($event)" 
            />
        </div>

        <app-tenant-user-edit-dialog
            [(visible)]="showEditDialog"
            [userId]="selectedUserId"
            (userSaved)="onUserSaved()"
        />

        <p-confirmdialog [style]="{ width: '450px' }" />
        <p-toast />
    `,
    providers: [MessageService, ConfirmationService]
})
export class Tenants implements OnInit {
    private http = inject(HttpClient);
    private readonly apiUrl = ApiConfig.getEndpoint('Users');

    @ViewChild(TenantsCrudTableWidget) tableWidget!: TenantsCrudTableWidget;

    showEditDialog: boolean = false;
    selectedUserId: string = '';

    constructor(
        private messageService: MessageService,
        private confirmationService: ConfirmationService
    ) { }

    ngOnInit() {
        // Table loads its own data
    }

    onEditUser(userId: string) {
        console.log('✏️ Opening edit dialog for user:', userId);
        this.selectedUserId = userId;
        this.showEditDialog = true;
    }

    onDeleteUser(userId: string) {
        console.log('🗑️ Deleting user:', userId);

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
                        // Refresh table
                        this.tableWidget.refreshTable();
                    },
                    error: (error) => {
                        console.error('❌ Error deleting user:', error);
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
        console.log('✅ User saved, refreshing table');
        this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'User updated successfully',
            life: 3000
        });
        // Refresh table
        this.tableWidget.refreshTable();
    }
}
