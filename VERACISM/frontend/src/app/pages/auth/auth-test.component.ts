import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Auth0AuthService } from '../../services/auth0-auth.service';
import { Auth0DiagnosticService } from '../../services/auth0-diagnostic.service';
import { ConfigService } from '../../services/config.service';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { SkeletonModule } from 'primeng/skeleton';

interface TestResult {
    name: string;
    status: 'pending' | 'success' | 'error';
    message: string;
    details?: string;
}

@Component({
    selector: 'app-auth-test',
    standalone: true,
    imports: [CommonModule, ButtonModule, CardModule, ToastModule, SkeletonModule],
    providers: [MessageService],
    template: `
        <div class="p-6 max-w-4xl mx-auto">
            <p-toast></p-toast>
            
            <div class="mb-6">
                <h1 class="text-3xl font-bold mb-2">Auth0 Integration Test</h1>
                <p class="text-muted-color">Test and validate Auth0 configuration</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <p-card>
                    <ng-template pTemplate="header">
                        <div class="p-4 bg-blue-50 dark:bg-blue-900">
                            <p class="font-semibold">User Info</p>
                        </div>
                    </ng-template>
                    
                    @if (authService.user$ | async; as user) {
                        <div class="space-y-2">
                            <p><strong>Email:</strong> {{ user.email }}</p>
                            <p><strong>Name:</strong> {{ user.name }}</p>
                            <p><strong>Sub:</strong> <code class="text-xs">{{ user.sub }}</code></p>
                        </div>
                    } @else {
                        <p class="text-muted-color">Not authenticated</p>
                    }
                </p-card>

                <p-card>
                    <ng-template pTemplate="header">
                        <div class="p-4 bg-purple-50 dark:bg-purple-900">
                            <p class="font-semibold">User Role</p>
                        </div>
                    </ng-template>
                    
                    @if (authService.getUserRole() | async; as role) {
                        <div class="space-y-2">
                            <p>
                                <strong>Role:</strong> 
                                <span class="px-2 py-1 rounded text-sm"
                                      [class]="role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'">
                                    {{ role || 'None' }}
                                </span>
                            </p>
                        </div>
                    } @else {
                        <p class="text-muted-color">Loading role...</p>
                    }
                </p-card>
            </div>

            <!-- Test Results -->
            <p-card class="mb-6">
                <ng-template pTemplate="header">
                    <div class="p-4 bg-green-50 dark:bg-green-900">
                        <p class="font-semibold">Test Results</p>
                    </div>
                </ng-template>

                @if (testResults.length === 0) {
                    <p class="text-muted-color text-center py-8">Click "Run Tests" to start validation</p>
                } @else {
                    <div class="space-y-3">
                        @for (result of testResults; track result.name) {
                            <div class="p-3 rounded border"
                                 [class]="getResultClass(result.status)">
                                <div class="flex items-start gap-3">
                                    <div class="text-xl mt-1">
                                        @switch(result.status) {
                                            @case('pending') {
                                                <i class="pi pi-spin pi-spinner text-blue-500"></i>
                                            }
                                            @case('success') {
                                                <i class="pi pi-check text-green-500"></i>
                                            }
                                            @case('error') {
                                                <i class="pi pi-times text-red-500"></i>
                                            }
                                        }
                                    </div>
                                    <div class="flex-1">
                                        <p class="font-semibold">{{ result.name }}</p>
                                        <p class="text-sm text-muted-color">{{ result.message }}</p>
                                        @if (result.details) {
                                            <details class="mt-2 cursor-pointer">
                                                <summary class="text-xs text-blue-600 dark:text-blue-400">
                                                    View details
                                                </summary>
                                                <pre class="mt-2 p-2 bg-gray-100 dark:bg-gray-800 rounded text-xs overflow-auto">{{ result.details }}</pre>
                                            </details>
                                        }
                                    </div>
                                </div>
                            </div>
                        }
                    </div>
                }
            </p-card>

            <!-- Action Buttons -->
            <div class="flex flex-wrap gap-3 justify-end">
                <p-button 
                    label="Inspect LocalStorage" 
                    icon="pi pi-folder-open"
                    [loading]="loading"
                    (click)="inspectStorage()"
                    severity="info">
                </p-button>

                <p-button 
                    label="Compare Configs" 
                    icon="pi pi-bars"
                    [loading]="loading"
                    (click)="compareConfigs()"
                    severity="info">
                </p-button>

                <p-button 
                    label="Run Tests" 
                    icon="pi pi-play"
                    [loading]="loading"
                    (click)="runTests()"
                    severity="success">
                </p-button>
            </div>
        </div>
    `,
    styles: [`
        :host ::ng-deep {
            .p-card {
                background: var(--surface-card);
                border: 1px solid var(--surface-border);
            }
        }
    `]
})
export class AuthTestComponent implements OnInit {
    authService = inject(Auth0AuthService);
    private diagnosticService = inject(Auth0DiagnosticService);
    private http = inject(HttpClient);
    private messageService = inject(MessageService);

