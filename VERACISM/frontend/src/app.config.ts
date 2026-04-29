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
                    'https://sb-api.ismanila.org/*',       // Production API server
                    'https://api.ismanila.org/veracism/*',
                    'https://localhost:7023/*',
                    'http://localhost:7023/*',
                    'http://localhost:4200/*',
                ]
            },
            cacheLocation: 'localstorage',
            useRefreshTokens: true,
            useRefreshTokensFallback: false,
            skipRedirectCallback: false
        })
    ]
};
