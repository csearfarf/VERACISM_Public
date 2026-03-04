import { Component, OnInit, ViewChild, ElementRef, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { YaraRulesHeaderWidget } from './components/yararulesheaderwidget';
import { YaraRulesTableWidget } from './components/yararulestablewidget';
import { FileService } from '../../../../services/file.service';

@Component({
    selector: 'app-yara-settings',
    standalone: true,
    imports: [YaraRulesHeaderWidget, YaraRulesTableWidget, ToastModule],
    providers: [MessageService],
    template: `
        <p-toast />
        <input #yaraFileInput type="file" accept=".yar,.yara" style="display:none" (change)="onFileSelected($event)" />
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">YARA Rules Setup</h1>
                <p class="text-lg text-600 mb-5">Manage YARA scanning rules and rulesets</p>
            </div>

            <app-yara-rules-header-widget
                class="contents"
                (testSample)="onTestSample()"
                (uploadRuleset)="onUploadRuleset()" />

            <app-yara-rules-table-widget
                class="contents"
                [rules]="rules" />
        </div>
    `
})
export class YaraSettings implements OnInit {
    private fileService = inject(FileService);
    private messageService = inject(MessageService);

    @ViewChild('yaraFileInput') yaraFileInput!: ElementRef<HTMLInputElement>;

    rules: any[] = [];
    uploading = false;

    ngOnInit() {
        this.loadRules();
    }

    loadRules() {
        this.rules = [
            { name: 'Malware Detection', description: 'Core malware signature detection rules', status: 'Enabled', lastUpdated: '2 days ago' },
            { name: 'Ransomware Patterns', description: 'Detect common ransomware patterns', status: 'Enabled', lastUpdated: '1 week ago' },
            { name: 'Suspicious Scripts', description: 'Identify potentially malicious scripts', status: 'Enabled', lastUpdated: '3 days ago' },
            { name: 'Custom Rules', description: 'Organization-specific detection rules', status: 'Disabled', lastUpdated: '1 month ago' }
        ];
    }

    onTestSample() {
        this.messageService.add({ severity: 'info', summary: 'Coming Soon', detail: 'Test with sample feature is not yet available', life: 3000 });
    }

    onUploadRuleset() {
        this.yaraFileInput.nativeElement.click();
    }

    onFileSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (!input.files?.length) return;
        const file = input.files[0];
        input.value = '';

        this.uploading = true;
        this.messageService.add({ severity: 'info', summary: 'Uploading...', detail: `Uploading ${file.name}`, life: 2000 });

        this.fileService.uploadYaraRuleset(file).subscribe({
            next: () => {
                this.uploading = false;
                this.messageService.add({ severity: 'success', summary: 'Uploaded', detail: 'YARA ruleset uploaded successfully', life: 4000 });
                this.loadRules();
            },
            error: (err) => {
                this.uploading = false;
                if (err.status === 404) {
                    this.messageService.add({ severity: 'warn', summary: 'Not Available', detail: 'YARA ruleset upload is not yet configured on this server', life: 5000 });
                } else {
                    this.messageService.add({ severity: 'error', summary: 'Upload Failed', detail: err.error?.error || 'Failed to upload YARA ruleset', life: 5000 });
                }
            }
        });
    }
}
