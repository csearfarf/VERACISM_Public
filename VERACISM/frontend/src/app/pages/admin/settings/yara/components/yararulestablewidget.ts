import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-yara-rules-table-widget',
    standalone: true,
    imports: [CommonModule, TableModule, ButtonModule, TagModule],
    template: `
        <div id="yara-rules-table" class="col-span-12">
            <div class="bg-surface-0 dark:bg-surface-800 shadow-2 p-4 border-round">
                <p-table
                    [value]="rules"
                    [loading]="loading"
                    responsiveLayout="scroll"
                    [rowHover]="true">

                    <ng-template #header>
                        <tr>
                            <th style="min-width:14rem">Rule Name</th>
                            <th style="min-width:10rem">File</th>
                            <th style="min-width:7rem">Status</th>
                            <th style="min-width:8rem">Size</th>
                            <th style="min-width:12rem">Last Modified</th>
                            <th style="min-width:13rem">Actions</th>
                        </tr>
                    </ng-template>

                    <ng-template #body let-rule>
                        <tr>
                            <td class="font-medium">{{ rule.name }}</td>
                            <td class="text-600 text-sm font-mono">{{ rule.filename }}</td>
                            <td>
                                <p-tag
                                    [value]="rule.status"
                                    [severity]="rule.status === 'Enabled' ? 'success' : 'secondary'">
                                </p-tag>
                            </td>
                            <td class="text-600">{{ formatSize(rule.sizeBytes) }}</td>
                            <td class="text-600">{{ rule.lastModified | date:'MMM d, y, h:mm a' }}</td>
                            <td>
                                <p-button
                                    [icon]="rule.status === 'Enabled' ? 'pi pi-ban' : 'pi pi-check-circle'"
                                    [label]="rule.status === 'Enabled' ? 'Disable' : 'Enable'"
                                    [severity]="rule.status === 'Enabled' ? 'warn' : 'success'"
                                    [outlined]="true"
                                    size="small"
                                    styleClass="mr-2"
                                    [loading]="rule._toggling"
                                    (click)="onToggle(rule)" />
                                <p-button
                                    icon="pi pi-trash"
                                    severity="danger"
                                    [outlined]="true"
                                    size="small"
                                    [loading]="rule._deleting"
                                    (click)="onDelete(rule)" />
                            </td>
                        </tr>
                    </ng-template>

                    <ng-template #emptymessage>
                        <tr>
                            <td colspan="6" class="text-center py-8 text-600">
                                No YARA rulesets found. Upload a <code>.yar</code> file to get started.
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
    @Input() loading = false;
    @Output() toggleRule  = new EventEmitter<any>();
    @Output() deleteRule  = new EventEmitter<any>();

    onToggle(rule: any) { this.toggleRule.emit(rule); }
    onDelete(rule: any) { this.deleteRule.emit(rule); }

    formatSize(bytes: number): string {
        if (!bytes) return '—';
        if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
        if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
        return `${bytes} B`;
    }
}
