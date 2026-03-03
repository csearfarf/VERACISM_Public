import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-not-registered',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule],
    template: `
        <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-screen overflow-hidden">
            <div class="flex flex-col items-center justify-center max-w-2xl px-8">
                <div class="text-center">
                    <i class="pi pi-exclamation-triangle text-6xl text-orange-500 mb-4"></i>
                    <h1 class="text-4xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                        Account Not Registered
                    </h1>
                    <p class="text-surface-600 dark:text-surface-400 mb-4 text-lg">
                        Your Google account is authenticated, but you're not registered in the VERACISM system.
                    </p>
                    
                    <div class="bg-blue-50 dark:bg-blue-900 p-6 rounded-lg mb-6 text-left">
                        <h3 class="text-lg font-semibold mb-3">📝 To gain access:</h3>
                        <ol class="list-decimal list-inside space-y-2 text-sm">
                            <li>Register your organization and account at the signup page</li>
                            <li>Wait for admin approval (your account will be set to "Active")</li>
                            <li>Once approved, you can log in with your Google account</li>
                        </ol>
                    </div>

                    <div class="bg-yellow-50 dark:bg-yellow-900 p-4 rounded-lg mb-8">
                        <p class="text-sm">
                            <strong>Note:</strong> If you believe you should have access, please contact your system administrator.
                        </p>
                    </div>

                    <div class="flex gap-3 justify-center">
                        <button 
                            pButton 
                            label="Sign Up" 
                            icon="pi pi-user-plus"
                            routerLink="/signup"
                            class="p-button-primary">
                        </button>
                        <button 
                            pButton 
                            label="Back to Login" 
                            icon="pi pi-sign-in"
                            routerLink="/login"
                            class="p-button-secondary"
                            [outlined]="true">
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class NotRegisteredComponent { }
