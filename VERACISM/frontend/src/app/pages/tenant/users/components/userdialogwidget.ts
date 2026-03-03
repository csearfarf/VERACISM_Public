import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-user-dialog-widget',
    standalone: true,
    imports: [CommonModule, FormsModule, DialogModule, InputTextModule, SelectModule, ButtonModule],
    template: `
        <p-dialog [(visible)]="visible" (visibleChange)="visibleChange.emit($event)" [style]="{ width: '450px' }" [header]="user.email ? 'Edit User' : 'Invite User'" [modal]="true">
            <ng-template #content>
                <div class="flex flex-col gap-6">
                    <div>
                        <label for="name" class="block font-bold mb-3">Name</label>
                        <input type="text" pInputText id="name" [(ngModel)]="user.name" autofocus fluid />
                        <small class="text-red-500" *ngIf="submitted && !user.name">Name is required.</small>
                    </div>
                    <div>
                        <label for="email" class="block font-bold mb-3">Email</label>
                        <input type="email" pInputText id="email" [(ngModel)]="user.email" required fluid />
                        <small class="text-red-500" *ngIf="submitted && !user.email">Email is required.</small>
                    </div>

                    <div>
                        <label for="role" class="block font-bold mb-3">Role</label>
                        <p-select [(ngModel)]="user.role" inputId="role" [options]="roleOptions" placeholder="Select a Role" fluid />
                    </div>

                    <div>
                        <label for="status" class="block font-bold mb-3">Status</label>
                        <p-select [(ngModel)]="user.status" inputId="status" [options]="statusOptions" placeholder="Select a Status" fluid />
                    </div>
                </div>
            </ng-template>

            <ng-template #footer>
                <p-button label="Cancel" icon="pi pi-times" text (click)="hideDialog()" />
                <p-button label="Save" icon="pi pi-check" (click)="saveUser()" />
            </ng-template>
        </p-dialog>
    `
})
export class UserDialogWidget {
    @Input() visible: boolean = false;
    @Input() user: any = {};
    @Input() submitted: boolean = false;
    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() onSave = new EventEmitter<any>();
    @Output() onHide = new EventEmitter<void>();

    roleOptions = ['Admin', 'Member'];
    statusOptions = ['Active', 'Disabled'];

    hideDialog() {
        this.onHide.emit();
    }

    saveUser() {
        this.onSave.emit(this.user);
    }
}
