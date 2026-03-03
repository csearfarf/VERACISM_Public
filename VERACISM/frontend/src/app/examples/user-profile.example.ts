import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

/**
 * Example component showing how to use AuthService
 * 
 * This demonstrates:
 * - Getting current user
 * - Checking authentication status
 * - Getting user role
 * - Logging out
 */
@Component({
    selector: 'app-user-profile-example',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="card p-4">
            <h2>User Profile Example</h2>
            
            @if (authService.currentUser$ | async; as user) {
                <!-- User is logged in -->
                <div class="user-info">
                    <p><strong>Name:</strong> {{ user.name }}</p>
                    <p><strong>Email:</strong> {{ user.email }}</p>
                    <p><strong>Role:</strong> {{ user.role }}</p>
                    <p><strong>ID:</strong> {{ user.id }}</p>
                    
                    <button 
                        class="btn btn-danger mt-3"
                        (click)="logout()">
                        Logout
                    </button>
                </div>
            } @else {
                <!-- User is not logged in -->
                <div class="text-center">
                    <p>You are not logged in</p>
                    <button 
                        class="btn btn-primary"
                        (click)="login()">
                        Sign in with Google
                    </button>
                </div>
            }
            
            <!-- Authentication Status -->
            <div class="mt-4 p-3 bg-light">
                <h3>Auth Status</h3>
                <p>Is Authenticated: {{ isAuthenticated }}</p>
                <p>User Role: {{ userRole || 'No role' }}</p>
            </div>
            
            <!-- Role-based Content -->
            @if (userRole === 'admin') {
                <div class="mt-3 p-3 bg-success text-white">
                    <h4>Admin Section</h4>
                    <p>This is only visible to admins</p>
                </div>
            }
            
            @if (userRole === 'tenant') {
                <div class="mt-3 p-3 bg-info text-white">
                    <h4>Tenant Section</h4>
                    <p>This is only visible to tenants</p>
                </div>
            }
        </div>
    `,
    styles: [`
        .card {
            max-width: 600px;
            margin: 2rem auto;
            border: 1px solid #ddd;
            border-radius: 8px;
        }
        
        .btn {
            padding: 0.5rem 1rem;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        }
        
        .btn-primary {
            background-color: #007bff;
            color: white;
        }
        
        .btn-danger {
            background-color: #dc3545;
            color: white;
        }
        
        .bg-light {
            background-color: #f8f9fa;
            border-radius: 4px;
        }
    `]
})
export class UserProfileExampleComponent implements OnInit {
    // Inject the AuthService
    authService = inject(AuthService);
    
    // Component properties
    isAuthenticated = false;
    userRole: 'admin' | 'tenant' | null = null;
    
    ngOnInit() {
        // Check authentication status
        this.isAuthenticated = this.authService.isAuthenticated();
        
        // Get user role
        this.userRole = this.authService.getUserRole();
        
        // Subscribe to user changes
        this.authService.currentUser$.subscribe(user => {
            console.log('User changed:', user);
            this.isAuthenticated = !!user;
            this.userRole = user?.role || null;
        });
    }
    
    login() {
        this.authService.loginWithGoogle();
    }
    
    logout() {
        this.authService.logout();
    }
}


// ============================================
// ALTERNATIVE: Using Signals (Angular 16+)
// ============================================

/*
import { Component, inject, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({...})
export class UserProfileExampleComponent {
    authService = inject(AuthService);
    
    // Convert Observable to Signal
    user = toSignal(this.authService.currentUser$);
    
    // Computed signals
    isAuthenticated = computed(() => !!this.user());
    userRole = computed(() => this.user()?.role ?? null);
    isAdmin = computed(() => this.user()?.role === 'admin');
    isTenant = computed(() => this.user()?.role === 'tenant');
    
    login() {
        this.authService.loginWithGoogle();
    }
    
    logout() {
        this.authService.logout();
    }
}
*/


// ============================================
// USAGE IN OTHER COMPONENTS
// ============================================

/*

// 1. Simple authentication check
@Component({...})
export class SomeComponent {
    authService = inject(AuthService);
    
    checkAuth() {
        if (this.authService.isAuthenticated()) {
            console.log('User is logged in!');
        }
    }
}

// 2. Get user data
@Component({...})
export class AnotherComponent {
    authService = inject(AuthService);
    currentUser = this.authService.getCurrentUser();
    
    ngOnInit() {
        console.log('Current user:', this.currentUser);
    }
}

// 3. Role-based logic
@Component({...})
export class RoleBasedComponent {
    authService = inject(AuthService);
    
    ngOnInit() {
        const role = this.authService.getUserRole();
        
        if (role === 'admin') {
            this.loadAdminData();
        } else if (role === 'tenant') {
            this.loadTenantData();
        }
    }
}

// 4. Display user in header
@Component({
    template: `
        @if (authService.currentUser$ | async; as user) {
            <div class="user-menu">
                <img [src]="user.picture" alt="Profile">
                <span>{{ user.name }}</span>
                <button (click)="authService.logout()">Logout</button>
            </div>
        }
    `
})
export class HeaderComponent {
    authService = inject(AuthService);
}

// 5. Conditional rendering based on role
@Component({
    template: `
        @if ((authService.currentUser$ | async)?.role === 'admin') {
            <admin-panel />
        } @else {
            <tenant-panel />
        }
    `
})
export class DashboardComponent {
    authService = inject(AuthService);
}

*/
