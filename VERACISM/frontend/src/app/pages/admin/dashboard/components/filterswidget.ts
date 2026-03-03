import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ConfigService } from '../../../../services/config.service';

@Component({
    selector: 'app-admin-filters-widget',
    standalone: true,
    imports: [CommonModule, SelectModule, DatePickerModule, ButtonModule, FormsModule, ToastModule],
    providers: [MessageService],
    template: `
        <p-toast></p-toast>
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <div class="flex flex-wrap gap-3 justify-content-center align-items-center " [style]="{'align-items':'center'}">
                    <div class="flex-1">
                        <label for="dateRange" class="block mb-2">Date Range</label>
                        <p-datepicker 
                            id="dateRange" 
                            [(ngModel)]="dateRange" 
                            selectionMode="range" 
                            [readonlyInput]="true"
                            placeholder="Select date range"
                            [style]="{'width':'100%'}"></p-datepicker>
                    </div>
                    <div class="flex-1">
                        <label for="tenant" class="block mb-2">Tenant</label>
                        <p-select 
                            id="tenant" 
                            [options]="tenants" 
                            [(ngModel)]="selectedTenant" 
                            placeholder="All Tenants"
                            [style]="{'width':'100%'}"></p-select>
                    </div>
                    <div class="flex-1">
                        <label for="fileType" class="block mb-2">File Type</label>
                        <p-select 
                            id="fileType" 
                            [options]="fileTypes" 
                            [(ngModel)]="selectedFileType" 
                            placeholder="All Types"
                            [style]="{'width':'100%'}"></p-select>
                    </div>
                    <div class="pt-4">
                        <button 
                            pButton 
                            label="Apply Filters" 
                            icon="pi pi-filter"
                            (click)="applyFilters()"
                            [style]="{'width':'100%'}"
                            [loading]="isLoading"></button>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class AdminFiltersWidget {
    private http = inject(HttpClient);
    private messageService = inject(MessageService);

    dateRange: Date[] = [];
    selectedTenant: any;
    selectedFileType: any;
    isLoading = false;

    tenants: any[] = [
        { label: 'All Tenants', value: null },
        { label: 'Stanford University', value: 'stanford' },
        { label: 'MIT', value: 'mit' }
    ];

    fileTypes: any[] = [
        { label: 'All Types', value: null },
        { label: 'PDF', value: 'pdf' },
        { label: 'DOCX', value: 'docx' },
        { label: 'Image', value: 'image' }
    ];

    /**
     * Apply filters and call health check API
     */
    applyFilters() {
        this.isLoading = true;
        console.log('🔍 Applying filters...');
        console.log('📅 Date Range:', this.dateRange);
        console.log('👥 Tenant:', this.selectedTenant);
        console.log('📄 File Type:', this.selectedFileType);

        // Call the health check API
        const apiUrl = inject(ConfigService).apiUrl;
        this.http.get<string>(`${apiUrl}/Scan/health`, {
            responseType: 'text' as 'json'
        }).subscribe({
            next: (response) => {
                this.isLoading = false;
                console.log('✅ Health check response:', response);
                this.messageService.add({
                    severity: 'success',
                    summary: 'Health Check Passed',
                    detail: `API is healthy: ${response}`,
                    life: 3000
                });
            },
            error: (error) => {
                this.isLoading = false;
                console.error('❌ Health check failed:', error);
                this.messageService.add({
                    severity: 'error',
                    summary: 'Health Check Failed',
                    detail: error.message || 'Failed to connect to API',
                    life: 3000
                });
            }
        });
    }
}
