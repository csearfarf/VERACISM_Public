import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';

@Component({
    selector: 'hero-widget',
    imports: [ButtonModule, RippleModule, RouterModule],
    template: `
        <!-- Outer wrapper fills the space outside the arc with #f8f9fa — matches the next section -->
        <div style="background: #f8f9fa;">
            <div
                id="hero"
                class="hero-section flex flex-col pt-6 px-6 lg:px-20 overflow-hidden"
            >
                <div id="tour-hero-heading" class="hero-content mx-6 md:mx-20 mt-0 md:mt-6">
                    <h1 class="text-5xl lg:text-6xl font-bold text-gray-900 leading-tight dark:!text-gray-700">
                        <span class="font-light block">VERACISM</span>
                        A Permanent, Decentralized, Blockchain-Backed Storage for Immutable Reports
                    </h1>
                    <p class="font-normal text-xl lg:text-2xl leading-normal md:mt-4 text-gray-700 dark:text-gray-700">
                        Scan, store, and verify file authenticity with enterprise-grade security and immutable IPFS storage.
                    </p>
                    <div class="flex gap-4 mt-8 flex-wrap">
                        <button id="tour-login-btn" pButton pRipple [rounded]="true" type="button" label="Login" routerLink="/login" class="text-xl! px-4!"></button>
                        <!-- <button pButton pRipple [rounded]="true" [outlined]="true" type="button" label="Verify Document" icon="pi pi-shield" routerLink="/verify" class="text-xl! px-4!"></button>
                        <button pButton pRipple [rounded]="true" [outlined]="true" type="button" label="API Documentation" routerLink="/docs" class="text-xl! px-4!"></button> -->
                    </div>
                </div>
                <div class="flex justify-center md:justify-end">
                    <img src="veracism_hero.png" alt="VERACISM Hero" class="hero-image w-4/5 max-w-xs md:max-w-sm lg:max-w-lg" />
                </div>
            </div>
        </div>
    `,
    styles: [`
        .hero-section {
            background: linear-gradient(135deg, #ffffff 0%, #d7dce0 100%);
            clip-path: ellipse(120% 83% at 93% 13%);
        }
        /* Mobile: reshape arc so the Login button is never clipped */
        @media (max-width: 767px) {
            .hero-section {
                clip-path: ellipse(180% 92% at 50% 8%);
                padding-bottom: 3rem;
            }
            .hero-image {
                min-width: 260px;
            }
        }
    `]
})
export class HeroWidget { }
