import { Component, Input } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

@Component({
  selector: 'sf-status-label',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    <span [class]="'sf-status-text ' + toneClass">
      <fa-icon [icon]="icon" aria-hidden="true"></fa-icon>
      <span>{{ label }}</span>
    </span>
  `,
})
export class StatusLabelComponent {
  @Input({ required: true }) label = '';
  @Input() tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' = 'neutral';

  get toneClass(): string {
    return `sf-status-${this.tone}`;
  }

  get icon(): IconProp {
    switch (this.tone) {
      case 'success':
        return 'check-circle';
      case 'warning':
        return 'triangle-exclamation';
      case 'danger':
        return 'circle-exclamation';
      case 'info':
        return 'clock';
      default:
        return 'circle-info';
    }
  }
}
