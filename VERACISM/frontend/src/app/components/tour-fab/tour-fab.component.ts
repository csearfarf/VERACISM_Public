import { Component, Output, EventEmitter } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';

@Component({
    selector: 'app-tour-fab',
    standalone: true,
    imports: [ButtonModule, TooltipModule, RippleModule],
    template: `
        <button
            pButton
            pRipple
            icon="pi pi-compass"
            label="Take a Tour"
            [rounded]="true"
            (click)="clicked.emit()"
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
export class TourFabComponent {
    @Output() clicked = new EventEmitter<void>();
}
