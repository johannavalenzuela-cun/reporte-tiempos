import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { DiaCalendario } from '../../core/models';
import { MarcacionService } from '../../core/services/api.service';
import { ESTADOS, deIso, fechaIso, horaCorta } from '../../core/utils';

@Component({
  selector: 'app-calendario-mes',
  standalone: true,
  imports: [DatePipe, TooltipModule, SkeletonModule],
  template: `
    <div class="cal">
      <div class="cal-top">
        <button type="button" class="nav" (click)="moverMes(-1)" aria-label="Mes anterior"><i class="pi pi-chevron-left"></i></button>
        <span class="mes">{{ mes() | date: 'MMMM y' }}</span>
        <button type="button" class="nav" (click)="moverMes(1)" aria-label="Mes siguiente"><i class="pi pi-chevron-right"></i></button>
      </div>

      <div class="leyenda">
        <span><i class="ok"></i>Completo</span>
        <span><i class="warn"></i>Sin salida</span>
        <span><i class="bad"></i>Sin marcar</span>
        <span><i class="off"></i>No laboral</span>
      </div>

      @if (cargando()) {
        <p-skeleton height="290px" borderRadius="12px" />
      } @else {
        <div class="semana">
          @for (d of ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']; track d) {
            <span>{{ d }}</span>
          }
        </div>
        <div class="dias">
          @for (v of huecos(); track $index) {
            <span></span>
          }
          @for (dia of dias(); track dia.fecha) {
            <button type="button"
              [class]="'dia ' + claseDia(dia)"
              [class.sel]="seleccionado()?.fecha === dia.fecha"
              [class.hoy]="dia.fecha === hoy"
              [pTooltip]="tooltip(dia)" tooltipPosition="top"
              (click)="elegir(dia)">
              <span class="num">{{ numero(dia) }}</span>
              @if (dia.horas > 0) {
                <small>{{ dia.horas.toFixed(1) }}h</small>
              }
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .cal-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: .8rem; }
    .mes { font-weight: 700; font-size: 1.1rem; text-transform: capitalize; }
    .nav { border: 1px solid var(--tc-border); background: #fff; width: 36px; height: 36px; border-radius: 10px; cursor: pointer; color: var(--tc-text-2); }
    .nav:hover { background: var(--tc-primary-50); color: var(--tc-primary); }
    .leyenda { display: flex; flex-wrap: wrap; gap: .4rem 1.1rem; font-size: .88rem; color: var(--tc-text-2); margin-bottom: 1rem; }
    .leyenda i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: .4rem; }
    .leyenda .ok, .dia.ok { background: var(--tc-ok-bg); }
    .leyenda .warn, .dia.warn { background: var(--tc-warn-bg); }
    .leyenda .bad, .dia.bad { background: var(--tc-bad-bg); }
    .leyenda .off { background: #e9ebf2; }
    .leyenda .ok { background: var(--tc-ok); } .leyenda .warn { background: #f59e0b; } .leyenda .bad { background: var(--tc-bad); }
    .semana, .dias { display: grid; grid-template-columns: repeat(7, 1fr); gap: .4rem; }
    .semana span { text-align: center; font-size: .8rem; font-weight: 700; color: var(--tc-text-3); text-transform: uppercase; padding-bottom: .2rem; }
    .dia {
      border: 1.5px solid transparent; border-radius: 11px; min-height: 54px; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
      font-family: inherit; color: var(--tc-text); transition: transform .12s, border-color .12s;
    }
    .dia:hover { transform: translateY(-1px); border-color: #c7cbe0; }
    .dia .num { font-weight: 700; font-size: .98rem; }
    .dia small { font-size: .74rem; color: var(--tc-text-2); }
    .dia.ok .num { color: #15803d; } .dia.warn .num { color: #b45309; } .dia.bad .num { color: #be123c; }
    .dia.off { background: #f3f4f8; color: var(--tc-text-3); }
    .dia.fut { background: #fff; border: 1.5px dashed #dcdfea; color: var(--tc-text-3); }
    .dia.hoy { box-shadow: inset 0 0 0 2px var(--tc-accent); }
    .dia.sel { border-color: var(--tc-primary); }
    @media (max-width: 480px) { .dia { min-height: 44px; } .dia small { display: none; } }
  `]
})
export class CalendarioMesComponent implements OnChanges {
  private marcaciones = inject(MarcacionService);

  @Input({ required: true }) empleadoId!: number;
  @Output() diaElegido = new EventEmitter<DiaCalendario>();
  @Output() cargado = new EventEmitter<DiaCalendario[]>();

  mes = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  dias = signal<DiaCalendario[]>([]);
  huecos = signal<number[]>([]);
  cargando = signal(false);
  seleccionado = signal<DiaCalendario | null>(null);
  hoy = fechaIso(new Date());

  ngOnChanges() {
    if (this.empleadoId) this.cargar();
  }

  moverMes(n: number) {
    const m = this.mes();
    this.mes.set(new Date(m.getFullYear(), m.getMonth() + n, 1));
    this.seleccionado.set(null);
    this.cargar();
  }

  cargar() {
    const m = this.mes();
    this.cargando.set(true);
    this.marcaciones.calendario(this.empleadoId, m.getFullYear(), m.getMonth() + 1).subscribe({
      next: dias => {
        // lunes = 0
        const primero = (m.getDay() + 6) % 7;
        this.huecos.set(Array(primero).fill(0));
        this.dias.set(dias);
        this.cargando.set(false);
        this.cargado.emit(dias);
        const sel = this.seleccionado();
        if (sel) this.seleccionado.set(dias.find(d => d.fecha === sel.fecha) ?? null);
      },
      error: () => this.cargando.set(false)
    });
  }

  elegir(dia: DiaCalendario) {
    this.seleccionado.set(dia);
    this.diaElegido.emit(dia);
  }

  claseDia(d: DiaCalendario): string {
    if (d.futuro) return 'fut';
    if (d.estado === 'COMPLETO') return 'ok';
    if (d.estado === 'INCOMPLETO') return 'warn';
    if (d.festivo || d.fin_semana) return 'off';
    return 'bad';
  }

  numero(d: DiaCalendario) {
    return deIso(d.fecha).getDate();
  }

  tooltip(d: DiaCalendario): string {
    if (d.festivo) return d.festivo;
    if (d.futuro) return '';
    if (d.fin_semana && d.estado === 'SIN_MARCAR') return 'Fin de semana';
    if (d.estado === 'SIN_MARCAR') return 'Sin marcación';
    return `${ESTADOS[d.estado]} · ${horaCorta(d.hora_entrada)} - ${horaCorta(d.hora_salida)}`;
  }
}
