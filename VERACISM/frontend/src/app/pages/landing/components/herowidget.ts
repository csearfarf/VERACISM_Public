import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';

@Component({
    selector: 'hero-widget',
    imports: [ButtonModule, RippleModule, RouterModule],
    template: `
        <div
            id="hero"
            class="flex flex-col pt-6 px-6 lg:px-20 overflow-hidden"
            style="background: linear-gradient(0deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.2)), radial-gradient(77.36% 256.97% at 77.36% 57.52%, rgb(238, 239, 175) 0%, rgb(195, 227, 250) 100%); clip-path: ellipse(120% 83% at 93% 13%)"
        >
            <div class="mx-6 md:mx-20 mt-0 md:mt-6">
                <h1 class="text-6xl font-bold text-gray-900 leading-tight dark:!text-gray-700">
                    <span class="font-light block">VERACISM</span>
                    A Permanent, Decentralized, Blockchain-Backed Storage for Immutable Reports
                </h1>
                <p class="font-normal text-2xl leading-normal md:mt-4 text-gray-700 dark:text-gray-700">
                    Scan, store, and verify file authenticity with enterprise-grade security and immutable IPFS storage.
                </p>
                <div class="flex gap-4 mt-8 flex-wrap">
                    <button pButton pRipple [rounded]="true" type="button" label="Login" routerLink="/login" class="text-xl! px-4!"></button>
                    <button pButton pRipple [rounded]="true" [outlined]="true" type="button" label="Verify Document" icon="pi pi-shield" routerLink="/verify" class="text-xl! px-4!"></button>
                    <button pButton pRipple [rounded]="true" [outlined]="true" type="button" label="API Documentation" routerLink="/docs" class="text-xl! px-4!"></button>
                </div>
            </div>
            <div class="flex justify-center md:justify-end">
                 <img src="veracism_hero.png" alt="VERACISM Hero" class="w-50/100 max-w-xs md:max-w-sm lg:max-w-xs" />
            </div>
        </div>
    `
})
export class HeroWidget { }
