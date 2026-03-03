import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-access-denied',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule],
    template: `
        <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-screen overflow-hidden">
            <div class="flex flex-col items-center justify-center">
                <div class="text-center">
                    <i class="pi pi-lock text-6xl text-red-500 mb-4"></i>
                    <h1 class="text-4xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                        Access Denied
                    </h1>
                    <p class="text-surface-600 dark:text-surface-400 mb-6 text-lg">
                        You don't have permission to access this page.
                    </p>
                    <p class="text-surface-500 dark:text-surface-500 mb-8">
                        Please contact your administrator if you believe this is a mistake.
                    </p>
                    <div class="flex gap-3 justify-center">
                        <button 
                            pButton 
                            label="Go to Dashboard" 
                            icon="pi pi-home"
                            routerLink="/dashboard"
                            class="p-button-primary">
                        </button>
                        <button 
                            pButton 
                            label="Logout" 
                            icon="pi pi-sign-out"
                            routerLink="/auth/logout"
                            class="p-button-secondary"
                            [outlined]="true">
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class AccessDeniedComponent { }
