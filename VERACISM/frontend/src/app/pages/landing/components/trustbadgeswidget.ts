import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'trust-badges-widget',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="py-12 px-6 lg:px-20 mx-0 lg:mx-20">
            <div class="text-center mb-12">
                <h2 class="text-4xl font-bold text-surface-900 dark:text-surface-0 mb-4">
                    Enterprise-Grade Security
                </h2>
                <p class="text-xl text-muted-color">
                    Built with security and compliance at the core
                </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                <!-- RBAC -->
                <div class="p-8 bg-surface-0 dark:bg-surface-800 border-round-lg shadow-4 text-center">
                    <div class="flex items-center justify-center bg-indigo-100 dark:bg-indigo-900 mb-6 border-circle mx-auto" style="width: 5rem; height: 5rem;">
                        <i class="pi pi-users text-2xl! text-indigo-600 dark:text-indigo-300"></i>
                    </div>
                    <h3 class="text-2xl font-bold text-surface-900 dark:text-surface-0 mb-3">
                        Role-Based Access Control
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300 text-lg">
                        Granular permissions system with admin and tenant roles. 
                        Control who can upload, scan, and access files within your organization.
                    </p>
                </div>

                <!-- Audit Logs -->
                <div class="p-8 bg-surface-0 dark:bg-surface-800 border-round-lg shadow-4 text-center">
                    <div class="flex items-center justify-center bg-cyan-100 dark:bg-cyan-900 mb-6 border-circle mx-auto" style="width: 5rem; height: 5rem;">
                        <i class="pi pi-file-edit text-2xl! text-cyan-600 dark:text-cyan-300"></i>
                    </div>
                    <h3 class="text-2xl font-bold text-surface-900 dark:text-surface-0 mb-3">
                        Comprehensive Audit Logs
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300 text-lg">
                        Every action is logged and traceable. 
                        Monitor uploads, scans, verifications, and user activities for compliance and security.
                    </p>
                </div>

                <!-- Tenant Isolation -->
                <div class="p-8 bg-surface-0 dark:bg-surface-800 border-round-lg shadow-4 text-center">
                    <div class="flex items-center justify-center bg-pink-100 dark:bg-pink-900 mb-6 border-circle mx-auto" style="width: 5rem; height: 5rem;">
                        <i class="pi pi-lock text-2xl! text-pink-600 dark:text-pink-300"></i>
                    </div>
                    <h3 class="text-2xl font-bold text-surface-900 dark:text-surface-0 mb-3">
                        Multi-Tenant Isolation
                    </h3>
                    <p class="text-surface-600 dark:text-surface-300 text-lg">
                        Complete data isolation between tenants. 
                        Your files and scan results remain private to your organization.
                    </p>
                </div>
            </div>
        </div>
    `
})
export class TrustBadgesWidget { }
