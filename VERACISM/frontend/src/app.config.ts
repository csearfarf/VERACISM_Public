import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, APP_INITIALIZER } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, withEnabledBlockingInitialNavigation, withInMemoryScrolling } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { providePrimeNG } from 'primeng/config';
import { appRoutes } from './app.routes';
import { authInterceptor } from './app/interceptors/auth.interceptor';
import { provideAuth0 } from '@auth0/auth0-angular';
import { ConfigService } from './app/services/config.service';

// Function to initialize configuration before app starts
export function initializeApp(configService: ConfigService) {
    return () => configService.loadConfig();
}

export const appConfig: ApplicationConfig = {
    providers: [
        provideRouter(appRoutes, withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }), withEnabledBlockingInitialNavigation()),
        provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
        provideAnimationsAsync(),
        providePrimeNG({ theme: { preset: Aura, options: { darkModeSelector: '.app-dark' } } }),

        // Load configuration before anything else
        {
            provide: APP_INITIALIZER,
            useFactory: initializeApp,
            deps: [ConfigService],
            multi: true
        },

        // Configure Auth0 with factory to use dynamic config
        provideAuth0({
            domain: 'dev-df03w7lkrgppd8h0.us.auth0.com',  // Will be overridden by config
            clientId: 'Dzqo8DnIxgepKk1JzAZOhcWJ7RdOxsax',  // Will be overridden by config
            authorizationParams: {
                redirect_uri: window.location.origin + '/auth/callback',
                audience: 'https://api.ismanila.org/veracism',
                scope: 'openid profile email offline_access'
            },
            httpInterceptor: {
                allowedList: [
                    'https://api.ismanila.org/veracism/*',
                    'https://api.another-service.com/*',
                    'https://localhost:7023/*',
                    'https://localhost:3000/*',
                    'https://localhost:5001/api/*',
                    'https://localhost:4200/*',
                    'http://localhost:7023/*',              // Fallback HTTP for Docker
                    'http://localhost:5000/api/*',
                    'http://localhost:4200/*',              // Allow same-origin
                    // Add your public API URL pattern here when you get it:
                    // e.g. 'https://abcd1234.ngrok-free.app/*'
                    // e.g. 'https://your-cloudflared-tunnel.trycloudflare.com/*'
                ]
            },
            cacheLocation: 'localstorage',
            useRefreshTokens: true,
            skipRedirectCallback: false
        })
    ]
};
