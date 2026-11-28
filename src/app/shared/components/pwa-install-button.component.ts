import { Component, inject, signal } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { PwaService } from '../../core/services/pwa.service';

@Component({
  selector: 'sf-pwa-install-button',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    @if (!pwa.isInstalled() && pwa.isInstallable()) {
      <button
        type="button"
        class="sf-btn sf-btn-secondary sf-btn-sm"
        (click)="pwa.promptInstall()"
      >
        <fa-icon icon="download" aria-hidden="true"></fa-icon>
        <span>Install App</span>
      </button>
    } @else if (!pwa.isInstalled() && pwa.isIOS()) {
      <button
        type="button"
        class="sf-btn sf-btn-secondary sf-btn-sm"
        (click)="showIosGuide.set(true)"
      >
        <fa-icon icon="download" aria-hidden="true"></fa-icon>
        <span>Install on iOS</span>
      </button>
    }

    @if (showIosGuide()) {
      <div class="sf-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ios-install-title">
        <div class="sf-modal-dialog p-4" style="max-width: 420px;">
          <h2 id="ios-install-title" class="h5 mb-2">Install SkillForge on iOS</h2>
          <p class="small sf-text-secondary mb-3">
            1. Tap the <strong>Share</strong> icon in Safari's toolbar.<br />
            2. Scroll down and tap <strong>Add to Home Screen</strong>.
          </p>
          <button
            type="button"
            class="sf-btn sf-btn-primary w-100"
            (click)="showIosGuide.set(false)"
          >
            Close
          </button>
        </div>
      </div>
    }
  `,
})
export class PwaInstallButtonComponent {
  readonly pwa = inject(PwaService);
  readonly showIosGuide = signal(false);
}
