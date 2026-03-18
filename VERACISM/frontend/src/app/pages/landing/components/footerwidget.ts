import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';

@Component({
    selector: 'footer-widget',
    imports: [RouterModule],
    template: `
        <div class="px-6 lg:px-24 pt-16 pb-8 bg-surface-100 dark:bg-surface-800 border-t border-surface-200 dark:border-surface-700">
            <div class="max-w-screen-xl mx-auto">
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-12">
                    <!-- Logo Column -->
                    <div class="lg:col-span-3">
                        <a (click)="router.navigate(['/'], { fragment: 'home' })"
                           class="flex items-center gap-2 cursor-pointer mb-4">
                            <img src="veracism.svg" style="width: 36px; height: 36px;" alt="VERACISM">
                            <span class="text-surface-900 dark:text-surface-0 font-bold text-xl">VERACISM</span>
                        </a>
                        <p class="text-sm leading-relaxed text-surface-500 dark:text-surface-400">
                            A permanent, decentralized, blockchain-backed storage for immutable reports.
                        </p>
                    </div>

                    <!-- Spacer -->
                    <div class="hidden lg:block lg:col-span-3"></div>

                    <!-- Resources -->
                    <div class="lg:col-span-2">
                        <h4 class="font-semibold text-sm uppercase tracking-widest mb-5 text-surface-700 dark:text-surface-200">Resources</h4>
                        <ul class="list-none p-0 m-0 flex flex-col gap-3">
                            <li><a routerLink="/docs" class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">API Documentation</a></li>
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">Integration Guides</a></li>
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">Best Practices</a></li>
                        </ul>
                    </div>

                    <!-- Support -->
                    <div class="lg:col-span-2">
                        <h4 class="font-semibold text-sm uppercase tracking-widest mb-5 text-surface-700 dark:text-surface-200">Support</h4>
                        <ul class="list-none p-0 m-0 flex flex-col gap-3">
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">Contact Us</a></li>
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">FAQ</a></li>
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">Status</a></li>
                        </ul>
                    </div>

                    <!-- Legal -->
                    <div class="lg:col-span-2">
                        <h4 class="font-semibold text-sm uppercase tracking-widest mb-5 text-surface-700 dark:text-surface-200">Legal</h4>
                        <ul class="list-none p-0 m-0 flex flex-col gap-3">
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">Privacy Policy</a></li>
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">Terms of Service</a></li>
                            <li><a class="text-sm cursor-pointer text-surface-500 dark:text-surface-400 hover:text-primary transition-colors duration-200">Security</a></li>
                        </ul>
                    </div>
                </div>

                <!-- Divider + Copyright -->
                <div class="pt-8 border-t border-surface-200 dark:border-surface-700">
                    <p class="text-center text-xs text-surface-400 dark:text-surface-500">
                        &copy; 2025 VERACISM &mdash; International School Manila. All rights reserved.
                    </p>
                </div>
            </div>
        </div>
    `
})
export class FooterWidget {
    constructor(public router: Router) { }
}
