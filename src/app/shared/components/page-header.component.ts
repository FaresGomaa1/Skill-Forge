import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';

export interface BreadcrumbItem {
  label: string;
  route?: string;
}

@Component({
  selector: 'sf-page-header',
  standalone: true,
  imports: [RouterLink, FontAwesomeModule],
  template: `
    <header class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
      <div>
        @if (breadcrumbs.length > 0) {
          <nav aria-label="Breadcrumb" class="mb-1">
            <ol class="list-unstyled d-flex flex-wrap align-items-center gap-2 mb-0 small sf-text-muted">
              @for (crumb of breadcrumbs; track crumb.label; let last = $last) {
                <li class="d-flex align-items-center gap-2">
                  @if (crumb.route && !last) {
                    <a [routerLink]="crumb.route" class="text-decoration-none sf-text-muted">
                      {{ crumb.label }}
                    </a>
                  } @else {
                    <span [class.sf-text-primary]="last" [class.fw-medium]="last">{{ crumb.label }}</span>
                  }
                  @if (!last) {
                    <span aria-hidden="true">/</span>
                  }
                </li>
              }
            </ol>
          </nav>
        }
        <h1 class="mb-1">{{ title }}</h1>
        @if (subtitle) {
          <p class="mb-0 sf-text-secondary small">{{ subtitle }}</p>
        }
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <ng-content></ng-content>
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() breadcrumbs: BreadcrumbItem[] = [];
}
