import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AppFloatingConfigurator } from '../../layout/component/app.floatingconfigurator';

@Component({
    selector: 'app-notfound',
    standalone: true,
    imports: [RouterModule, AppFloatingConfigurator, ButtonModule],
    template: `
        <app-floating-configurator class="hidden" />
        <div class="flex h-screen w-full overflow-hidden">
            <!-- Left Branded Panel -->
            <div
                class="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden"
                style="background: linear-gradient(135deg, #0f1b2d 0%, #1e3a5f 100%)"
            >
                <!-- Top: Logo -->
                <div class="relative z-10">
                    <div class="flex items-center gap-4 mb-6">
                        <img src="veracism.svg" alt="VERACISM" class="h-12 w-auto" style="filter: brightness(0) invert(1)" />
                        <span class="text-3xl font-bold tracking-wide" style="color: #ffffff;">VERACISM</span>
                    </div>
                    <p class="text-blue-100 text-xl font-light leading-relaxed" style="max-width: 28rem">
                        Secure academic document verification powered by blockchain and decentralized storage.
                    </p>
                </div>

                <!-- Center: Big 404 -->
                <div class="relative z-10 text-center">
                    <div class="font-black leading-none mb-4" style="font-size: 10rem; color: rgba(255,255,255,0.08);">404</div>
                    <div class="font-bold text-5xl mb-4" style="color: #ffffff; margin-top: -6rem;">Page Not Found</div>
                    <p class="text-blue-100 text-lg">
                        The page you're looking for doesn't exist or has been moved.
                    </p>
                </div>

                <!-- Bottom: Attribution -->
                <div class="relative z-10">
                    <p class="text-xs" style="color: #ffffff;">
                        &copy; {{ currentYear }} VERACISM &mdash; International School Manila
                    </p>
                </div>

                <!-- Decorative circles -->
                <div class="absolute rounded-full opacity-5"
                     style="width: 500px; height: 500px; background: white; top: -150px; right: -150px"></div>
                <div class="absolute rounded-full opacity-5"
                     style="width: 300px; height: 300px; background: white; bottom: -80px; left: -80px"></div>
            </div>

            <!-- Right Panel -->
            <div class="w-full lg:w-1/2 flex items-center justify-center bg-surface-0 dark:bg-surface-900 p-6 sm:p-12">
                <div class="w-full text-center" style="max-width: 28rem">
                    <!-- Mobile-only logo -->
                    <img src="veracism.svg" alt="VERACISM" class="h-12 w-auto mx-auto mb-8 lg:hidden" />

                    <!-- 404 Badge -->
                    <div class="inline-flex items-center justify-center w-24 h-24 rounded-2xl mb-8"
                         style="background: linear-gradient(135deg, #0f1b2d 0%, #1e3a5f 100%);">
                        <span class="text-4xl font-black" style="color: #ffffff;">404</span>
                    </div>

                    <h1 class="text-surface-900 dark:text-surface-0 text-3xl font-bold mb-3">Oops! Page not found</h1>
                    <p class="text-muted-color text-base mb-10 leading-relaxed">
                        The page you're looking for doesn't exist, was removed, or the link is incorrect.
                    </p>

                    <!-- Quick Links -->
                    <div class="flex flex-col gap-3 mb-10">
                        <a routerLink="/"
                           class="flex items-center gap-4 p-4 rounded-xl border border-surface-200 dark:border-surface-700 hover:border-primary transition-all duration-200 cursor-pointer no-underline text-left">
                            <div class="flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0"
                                 style="background: rgba(59,130,246,0.1);">
                                <i class="pi pi-home" style="color: #3b82f6;"></i>
                            </div>
                            <div>
                                <div class="text-surface-900 dark:text-surface-0 font-semibold text-sm">Go to Homepage</div>
                                <div class="text-muted-color text-xs">Return to the landing page</div>
                            </div>
                            <i class="pi pi-chevron-right text-muted-color ml-auto text-xs"></i>
                        </a>

                        <a routerLink="/login"
                           class="flex items-center gap-4 p-4 rounded-xl border border-surface-200 dark:border-surface-700 hover:border-primary transition-all duration-200 cursor-pointer no-underline text-left">
                            <div class="flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0"
                                 style="background: rgba(34,197,94,0.1);">
                                <i class="pi pi-sign-in" style="color: #22c55e;"></i>
                            </div>
                            <div>
                                <div class="text-surface-900 dark:text-surface-0 font-semibold text-sm">Sign In</div>
                                <div class="text-muted-color text-xs">Access your VERACISM dashboard</div>
                            </div>
                            <i class="pi pi-chevron-right text-muted-color ml-auto text-xs"></i>
                        </a>

                        <a routerLink="/verify"
                           class="flex items-center gap-4 p-4 rounded-xl border border-surface-200 dark:border-surface-700 hover:border-primary transition-all duration-200 cursor-pointer no-underline text-left">
                            <div class="flex items-center justify-center w-10 h-10 rounded-lg flex-shrink-0"
                                 style="background: rgba(168,85,247,0.1);">
                                <i class="pi pi-verified" style="color: #a855f7;"></i>
                            </div>
                            <div>
                                <div class="text-surface-900 dark:text-surface-0 font-semibold text-sm">Verify a Document</div>
                                <div class="text-muted-color text-xs">Check document authenticity by CID</div>
                            </div>
                            <i class="pi pi-chevron-right text-muted-color ml-auto text-xs"></i>
                        </a>
                    </div>

                    <!-- Back Button -->
                    <p-button label="Go Back" icon="pi pi-arrow-left" (onClick)="goBack()" styleClass="w-full" />
                </div>
            </div>
        </div>
    `
})
export class Notfound {
    currentYear = new Date().getFullYear();

    goBack() {
        window.history.back();
    }
}
