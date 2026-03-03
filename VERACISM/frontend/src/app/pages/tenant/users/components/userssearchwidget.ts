import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-users-search-widget',
    standalone: true,
    imports: [CommonModule, InputTextModule, ButtonModule, FormsModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <div class="flex justify-between items-center">
                    <span class="p-input-icon-left flex-1 mr-4">
                        <i class="pi pi-search"></i>
                        <input 
                            pInputText 
                            type="text" 
                            [(ngModel)]="searchValue"
                            (ngModelChange)="searchChange.emit(searchValue)"
                            placeholder="Search users..." 
                            class="w-full" />
                    </span>
                    <button pButton label="Invite User" icon="pi pi-plus" (click)="inviteUser.emit()"></button>
                </div>
            </div>
        </div>
    `
})
export class UsersSearchWidget {
    @Input() searchValue: string = '';
    @Output() searchChange = new EventEmitter<string>();
    @Output() inviteUser = new EventEmitter<void>();
}
