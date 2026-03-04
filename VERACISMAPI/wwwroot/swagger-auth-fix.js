/**
 * swagger-auth-fix.js
 *
 * Swagger UI truncates long JWT tokens for display using the Unicode ellipsis
 * character (U+2026 "…") when it renders the Authorize modal. It then
 * accidentally passes that truncated string as the real header value, which
 * causes the browser to throw:
 *
 *   TypeError: Cannot convert value … to ByteString because the character at
 *   index N has value 8230 which is greater than 255.
 *
 * Fix: Wrap window.fetch so that any Authorization header containing a
 * non-ASCII character (the "…" at codepoint 8230) is detected and the full
 * raw token is recovered from Swagger UI's internal auth store before the
 * request is dispatched.
 */
(function patchSwaggerFetch() {
    const _nativeFetch = window.fetch.bind(window);

    window.fetch = async function (input, init) {
        if (init && init.headers) {
            // Normalise to a plain object so we can inspect/replace values
            let headers = init.headers;

            // Convert Headers instance ? plain object
            if (headers instanceof Headers) {
                const plain = {};
                headers.forEach((v, k) => { plain[k] = v; });
                headers = plain;
                init = { ...init, headers: plain };
            }

            const authKey = Object.keys(headers).find(
                k => k.toLowerCase() === 'authorization'
            );

            if (authKey) {
                const authValue = headers[authKey];

                // Detect the truncated ellipsis (U+2026, charCode 8230)
                if (authValue && authValue.split('').some(c => c.charCodeAt(0) > 255)) {
                    console.warn(
                        '[swagger-auth-fix] Truncated Authorization header detected. ' +
                        'Recovering full token from Swagger UI auth store...'
                    );

                    // Try to pull the real token from Swagger UI's Redux store
                    let fullToken = null;
                    try {
                        const ui = window.ui; // Swagger UI exposes itself on window.ui
                        if (ui) {
                            const state = ui.getState();
                            // The token lives at state.auth.authorized.<schemeName>.value
                            const authorized = state?.auth?.authorized;
                            if (authorized) {
                                for (const scheme of Object.values(authorized)) {
                                    const val = scheme?.value;
                                    if (val && typeof val === 'string' && !val.split('').some(c => c.charCodeAt(0) > 255)) {
                                        fullToken = val;
                                        break;
                                    }
                                }
                            }
                        }
                    } catch (e) {
                        console.error('[swagger-auth-fix] Could not read token from ui store:', e);
                    }

                    if (fullToken) {
                        // Preserve the "Bearer " prefix if present in the original
                        const prefix = authValue.toLowerCase().startsWith('bearer ') ? 'Bearer ' : '';
                        headers[authKey] = prefix + fullToken.replace(/^Bearer\s+/i, '');
                        console.info('[swagger-auth-fix] Authorization header restored successfully.');
                    } else {
                        console.error(
                            '[swagger-auth-fix] Could not recover full token. ' +
                            'Please copy-paste your token again and try once more.'
                        );
                        // Remove the broken header so the server returns 401
                        // instead of a confusing ByteString TypeError
                        delete headers[authKey];
                    }
                }
            }
        }

        return _nativeFetch(input, init);
    };

    console.info('[swagger-auth-fix] fetch patch installed.');
})();
