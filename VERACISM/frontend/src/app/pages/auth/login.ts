import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { RippleModule } from 'primeng/ripple';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { AppFloatingConfigurator } from '../../layout/component/app.floatingconfigurator';
import { Auth0AuthService } from '../../services/auth0-auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        CheckboxModule,
        InputTextModule,
        PasswordModule,
        FormsModule,
        RouterModule,
        RippleModule,
        ProgressSpinnerModule,
        AppFloatingConfigurator
    ],
    template: `
        <app-floating-configurator />
        <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-screen overflow-hidden">
            <div class="flex flex-col items-center justify-center">
                <div style="border-radius: 56px; padding: 0.3rem; background: linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%)">
                    <div class="w-full bg-surface-0 dark:bg-surface-900 py-20 px-8 sm:px-20" style="border-radius: 53px">
                        <div class="text-center mb-8">
                            <div class="text-surface-900 dark:text-surface-0 text-3xl font-medium mb-3">Welcome to VERACISM</div>
                            <span class="text-muted-color font-medium">Sign in to manage VERACISM</span>
                        </div>

                        @if (authService.isLoading$ | async) {
                            <!-- Loading state -->
                            <div class="text-center py-8">
                                <p-progressSpinner 
                                    styleClass="w-16 h-16" 
                                    strokeWidth="4"
                                    animationDuration="1s">
                                </p-progressSpinner>
                                <p class="mt-4 text-muted-color">Authenticating...</p>
                            </div>
                        } @else {
                            <!-- Login buttons -->
                            <div>
                                <!-- Primary Google Login Button -->
                                <button 
                                    pButton 
                                    pRipple 
                                    label="Continue with Google" 
                                    icon="pi pi-google"
                                    (click)="loginWithGoogle()"
                                    class="w-full p-4 text-xl mb-4"
                                    [disabled]="isLoggingIn">
                                </button>

                                <!-- Divider -->
                                <div class="flex items-center gap-3 mb-4 d-none">
                                    <div class="flex-1 border-t border-surface-200 dark:border-surface-700"></div>
                                    <span class="text-muted-color text-sm">OR</span>
                                    <div class="flex-1 border-t border-surface-200 dark:border-surface-700"></div>
                                </div>

                                <!-- Auth0 Database Login Button -->
                                <!-- <button 
                                    pButton 
                                    pRipple 
                                    label="Sign in with Email" 
                                    icon="pi pi-envelope"
                                    (click)="login()"
                                    class="w-full p-4 text-xl mb-6"
                                    severity="secondary"
                                    [outlined]="true"
                                    [disabled]="isLoggingIn">
                                </button> -->

                                <!-- Sign Up Link -->
                                <div class="text-center mb-6">
                                    <span class="text-600 font-medium">Don't have an account? </span>
                                    <a routerLink="/signup" class="font-medium no-underline text-right cursor-pointer text-primary hover:underline">Sign up</a>
                                </div>

                                <!-- Role Information Box -->
                                <div class="text-center text-sm text-600 p-4 bg-surface-50 dark:bg-surface-800 rounded-lg">
                                    <p class="mb-2 font-semibold">After authentication, you will be redirected to:</p>
                                    <ul class="list-none p-0 m-0">
                                        <li class="mb-1">
                                            <i class="pi pi-shield text-primary mr-2"></i>
                                            <strong>Admin role</strong> → /admin
                                        </li>
                                        <li>
                                            <i class="pi pi-user text-primary mr-2"></i>
                                            <strong>Tenant role</strong> → /tenant
                                        </li>
                                    </ul>
                                </div>

                                <!-- Footer -->
                                <div class="text-center text-xs text-500 mt-4">
                                    <p>Secured by Auth0</p>
                                    <p class="mt-2">
                                        <a routerLink="/auth/logout" class="text-primary hover:underline">
                                            Already logged in? Click here to logout completely
                                        </a>
                                    </p>
                                </div>
                            </div>
                        }
                    </div>
                </div>
            </div>
        </div>
    `
})
export class Login {
    authService = inject(Auth0AuthService);
    isLoggingIn = false;

    loginWithGoogle() {
        this.isLoggingIn = true;
        this.authService.loginWithGoogle();
    }

    login() {
        this.isLoggingIn = true;
        this.authService.login();
    }
}