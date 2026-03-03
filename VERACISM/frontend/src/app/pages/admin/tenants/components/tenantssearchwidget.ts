import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-tenants-search-widget',
    standalone: true,
    imports: [CommonModule, ButtonModule, InputTextModule, FormsModule],
    template: `
        <div class="col-span-12">
            <div class="flex justify-content-between mb-4">
                <span class="p-input-icon-left flex-1 mr-4">
                    <i class="pi pi-search"></i>
                    <input 
                        pInputText 
                        type="text" 
                        [ngModel]="searchValue"
                        (ngModelChange)="searchChange.emit($event)"
                        placeholder="Search tenants..." 
                        class="w-full" />
                </span>
                <button pButton label="Add Tenant" icon="pi pi-plus" (click)="addTenant.emit()"></button>
            </div>
        </div>
    `
})
export class TenantsSearchWidget {
    @Input() searchValue: string = '';
    @Output() searchChange = new EventEmitter<string>();
    @Output() addTenant = new EventEmitter<void>();
}
