import { Component, inject } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'sf-toast-container',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    <div
      class="position-fixed bottom-0 end-0 p-3 d-flex flex-column gap-2"
      style="z-index: var(--sf-z-toast); max-width: 380px; width: 100%;"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of notifications.toasts(); track toast.id) {
        <div
          class="sf-surface p-3 d-flex align-items-start gap-3"
          style="box-shadow: var(--sf-shadow-md);"
          role="status"
        >
          <fa-icon
            [icon]="iconFor(toast.type)"
            [class]="colorClassFor(toast.type)"
            class="mt-1"
            aria-hidden="true"
          ></fa-icon>
          <div class="flex-grow-1 min-w-0">
            <div class="fw-semibold small sf-text-primary">{{ toast.title }}</div>
            @if (toast.message) {
              <div class="small sf-text-secondary mt-1">{{ toast.message }}</div>
            }
          </div>
          <button
            type="button"
            class="btn btn-sm p-1 border-0 sf-text-muted"
            aria-label="Dismiss notification"
            (click)="notifications.dismiss(toast.id)"
          >
            <fa-icon icon="xmark" aria-hidden="true"></fa-icon>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly notifications = inject(NotificationService);

  iconFor(type: string) {
    switch (type) {
      case 'success':
        return 'check-circle';
      case 'error':
        return 'circle-exclamation';
      case 'warning':
        return 'triangle-exclamation';
      default:
        return 'circle-info';
    }
  }

  colorClassFor(type: string): string {
    switch (type) {
      case 'success':
        return 'sf-status-success';
      case 'error':
        return 'sf-status-danger';
      case 'warning':
        return 'sf-status-warning';
      default:
        return 'sf-status-info';
    }
  }
}
