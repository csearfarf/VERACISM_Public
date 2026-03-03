import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-invite-user-dialog-widget',
    standalone: true,
    imports: [CommonModule, DialogModule, InputTextModule, SelectModule, ButtonModule, FormsModule],
    template: `
        <p-dialog 
            header="Invite User" 
            [(visible)]="visible" 
            (visibleChange)="visibleChange.emit($event)"
            [modal]="true" 
            [style]="{width: '450px'}">
            <div class="flex flex-col gap-4">
                <div>
                    <label for="email" class="block mb-2 text-900 dark:text-surface-0">Email Address</label>
                    <input 
                        id="email" 
                        type="email" 
                        pInputText 
                        [(ngModel)]="newUser.email"
                        placeholder="user@example.com"
                        class="w-full" />
                </div>
                <div>
                    <label for="role" class="block mb-2 text-900 dark:text-surface-0">Role</label>
                    <p-select 
                        id="role" 
                        [options]="roleOptions" 
                        [(ngModel)]="newUser.role"
                        placeholder="Select Role"
                        class="w-full"></p-select>
                </div>
            </div>
            <ng-template pTemplate="footer">
                <button pButton label="Cancel" icon="pi pi-times" class="p-button-text" (click)="cancel()"></button>
                <button pButton label="Send Invite" icon="pi pi-send" (click)="sendInvite()"></button>
            </ng-template>
        </p-dialog>
    `
})
export class InviteUserDialogWidget {
    @Input() visible: boolean = false;
    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() onSendInvite = new EventEmitter<any>();

    newUser: any = { email: '', role: 'Member' };
    roleOptions = ['Admin', 'Member'];

    cancel() {
        this.visible = false;
        this.visibleChange.emit(false);
        this.newUser = { email: '', role: 'Member' };
    }

    sendInvite() {
        this.onSendInvite.emit(this.newUser);
        this.cancel();
    }
}
