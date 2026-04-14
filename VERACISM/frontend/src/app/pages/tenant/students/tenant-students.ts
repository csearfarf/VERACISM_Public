import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Table, TableModule, TableLazyLoadEvent } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToolbarModule } from 'primeng/toolbar';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { InputIconModule } from 'primeng/inputicon';
import { IconFieldModule } from 'primeng/iconfield';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { FileService } from '../../../services/file.service';
import { TourFabComponent } from '../../../components/tour-fab/tour-fab.component';
import { TenantStudentsTourService } from '../../../services/tenant-students-tour.service';

@Component({
    selector: 'app-tenant-students',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ToastModule,
        ConfirmDialogModule,
        ToolbarModule,
        ButtonModule,
        DialogModule,
        InputTextModule,
        TagModule,
        InputIconModule,
        IconFieldModule,
        ProgressSpinnerModule,
        MessageModule,
        TourFabComponent
    ],
    templateUrl: './tenant-students.html',
    providers: [MessageService, ConfirmationService]
})
export class TenantStudents implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);
    private tourService = inject(TenantStudentsTourService);

    startTour(): void { this.tourService.startTour(); }

    @ViewChild('dt') dt!: Table;

    students: any[] = [];
    student: any = {};
    studentDialog: boolean = false;
    editingStudent: boolean = false;
    submitted: boolean = false;
    saving: boolean = false;
    loading: boolean = false;
    errorMessage: string = '';

    // Pagination
    page: number = 1;
    pageSize: number = 20;
    totalCount: number = 0;

    ngOnInit() {
        // Initial load is driven by the lazy table's onLazyLoad event on first render
    }

    loadStudents() {
        this.loading = true;
        this.errorMessage = '';

        this.fileService.getStudents(this.page, this.pageSize).subscribe({
            next: (response: any) => {
                this.students = response.students || [];
                this.totalCount = response.totalCount || 0;
                this.loading = false;
            },
            error: (error: any) => {
                console.error('Error loading students:', error);
                this.errorMessage = 'Failed to load students.';
                this.loading = false;
            }
        });
    }

    onLazyLoad(event: TableLazyLoadEvent) {
        this.page = Math.floor((event.first || 0) / (event.rows || this.pageSize)) + 1;
        this.pageSize = event.rows || this.pageSize;
        this.loadStudents();
    }

    onGlobalFilter(event: Event) {
        this.dt.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    openNew() {
        this.student = { studentNumber: '', fullName: '', extRef: '' };
        this.editingStudent = false;
        this.submitted = false;
        this.studentDialog = true;
    }

    editStudent(s: any) {
        this.student = {
            studentId: s.studentId,
            studentNumber: s.studentNumber,
            fullName: s.fullName,
            extRef: s.externalReference || ''
        };
        this.editingStudent = true;
        this.submitted = false;
        this.studentDialog = true;
    }

    hideDialog() {
        this.studentDialog = false;
        this.submitted = false;
    }

    saveStudent() {
        this.submitted = true;

        if (!this.student.studentNumber?.trim() || !this.student.fullName?.trim()) {
            return;
        }

        this.saving = true;

        if (this.editingStudent && this.student.studentId) {
            const updatePayload: any = {
                fullName: this.student.fullName.trim(),
                extRef: this.student.extRef?.trim() || null
            };

            this.fileService.updateStudent(this.student.studentId, updatePayload).subscribe({
                next: () => {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Successful',
                        detail: 'Student updated',
                        life: 3000
                    });
                    this.studentDialog = false;
                    this.saving = false;
                    this.loadStudents();
                },
                error: (error: any) => {
                    console.error('Error updating student:', error);
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error',
                        detail: error.error?.error || 'Failed to update student',
                        life: 3000
                    });
                    this.saving = false;
                }
            });
        } else {
            const createPayload = {
                studentNumber: this.student.studentNumber.trim(),
                fullName: this.student.fullName.trim(),
                extRef: this.student.extRef?.trim() || null
            };

            this.fileService.createStudent(createPayload).subscribe({
                next: () => {
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Successful',
                        detail: 'Student created',
                        life: 3000
                    });
                    this.studentDialog = false;
                    this.saving = false;
                    this.loadStudents();
                },
                error: (error: any) => {
                    console.error('Error creating student:', error);
                    const detail = error.status === 409
                        ? 'A student with this student number already exists'
                        : (error.error?.error || 'Failed to create student');
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error',
                        detail,
                        life: 3000
                    });
                    this.saving = false;
                }
            });
        }
    }

    deleteStudent(student: any) {
        this.confirmationService.confirm({
            message: `Are you sure you want to delete ${student.fullName} (${student.studentNumber})?`,
            header: 'Confirm Delete',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.fileService.deleteStudent(student.studentId).subscribe({
                    next: () => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Successful',
                            detail: 'Student deleted',
                            life: 3000
                        });
                        this.loadStudents();
                    },
                    error: (error: any) => {
                        console.error('Error deleting student:', error);
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: 'Failed to delete student',
                            life: 3000
                        });
                    }
                });
            }
        });
    }
}
