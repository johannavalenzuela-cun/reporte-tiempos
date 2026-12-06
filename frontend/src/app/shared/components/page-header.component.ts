import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Miga {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [RouterLink],
  template: `
    <nav class="migas">
      <i class="pi pi-home"></i>
      @for (m of migas; track m.label; let ultimo = $last) {
        <span class="sep">/</span>
        @if (m.link && !ultimo) {
          <a [routerLink]="m.link">{{ m.label }}</a>
        } @else {
          <span class="actual">{{ m.label }}</span>
        }
      }
    </nav>
    <div class="encabezado">
      <div>
        <h1>{{ titulo }}</h1>
        @if (subtitulo) {
          <p>{{ subtitulo }}</p>
        }
      </div>
      <div class="acciones"><ng-content /></div>
    </div>
  `,
  styles: [`
    .migas { display: flex; align-items: center; gap: .45rem; font-size: .93rem; margin-bottom: 1.1rem; color: var(--tc-text-2); }
    .migas .pi { font-size: .9rem; }
    .migas a { color: var(--tc-primary); font-weight: 500; }
    .migas .actual { color: var(--tc-text); font-weight: 500; }
    .sep { color: var(--tc-text-3); }
    .encabezado { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.6rem; }
    h1 { font-size: 1.85rem; font-weight: 800; letter-spacing: -.015em; }
    p { margin: .35rem 0 0; color: var(--tc-text-2); font-size: 1.02rem; }
    .acciones { display: flex; gap: .6rem; flex-wrap: wrap; }
    .acciones:empty { display: none; }
  `]
})
export class PageHeaderComponent {
  @Input({ required: true }) titulo = '';
  @Input() subtitulo = '';
  @Input() migas: Miga[] = [];
}
