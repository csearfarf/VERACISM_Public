import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { AvatarModule } from 'primeng/avatar';
import { BadgeModule } from 'primeng/badge';

/**
 * Example component showing Auth0 usage
 * 
 * Demonstrates:
 * - User authentication status
 * - User profile display
 * - Role-based content
 * - Login/Logout
 */
@Component({
    selector: 'app-auth0-example',
    standalone: true,
    imports: [CommonModule, ButtonModule, CardModule, AvatarModule, BadgeModule],
    template: `
        <div class="container mx-auto p-4 max-w-4xl">
            <h1 class="text-3xl font-bold mb-6 text-center">Auth0 Integration Example</h1>

            <!-- Loading State -->
            @if (authService.isLoading$ | async) {
                <p-card>
                    <div class="text-center py-8">
                        <i class="pi pi-spin pi-spinner text-4xl text-primary"></i>
                        <p class="mt-4">Loading authentication...</p>
                    </div>
                </p-card>
            }

            <!-- Not Authenticated -->
            @if ((authService.isAuthenticated$ | async) === false) {
                <p-card header="Please Sign In">
                    <div class="text-center py-8">
                        <i class="pi pi-lock text-6xl text-gray-400 mb-4"></i>
                        <p class="mb-6 text-lg">You need to sign in to access this content</p>
                        <button 
                            pButton 
                            label="Sign in with Google" 
                            icon="pi pi-google"
                            severity="primary"
                            size="large"
                            (click)="authService.loginWithGoogle()">
                        </button>
                        <div class="mt-4">
                            <button 
                                pButton 
                                label="Sign in with Auth0" 
                                icon="pi pi-sign-in"
                                severity="secondary"
                                (click)="authService.login()">
                            </button>
                        </div>
                    </div>
                </p-card>
            }

            <!-- Authenticated -->
            @if ((authService.isAuthenticated$ | async) === true) {
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    <!-- User Profile Card -->
                    <p-card header="User Profile">
                        @if (authService.user$ | async; as user) {
                            <div class="flex flex-col items-center text-center">
                                @if (user.picture) {
                                    <img 
                                        [src]="user.picture" 
                                        alt="Profile" 
                                        class="w-24 h-24 rounded-full mb-4 border-4 border-primary">
                                } @else {
                                    <p-avatar 
                                        [label]="user.name?.charAt(0)" 
                                        size="xlarge" 
                                        shape="circle"
                                        styleClass="mb-4">
                                    </p-avatar>
                                }
                                
                                <h3 class="text-xl font-bold mb-2">{{ user.name }}</h3>
                                <p class="text-gray-600 mb-4">{{ user.email }}</p>
                                
                                @if (authService.getUserRole() | async; as role) {
                                    <p-badge 
                                        [value]="role === 'admin' ? 'ADMIN' : 'TENANT'" 
                                        [severity]="role === 'admin' ? 'danger' : 'info'"
                                        [style]="{'font-size': '1rem', 'padding': '0.5rem 1rem'}">
                                    </p-badge>
                                }
                            </div>
                        }
                    </p-card>

                    <!-- Authentication Info Card -->
                    <p-card header="Authentication Info">
                        <div class="space-y-4">
                            <div class="flex items-center justify-between">
                                <span class="font-semibold">Status:</span>
                                <span class="flex items-center text-green-600">
                                    <i class="pi pi-check-circle mr-2"></i>
                                    Authenticated
                                </span>
                            </div>
                            
                            <div class="flex items-center justify-between">
                                <span class="font-semibold">Provider:</span>
                                <span>Auth0</span>
                            </div>
                            
                            @if (authService.getUserRole() | async; as role) {
                                <div class="flex items-center justify-between">
                                    <span class="font-semibold">Role:</span>
                                    <span class="capitalize">{{ role }}</span>
                                </div>
                            }
                            
                            <div class="flex items-center justify-between">
                                <span class="font-semibold">User ID:</span>
                                @if (authService.user$ | async; as user) {
                                    <span class="text-xs font-mono">{{ user.sub }}</span>
                                }
                            </div>
                        </div>
                    </p-card>

                    <!-- Admin Content (Only for Admins) -->
                    @if ((authService.isAdmin() | async) === true) {
                        <p-card 
                            header="Admin Dashboard" 
                            styleClass="border-red-500 border-2">
                            <div class="space-y-4">
                                <div class="flex items-center text-red-600">
                                    <i class="pi pi-shield text-2xl mr-3"></i>
                                    <span class="font-bold">Admin Access Granted</span>
                                </div>
                                <p class="text-gray-600">
                                    You have administrator privileges. You can access all admin features.
                                </p>
                                <button 
                                    pButton 
                                    label="Go to Admin Panel" 
                                    icon="pi pi-cog"
                                    severity="danger"
                                    routerLink="/admin">
                                </button>
                            </div>
                        </p-card>
                    }

                    <!-- Tenant Content (Only for Tenants) -->
                    @if ((authService.isTenant() | async) === true) {
                        <p-card 
                            header="Tenant Dashboard" 
                            styleClass="border-blue-500 border-2">
                            <div class="space-y-4">
                                <div class="flex items-center text-blue-600">
                                    <i class="pi pi-user text-2xl mr-3"></i>
                                    <span class="font-bold">Tenant Access</span>
                                </div>
                                <p class="text-gray-600">
                                    Welcome! You have tenant-level access to the platform.
                                </p>
                                <button 
                                    pButton 
                                    label="Go to Tenant Panel" 
                                    icon="pi pi-home"
                                    severity="info"
                                    routerLink="/tenant">
                                </button>
                            </div>
                        </p-card>
                    }

                    <!-- Actions Card -->
                    <p-card header="Actions" styleClass="md:col-span-2">
                        <div class="flex flex-wrap gap-3 justify-center">
                            <button 
                                pButton 
                                label="View Profile" 
                                icon="pi pi-user"
                                severity="secondary">
                            </button>
                            
                            <button 
                                pButton 
                                label="Settings" 
                                icon="pi pi-cog"
                                severity="secondary">
                            </button>
                            
                            <button 
                                pButton 
                                label="Logout" 
                                icon="pi pi-sign-out"
                                severity="danger"
                                (click)="authService.logout()">
                            </button>
                        </div>
                    </p-card>

                </div>
            }

            <!-- Token Info (for debugging) -->
            @if ((authService.isAuthenticated$ | async) === true) {
                <div class="mt-6">
                    <p-card header="Debug Info" styleClass="bg-gray-50">
                        <details>
                            <summary class="cursor-pointer font-bold mb-2">
                                View Token Claims (for developers)
                            </summary>
                            <pre class="bg-gray-800 text-green-400 p-4 rounded overflow-auto text-xs">{{ authService.getIdTokenClaims() | async | json }}</pre>
                        </details>
                    </p-card>
                </div>
            }
        </div>
    `,
    styles: [`
        :host ::ng-deep {
            .p-card {
                box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            }
            
            .p-card-header {
                font-size: 1.25rem;
                font-weight: 600;
            }
        }
    `]
})
export class Auth0ExampleComponent {
    authService = inject(Auth0AuthService);
}
