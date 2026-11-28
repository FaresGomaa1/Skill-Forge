import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';

@Component({
  selector: 'sf-not-found',
  standalone: true,
  imports: [RouterLink, FontAwesomeModule],
  template: `
    <section class="sf-surface p-5 text-center my-4">
      <div class="small sf-mono sf-text-muted mb-2">404</div>
      <h1 class="h3 mb-2">Page Not Found</h1>
      <p class="sf-text-secondary mb-4">
        The learning module or record route you requested does not exist.
      </p>
      <a routerLink="/dashboard" class="sf-btn sf-btn-primary text-decoration-none">
        <fa-icon icon="arrow-left" aria-hidden="true"></fa-icon>
        <span>Return to Dashboard</span>
      </a>
    </section>
  `,
})
export class NotFoundComponent {}
