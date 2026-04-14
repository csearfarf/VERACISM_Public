import { Component, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';
import { FileService } from '../../../../services/file.service';

export interface DashboardFilters {
    from?: string;
    to?: string;
    tenantId?: number;
}

@Component({
    selector: 'app-admin-filters-widget',
    standalone: true,
    imports: [CommonModule, SelectModule, DatePickerModule, ButtonModule, FormsModule],
    template: `
        <div class="col-span-12">
            <div id="admin-tour-filters" class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <div class="flex flex-wrap gap-3" style="align-items: flex-end;">
                    <div class="flex-1" style="min-width: 200px;">
                        <label class="block mb-2">Date Range</label>
                        <p-datepicker
                            [(ngModel)]="dateRange"
                            selectionMode="range"
                            [readonlyInput]="true"
                            placeholder="Select date range"
                            styleClass="w-full" />
                    </div>
                    <div class="flex-1" style="min-width: 200px;">
                        <label class="block mb-2">Tenant</label>
                        <p-select
                            [options]="tenantOptions"
                            [(ngModel)]="selectedTenantId"
                            optionLabel="label"
                            optionValue="value"
                            placeholder="All Tenants"
                            styleClass="w-full" />
                    </div>
                    <div>
                        <p-button label="Apply Filters" icon="pi pi-filter" (onClick)="applyFilters()" />
                    </div>
                </div>
            </div>
        </div>
    `
})
export class AdminFiltersWidget implements OnInit {
    private fileService = inject(FileService);

    @Output() filtersApplied = new EventEmitter<DashboardFilters>();

    dateRange: Date[] = [];
    selectedTenantId: number | null = null;
    tenantOptions: { label: string; value: number | null }[] = [{ label: 'All Tenants', value: null }];

    ngOnInit() {
        this.fileService.getTenants().subscribe({
            next: (tenants: any[]) => {
                const mapped = tenants.map(t => ({ label: t.name || t.code, value: t.tenantId ?? t.id }));
                this.tenantOptions = [{ label: 'All Tenants', value: null }, ...mapped];
            },
            error: () => { /* keep default */ }
        });
    }

    applyFilters() {
        const filters: DashboardFilters = {};
        if (this.dateRange?.length === 2 && this.dateRange[0] && this.dateRange[1]) {
            filters.from = this.dateRange[0].toISOString().split('T')[0];
            filters.to = this.dateRange[1].toISOString().split('T')[0];
        }
        if (this.selectedTenantId) filters.tenantId = this.selectedTenantId;
        this.filtersApplied.emit(filters);
    }
}
