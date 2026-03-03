import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';

interface LoginResponse {
    token: string;
    user: {
        id: string;
        email: string;
        name: string;
        role: 'admin' | 'tenant';
        picture?: string;
    };
}

interface DecodedToken {
    sub: string;
    email: string;
    name: string;
    role: 'admin' | 'tenant';
    exp: number;
    iat: number;
}

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private http = inject(HttpClient);
    private router = inject(Router);
    
    // Replace with your backend API URL
    private apiUrl = 'http://localhost:3000/api/auth';
    
    private currentUserSubject = new BehaviorSubject<any>(null);
    public currentUser$ = this.currentUserSubject.asObservable();

    constructor() {
        // Load user from token on app init
        const token = this.getToken();
        if (token && !this.isTokenExpired(token)) {
            this.setUserFromToken(token);
        }
    }

    /**
     * Google OAuth Login
     * This initiates Google OAuth flow via your backend
     */
    loginWithGoogle(): void {
        // Option 1: Redirect to backend OAuth endpoint
        window.location.href = `${this.apiUrl}/google`;
        
        // Your backend should redirect back to: /auth/callback?token=xxx
        // Then handle the callback in your Angular route
    }

    /**
     * Handle OAuth callback (after Google redirects back)
     * Call this from your callback component
     */
    handleOAuthCallback(token: string): void {
        this.setToken(token);
        this.setUserFromToken(token);
        
        // Redirect based on role
        const role = this.getUserRole();
        if (role === 'admin') {
            this.router.navigate(['/admin']);
        } else {
            this.router.navigate(['/tenant']);
        }
    }

    /**
     * Traditional email/password login (if needed)
     */
    login(email: string, password: string): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, password })
            .pipe(
                tap(response => {
                    this.setToken(response.token);
                    this.setUserFromToken(response.token);
                    
                    // Redirect based on role
                    if (response.user.role === 'admin') {
                        this.router.navigate(['/admin']);
                    } else {
                        this.router.navigate(['/tenant']);
                    }
                })
            );
    }

    /**
     * Logout user
     */
    logout(): void {
        localStorage.removeItem('token');
        this.currentUserSubject.next(null);
        this.router.navigate(['/login']);
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean {
        const token = this.getToken();
        return !!token && !this.isTokenExpired(token);
    }

    /**
     * Get user role from token
     */
    getUserRole(): 'admin' | 'tenant' | null {
        const token = this.getToken();
        if (!token) return null;
        
        try {
            const decoded = jwtDecode<DecodedToken>(token);
            return decoded.role;
        } catch {
            return null;
        }
    }

    /**
     * Get current user data
     */
    getCurrentUser(): any {
        return this.currentUserSubject.value;
    }

    /**
     * Get JWT token from localStorage
     */
    getToken(): string | null {
        return localStorage.getItem('token');
    }

    /**
     * Store JWT token
     */
    private setToken(token: string): void {
        localStorage.setItem('token', token);
    }

    /**
     * Decode and set user from token
     */
    private setUserFromToken(token: string): void {
        try {
            const decoded = jwtDecode<DecodedToken>(token);
            this.currentUserSubject.next({
                id: decoded.sub,
                email: decoded.email,
                name: decoded.name,
                role: decoded.role
            });
        } catch (error) {
            console.error('Failed to decode token:', error);
            this.logout();
        }
    }

    /**
     * Check if token is expired
     */
    private isTokenExpired(token: string): boolean {
        try {
            const decoded = jwtDecode<DecodedToken>(token);
            const expirationDate = new Date(decoded.exp * 1000);
            return expirationDate < new Date();
        } catch {
            return true;
        }
    }
}
