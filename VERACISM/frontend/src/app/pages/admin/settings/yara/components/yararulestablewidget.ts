import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-yara-rules-table-widget',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TagModule],
    template: `
        <div class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <p-table 
                    [value]="rules" 
                    responsiveLayout="scroll">
                    <ng-template pTemplate="header">
                        <tr>
                            <th>Rule Name</th>
                            <th>Description</th>
                            <th>Status</th>
                            <th>Last Updated</th>
                            <th>Actions</th>
                        </tr>
                    </ng-template>
                    <ng-template pTemplate="body" let-rule>
                        <tr>
                            <td class="font-medium">{{ rule.name }}</td>
                            <td>{{ rule.description }}</td>
                            <td>
                                <p-tag 
                                    [value]="rule.status" 
                                    [severity]="rule.status === 'Enabled' ? 'success' : 'danger'">
                                </p-tag>
                            </td>
                            <td>{{ rule.lastUpdated }}</td>
                            <td>
                                <button pButton icon="pi pi-power-off" class="p-button-text mr-2" 
                                    [label]="rule.status === 'Enabled' ? 'Disable' : 'Enable'"></button>
                                <button pButton icon="pi pi-trash" class="p-button-text p-button-danger"></button>
                            </td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>
        </div>
    `
})
export class YaraRulesTableWidget {
    @Input() rules: any[] = [];
}
