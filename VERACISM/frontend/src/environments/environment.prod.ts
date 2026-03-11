export const environment = {
    production: true,
    apiUrl: 'https://YOUR_PUBLIC_API_URL/api',  // Replace with your public API URL (ngrok/cloudflared/custom domain)
    auth0: {
        domain: 'dev-df03w7lkrgppd8h0.us.auth0.com',
        clientId: 'Dzqo8DnIxgepKk1JzAZOhcWJ7RdOxsax',
        audience: 'https://api.ismanila.org/veracism',
        redirectUri: window.location.origin
    }
};
