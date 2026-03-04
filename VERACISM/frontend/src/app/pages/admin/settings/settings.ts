import { Component } from '@angular/core';
import { SettingsCardWidget } from './components/settingscardwidget';

@Component({
    selector: 'app-admin-settings',
    standalone: true,
    imports: [SettingsCardWidget],
    template: `
        <div class="grid grid-cols-12 gap-8 p-4">
            <div class="col-span-12">
                <h1 class="text-4xl font-bold mb-2 text-900 dark:text-surface-0">System Settings</h1>
                <p class="text-lg text-600 mb-5">Configure VERACISM system settings and integrations</p>
            </div>

            <app-settings-card-widget
                class="contents"
                title="YARA Rules"
                description="Configure and manage YARA scanning rules"
                buttonLabel="Configure"
                iconClass="pi pi-shield text-blue-600 dark:text-blue-300"
                bgClass="bg-blue-100 dark:bg-blue-900"
                routerLink="/admin/settings/yara" />

            <app-settings-card-widget
                class="contents"
                title="ClamAV"
                description="Manage antivirus scanning engine"
                buttonLabel="Configure"
                iconClass="pi pi-virus-slash text-green-600 dark:text-green-300"
                bgClass="bg-green-100 dark:bg-green-900"
                routerLink="/admin/settings/clamav" />

            <app-settings-card-widget
                class="contents"
                title="API Keys"
                description="Manage system API keys and access"
                buttonLabel="Manage"
                iconClass="pi pi-key text-purple-600 dark:text-purple-300"
                bgClass="bg-purple-100 dark:bg-purple-900"
                routerLink="/admin/settings/apikeys" />

            <app-settings-card-widget
                class="contents"
                title="Audit Logs"
                description="View system audit logs and activity"
                buttonLabel="View Logs"
                iconClass="pi pi-file-edit text-orange-600 dark:text-orange-300"
                bgClass="bg-orange-100 dark:bg-orange-900"
                routerLink="/admin/settings/audit" />
        </div>
    `
})
export class AdminSettings {}
