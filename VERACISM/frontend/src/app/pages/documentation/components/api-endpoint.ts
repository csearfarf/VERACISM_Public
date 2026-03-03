import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';

export interface CodeExample {
    javascript?: string;
    python?: string;
    dotnet?: string;
    java?: string;
    php?: string;
    curl?: string;
}

export interface Parameter {
    name: string;
    required: boolean;
    description: string;
}

@Component({
    selector: 'app-api-endpoint',
    standalone: true,
    imports: [CommonModule, TabsModule, TagModule],
    template: `
        <section [id]="sectionId" class="card">
            <div class="grid grid-cols-12 gap-4">
                <!-- Left: Documentation -->
                <div class="col-span-12 lg:col-span-6">
                    <div class="flex items-center gap-3 mb-4">
                        <p-tag 
                            [value]="method" 
                            [severity]="methodSeverity" 
                            styleClass="font-mono">
                        </p-tag>
                        <h2 class="text-2xl font-bold text-900 dark:text-surface-0 m-0">{{ endpoint }}</h2>
                    </div>
                    <p class="text-lg text-600 dark:text-surface-400 mb-4">
                        {{ description }}
                    </p>

                    <div *ngIf="parameters && parameters.length > 0">
                        <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">{{ parameterType }} Parameters</h3>
                        <div class="bg-surface-50 dark:bg-surface-800 p-4 border-round mb-4">
                            <table class="w-full text-sm">
                                <tbody>
                                    <tr *ngFor="let param of parameters; let last = last" 
                                        [class.border-b]="!last"
                                        class="border-surface-200 dark:border-surface-700">
                                        <td class="py-2 font-mono">{{ param.name }}</td>
                                        <td class="py-2">
                                            <p-tag 
                                                [value]="param.required ? 'required' : 'optional'" 
                                                [severity]="param.required ? 'danger' : 'secondary'" 
                                                styleClass="text-xs">
                                            </p-tag>
                                        </td>
                                        <td class="py-2 text-600 dark:text-surface-400">{{ param.description }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <h3 class="text-xl font-semibold mb-3 text-900 dark:text-surface-0">Response</h3>
                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ responseExample }}</code></pre>

                    <div *ngIf="noteText" [class]="'border-l-4 p-4 mt-4 ' + noteClass">
                        <h4 class="text-lg font-semibold mb-2" [class]="noteTextClass">{{ noteTitle }}</h4>
                        <p [class]="noteBodyClass">{{ noteText }}</p>
                    </div>
                </div>

                <!-- Right: Code Examples -->
                <div class="col-span-12 lg:col-span-6">
                    <div class="bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 border-round p-4 sticky top-4">
                        <h4 class="text-lg font-semibold mb-3 text-900 dark:text-surface-0">Code Examples</h4>
                        <p-tabs value="javascript">
                            <p-tablist>
                                <p-tab *ngIf="codeExamples.javascript" value="javascript">JavaScript</p-tab>
                                <p-tab *ngIf="codeExamples.python" value="python">Python</p-tab>
                                <p-tab *ngIf="codeExamples.dotnet" value="dotnet">.NET</p-tab>
                                <p-tab *ngIf="codeExamples.java" value="java">Java</p-tab>
                                <p-tab *ngIf="codeExamples.php" value="php">PHP</p-tab>
                                <p-tab *ngIf="codeExamples.curl" value="curl">cURL</p-tab>
                            </p-tablist>
                            <p-tabpanels>
                                <p-tabpanel *ngIf="codeExamples.javascript" value="javascript">
                                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ codeExamples.javascript }}</code></pre>
                                </p-tabpanel>
                                <p-tabpanel *ngIf="codeExamples.python" value="python">
                                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ codeExamples.python }}</code></pre>
                                </p-tabpanel>
                                <p-tabpanel *ngIf="codeExamples.dotnet" value="dotnet">
                                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ codeExamples.dotnet }}</code></pre>
                                </p-tabpanel>
                                <p-tabpanel *ngIf="codeExamples.java" value="java">
                                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ codeExamples.java }}</code></pre>
                                </p-tabpanel>
                                <p-tabpanel *ngIf="codeExamples.php" value="php">
                                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ codeExamples.php }}</code></pre>
                                </p-tabpanel>
                                <p-tabpanel *ngIf="codeExamples.curl" value="curl">
                                    <pre class="bg-surface-900 text-white p-3 border-round text-sm overflow-auto"><code>{{ codeExamples.curl }}</code></pre>
                                </p-tabpanel>
                            </p-tabpanels>
                        </p-tabs>
                    </div>
                </div>
            </div>
        </section>
    `
})
export class ApiEndpoint {
    @Input() sectionId!: string;
    @Input() method!: string;
    @Input() endpoint!: string;
    @Input() description!: string;
    @Input() parameters?: Parameter[];
    @Input() parameterType: string = 'Request';
    @Input() responseExample!: string;
    @Input() codeExamples!: CodeExample;
    @Input() noteTitle?: string;
    @Input() noteText?: string;
    @Input() noteClass?: string = 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-500';
    @Input() noteTextClass?: string = 'text-yellow-900 dark:text-yellow-300';
    @Input() noteBodyClass?: string = 'text-yellow-800 dark:text-yellow-200';

    get methodSeverity(): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
        switch (this.method.toUpperCase()) {
            case 'POST': return 'success';
            case 'GET': return 'info';
            case 'PUT': return 'warn';
            case 'DELETE': return 'danger';
            default: return 'secondary';
        }
    }
}
