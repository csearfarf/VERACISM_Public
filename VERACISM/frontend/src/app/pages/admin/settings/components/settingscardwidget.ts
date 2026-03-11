import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-settings-card-widget',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule],
    template: `
        <div class="col-span-12 md:col-span-6 lg:col-span-4">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-5 border-round h-full">
                <div class="flex flex-col items-center text-center">
                    <div [ngClass]="bgClass" class="rounded-full mb-4 flex items-center justify-center" style="width: 5rem; height: 5rem;">
                        <i [ngClass]="iconClass" style="font-size: 2rem;"></i>
                    </div>
                    <div class="text-xl font-bold mb-2 text-900 dark:text-surface-0">{{ title }}</div>
                    <p class="text-600 mb-4">{{ description }}</p>
                    <button 
                        pButton 
                        [label]="buttonLabel" 
                        [routerLink]="routerLink"
                        [disabled]="!routerLink"
                        class="w-full"></button>
                </div>
            </div>
        </div>
    `
})
export class SettingsCardWidget {
    @Input() title: string = '';
    @Input() description: string = '';
    @Input() buttonLabel: string = 'Configure';
    @Input() iconClass: string = '';
    @Input() bgClass: string = '';
    @Input() routerLink: string | null = null;
}
