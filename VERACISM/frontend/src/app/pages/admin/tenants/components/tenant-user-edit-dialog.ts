import { Component, OnInit, OnChanges, SimpleChanges, inject, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { ConfigService } from '../../../../services/config.service';

interface Tenant {
    id: number;
    name: string;
}

interface Role {
    roleId: number;
    code: string;
    description: string;
}

interface UserDetail {
    id: string;
    auth0UserId: string;
    email: string;
    displayName: string;
    role: string;
    roleCode: string | null;
    isActive: boolean;
    createdAt: string;
    lastLoginAt: string | null;
    tenantId: number;
    tenantName: string | null;
    profileImage: string | null;
}

@Component({
    selector: 'app-tenant-user-edit-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        DialogModule,
        ButtonModule,
        InputTextModule,
        SelectModule,
        ProgressSpinnerModule,
        MessageModule
    ],
    template: `
        <p-dialog
            [(visible)]="visible"
            [modal]="true"
            [style]="{ width: '600px' }"
            [draggable]="false"
            [resizable]="false"
            (onHide)="onDialogHide()"
        >
            <ng-template #header>
                <h3 class="m-0">Edit Tenant User</h3>
            </ng-template>

            <div *ngIf="loading" class="flex justify-center items-center p-8">
                <p-progressSpinner />
            </div>

            <div *ngIf="!loading && userDetail">
                <!-- Error Message -->
                <div *ngIf="errorMessage" class="mb-4">
                    <p-message severity="error" [text]="errorMessage"></p-message>
                </div>

                <!-- Organization Dropdown -->
                <div class="mb-4">
                    <label for="organization" class="block text-900 font-medium mb-2">Organization</label>
                    <p-select
                        id="organization"
                        [(ngModel)]="selectedTenantId"
                        [options]="tenants"
                        optionLabel="name"
                        optionValue="tenantId"
                        placeholder="Select Organization"
                        [filter]="true"
                        filterPlaceholder="Search organizations"
                        [style]="{ width: '100%' }"
                        [disabled]="saving"
                        appendTo="body"
                    ></p-select>
                </div>

                <!-- Role Dropdown -->
                <div class="mb-4">
                    <label for="role" class="block text-900 font-medium mb-2">Role</label>
                    <p-select
                        id="role"
                        [(ngModel)]="selectedRole"
                        [options]="roles"
                        optionLabel="description"
                        optionValue="code"
                        placeholder="Select Role"
                        [filter]="true"
                        filterPlaceholder="Search roles"
                        [style]="{ width: '100%' }"
                        [disabled]="saving"
                        appendTo="body"
                    ></p-select>
                </div>

                <!-- Name Input -->
                <div class="mb-4">
                    <label for="name" class="block text-900 font-medium mb-2">Name</label>
                    <input
                        id="name"
                        type="text"
                        pInputText
                        [(ngModel)]="displayName"
                        placeholder="Enter name"
                        [style]="{ width: '100%' }"
                        [disabled]="saving"
                    />
                </div>

                <!-- Status Dropdown -->
                <div class="mb-4">
                    <label for="status" class="block text-900 font-medium mb-2">Status</label>
                    <p-select
                        id="status"
                        [(ngModel)]="isActive"
                        [options]="statusOptions"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Select Status"
                        [style]="{ width: '100%' }"
                        [disabled]="saving"
                        appendTo="body"
                    ></p-select>
                </div>
            </div>

            <ng-template #footer>
                <button
                    pButton
                    label="Cancel"
                    icon="pi pi-times"
                    class="p-button-text"
                    (click)="onCancel()"
                    [disabled]="saving"
                ></button>
                <button
                    pButton
                    label="Save"
                    icon="pi pi-check"
                    (click)="onSave()"
                    [disabled]="saving || loading"
                    [loading]="saving"
                ></button>
            </ng-template>
        </p-dialog>
    `
})
export class TenantUserEditDialog implements OnInit, OnChanges {
    private http = inject(HttpClient);
    private configService = inject(ConfigService);

    private get baseUrl(): string {
        return this.configService.apiUrl;
    }

    @Input() userId: string = '';
    @Input() visible: boolean = false;
    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() userSaved = new EventEmitter<void>();

    tenants: Tenant[] = [];
    roles: Role[] = [];
    userDetail: UserDetail | null = null;

    selectedTenantId: number | null = null;
    selectedRole: string = '';
    displayName: string = '';
    isActive: boolean = true;

    statusOptions = [
        { label: 'Active', value: true },
        { label: 'Inactive', value: false }
    ];

    loading: boolean = false;
    saving: boolean = false;
    errorMessage: string = '';

    ngOnInit() {
        // Initial load will be handled by ngOnChanges
    }

    ngOnChanges(changes: SimpleChanges) {
        // Load data when dialog becomes visible AND we have a userId
        if (changes['visible'] && this.visible && this.userId) {
            console.log('🔄 Dialog opened for user:', this.userId);
            this.loadData();
        }
        // Also load if userId changes while dialog is visible
        else if (changes['userId'] && this.visible && this.userId) {
            console.log('🔄 UserId changed, reloading data:', this.userId);
            this.loadData();
        }
    }

    async loadData() {
        this.loading = true;
        this.errorMessage = '';

        try {
            // Load tenants, roles, and user details in parallel
            const [tenants, roles, userDetail] = await Promise.all([
                this.http.get<Tenant[]>(`${this.baseUrl}/Tenants`).toPromise(),
                this.http.get<Role[]>(`${this.baseUrl}/Roles`).toPromise(),
                this.http.get<UserDetail>(`${this.baseUrl}/Users/${this.userId}`).toPromise()
            ]);

            this.tenants = tenants || [];
            this.roles = roles || [];
            this.userDetail = userDetail || null;

            if (this.userDetail) {
                // Auto-select Organization by tenantId
                this.selectedTenantId = this.userDetail.tenantId;

                // Auto-select Role by converting role number to role code
                const roleIdNumber = parseInt(this.userDetail.role);
                const matchingRole = this.roles.find(r => r.roleId === roleIdNumber);
                this.selectedRole = matchingRole ? matchingRole.code : '';

                // Set other form fields
                this.displayName = this.userDetail.displayName;
                this.isActive = this.userDetail.isActive;
            }

            this.loading = false;
        } catch (error) {
            console.error('❌ Error loading data:', error);
            this.errorMessage = 'Failed to load user data. Please try again.';
            this.loading = false;
        }
    }

    onSave() {
        if (!this.userDetail) return;

        this.saving = true;
        this.errorMessage = '';

        const updatePayload = {
            displayName: this.displayName,
            tenantId: this.selectedTenantId,
            roleCode: this.selectedRole,
            // Ensure role is mapped from selectedRole (code) to roleId (number)
            role: this.roles.find(r => r.code === this.selectedRole)?.roleId ?? null,
            isActive: this.isActive
        };

        console.table(updatePayload);
        alert(`Saving role: ${updatePayload.roleCode} (roleId: ${updatePayload.role})`);

        this.http.put(`${this.baseUrl}/Users/${this.userId}`, updatePayload).subscribe({
            next: () => {
                console.log('✅ User updated successfully');
                this.saving = false;
                this.userSaved.emit();
                this.onCancel();
            },
            error: (error) => {
                console.error('❌ Error updating user:', error);
                this.errorMessage = error.error?.error || 'Failed to update user';
                this.saving = false;
            }
        });
    }

    onCancel() {
        this.visible = false;
        this.visibleChange.emit(false);
    }

    onDialogHide() {
        this.visible = false;
        this.visibleChange.emit(false);
    }
}
