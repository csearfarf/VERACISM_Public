import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { UsersToolbarWidget } from './components/userstoolbarwidget';
import { UsersCrudTableWidget } from './components/userscrudtablewidget';
import { UserDialogWidget } from './components/userdialogwidget';

@Component({
    selector: 'app-tenant-users',
    standalone: true,
    imports: [CommonModule, ToastModule, ConfirmDialogModule, UsersToolbarWidget, UsersCrudTableWidget, UserDialogWidget],
    template: `
        <div class="p-4">
            <div class="mb-6">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">User Management</h1>
                <p class="text-lg text-600 mb-0">Manage users in your tenant account</p>
            </div>

            <app-users-toolbar-widget (inviteUser)="openNew()" />
            <app-users-crud-table-widget [users]="users" (editUser)="editUser($event)" (deleteUser)="deleteUser($event)" />
        </div>

        <app-user-dialog-widget 
            [(visible)]="userDialog" 
            [user]="user" 
            [submitted]="submitted"
            (onSave)="saveUser($event)" 
            (onHide)="hideDialog()" 
        />

        <p-confirmdialog [style]="{ width: '450px' }" />
        <p-toast />
    `,
    providers: [MessageService, ConfirmationService]
})
export class TenantUsers implements OnInit {
    userDialog: boolean = false;
    users: any[] = [];
    user: any = {};
    submitted: boolean = false;

    constructor(
        private messageService: MessageService,
        private confirmationService: ConfirmationService
    ) {}

    ngOnInit() {
        this.loadUsers();
    }

    loadUsers() {
        this.users = [
            { name: 'John Smith', email: 'john.smith@stanford.edu', role: 'Admin', status: 'Active', lastLogin: '2 hours ago' },
            { name: 'Sarah Johnson', email: 'sarah.j@stanford.edu', role: 'Member', status: 'Active', lastLogin: '1 day ago' },
            { name: 'Mike Davis', email: 'mike.d@stanford.edu', role: 'Member', status: 'Active', lastLogin: '3 days ago' },
            { name: 'Emily Brown', email: 'emily.b@stanford.edu', role: 'Member', status: 'Disabled', lastLogin: '2 weeks ago' }
        ];
    }

    openNew() {
        this.user = { status: 'Active', role: 'Member' };
        this.submitted = false;
        this.userDialog = true;
    }

    editUser(user: any) {
        this.user = { ...user };
        this.userDialog = true;
    }

    hideDialog() {
        this.userDialog = false;
        this.submitted = false;
    }

    deleteUser(user: any) {
        this.confirmationService.confirm({
            message: 'Are you sure you want to delete ' + user.name + '?',
            header: 'Confirm',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.users = this.users.filter((val) => val.email !== user.email);
                this.user = {};
                this.messageService.add({
                    severity: 'success',
                    summary: 'Successful',
                    detail: 'User Deleted',
                    life: 3000
                });
            }
        });
    }

    saveUser(userData: any) {
        this.submitted = true;

        if (userData.name?.trim() && userData.email?.trim()) {
            const existingIndex = this.users.findIndex(u => u.email === userData.email);
            
            if (existingIndex > -1 && this.users[existingIndex].email !== this.user.email) {
                // Email already exists
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: 'Email already exists',
                    life: 3000
                });
                return;
            }

            if (this.user.email && existingIndex > -1) {
                // Update existing user
                this.users[existingIndex] = { ...userData, lastLogin: this.users[existingIndex].lastLogin };
                this.messageService.add({
                    severity: 'success',
                    summary: 'Successful',
                    detail: 'User Updated',
                    life: 3000
                });
            } else {
                // Create new user
                this.users.push({ ...userData, lastLogin: 'Never' });
                this.messageService.add({
                    severity: 'success',
                    summary: 'Successful',
                    detail: 'User Invited',
                    life: 3000
                });
            }

            this.userDialog = false;
            this.user = {};
        }
    }
}
