import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class TenantFilesTourService {
    startTour(): void {
        const driverObj = driver({
            animate: true,
            showProgress: true,
            showButtons: ['next', 'previous', 'close'],
            nextBtnText: 'Next →',
            prevBtnText: '← Back',
            doneBtnText: 'Done',
            progressText: '{{current}} of {{total}}',
            steps: [
                {
                    popover: {
                        title: '📁 File Management',
                        description:
                            'This is where you upload and manage student documents. Files are scanned, encrypted, and stored permanently on IPFS with a tamper-proof Content ID (CID).',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#files-page-header',
                    popover: {
                        title: 'File Management',
                        description:
                            'Every file you upload goes through a multi-stage pipeline: threat scanning → SHA-256 hashing → encrypted IPFS storage → CID assignment.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#files-upload-config',
                    popover: {
                        title: 'Upload Configuration',
                        description:
                            'Configure which student this upload is for, the document type, and any metadata before selecting your file. Linking documents to a student enables verification by student record.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#files-upload-widget',
                    popover: {
                        title: 'File Upload',
                        description:
                            'Drag-and-drop or click to select a file. Supported formats include PDF, images, and common document types. A live progress bar tracks the upload and scan stages.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#files-integration-guide',
                    popover: {
                        title: 'API Integration Guide',
                        description:
                            'If your institution uses a student information system or ERP, use the code samples here to integrate document uploads via the VERACISM REST API — available in cURL, JavaScript, Python, .NET, Java, and PHP.',
                        side: 'left',
                        align: 'start'
                    }
                },
                {
                    element: '#files-table',
                    popover: {
                        title: 'Files Table',
                        description:
                            'All uploaded documents in your tenant are listed here with their filename, threat level, scan status, and upload date. Use the action buttons to view, download, delete, or upload a new version.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "Ready to upload! 🎉",
                        description:
                            'Configure the upload metadata, then drop your file in the upload area. Once the scan completes and the CID is assigned, share the verification link or QR code with anyone who needs to verify the document.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
