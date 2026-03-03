export const environment = {
    production: true,
    apiUrl: 'https://localhost:7023/api',  // Backend API URL accessible from browser
    auth0: {
        domain: 'dev-df03w7lkrgppd8h0.us.auth0.com',
        clientId: 'Dzqo8DnIxgepKk1JzAZOhcWJ7RdOxsax',
        audience: 'https://api.ismanila.org/veracism',
        redirectUri: window.location.origin
    }
};
