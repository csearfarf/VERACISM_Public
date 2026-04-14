import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'trust-badges-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div id="tour-security" class="py-20 px-6 lg:px-24 bg-surface-50 dark:bg-surface-900">
            <div class="max-w-screen-xl mx-auto">
                <div class="text-center mb-16">
                    <span class="text-sm font-semibold uppercase tracking-widest mb-4 block text-primary">Security First</span>
                    <h2 class="text-4xl lg:text-5xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                        Enterprise-Grade Security
                    </h2>
                    <p class="text-lg text-surface-600 dark:text-surface-300">
                        Built with security and compliance at the core
                    </p>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <!-- RBAC -->
                    <div class="p-8 bg-surface-0 dark:bg-surface-800 rounded-2xl text-center border border-surface-200 dark:border-surface-700 transition-all duration-300 hover:-translate-y-1 shadow-sm">
                        <div class="flex items-center justify-center mb-6 rounded-xl mx-auto"
                             style="width: 4rem; height: 4rem; background: rgba(99, 102, 241, 0.12);">
                            <i class="pi pi-users" style="font-size: 2rem; color: #6366f1;"></i>
                        </div>
                        <h3 class="text-xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                            Role-Based Access Control
                        </h3>
                        <p class="text-base leading-relaxed text-surface-600 dark:text-surface-300">
                            Granular permissions system with admin and tenant roles.
                            Control who can upload, scan, and access files within your organization.
                        </p>
                    </div>

                    <!-- Audit Logs -->
                    <div class="p-8 bg-surface-0 dark:bg-surface-800 rounded-2xl text-center border border-surface-200 dark:border-surface-700 transition-all duration-300 hover:-translate-y-1 shadow-sm">
                        <div class="flex items-center justify-center mb-6 rounded-xl mx-auto"
                             style="width: 4rem; height: 4rem; background: rgba(6, 182, 212, 0.12);">
                            <i class="pi pi-file-edit" style="font-size: 2rem; color: #06b6d4;"></i>
                        </div>
                        <h3 class="text-xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                            Comprehensive Audit Logs
                        </h3>
                        <p class="text-base leading-relaxed text-surface-600 dark:text-surface-300">
                            Every action is logged and traceable.
                            Monitor uploads, scans, verifications, and user activities for compliance and security.
                        </p>
                    </div>

                    <!-- Tenant Isolation -->
                    <div class="p-8 bg-surface-0 dark:bg-surface-800 rounded-2xl text-center border border-surface-200 dark:border-surface-700 transition-all duration-300 hover:-translate-y-1 shadow-sm">
                        <div class="flex items-center justify-center mb-6 rounded-xl mx-auto"
                             style="width: 4rem; height: 4rem; background: rgba(236, 72, 153, 0.12);">
                            <i class="pi pi-lock" style="font-size: 2rem; color: #ec4899;"></i>
                        </div>
                        <h3 class="text-xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                            Multi-Tenant Isolation
                        </h3>
                        <p class="text-base leading-relaxed text-surface-600 dark:text-surface-300">
                            Complete data isolation between tenants.
                            Your files and scan results remain private to your organization.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class TrustBadgesWidget { }
