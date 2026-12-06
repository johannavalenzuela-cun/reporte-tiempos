import { Component, Input } from '@angular/core';

export type Tono = 'indigo' | 'teal' | 'amber' | 'rose' | 'green' | 'slate';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  template: `
    <div class="stat" [class.activa]="activa" [class.clic]="clic">
      <span class="icono" [class]="'icono ' + tono"><i [class]="'pi ' + icono"></i></span>
      <div>
        <span class="label">{{ label }}</span>
        <strong>{{ valor }}</strong>
        @if (detalle) {
          <small>{{ detalle }}</small>
        }
      </div>
    </div>
  `,
  styles: [`
    .stat {
      display: flex; align-items: center; gap: 1rem;
      padding: 1.1rem 1.2rem; border: 1px solid var(--tc-border); border-radius: var(--tc-radius);
      background: #fff; height: 100%; transition: border-color .15s, box-shadow .15s, transform .15s;
    }
    .stat.clic { cursor: pointer; }
    .stat.clic:hover { box-shadow: var(--tc-shadow); transform: translateY(-1px); }
    .stat.activa { border-color: var(--tc-primary); box-shadow: 0 0 0 1px var(--tc-primary); }
    .icono { width: 50px; height: 50px; border-radius: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .icono i { font-size: 1.3rem; }
    .indigo { background: var(--tc-primary-50); color: var(--tc-primary); }
    .teal { background: var(--tc-accent-50); color: var(--tc-accent-600); }
    .amber { background: #fff7e6; color: #d97706; }
    .rose { background: #fff1f3; color: #e11d48; }
    .green { background: #ecfdf3; color: #16a34a; }
    .slate { background: #f1f3f8; color: #5b6178; }
    .label { display: block; font-size: .8rem; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--tc-text-2); }
    strong { display: block; font-size: 1.85rem; font-weight: 800; line-height: 1.15; margin-top: .15rem; }
    small { color: var(--tc-text-3); font-size: .86rem; }
  `]
})
export class StatCardComponent {
  @Input({ required: true }) label = '';
  @Input() valor: string | number = 0;
  @Input() icono = 'pi-chart-bar';
  @Input() tono: Tono = 'indigo';
  @Input() detalle = '';
  @Input() activa = false;
  @Input() clic = false;
}
