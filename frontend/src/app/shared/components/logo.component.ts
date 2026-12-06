import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  template: `
    <span class="logo" [class.claro]="claro">
      <svg viewBox="0 0 32 32" [attr.width]="tam" [attr.height]="tam" aria-hidden="true">
        <rect width="32" height="32" rx="9" [attr.fill]="claro ? 'rgba(255,255,255,.16)' : '#4F46E5'" />
        <circle cx="16" cy="17" r="8.6" fill="none" stroke="#fff" stroke-width="2.4" />
        <path d="M16 12.4v4.8l3 2" fill="none" stroke="#5EEAD4" stroke-width="2.4" stroke-linecap="round" />
        <rect x="13" y="4.4" width="6" height="2.6" rx="1.3" fill="#fff" />
      </svg>
      @if (texto) {
        <span class="nombre">Tempo<b>Check</b></span>
      }
    </span>
  `,
  styles: [`
    .logo { display: inline-flex; align-items: center; gap: .6rem; }
    .nombre { font-size: 1.3rem; font-weight: 600; color: var(--tc-text); letter-spacing: -.01em; }
    .nombre b { font-weight: 800; color: var(--tc-primary); }
    .claro .nombre { color: #fff; }
    .claro .nombre b { color: #99f6e4; }
  `]
})
export class LogoComponent {
  @Input() tam = 34;
  @Input() texto = true;
  @Input() claro = false;
}
