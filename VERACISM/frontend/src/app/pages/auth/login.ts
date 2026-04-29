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

            <!-- Right Login Panel -->
            <div class="w-full lg:w-1/2 flex items-center justify-center bg-surface-0 dark:bg-surface-900 p-6 sm:p-12">
                <div class="w-full" style="max-width: 28rem">
                    <!-- Logo + Heading -->
                    <div class="text-center mb-10">
                        <img src="veracism.svg" alt="VERACISM" class="h-14 w-auto mx-auto mb-6" style="height: 11rem;" />
                        <h1 class="text-surface-900 dark:text-surface-0 text-3xl font-bold mb-2">Welcome back! </h1>
                        <p class="text-muted-color text-base">Sign in to continue to VERACISM</p>
                    </div>

                    @if (authService.isLoading$ | async) {
                        <div class="text-center py-12">
                            <p-progressSpinner
                                styleClass="w-16 h-16"
                                strokeWidth="4"
                                animationDuration="1s">
                            </p-progressSpinner>
                            <p class="mt-4 text-muted-color">Authenticating...</p>
                        </div>
                    } @else {
                        <div>
                            <!-- Google Login Button -->
                            <button
                                pButton
                                pRipple
                                label="Continue with Google"
                                icon="pi pi-google"
                                (click)="loginWithGoogle()"
                                class="w-full p-4 text-lg mb-6"
                                [disabled]="isLoggingIn">
                            </button>

                            <!-- Hidden divider (kept for future use) -->
                            <div class="hidden flex items-center gap-3 mb-4">
                                <div class="flex-1 border-t border-surface-200 dark:border-surface-700"></div>
                                <span class="text-muted-color text-sm">OR</span>
                                <div class="flex-1 border-t border-surface-200 dark:border-surface-700"></div>
                            </div>

                            <!-- Sign Up Link -->
                            <div class="text-center mb-8">
                                <span class="text-muted-color font-medium">Don't have an account? </span>
                                <a routerLink="/signup" class="font-medium no-underline cursor-pointer text-primary hover:underline">Sign up</a>
                            </div>

                            <!-- Divider -->
                            <div class="border-t border-surface-200 dark:border-surface-700 mb-6"></div>

                            <!-- Role Information Box -->
                            <div class="p-4 rounded-lg border border-surface-200 dark:border-surface-700 hidden">
                                <p class="text-sm text-muted-color mb-3 font-semibold text-center">After authentication, you will be redirected to:</p>
                                <div class="flex flex-col gap-2">
                                    <div class="flex items-center gap-3 text-sm">
                                        <i class="pi pi-shield text-primary"></i>
                                        <span class="text-surface-700 dark:text-surface-200"><strong>Admin role</strong> &rarr; /admin</span>
                                    </div>
                                    <div class="flex items-center gap-3 text-sm">
                                        <i class="pi pi-user text-primary"></i>
                                        <span class="text-surface-700 dark:text-surface-200"><strong>Tenant role</strong> &rarr; /tenant</span>
                                    </div>
                                </div>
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
                    }
                </div>
            </div>
        </div>
    `
})
export class Login {
    authService = inject(Auth0AuthService);
    isLoggingIn = false;
    currentYear = new Date().getFullYear();

    loginWithGoogle() {
        this.isLoggingIn = true;
        this.authService.loginWithGoogle();
    }

    login() {
        this.isLoggingIn = true;
        this.authService.login();
    }
}
