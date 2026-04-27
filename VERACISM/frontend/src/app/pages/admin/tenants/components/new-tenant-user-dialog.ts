import { Component, OnInit, OnChanges, SimpleChanges, inject, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { FileService } from '../../../../services/file.service';

interface TenantOption {
    id: number;
    name: string;
}

@Component({
    selector: 'app-new-tenant-user-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        DialogModule,
        ButtonModule,
        InputTextModule,
        AutoCompleteModule,
        ProgressSpinnerModule,
        MessageModule
    ],
    template: `
        <p-dialog
            [(visible)]="visible"
            header="New Tenant User"
            [modal]="true"
            [style]="{ width: '480px' }"
            [closable]="!saving"
            (onHide)="onDialogHide()"
        >
            <ng-template #content>
                <div class="flex flex-col gap-5">

                    <div *ngIf="loadingTenants" class="flex justify-center py-4">
                        <p-progressSpinner strokeWidth="4" />
                    </div>

                    <ng-container *ngIf="!loadingTenants">
                        <p-message *ngIf="errorMessage" severity="error" [text]="errorMessage" />
                        <p-message *ngIf="successMessage" severity="success" [text]="successMessage" />

                        <!-- Email -->
                        <div>
                            <label class="block font-bold mb-2">Email Address</label>
                            <input
                                pInputText
                                type="email"
                                [(ngModel)]="email"
                                (ngModelChange)="onEmailChange()"
                                placeholder="user@organization.edu"
                                class="w-full"
                                [disabled]="saving || submitted"
                            />
                            <small *ngIf="submitted && !email" class="text-red-500">Email is required.</small>
                            <small *ngIf="emailExistsWarning" class="text-red-500">
                                This email is already registered in the system.
                            </small>
                        </div>

                        <!-- Full Name -->
                        <div>
                            <label class="block font-bold mb-2">Full Name</label>
                            <input
                                pInputText
                                type="text"
                                [(ngModel)]="displayName"
                                placeholder="Juan dela Cruz"
                                class="w-full"
                                [disabled]="saving || submitted"
                            />
                            <small *ngIf="submitted && !displayName" class="text-red-500">Full name is required.</small>
                        </div>

                        <!-- Organization — select existing or type a new name -->
                        <div>
                            <label class="block font-bold mb-2">Organization</label>
                            <p-autocomplete
                                [(ngModel)]="orgQuery"
                                [suggestions]="orgSuggestions"
                                (completeMethod)="searchOrgs($event)"
                                [dropdown]="true"
                                [forceSelection]="false"
                                placeholder="Select or type a new organization…"
                                styleClass="w-full"
                                [disabled]="saving || submitted"
                                appendTo="body"
                            />
                            <small *ngIf="submitted && !orgQuery.trim()" class="text-red-500">Organization is required.</small>
                            <small *ngIf="orgQuery.trim() && !existingTenantMatch" class="text-primary-600 dark:text-primary-400">
                                <i class="pi pi-plus-circle mr-1"></i>
                                A new organization "{{ orgQuery.trim() }}" will be created.
                            </small>
                        </div>
                    </ng-container>
                </div>
            </ng-template>

            <ng-template #footer>
                <p-button label="Cancel" icon="pi pi-times" text (click)="onCancel()" [disabled]="saving" />
                <p-button
                    *ngIf="!submitted"
                    label="Send Invitation"
                    icon="pi pi-send"
                    [loading]="saving"
                    [disabled]="saving || loadingTenants || emailExistsWarning"
                    (click)="onSubmit()"
                    [style]="{ 'background-color': '#F1F5F9', 'border-color': '#F1F5F9', 'color': '#ffffff' }"
                />
            </ng-template>
        </p-dialog>
    `
})
export class NewTenantUserDialog implements OnInit, OnChanges {
    private fileService = inject(FileService);

    @Input() visible: boolean = false;
    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() userInvited = new EventEmitter<void>();

    allTenants: TenantOption[] = [];
    // Suggestions are plain strings so ngModel is always a string — no [object Object]
    orgSuggestions: string[] = [];
    orgQuery = '';

