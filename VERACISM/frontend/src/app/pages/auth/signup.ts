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

@Component({
    selector: 'app-signup',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule, ButtonModule, CheckboxModule, InputTextModule, PasswordModule, CardModule, ProgressSpinnerModule, MessageModule],
    template: `
        <div class="surface-ground flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden">
            <div class="flex flex-col items-center justify-center">
                <div style="border-radius:56px; padding:0.3rem; background: linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%);">
                    <div class="w-full bg-surface-0 dark:bg-surface-900 py-20 px-8 sm:px-20" style="border-radius:53px">
                        <div class="text-center mb-8">
                            <div class="text-900 text-3xl font-medium mb-3">Sign Up for VERACISM</div>
                            <span class="text-600 font-medium">Create your tenant account to get started</span>
                        </div>

                        <div *ngIf="!showConfirmation">
                            <!-- Error Message -->
                            <div *ngIf="errorMessage" class="mb-4">
                                <p-message severity="error" [text]="errorMessage"></p-message>
                            </div>

                            <!-- Success Message (before confirmation) -->
                            <div *ngIf="successMessage" class="mb-4">
                                <p-message severity="success" [text]="successMessage"></p-message>
                            </div>

                            <div class="mb-5">
                                <label for="schoolName" class="block text-900 text-xl font-medium mb-2">School Name</label>
                                <input 
                                    id="schoolName" 
                                    type="text" 
                                    [(ngModel)]="schoolName"
                                    placeholder="Enter your school or organization name" 
                                    pInputText 
                                    class="w-full md:w-30rem" 
                                    style="padding:1rem"
                                    [disabled]="isLoading" />
                            </div>

                            <div class="mb-5">
                                <label for="email" class="block text-900 text-xl font-medium mb-2">Email Address (Google Auth)</label>
                                <input 
                                    id="email" 
                                    type="email" 
                                    [(ngModel)]="email"
                                    placeholder="Enter your Google email address" 
                                    pInputText 
                                    class="w-full md:w-30rem" 
                                    style="padding:1rem"
                                    [disabled]="isLoading" />
                            </div>

                            <div class="mb-5">
                                <label for="fullName" class="block text-900 text-xl font-medium mb-2">Full Name</label>
                                <input 
                                    id="fullName" 
                                    type="text" 
                                    [(ngModel)]="fullName"
                                    placeholder="Enter your full name" 
                                    pInputText 
                                    class="w-full md:w-30rem" 
                                    style="padding:1rem"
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

                            <button 
                                pButton 
                                pRipple 
                                label="Sign Up" 
                                (click)="onSignup()"
                                class="w-full p-4 text-xl mb-5"
                                [disabled]="isLoading || !isFormValid()"></button>

                            <div class="text-center">
                                <span class="text-600 font-medium">Already have an account? </span>
                                <a routerLink="/login" class="font-medium no-underline text-right cursor-pointer text-primary">Login</a>
                            </div>
                        </div>

                        <div *ngIf="showConfirmation" class="text-center">
                            <i class="pi pi-check-circle text-6xl text-green-500 mb-4"></i>
                            <h2 class="text-900 text-2xl font-medium mb-3">Registration Successful!</h2>
                            <p class="text-600 mb-3">Your account has been created successfully.</p>
                            
                            <div class="bg-blue-50 dark:bg-blue-900 p-4 rounded-lg mb-5 text-left">
                                <h3 class="text-lg font-semibold mb-2">✅ Registration Complete!</h3>
                                <ul class="list-disc list-inside text-sm space-y-2">
                                    <li><strong>Organization:</strong> {{ schoolName }}</li>
                                    <li><strong>Email:</strong> {{ email }}</li>
                                    <li>Your account is pending admin approval</li>
                                    <li><strong>Next Step:</strong> Complete Google account setup</li>
                                </ul>
                            </div>

                            <div class="bg-green-50 dark:bg-green-900 p-4 rounded-lg mb-5">
                                <h3 class="text-lg font-semibold mb-2 text-green-700 dark:text-green-300">🔐 Complete Your Registration</h3>
                                <p class="text-sm mb-3">Click below to sign up with your Google account. This will:</p>
                                <ul class="list-disc list-inside text-sm space-y-1 mb-3">
                                    <li>Create your Auth0 account with Google</li>
                                    <li>Link your email to VERACISM</li>
                                    <li>Enable login once admin approves you</li>
                                </ul>
                            </div>

                            <button 
                                pButton 
                                pRipple 
                                label="Continue with Google" 
                                icon="pi pi-google"
                                (click)="continueWithGoogle()"
                                class="w-full p-4 text-xl mb-3"></button>

                            <button 
                                pButton 
                                pRipple 
                                label="Skip for Now" 
                                routerLink="/login"
                                class="w-full p-button-text p-4 text-xl"></button>
                        </div>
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
        // Reset messages
        this.errorMessage = '';
        this.successMessage = '';

        // Validate form
        if (!this.isFormValid()) {
            this.errorMessage = 'Please fill in all fields with valid information.';
            return;
        }

        this.isLoading = true;

        // Prepare request payload matching backend API
        const payload = {
            OrganizationName: this.schoolName,
            EmailAddress: this.email,
            FullName: this.fullName
        };

        console.log('📤 Sending registration request:', payload);

        // Call backend API
        this.http.post(this.apiUrl, payload).subscribe({
            next: (response: any) => {
                console.log('✅ Registration successful:', response);
                this.successMessage = 'Account created successfully!';
                this.isLoading = false;

                // Show confirmation after brief delay
                setTimeout(() => {
                    this.showConfirmation = true;
                }, 1500);
            },
            error: (error) => {
                console.error('❌ Registration failed:', error);
                this.isLoading = false;

                // Extract error message from API response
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

        // Store email in localStorage so Auth0 Action can verify it
        localStorage.setItem('pending_registration_email', this.email);

        // Use the auth service login method which redirects to Auth0
        this.authService.login();
    }
}
