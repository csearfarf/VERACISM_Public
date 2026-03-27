import { CanDeactivateFn } from '@angular/router';

export interface HasPendingUpload {
    uploadInProgress: boolean;
}

export const pendingUploadGuard: CanDeactivateFn<HasPendingUpload> = (component) => {
    if (!component.uploadInProgress) return true;
    return window.confirm(
        'You have a file upload in progress.\n\nIf you leave now, the upload will be interrupted and your files may not be saved.\n\nAre you sure you want to leave?'
    );
};