    email = '';
    displayName = '';

    saving = false;
    submitted = false;
    loadingTenants = false;
    errorMessage = '';
    successMessage = '';
    emailExistsWarning = false;

    private emailCheckTimer: any = null;

    /** Returns the matching existing tenant if orgQuery matches a known name, else null. */
    get existingTenantMatch(): TenantOption | null {
        const q = this.orgQuery.trim().toLowerCase();
        return this.allTenants.find(t => t.name.toLowerCase() === q) ?? null;
    }

    ngOnInit() {}

    ngOnChanges(changes: SimpleChanges) {
        if (changes['visible'] && this.visible) {
            this.resetForm();
            this.loadTenants();
        }
    }

    loadTenants() {
        this.loadingTenants = true;
        this.fileService.getTenants().subscribe({
            next: (tenants) => {
                this.allTenants = tenants.map((t: any) => ({ id: t.tenantId ?? t.id, name: t.name }));
                this.loadingTenants = false;
            },
            error: () => {
                this.errorMessage = 'Failed to load organizations.';
                this.loadingTenants = false;
            }
        });
    }

    searchOrgs(event: { query: string }) {
        const q = event.query.toLowerCase().trim();
        this.orgSuggestions = (
            q ? this.allTenants.filter(t => t.name.toLowerCase().includes(q)) : [...this.allTenants]
        ).map(t => t.name);
    }

    onEmailChange() {
        this.emailExistsWarning = false;
        this.errorMessage = '';
        if (this.emailCheckTimer) clearTimeout(this.emailCheckTimer);
        if (!this.email || !this.email.includes('@')) return;
        this.emailCheckTimer = setTimeout(() => {
            this.fileService.checkUserExists(this.email).subscribe({
                next: (result) => { this.emailExistsWarning = result.exists; },
                error: () => {}
            });
        }, 600);
    }

    onSubmit() {
        this.submitted = true;
        this.errorMessage = '';

        if (!this.email || !this.displayName || !this.orgQuery.trim()) {
            this.errorMessage = 'All fields are required.';
            return;
        }
        if (this.emailExistsWarning) {
            this.errorMessage = 'This email is already registered. Please use a different email.';
            return;
        }

        this.saving = true;
        this.fileService.checkUserExists(this.email).subscribe({
            next: (result) => {
                if (result.exists) {
                    this.emailExistsWarning = true;
                    this.errorMessage = 'This email is already registered in the system.';
                    this.saving = false;
                    return;
                }
                this.doInvite();
            },
            error: () => this.doInvite()
        });
    }

    private doInvite() {
        const match = this.existingTenantMatch;
        const payload: { email: string; displayName: string; tenantId?: number; tenantName?: string } = {
            email: this.email,
            displayName: this.displayName,
            ...(match ? { tenantId: match.id } : { tenantName: this.orgQuery.trim() })
        };

        this.fileService.adminInviteTenantUser(payload).subscribe({
            next: () => {
                this.saving = false;
                this.submitted = true;
                this.successMessage = `Invitation sent to ${this.email}.`;
                this.userInvited.emit();
            },
            error: (err) => {
                this.saving = false;
                if (err.status === 409) {
                    this.emailExistsWarning = true;
                    this.errorMessage = 'This email is already registered in the system.';
                } else {
                    this.errorMessage = err?.error?.error || 'Failed to send invitation. Please try again.';
                }
            }
        });
    }

    onCancel() { this.closeDialog(); }
    onDialogHide() { this.closeDialog(); }

    private closeDialog() {
        this.visible = false;
        this.visibleChange.emit(false);
    }

    private resetForm() {
        this.email = '';
        this.displayName = '';
        this.orgQuery = '';
        this.errorMessage = '';
        this.successMessage = '';
        this.emailExistsWarning = false;
        this.saving = false;
        this.submitted = false;
        if (this.emailCheckTimer) clearTimeout(this.emailCheckTimer);
    }
}
