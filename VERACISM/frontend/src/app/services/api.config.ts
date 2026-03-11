/**
 * API Configuration Service
 * Manages API endpoints for both development and production environments
 * Now uses runtime configuration from config.json
 */

import { Injectable, inject } from '@angular/core';
import { ConfigService } from './config.service';

@Injectable({
    providedIn: 'root'
})
export class ApiConfig {
    private configService = inject(ConfigService);

    private static readonly FALLBACK_API = 'https://sb-api.ismanila.org/Veracism';

    /**
     * Get the base API URL from runtime configuration
     */
    getApiBaseUrl(): string {
        try {
            const config = this.configService.getConfig();
            return config.apiUrl;
        } catch (error) {
            console.warn('⚠️ Config not loaded, using fallback API URL');
            return ApiConfig.FALLBACK_API + '/api';
        }
    }

    /**
     * Static method for backward compatibility
     * @deprecated Use instance method getApiBaseUrl() instead
     */
    static getApiBaseUrl(): string {
        return ApiConfig.FALLBACK_API;
    }

    /**
     * Get a full API endpoint URL
     * @param endpoint - The endpoint path (e.g., 'users', 'files/123')
     */
    getEndpoint(endpoint: string): string {
        const baseUrl = this.getApiBaseUrl();
        // Remove leading slash if present
        const cleanEndpoint = endpoint.startsWith('/') ? endpoint.substring(1) : endpoint;

        // If baseUrl already ends with /api, don't add it again
        if (baseUrl.endsWith('/api')) {
            return `${baseUrl}/${cleanEndpoint}`;
        }
        return `${baseUrl}/api/${cleanEndpoint}`;
    }

    /**
     * Static method for backward compatibility
     * @deprecated Use instance method getEndpoint() instead
     */
    static getEndpoint(endpoint: string): string {
        const baseUrl = ApiConfig.getApiBaseUrl();
        const cleanEndpoint = endpoint.startsWith('/') ? endpoint.substring(1) : endpoint;
        return `${baseUrl}/api/${cleanEndpoint}`;
    }

    /**
     * Check if we're in development mode
     */
    static isDevelopment(): boolean {
        return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    }

    /**
     * Check if we're in production mode
     */
    static isProduction(): boolean {
        return !this.isDevelopment();
    }

    /**
     * Get Auth0 audience for current environment
     */
    static getAuth0Audience(): string {
        if (this.isDevelopment()) {
            // For development, you might use a different audience
            // Or you can use the same as production
            return 'https://localhost:5001';
        }
        return 'https://api.ismanila.org/veracism';
    }
}
