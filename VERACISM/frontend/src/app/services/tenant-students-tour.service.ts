import { Injectable } from '@angular/core';
import { driver } from 'driver.js';

@Injectable({ providedIn: 'root' })
export class TenantStudentsTourService {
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
                        title: '🎓 Student Management',
                        description:
                            'Manage the student roster for your institution. Students are linked to their uploaded documents, making it easy to find all files belonging to a specific student.',
                        side: 'over',
                        align: 'center'
                    }
                },
                {
                    element: '#students-header',
                    popover: {
                        title: 'Student Management',
                        description:
                            'Each student record acts as an anchor for their documents. When you upload a file, you assign it to a student — enabling student-centric document lookup and verification.',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#students-toolbar',
                    popover: {
                        title: 'Add New Student',
                        description:
                            'Click "New Student" to open the student creation form. You\'ll provide a student number, full name, and optional external reference (e.g. a student ID from your SIS).',
                        side: 'bottom',
                        align: 'start'
                    }
                },
                {
                    element: '#students-table',
                    popover: {
                        title: 'Students Table',
                        description:
                            'Lists all students in your tenant with their student number, full name, external reference, active status, and creation date. Use the search bar to quickly find a student.',
                        side: 'top',
                        align: 'center'
                    }
                },
                {
                    popover: {
                        title: "Students ready! 🎉",
                        description:
                            'Add your students here first, then go to File Management to upload documents — you\'ll be able to link each file to the appropriate student record.',
                        side: 'over',
                        align: 'center'
                    }
                }
            ]
        });

        driverObj.drive();
    }
}
