import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ButtonModule } from 'primeng/button';
import { ApiConfig } from '../../services/api.config';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CardModule } from 'primeng/card';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { AppFloatingConfigurator } from '../../layout/component/app.floatingconfigurator';

@Component({
    selector: 'app-signup',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule, ButtonModule, CheckboxModule, InputTextModule, PasswordModule, CardModule, ProgressSpinnerModule, MessageModule, AppFloatingConfigurator],
    template: `
        <app-floating-configurator class="hidden" />
        <div class="flex h-screen w-full overflow-hidden">
            <!-- Left Branded Panel — hidden on mobile -->
            <div
                class="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden"
                style="background: linear-gradient(135deg, #0f1b2d 0%, #1e3a5f 100%)"
            >
                <!-- Top: Logo + Tagline -->
                <div class="relative z-10">
                    <div class="flex items-center gap-4 mb-6">
                        <img src="veracism.svg" alt="VERACISM" class="h-12 w-auto" style="filter: brightness(0) invert(1)" />
                        <span class="text-3xl font-bold tracking-wide" style="color: #ffffff;">VERACISM</span>
                    </div>
                    <p class="text-blue-100 text-xl font-light leading-relaxed" style="max-width: 28rem">
                        Secure academic document verification powered by blockchain and decentralized storage.
                    </p>
                </div>

                <!-- Center: Feature Highlights -->
                <div class="relative z-10 flex flex-col gap-8">
                    <div class="flex items-start gap-4">
                        <div class="flex items-center justify-center w-12 h-12 rounded-xl" style="background: rgba(255,255,255,0.1)">
                            <i class="pi pi-shield text-blue-300 text-2xl"></i>
                        </div>
                        <div>
                            <h3 class="text-lg font-semibold mb-1" style="color: #ffffff;">Scan &amp; Protect</h3>
                            <p class="text-blue-100 text-sm leading-relaxed">
                                Every document is scanned for threats with ClamAV, YARA, and PDF phishing analysis.
                            </p>
                        </div>
                    </div>

                    <div class="flex items-start gap-4">
                        <div class="flex items-center justify-center w-12 h-12 rounded-xl" style="background: rgba(255,255,255,0.1)">
                            <i class="pi pi-cloud-upload text-blue-300 text-2xl"></i>
                        </div>
                        <div>
                            <h3 class="text-lg font-semibold mb-1" style="color: #ffffff;">Encrypted Storage</h3>
                            <p class="text-blue-100 text-sm leading-relaxed">
                                Documents are encrypted and stored on IPFS/Filecoin for tamper-evident permanence.
                            </p>
                        </div>
                    </div>

                    <div class="flex items-start gap-4">
                        <div class="flex items-center justify-center w-12 h-12 rounded-xl" style="background: rgba(255,255,255,0.1)">
                            <i class="pi pi-verified text-blue-300 text-2xl"></i>
                        </div>
                        <div>
                            <h3 class="text-lg font-semibold mb-1" style="color: #ffffff;">Instant Verification</h3>
                            <p class="text-blue-100 text-sm leading-relaxed">
                                Verify any document's authenticity via CID with blockchain cross-referencing.
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Bottom: Attribution -->
                <div class="relative z-10">
                    <p class="text-xs" style="color: #ffffff;">
                        &copy; {{ currentYear }} VERACISM &mdash; International School Manila
                    </p>
                </div>

                <!-- Decorative circles -->
                <div
                    class="absolute rounded-full opacity-5"
                    style="width: 500px; height: 500px; background: white; top: -150px; right: -150px"
                ></div>
                <div
                    class="absolute rounded-full opacity-5"
                    style="width: 300px; height: 300px; background: white; bottom: -80px; left: -80px"
                ></div>
            </div>

            <!-- Right Signup Panel -->
            <div class="w-full lg:w-1/2 flex items-center justify-center bg-surface-0 dark:bg-surface-900 p-6 sm:p-12 overflow-y-auto">
                <div class="w-full" style="max-width: 28rem">
                    <!-- Logo + Heading -->
                    <div class="text-center mb-8">
                        <img src="veracism.svg" alt="VERACISM" class="h-14 w-auto mx-auto mb-6" />
                        <h1 class="text-surface-900 dark:text-surface-0 text-3xl font-bold mb-2">Create an account</h1>
                        <p class="text-muted-color text-base">Register your organization to get started</p>
                    </div>

                    <div *ngIf="!showConfirmation">
                        <!-- Error Message -->
                        <div *ngIf="errorMessage" class="mb-4">
                            <p-message severity="error" [text]="errorMessage"></p-message>
                        </div>

                        <!-- Success Message -->
                        <div *ngIf="successMessage" class="mb-4">
                            <p-message severity="success" [text]="successMessage"></p-message>
                        </div>

                        <!-- School Name -->
                        <div class="mb-5">
                            <label for="schoolName" class="block text-surface-900 dark:text-surface-0 font-medium mb-2">School Name</label>
                            <input
                                id="schoolName"
                                type="text"
                                [(ngModel)]="schoolName"
                                placeholder="Enter your school or organization name"
                                pInputText
                                class="w-full"
                                style="padding: 0.875rem 1rem;"
                                [disabled]="isLoading" />
                        </div>

                        <!-- Email -->
                        <div class="mb-5">
                            <label for="email" class="block text-surface-900 dark:text-surface-0 font-medium mb-2">Email Address (Google Auth)</label>
                            <input
                                id="email"
                                type="email"
                                [(ngModel)]="email"
                                placeholder="Enter your Google email address"
                                pInputText
                                class="w-full"
                                style="padding: 0.875rem 1rem;"
                                [disabled]="isLoading" />
                        </div>

                        <!-- Full Name -->
                        <div class="mb-6">
                            <label for="fullName" class="block text-surface-900 dark:text-surface-0 font-medium mb-2">Full Name</label>
                            <input
                                id="fullName"
                                type="text"
                                [(ngModel)]="fullName"
                                placeholder="Enter your full name"
                                pInputText
                                class="w-full"
                                style="padding: 0.875rem 1rem;"
                                [disabled]="isLoading" />
                        </div>

                        <!-- Loading Spinner -->
                        <div *ngIf="isLoading" class="text-center mb-5">
                            <p-progressSpinner
                                styleClass="w-12 h-12"
                                strokeWidth="4"
                                animationDuration="1s">
                            </p-progressSpinner>
                            <p class="mt-2 text-muted-color">Creating your account...</p>
                        </div>

                        <!-- Submit -->
                        <button
                            pButton
                            pRipple
                            label="Sign Up"
                            (click)="onSignup()"
                            class="w-full p-4 text-lg mb-5"
                            [disabled]="isLoading || !isFormValid()">
                        </button>

                        <!-- Login Link -->
                        <div class="text-center">
                            <span class="text-muted-color font-medium">Already have an account? </span>
                            <a routerLink="/login" class="font-medium no-underline cursor-pointer text-primary hover:underline">Login</a>
                        </div>
                    </div>

                    <!-- Confirmation State -->
                    <div *ngIf="showConfirmation" class="text-center">
                        <i class="pi pi-check-circle text-6xl text-green-500 mb-4"></i>
                        <h2 class="text-surface-900 dark:text-surface-0 text-2xl font-bold mb-3">Registration Successful!</h2>
                        <p class="text-muted-color mb-5">Your account has been created successfully.</p>

                        <div class="p-4 rounded-lg border border-surface-200 dark:border-surface-700 mb-5 text-left">
                            <h3 class="text-base font-semibold mb-3">Registration Complete</h3>
                            <div class="flex flex-col gap-2 text-sm text-surface-700 dark:text-surface-200">
                                <div><strong>Organization:</strong> {{ schoolName }}</div>
                                <div><strong>Email:</strong> {{ email }}</div>
                                <div class="text-muted-color">Your account is pending admin approval.</div>
                                <div><strong>Next Step:</strong> Complete Google account setup below.</div>
                            </div>
                        </div>

                        <button
                            pButton
                            pRipple
                            label="Continue with Google"
                            icon="pi pi-google"
                            (click)="continueWithGoogle()"
                            class="w-full p-4 text-lg mb-3">
                        </button>

                        <button
                            pButton
                            pRipple
                            label="Skip for Now"
                            routerLink="/login"
                            class="w-full p-button-text p-4 text-lg"
                            severity="secondary"
                            [outlined]="true">
                        </button>
                    </div>

                    <!-- Footer -->
                    <div class="text-center text-xs text-muted-color mt-8">
                        <p>Secured by Auth0</p>
                        <p class="mt-2 hidden">
                            <a routerLink="/auth/logout" class="text-primary hover:underline">
                                Already logged in? Click here to logout completely
                            </a>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class Signup {
    private http = inject(HttpClient);
    private authService = inject(Auth0AuthService);
    private readonly apiUrl = ApiConfig.getEndpoint('users/register');

    currentYear = new Date().getFullYear();
    schoolName: string = '';
    email: string = '';
    fullName: string = '';
    showConfirmation: boolean = false;
    isLoading: boolean = false;
    errorMessage: string = '';
    successMessage: string = '';

    isFormValid(): boolean {
        return this.schoolName.trim().length > 0 &&
            this.email.trim().length > 0 &&
            this.fullName.trim().length > 0 &&
            this.isValidEmail(this.email);
    }

    isValidEmail(email: string): boolean {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    onSignup() {
        this.errorMessage = '';
        this.successMessage = '';

        if (!this.isFormValid()) {
            this.errorMessage = 'Please fill in all fields with valid information.';
            return;
        }

        this.isLoading = true;

        const payload = {
            OrganizationName: this.schoolName,
            EmailAddress: this.email,
            FullName: this.fullName
        };

        console.log('📤 Sending registration request:', payload);

        this.http.post(this.apiUrl, payload).subscribe({
            next: (response: any) => {
                console.log('✅ Registration successful:', response);
                this.successMessage = 'Account created successfully!';
                this.isLoading = false;

                setTimeout(() => {
                    this.showConfirmation = true;
                }, 1500);
            },
            error: (error) => {
                console.error('❌ Registration failed:', error);
                this.isLoading = false;

                if (error.error?.error) {
                    this.errorMessage = error.error.error;
                } else if (error.error?.details) {
                    this.errorMessage = error.error.details;
                } else if (error.status === 0) {
                    this.errorMessage = 'Cannot connect to server. Please ensure the API is running.';
                } else {
                    this.errorMessage = `Registration failed: ${error.statusText || 'Unknown error'}`;
                }
            }
        });
    }

    continueWithGoogle() {
        console.log('🔐 Redirecting to Google OAuth signup with email:', this.email);
        localStorage.setItem('pending_registration_email', this.email);
        this.authService.login();
    }
}
