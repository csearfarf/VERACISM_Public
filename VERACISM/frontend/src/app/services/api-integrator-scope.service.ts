import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, catchError, shareReplay, retry } from 'rxjs/operators';
import { FileService } from './file.service';

/**
 * Provides scope helpers for the currently authenticated API Integrator.
 * Fetches the user's own ApiClient record once and caches it.
 */
@Injectable({
    providedIn: 'root'
})
export class ApiIntegratorScopeService {
    private fileService = inject(FileService);

    /**
     * Emits the scopes from the current user's own ApiClient.
     * Returns [] when there is no client or the call fails.
     */
    readonly scopes$: Observable<string[]> = this.fileService.getMyApiClient().pipe(
        retry(1),
        map(client => {
            if (!client) return [];
            // Backend returns 'scopes' (deserialized array) or 'scopeJson' (string)
            if (Array.isArray(client['scopes'])) return client['scopes'] as string[];
            if (typeof client['scopeJson'] === 'string') {
                try { return JSON.parse(client['scopeJson']) as string[]; } catch { return []; }
            }
            return [];
        }),
        catchError(() => of([] as string[]))
    );

    /** Returns true if the user's ApiClient includes the given scope. */
    hasScope(scope: string): Observable<boolean> {
        return this.scopes$.pipe(map(scopes => scopes.includes(scope)));
    }

    /** Returns true if the user's ApiClient includes any of the given scopes. */
    hasAnyScope(...scopes: string[]): Observable<boolean> {
        return this.scopes$.pipe(map(s => scopes.some(scope => s.includes(scope))));
    }
}
