import { Component, OnDestroy, OnInit, computed, inject, signal, ViewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageService } from 'primeng/api';
import { MarcacionService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { DiaCalendario, MiJornada } from '../../core/models';
import { horaCorta, mensajeError } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { CalendarioMesComponent } from '../../shared/components/calendario-mes.component';
import { EstadoChipComponent } from '../../shared/components/estado-chip.component';

@Component({
  selector: 'app-mi-jornada',
  standalone: true,
  imports: [DatePipe, DecimalPipe, ButtonModule, SkeletonModule, PageHeaderComponent, CalendarioMesComponent, EstadoChipComponent],
  template: `
    <div class="panel">
      <app-page-header titulo="Mi jornada" subtitulo="Registra tu entrada y tu salida. La hora la toma el sistema automáticamente."
                       [migas]="[{ label: 'Inicio', link: '/' }, { label: 'Mi jornada' }]" />

      @if (jornada(); as j) {
        <div class="fila">
          <div class="reloj-card">
            <span class="hoy capital">{{ ahora() | date: 'EEEE d \\'de\\' MMMM' }}</span>
            <div class="reloj">{{ ahora() | date: 'hh:mm' }}<small>{{ ahora() | date: ':ss a' }}</small></div>

            <button pButton type="button" class="marcar" [class.btn-accent]="j.siguiente_accion === 'ENTRADA'"
                    [icon]="j.siguiente_accion === 'ENTRADA' ? 'pi pi-sign-in' : 'pi pi-sign-out'"
                    [label]="j.siguiente_accion === 'ENTRADA' ? 'Marcar entrada' : 'Marcar salida'"
                    [loading]="marcando()" (click)="marcar()"></button>
            @if (j.marcacion?.hora_salida) {
              <small class="nota">Si vuelves a marcar se actualiza tu hora de salida</small>
            }

            <div class="registro">
              <div><span>Entrada</span><strong>{{ hora(j.marcacion?.hora_entrada ?? null) }}</strong></div>
              <div><span>Salida</span><strong>{{ hora(j.marcacion?.hora_salida ?? null) }}</strong></div>
              <div><span>Horas hoy</span><strong>{{ (j.marcacion?.horas ?? 0) | number: '1.1-1' }}</strong></div>
            </div>
            @if (j.marcacion) {
              <app-estado-chip [estado]="j.marcacion.estado" />
            }
          </div>

          <div class="tarjeta semana">
            <div class="tarjeta-titulo">Mi semana</div>
            <div class="meta">
              <div class="anillo" [style.background]="anillo()">
                <div class="anillo-in">
                  <strong>{{ j.horas_semana | number: '1.1-1' }}</strong>
                  <span>de {{ j.meta_semana }} h</span>
                </div>
              </div>
              <div class="meta-txt">
                @if (faltan() > 0) {
                  <p>Te faltan <b>{{ faltan() | number: '1.1-1' }} horas</b> para completar la meta semanal.</p>
                } @else {
                  <p class="ok"><i class="pi pi-check-circle"></i> Ya cumpliste las {{ j.meta_semana }} horas de esta semana.</p>
                }
                <p class="texto-3">La meta se cuenta de lunes a viernes. Se toma tu primera y última marcación de cada día.</p>
              </div>
            </div>
          </div>
        </div>

        <div class="tarjeta">
          <div class="tarjeta-titulo">Mi calendario</div>
          <div class="cal-fila">
            <app-calendario-mes #cal [empleadoId]="empleadoId()" (diaElegido)="dia.set($event)" />
            <div class="detalle">
              @if (dia(); as d) {
                <h3 class="capital">{{ d.fecha | date: 'EEEE d \\'de\\' MMMM' }}</h3>
                @if (d.festivo) { <span class="chip info">Festivo: {{ d.festivo }}</span> }
                <dl>
                  <dt>Entrada</dt><dd>{{ hora(d.hora_entrada) }}</dd>
                  <dt>Salida</dt><dd>{{ hora(d.hora_salida) }}</dd>
                  <dt>Horas</dt><dd>{{ d.horas | number: '1.1-2' }}</dd>
                </dl>
                @if (!d.futuro && !d.festivo && !d.fin_semana) { <app-estado-chip [estado]="d.estado" /> }
              } @else {
                <div class="vacio"><i class="pi pi-calendar"></i>Selecciona un día para ver el detalle</div>
              }
            </div>
          </div>
        </div>
      } @else {
        <p-skeleton height="320px" borderRadius="14px" />
      }
    </div>
  `,
  styles: [`
    .fila { display: grid; grid-template-columns: 1.1fr 1fr; gap: 1.2rem; margin-bottom: 1.2rem; }
    .reloj-card {
      border-radius: 16px; padding: 1.8rem; text-align: center; display: flex; flex-direction: column; align-items: center; gap: .9rem;
      background: linear-gradient(180deg, var(--tc-primary-50), #fff 70%); border: 1px solid var(--tc-primary-100);
    }
    .hoy { color: var(--tc-text-2); font-weight: 600; }
    .reloj { font-size: 3.6rem; font-weight: 800; letter-spacing: -.02em; color: var(--tc-primary-700); line-height: 1; font-variant-numeric: tabular-nums; }
    .reloj small { font-size: 1.2rem; font-weight: 600; color: var(--tc-text-3); margin-left: .2rem; }
    .marcar { font-size: 1.1rem; padding: .95rem 2.2rem; border-radius: 14px; min-width: 240px; }
    .nota { color: var(--tc-text-3); margin-top: -.4rem; }
    .registro { display: grid; grid-template-columns: repeat(3, 1fr); width: 100%; max-width: 420px; background: #fff; border: 1px solid var(--tc-border); border-radius: 12px; }
    .registro div { padding: .8rem .5rem; display: flex; flex-direction: column; }
    .registro div + div { border-left: 1px solid var(--tc-border); }
    .registro span { font-size: .8rem; text-transform: uppercase; font-weight: 700; color: var(--tc-text-3); letter-spacing: .04em; }
    .registro strong { font-size: 1.3rem; }
    .meta { display: flex; align-items: center; gap: 1.5rem; flex-wrap: wrap; }
    .anillo { width: 150px; height: 150px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .anillo-in { width: 118px; height: 118px; border-radius: 50%; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .anillo-in strong { font-size: 1.9rem; font-weight: 800; line-height: 1; }
    .anillo-in span { color: var(--tc-text-3); font-size: .9rem; }
    .meta-txt { flex: 1; min-width: 200px; }
    .meta-txt p { margin: 0 0 .6rem; font-size: 1.02rem; }
    .meta-txt .ok { color: var(--tc-ok); font-weight: 600; }
    .cal-fila { display: grid; grid-template-columns: 1.6fr 1fr; gap: 1.5rem; }
    .detalle { background: #f8f9fc; border-radius: 12px; padding: 1.2rem; }
    .detalle h3 { font-size: 1.1rem; margin-bottom: .6rem; }
    dl { display: grid; grid-template-columns: auto 1fr; gap: .5rem 1rem; margin: .8rem 0 1rem; }
    dt { color: var(--tc-text-2); } dd { margin: 0; font-weight: 700; }
    @media (max-width: 992px) { .fila, .cal-fila { grid-template-columns: 1fr; } .reloj { font-size: 3rem; } }
  `]
})
export class MiJornadaComponent implements OnInit, OnDestroy {
  private marcaciones = inject(MarcacionService);
  private auth = inject(AuthService);
  private toast = inject(MessageService);

  @ViewChild('cal') calendario?: CalendarioMesComponent;

  jornada = signal<MiJornada | null>(null);
  ahora = signal(new Date());
  marcando = signal(false);
  dia = signal<DiaCalendario | null>(null);
  empleadoId = computed(() => this.auth.usuario()?.empleado_id ?? 0);
  hora = horaCorta;

  private diferencia = 0;
  private timer?: ReturnType<typeof setInterval>;

  faltan = computed(() => {
    const j = this.jornada();
    return j ? Math.max(j.meta_semana - j.horas_semana, 0) : 0;
  });

  anillo = computed(() => {
    const j = this.jornada();
    const pct = j ? Math.min(j.horas_semana / j.meta_semana, 1) * 360 : 0;
    return `conic-gradient(var(--tc-accent) ${pct}deg, #e9ebf3 ${pct}deg)`;
  });

  ngOnInit() {
    this.cargar();
    this.timer = setInterval(() => this.ahora.set(new Date(Date.now() + this.diferencia)), 1000);
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }

  cargar() {
    this.marcaciones.miJornada().subscribe(j => {
      // el reloj muestra la hora del servidor, no la del pc
      const servidor = new Date(`${j.fecha}T${j.hora_servidor}`);
      this.diferencia = servidor.getTime() - Date.now();
      this.jornada.set(j);
    });
  }

  marcar() {
    const tipo = this.jornada()?.siguiente_accion === 'ENTRADA' ? 'Entrada' : 'Salida';
    this.marcando.set(true);
    this.marcaciones.marcar().subscribe({
      next: m => {
        const h = horaCorta(tipo === 'Entrada' ? m.hora_entrada : m.hora_salida);
        this.toast.add({ severity: 'success', summary: `${tipo} registrada`, detail: `Quedó registrada a las ${h}` });
        this.marcando.set(false);
        this.cargar();
        this.calendario?.cargar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.add({ severity: 'warn', summary: 'No se pudo marcar', detail: mensajeError(e) });
        this.marcando.set(false);
      }
    });
  }
}
