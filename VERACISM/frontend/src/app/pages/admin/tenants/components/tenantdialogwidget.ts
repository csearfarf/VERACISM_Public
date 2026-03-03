import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-tenant-dialog-widget',
    standalone: true,
    imports: [CommonModule, FormsModule, DialogModule, InputTextModule, SelectModule, ButtonModule],
    template: `
        <p-dialog [(visible)]="visible" (visibleChange)="visibleChange.emit($event)" [style]="{ width: '550px' }" [header]="tenant.id ? 'Edit Tenant' : 'New Tenant'" [modal]="true">
            <ng-template #content>
                <div class="flex flex-col gap-6">
                    <div>
                        <label for="name" class="block font-bold mb-3">Tenant Name</label>
                        <input type="text" pInputText id="name" [(ngModel)]="tenant.name" autofocus fluid />
                        <small class="text-red-500" *ngIf="submitted && !tenant.name">Name is required.</small>
                    </div>
                    <div>
                        <label for="domain" class="block font-bold mb-3">Domain</label>
                        <input type="text" pInputText id="domain" [(ngModel)]="tenant.domain" required fluid />
                        <small class="text-red-500" *ngIf="submitted && !tenant.domain">Domain is required.</small>
                    </div>

                    <div class="grid grid-cols-12 gap-4">
                        <div class="col-span-6">
                            <label for="plan" class="block font-bold mb-3">Plan</label>
                            <p-select [(ngModel)]="tenant.plan" inputId="plan" [options]="planOptions" placeholder="Select a Plan" fluid />
                        </div>
                        <div class="col-span-6">
                            <label for="status" class="block font-bold mb-3">Status</label>
                            <p-select [(ngModel)]="tenant.status" inputId="status" [options]="statusOptions" placeholder="Select Status" fluid />
                        </div>
                    </div>

                    <div class="grid grid-cols-12 gap-4">
                        <div class="col-span-6">
                            <label for="users" class="block font-bold mb-3">Max Users</label>
                            <input type="number" pInputText id="users" [(ngModel)]="tenant.users" fluid />
                        </div>
                        <div class="col-span-6">
                            <label for="storage" class="block font-bold mb-3">Storage Limit</label>
                            <input type="text" pInputText id="storage" [(ngModel)]="tenant.storage" placeholder="e.g., 50GB" fluid />
                        </div>
                    </div>
                </div>
            </ng-template>

            <ng-template #footer>
                <p-button label="Cancel" icon="pi pi-times" text (click)="hideDialog()" />
                <p-button label="Save" icon="pi pi-check" (click)="saveTenant()" />
            </ng-template>
        </p-dialog>
    `
})
export class TenantDialogWidget {
    @Input() visible: boolean = false;
    @Input() tenant: any = {};
    @Input() submitted: boolean = false;
    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() onSave = new EventEmitter<any>();
    @Output() onHide = new EventEmitter<void>();

    planOptions = ['Starter', 'Professional', 'Enterprise'];
    statusOptions = ['Active', 'Suspended', 'Inactive'];

    hideDialog() {
        this.onHide.emit();
    }

    saveTenant() {
        this.onSave.emit(this.tenant);
    }
}