    testResults: TestResult[] = [];
    loading = false;

    ngOnInit(): void {
        console.log('🧪 Auth Test Component Initialized');
    }

    runTests(): void {
        this.testResults = [];
        this.loading = true;

        // Test 1: Check authentication
        this.testResults.push({
            name: 'Authentication Status',
            status: 'pending',
            message: 'Checking if user is authenticated...'
        });

        this.authService.isAuthenticated$.subscribe(isAuth => {
            this.testResults[0] = {
                name: 'Authentication Status',
                status: isAuth ? 'success' : 'error',
                message: isAuth ? 'User is authenticated' : 'User is not authenticated'
            };
        });

        // Test 2: Get access token
        this.testResults.push({
            name: 'Access Token',
            status: 'pending',
            message: 'Requesting access token...'
        });

        this.authService.getAccessToken().subscribe({
            next: (token) => {
                const decoded = this.decodeToken(token);
                this.testResults[1] = {
                    name: 'Access Token',
                    status: 'success',
                    message: `Token obtained (${token.substring(0, 20)}...)`,
                    details: JSON.stringify(decoded, null, 2)
                };

                // Test 3: Validate audience
                this.testResults.push({
                    name: 'Token Audience',
                    status: decoded.aud === 'https://api.veracism.com' ? 'success' : 'error',
                    message: `Audience: ${decoded.aud || 'MISSING'}`,
                    details: `Expected: https://api.veracism.com\nActual: ${decoded.aud || 'MISSING'}`
                });

                // Test 4: API call
                this.testApiCall();
            },
            error: (err) => {
                this.testResults[1] = {
                    name: 'Access Token',
                    status: 'error',
                    message: `Failed to get token: ${err.message}`,
                    details: JSON.stringify(err, null, 2)
                };
                this.loading = false;
            }
        });
    }

    private testApiCall(): void {
        this.testResults.push({
            name: 'API Health Check',
            status: 'pending',
            message: 'Calling /api/scan/health...'
        });

        const apiUrl = inject(ConfigService).apiUrl;
        this.http.get(`${apiUrl}/scan/health`).subscribe({
            next: (response) => {
                this.testResults[3] = {
                    name: 'API Health Check',
                    status: 'success',
                    message: 'API is healthy and token is valid',
                    details: JSON.stringify(response, null, 2)
                };
                this.loading = false;
                this.messageService.add({
                    severity: 'success',
                    summary: 'All Tests Passed',
                    detail: 'Auth0 integration is working correctly',
                    life: 3000
                });
            },
            error: (err) => {
                this.testResults[3] = {
                    name: 'API Health Check',
                    status: 'error',
                    message: `API call failed (${err.status}): ${err.statusText}`,
                    details: err.error ? JSON.stringify(err.error, null, 2) : err.message
                };
                this.loading = false;
                this.messageService.add({
                    severity: 'error',
                    summary: 'API Test Failed',
                    detail: `Status ${err.status}: ${err.statusText}`,
                    life: 5000
                });
            }
        });
    }

    inspectStorage(): void {
        console.clear();
        this.diagnosticService.inspectLocalStorage();
        this.messageService.add({
            severity: 'info',
            summary: 'Storage Inspection',
            detail: 'Check browser console (F12) for localStorage contents',
            life: 3000
        });
    }

    compareConfigs(): void {
        console.clear();
        this.diagnosticService.compareConfigurations();
        this.messageService.add({
            severity: 'info',
            summary: 'Configuration Comparison',
            detail: 'Check browser console (F12) for configuration details',
            life: 3000
        });
    }

    private decodeToken(token: string): any {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) return null;
            return JSON.parse(atob(parts[1]));
        } catch (e) {
            return null;
        }
    }

    getResultClass(status: string): string {
        switch (status) {
            case 'success':
                return 'bg-green-50 dark:bg-green-900 border-green-200 dark:border-green-700';
            case 'error':
                return 'bg-red-50 dark:bg-red-900 border-red-200 dark:border-red-700';
            case 'pending':
                return 'bg-blue-50 dark:bg-blue-900 border-blue-200 dark:border-blue-700';
            default:
                return 'bg-gray-50 dark:bg-gray-900';
        }
    }
}
