import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';

/**
 * Debug component to check Auth0 token and role
 * Add this to your app to see what's in the token
 * 
 * Usage: Add to a route or test page
 */
@Component({
    selector: 'app-auth-debug',
    standalone: true,
    imports: [CommonModule, ButtonModule, CardModule],
    template: `
        <div class="container mx-auto p-4 max-w-4xl">
            <p-card header="🔍 Auth0 Debug Information">
                
                <h3 class="text-xl font-bold mb-4">Authentication Status</h3>
                
                <div class="mb-4">
                    <strong>Is Authenticated:</strong>
                    @if (authService.isAuthenticated$ | async; as isAuth) {
                        <span class="ml-2" [class]="isAuth ? 'text-green-600' : 'text-red-600'">
                            {{ isAuth ? '✓ Yes' : '✗ No' }}
                        </span>
                    }
                </div>

                <div class="mb-4">
                    <strong>Is Loading:</strong>
                    @if (authService.isLoading$ | async; as isLoading) {
                        <span class="ml-2">{{ isLoading ? 'Yes' : 'No' }}</span>
                    }
                </div>

                <hr class="my-4">

                <h3 class="text-xl font-bold mb-4">User Information</h3>
                
                @if (authService.user$ | async; as user) {
                    <div class="space-y-2 mb-4">
                        <div><strong>Name:</strong> {{ user.name }}</div>
                        <div><strong>Email:</strong> {{ user.email }}</div>
                        <div><strong>Sub (ID):</strong> <code class="text-xs">{{ user.sub }}</code></div>
                        <div>
                            <strong>Picture:</strong>
                            @if (user.picture) {
                                <img [src]="user.picture" alt="Profile" class="w-12 h-12 rounded-full inline-block ml-2">
                            }
                        </div>
                    </div>
                } @else {
                    <p class="text-gray-500 mb-4">No user data available</p>
                }

                <hr class="my-4">

                <h3 class="text-xl font-bold mb-4">Role Information</h3>
                
                @if (authService.getUserRole() | async; as role) {
                    <div class="mb-4">
                        <strong>Detected Role:</strong>
                        <span class="ml-2 px-3 py-1 rounded" 
                              [class]="role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'">
                            {{ role }}
                        </span>
                    </div>
                    
                    <div class="mb-4">
                        <strong>Expected Redirect:</strong>
                        <span class="ml-2 font-mono">{{ role === 'admin' ? '/admin' : '/tenant' }}</span>
                    </div>
                } @else {
                    <div class="p-4 bg-yellow-50 border border-yellow-200 rounded">
                        <p class="text-yellow-800">⚠️ <strong>No role detected in token!</strong></p>
                        <p class="text-sm mt-2">This means:</p>
                        <ul class="list-disc ml-6 text-sm mt-1">
                            <li>Auth0 Action is not set up</li>
                            <li>Auth0 Action is not deployed</li>
                            <li>Auth0 Action is not added to Login Flow</li>
                            <li>User doesn't have role in app_metadata</li>
                        </ul>
                        <p class="text-sm mt-2">See <code>AUTH0_ROLE_SETUP.md</code> for instructions.</p>
                    </div>
                }

                <hr class="my-4">

                <h3 class="text-xl font-bold mb-4">Token Claims (Raw)</h3>
                
                @if (authService.getIdTokenClaims() | async; as claims) {
                    <div>
                        <p class="text-sm mb-2">Full token claims:</p>
                        <pre class="bg-gray-800 text-green-400 p-4 rounded overflow-auto text-xs">{{ claims | json }}</pre>
                        
                        <div class="mt-4 p-4 bg-blue-50 border border-blue-200 rounded">
                            <p class="font-bold mb-2">🔍 Looking for custom claims:</p>
                            <div class="text-sm space-y-1">
                                <div>
                                    <code>https://veracism.com/role</code>: 
                                    <strong>{{ claims['https://veracism.com/role'] || '❌ Not Found' }}</strong>
                                </div>
                                <div>
                                    <code>https://veracism.com/roles</code>: 
                                    <strong>{{ claims['https://veracism.com/roles'] || '❌ Not Found' }}</strong>
                                </div>
                            </div>
                            
                            @if (!claims['https://veracism.com/role']) {
                                <div class="mt-3 p-3 bg-red-50 border border-red-200 rounded">
                                    <p class="text-red-800 text-sm">
                                        ❌ <strong>Custom role claim is missing!</strong>
                                    </p>
                                    <p class="text-xs mt-1">
                                        You need to create an Auth0 Action to add the role to the token.
                                    </p>
                                </div>
                            } @else {
                                <div class="mt-3 p-3 bg-green-50 border border-green-200 rounded">
                                    <p class="text-green-800 text-sm">
                                        ✅ <strong>Role claim found!</strong> Everything is configured correctly.
                                    </p>
                                </div>
                            }
                        </div>
                    </div>
                } @else {
                    <p class="text-gray-500">No token claims available</p>
                }

                <hr class="my-4">

                <h3 class="text-xl font-bold mb-4">Actions</h3>
                
                <div class="flex gap-3">
                    <button 
                        pButton 
                        label="Test Admin Redirect" 
                        icon="pi pi-arrow-right"
                        (click)="testRedirect('admin')">
                    </button>
                    
                    <button 
                        pButton 
                        label="Test Tenant Redirect" 
                        icon="pi pi-arrow-right"
                        severity="secondary"
                        (click)="testRedirect('tenant')">
                    </button>
                    
                    <button 
                        pButton 
                        label="Refresh Page" 
                        icon="pi pi-refresh"
                        severity="info"
                        (click)="refresh()">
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

            <div class="mt-4 p-4 bg-gray-50 rounded">
                <h4 class="font-bold mb-2">💡 Tips:</h4>
                <ul class="list-disc ml-6 text-sm space-y-1">
                    <li>If role is missing, set up Auth0 Action (see AUTH0_ROLE_SETUP.md)</li>
                    <li>After setting up Action, logout and login again</li>
                    <li>Old tokens won't have the role - you must re-authenticate</li>
                    <li>Check Auth0 Dashboard → Monitoring → Logs for Action execution</li>
                </ul>
            </div>
        </div>
    `
})
export class AuthDebugComponent {
    authService = inject(Auth0AuthService);

    testRedirect(role: 'admin' | 'tenant') {
        const path = role === 'admin' ? '/admin' : '/tenant';
        window.location.href = path;
    }

    refresh() {
        window.location.reload();
    }
}
