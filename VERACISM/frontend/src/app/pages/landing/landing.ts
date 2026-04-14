import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import { StyleClassModule } from 'primeng/styleclass';
import { ButtonModule } from 'primeng/button';
import { DividerModule } from 'primeng/divider';
import { TooltipModule } from 'primeng/tooltip';
import { TopbarWidget } from './components/topbarwidget.component';
import { HeroWidget } from './components/herowidget';
import { ProposalWidget } from './components/proposalwidget';
import { HowItWorksWidget } from './components/howitworkswidget';
import { TrustBadgesWidget } from './components/trustbadgeswidget';
import { FooterWidget } from './components/footerwidget';
import { LandingTourService } from '@/services/landing-tour.service';

@Component({
    selector: 'app-landing',
    standalone: true,
    imports: [RouterModule, TopbarWidget, HeroWidget, ProposalWidget, HowItWorksWidget, TrustBadgesWidget, FooterWidget, RippleModule, StyleClassModule, ButtonModule, DividerModule, TooltipModule],
    template: `
        <div class="bg-surface-0 dark:bg-surface-900">
            <div id="home" class="landing-wrapper overflow-hidden">
                <topbar-widget class="py-6 px-6 mx-0 md:mx-12 lg:mx-20 lg:px-20 flex items-center justify-between relative lg:static" />
                <hero-widget />
                <proposal-widget />
                <how-it-works-widget />
                <trust-badges-widget />
                <footer-widget />
            </div>
        </div>

        <!-- Floating Tour Button -->
        <button
            pButton
            pRipple
            icon="pi pi-compass"
            label="Take a Tour"
            [rounded]="true"
            (click)="startTour()"
            class="tour-fab"
            pTooltip="Take a guided tour"
            tooltipPosition="left"
        ></button>
    `,
    styles: [`
        .tour-fab {
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            z-index: 1000;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
            transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .tour-fab:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 28px rgba(0, 0, 0, 0.3);
        }
    `]
})
export class Landing {
    private tourService = inject(LandingTourService);

    startTour(): void {
        this.tourService.startTour();
    }
}
