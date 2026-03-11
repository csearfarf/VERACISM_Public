import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface AppConfig {
    apiUrl: string;
    production: boolean;
    auth0: {
        domain: string;
        clientId: string;
        audience: string;
    };
}

@Injectable({
    providedIn: 'root'
})
export class ConfigService {
    private config: AppConfig | null = null;

    constructor(private http: HttpClient) { }

    async loadConfig(): Promise<AppConfig> {
        if (this.config) {
            return this.config;
        }

        try {
            this.config = await firstValueFrom(
                this.http.get<AppConfig>('/assets/config.json')
            );
            console.log('✅ Configuration loaded:', this.config);
            return this.config;
        } catch (error) {
            console.error('❌ Failed to load configuration:', error);
            // Fallback to default configuration
            this.config = {
                apiUrl: 'https://sb-api.ismanila.org/Veracism/api',
                production: true,
                auth0: {
                    domain: 'dev-df03w7lkrgppd8h0.us.auth0.com',
                    clientId: 'Dzqo8DnIxgepKk1JzAZOhcWJ7RdOxsax',
                    audience: 'https://api.ismanila.org/veracism'
                }
            };
            return this.config;
        }
    }

    getConfig(): AppConfig {
        if (!this.config) {
            throw new Error('Configuration not loaded. Call loadConfig() first.');
        }
        return this.config;
    }

    get apiUrl(): string {
        return this.getConfig().apiUrl;
    }

    get auth0Config() {
        return this.getConfig().auth0;
    }
}
