import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { UsersCrudTableWidget } from './components/userscrudtablewidget';
import { FileService } from '../../../services/file.service';

@Component({
    selector: 'app-tenant-users',
    standalone: true,
    imports: [CommonModule, ToastModule, ConfirmDialogModule, ProgressSpinnerModule, MessageModule, UsersCrudTableWidget],
    template: `
        <div class="p-4">
            <div class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">User Management</h1>
                <p class="text-lg text-600 mb-0">View users in your tenant account</p>
            </div>

            <div *ngIf="loading" class="flex justify-center py-8">
                <p-progressSpinner strokeWidth="4" />
            </div>

            <p-message *ngIf="errorMessage && !loading" severity="error" [text]="errorMessage" styleClass="mb-4 w-full" />

            <app-users-crud-table-widget
                *ngIf="!loading && !errorMessage"
                [users]="users"
                (toggleStatus)="toggleUserStatus($event)"
            />
        </div>

        <p-confirmdialog [style]="{ width: '450px' }" />
        <p-toast />
    `,
    providers: [MessageService, ConfirmationService]
})
export class TenantUsers implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);

    users: any[] = [];
    loading: boolean = false;
    errorMessage: string = '';

    ngOnInit() {
        this.loadUsers();
    }

    loadUsers() {
        this.loading = true;
        this.errorMessage = '';

        this.fileService.getTenantUsers().subscribe({
            next: (users: any[]) => {
                this.users = users.map((u: any) => ({
                    id: u.id,
                    name: u.displayName || u.email,
                    email: u.email,
                    role: u.roleCode || this.mapRoleNumber(u.role),
                    isActive: u.isActive,
                    status: u.isActive ? 'Active' : 'Inactive',
                    lastLogin: u.lastLoginAt ? this.formatRelativeTime(u.lastLoginAt) : 'Never',
                    profileImage: u.profileImage,
                    tenantName: u.tenantName
                }));
                this.loading = false;
            },
            error: (error: any) => {
                console.error('Error loading users:', error);
                this.errorMessage = 'Failed to load users. You may not have permission to view this list.';
                this.loading = false;
            }
        });
    }

    toggleUserStatus(user: any) {
        const action = user.isActive ? 'deactivate' : 'activate';
        const actionLabel = user.isActive ? 'Deactivate' : 'Activate';

        this.confirmationService.confirm({
            message: `Are you sure you want to ${action} ${user.name}?`,
            header: `Confirm ${actionLabel}`,
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                const obs = user.isActive
                    ? this.fileService.deactivateUser(user.id)
                    : this.fileService.activateUser(user.id);

                obs.subscribe({
                    next: () => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Successful',
                            detail: `User ${actionLabel}d`,
                            life: 3000
                        });
                        this.loadUsers();
                    },
                    error: (error: any) => {
                        console.error(`Error ${action} user:`, error);
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: `Failed to ${action} user`,
                            life: 3000
                        });
                    }
                });
            }
        });
    }

    private mapRoleNumber(role: string): string {
        switch (role) {
            case '1': return 'Admin';
            case '2': return 'Tenant';
            default: return role || 'Unknown';
        }
    }

    private formatRelativeTime(dateStr: string): string {
        const date = new Date(dateStr);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        return date.toLocaleDateString();
    }
}
