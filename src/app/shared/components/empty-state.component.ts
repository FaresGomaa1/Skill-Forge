import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

@Component({
  selector: 'sf-empty-state',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    <section class="sf-surface p-4 p-md-5 text-center" aria-live="polite">
      <div class="mx-auto mb-3 d-inline-flex align-items-center justify-content-center sf-surface-subtle"
           style="width: 48px; height: 48px;">
        <fa-icon [icon]="icon" class="sf-text-muted fs-5" aria-hidden="true"></fa-icon>
      </div>
      <h2 class="h5 mb-2">{{ title }}</h2>
      <p class="sf-text-secondary mx-auto mb-4" style="max-width: 48ch;">
        {{ description }}
      </p>
      <div class="d-flex flex-wrap justify-content-center gap-2">
        @if (actionLabel) {
          <button type="button" class="sf-btn sf-btn-primary" (click)="actionClick.emit()">
            @if (actionIcon) {
              <fa-icon [icon]="actionIcon" aria-hidden="true"></fa-icon>
            }
            <span>{{ actionLabel }}</span>
          </button>
        }
        <ng-content></ng-content>
      </div>
    </section>
  `,
})
export class EmptyStateComponent {
  @Input() icon: IconProp = 'compass';
  @Input({ required: true }) title = '';
  @Input({ required: true }) description = '';
  @Input() actionLabel = '';
  @Input() actionIcon?: IconProp;
  @Output() actionClick = new EventEmitter<void>();
}
