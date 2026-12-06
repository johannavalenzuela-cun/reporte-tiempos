import { Component, Input } from '@angular/core';
import { EstadoDia } from '../../core/models';
import { ESTADOS } from '../../core/utils';

@Component({
  selector: 'app-estado-chip',
  standalone: true,
  template: `<span class="chip con-punto" [class]="clase()">{{ texto() }}</span>`
})
export class EstadoChipComponent {
  @Input({ required: true }) estado!: EstadoDia;

  texto() {
    return ESTADOS[this.estado] ?? this.estado;
  }

  clase() {
    const c = { COMPLETO: 'ok', INCOMPLETO: 'warn', SIN_MARCAR: 'bad' }[this.estado];
    return 'chip con-punto ' + c;
  }
}
