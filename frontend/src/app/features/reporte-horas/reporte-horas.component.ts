import { Component, OnInit, computed, inject, signal, ViewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';

import { CatalogoService, EmpleadoService, MarcacionService, ReporteService } from '../../core/services/api.service';
import { ExcelService } from '../../core/services/excel.service';
import { AuthService } from '../../core/services/auth.service';
import { Cargo, CentroCosto, DiaCalendario, EmpleadoMini, EstadoDia, FilaReporte } from '../../core/models';
import { ESTADOS, fechaIso, horaCorta, iniciales, mensajeError } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { EstadoChipComponent } from '../../shared/components/estado-chip.component';
import { CalendarioMesComponent } from '../../shared/components/calendario-mes.component';

type Rango = 'ayer' | 'semana' | 'semanaAnt' | 'mes' | 'mesAnt' | 'otro';

@Component({
  selector: 'app-reporte-horas',
  standalone: true,
  imports: [
    DatePipe, DecimalPipe, FormsModule, TableModule, DropdownModule, CalendarModule, ButtonModule, InputTextModule,
    DialogModule, SkeletonModule, TooltipModule, PageHeaderComponent, StatCardComponent, EstadoChipComponent, CalendarioMesComponent
  ],
  template: `
    <div class="panel">
      <app-page-header titulo="Reporte de horas" subtitulo="Horas trabajadas por empleado frente a la meta de 42 horas semanales"
                       [migas]="[{ label: 'Inicio', link: '/' }, { label: 'Reporte de horas' }]">
        <button pButton icon="pi pi-file-excel" label="Exportar Excel" class="btn-accent"
                [disabled]="!filtradas().length" (click)="exportar()"></button>
      </app-page-header>

      <div class="kpis">
        <app-stat-card label="Empleados" [valor]="filtradas().length" icono="pi-users" tono="indigo"
                       [activa]="filtroCumple === null" [clic]="true" (click)="filtrarCumple(null)" />
        <app-stat-card label="Cumplen la meta" [valor]="resumen().cumplen" icono="pi-check-circle" tono="green"
                       [activa]="filtroCumple === true" [clic]="true" (click)="filtrarCumple(true)" />
        <app-stat-card label="Les faltan horas" [valor]="resumen().faltan" icono="pi-exclamation-triangle" tono="amber"
                       [activa]="filtroCumple === false" [clic]="true" (click)="filtrarCumple(false)" />
        <app-stat-card label="Horas registradas" [valor]="(resumen().horas | number: '1.0-0') ?? '0'" icono="pi-clock" tono="teal"
                       [detalle]="'esperadas por persona: ' + (resumen().esperadas | number: '1.0-1')" />
      </div>

      <div class="rangos">
        @for (r of rangos; track r.valor) {
          <button type="button" class="rango" [class.on]="rango === r.valor" (click)="elegirRango(r.valor)">{{ r.label }}</button>
        }
        <p-calendar [(ngModel)]="fechas" selectionMode="range" dateFormat="dd/mm/yy" [showIcon]="true"
                    [readonlyInput]="true" placeholder="Rango personalizado" styleClass="rango-cal"
                    (onSelect)="rangoManual()" />
      </div>

      <div class="filtros">
        <span class="p-input-icon-left buscar">
          <i class="pi pi-search"></i>
          <input pInputText [ngModel]="texto()" (ngModelChange)="texto.set($event)" placeholder="Buscar por nombre o documento..." />
        </span>
        @if (esRrhh()) {
          <p-dropdown [options]="jefes()" [(ngModel)]="filtroJefe" optionValue="id" [showClear]="true"
                      placeholder="Todos los jefes" (onChange)="cargar()">
            <ng-template let-j pTemplate="item">{{ j.nombres }} {{ j.apellidos }}</ng-template>
            <ng-template let-j pTemplate="selectedItem">{{ j.nombres }} {{ j.apellidos }}</ng-template>
          </p-dropdown>
        }
        <p-dropdown [options]="cargos()" [(ngModel)]="filtroCargo" optionLabel="nombre" optionValue="id"
                    [showClear]="true" placeholder="Todos los cargos" [filter]="true" (onChange)="cargar()" />
        <p-dropdown [options]="centros()" [(ngModel)]="filtroCentro" optionLabel="nombre" optionValue="id"
                    [showClear]="true" placeholder="Todos los centros" (onChange)="cargar()" />
        <p-dropdown [options]="estados" [(ngModel)]="filtroEstado" optionLabel="label" optionValue="value"
                    [showClear]="true" placeholder="Estado de marcación" (onChange)="cargar()" />
      </div>

      <p class="periodo texto-2">
        <i class="pi pi-calendar"></i> Periodo: <b>{{ desde | date: 'dd/MM/yyyy' }}</b> al <b>{{ hasta | date: 'dd/MM/yyyy' }}</b>
      </p>

      @if (cargando()) {
        <p-skeleton height="380px" borderRadius="14px" />
      } @else {
        <p-table [value]="filtradas()" [paginator]="filtradas().length > 10" [rows]="10" [rowsPerPageOptions]="[10, 25, 50]"
                 sortField="apellidos" [tableStyle]="{ 'min-width': '64rem' }" styleClass="tabla">
          <ng-template pTemplate="header">
            <tr>
              <th pSortableColumn="apellidos">Empleado <p-sortIcon field="apellidos" /></th>
              <th pSortableColumn="cargo">Cargo <p-sortIcon field="cargo" /></th>
              <th>Jefe</th>
              <th pSortableColumn="horas_trabajadas" style="width: 210px">Horas <p-sortIcon field="horas_trabajadas" /></th>
              <th pSortableColumn="diferencia" class="text-center">Diferencia <p-sortIcon field="diferencia" /></th>
              <th class="text-center">Días</th>
              <th pSortableColumn="estado" class="text-center">Marcación <p-sortIcon field="estado" /></th>
              <th></th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-f>
            <tr>
              <td>
                <div class="persona">
                  <span class="avatar">{{ ini(f.nombres, f.apellidos) }}</span>
                  <div>
                    <strong>{{ f.nombres }} {{ f.apellidos }}</strong>
                    <small>CC {{ f.documento }}</small>
                  </div>
                </div>
              </td>
              <td>{{ f.cargo }}<small class="bloque texto-3">{{ f.area }}</small></td>
              <td class="nowrap">{{ f.jefe ?? '—' }}</td>
              <td>
                <div class="horas">
                  <span><b>{{ f.horas_trabajadas | number: '1.1-1' }}</b> / {{ f.horas_esperadas | number: '1.0-1' }} h</span>
                  <div class="barra" [class.baja]="!f.cumple_horas"><span [style.width.%]="porcentaje(f)"></span></div>
                </div>
              </td>
              <td class="text-center">
                <span class="dif" [class.pos]="f.diferencia >= 0">{{ f.diferencia > 0 ? '+' : '' }}{{ f.diferencia | number: '1.1-1' }} h</span>
              </td>
              <td class="text-center dias">
                <span pTooltip="Completos" class="d ok">{{ f.dias_completos }}</span>
                <span pTooltip="Sin salida" class="d warn">{{ f.dias_incompletos }}</span>
                <span pTooltip="Sin marcar" class="d bad">{{ f.dias_sin_marcar }}</span>
              </td>
              <td class="text-center"><app-estado-chip [estado]="f.estado" /></td>
              <td class="text-right">
                <button pButton icon="pi pi-calendar" class="p-button-text" pTooltip="Ver calendario" aria-label="Ver calendario" (click)="abrir(f)"></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td colspan="8"><div class="vacio"><i class="pi pi-search"></i><strong>Sin resultados</strong>Prueba con otro periodo o quita algún filtro</div></td></tr>
          </ng-template>
        </p-table>
      }
    </div>

    <p-dialog [(visible)]="modal" [modal]="true" [draggable]="false" [dismissableMask]="true"
              [style]="{ width: '980px', maxWidth: '96vw' }" header="Calendario de marcaciones" (onHide)="dia.set(null)">
      @if (empleado(); as e) {
        <div class="modal-top">
          <div class="persona">
            <span class="avatar lg">{{ ini(e.nombres, e.apellidos) }}</span>
            <div>
              <h3>{{ e.nombres }} {{ e.apellidos }}</h3>
              <span class="texto-2">{{ e.cargo }} · {{ e.centro_costo }}</span>
            </div>
          </div>
          <button pButton icon="pi pi-download" label="Excel del mes" class="p-button-outlined p-button-sm"
                  [disabled]="!diasMes().length" (click)="exportarMes()"></button>
        </div>

        <div class="modal-grid">
          <app-calendario-mes #cal [empleadoId]="e.empleado_id" (diaElegido)="elegirDia($event)" (cargado)="diasMes.set($event)" />

          <div class="detalle">
            @if (dia(); as d) {
              <h4 class="capital">{{ d.fecha | date: 'EEEE d \\'de\\' MMMM' }}</h4>
              @if (d.festivo) { <span class="chip info">Festivo: {{ d.festivo }}</span> }
              <dl>
                <dt>Entrada</dt><dd>{{ hora(d.hora_entrada) }}</dd>
                <dt>Salida</dt><dd>{{ hora(d.hora_salida) }}</dd>
                <dt>Horas</dt><dd>{{ d.horas | number: '1.1-2' }}</dd>
              </dl>

              @if (esRrhh() && !d.futuro) {
                <form class="correccion" #f="ngForm" (ngSubmit)="guardarCorreccion(f.valid)">
                  <strong>{{ d.marcacion_id ? 'Corregir marcación' : 'Registrar marcación manual' }}</strong>
                  <div class="dos">
                    <div class="campo">
                      <label>Entrada</label>
                      <input pInputText type="time" name="entrada" [(ngModel)]="corr.entrada" required />
                    </div>
                    <div class="campo">
                      <label>Salida</label>
                      <input pInputText type="time" name="salida" [(ngModel)]="corr.salida" />
                    </div>
                  </div>
                  <div class="campo">
                    <label>Motivo <span class="requerido">*</span></label>
                    <input pInputText name="motivo" [(ngModel)]="corr.motivo" required minlength="5" maxlength="255"
                           placeholder="Ej: olvidó marcar la salida" />
                  </div>
                  @if (errorCorr()) { <span class="error">{{ errorCorr() }}</span> }
                  <button pButton type="submit" label="Guardar" icon="pi pi-check" class="p-button-sm" [loading]="guardando()"></button>
                </form>
              }
            } @else {
              <div class="vacio"><i class="pi pi-calendar"></i>Haz clic en un día para ver el detalle</div>
            }
          </div>
        </div>
      }
    </p-dialog>
  `,
  styles: [`
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.4rem; }
    .rangos { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-bottom: .9rem; }
    .rango {
      border: 1px solid var(--tc-border); background: #fff; border-radius: 999px; padding: .5rem 1rem; cursor: pointer;
      font-family: inherit; font-size: .95rem; font-weight: 600; color: var(--tc-text-2);
    }
    .rango:hover { border-color: var(--tc-primary-100); color: var(--tc-primary); }
    .rango.on { background: var(--tc-primary); border-color: var(--tc-primary); color: #fff; }
    :host ::ng-deep .rango-cal { width: 260px; margin-left: auto; }
    .filtros { display: grid; grid-template-columns: minmax(240px, 1.6fr) repeat(4, minmax(0, 1fr)); gap: .75rem; margin-bottom: .8rem; }
    .buscar, .buscar input { width: 100%; }
    .periodo { margin: 0 0 1rem; font-size: .95rem; display: flex; gap: .4rem; align-items: center; }
    .persona { display: flex; align-items: center; gap: .75rem; }
    .persona strong { display: block; white-space: nowrap; }
    .nowrap { white-space: nowrap; }
    .persona small, .bloque { display: block; color: var(--tc-text-3); font-size: .86rem; }
    .horas span { font-size: .93rem; color: var(--tc-text-2); }
    .horas b { color: var(--tc-text); font-size: 1rem; }
    .horas .barra { margin-top: .35rem; }
    .dif { font-weight: 700; color: #b45309; }
    .dif.pos { color: var(--tc-ok); }
    .dias { white-space: nowrap; }
    .d { display: inline-flex; min-width: 28px; justify-content: center; padding: .1rem .35rem; border-radius: 7px; font-weight: 700; font-size: .88rem; margin: 0 .1rem; }
    .d.ok { background: var(--tc-ok-bg); color: var(--tc-ok); }
    .d.warn { background: var(--tc-warn-bg); color: var(--tc-warn); }
    .d.bad { background: var(--tc-bad-bg); color: var(--tc-bad); }
    .modal-top { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.3rem; }
    .modal-top h3 { font-size: 1.2rem; }
    .modal-grid { display: grid; grid-template-columns: 1.5fr 1fr; gap: 1.4rem; }
    .detalle { background: #f8f9fc; border-radius: 12px; padding: 1.2rem; }
    .detalle h4 { font-size: 1.08rem; margin-bottom: .5rem; }
    dl { display: grid; grid-template-columns: auto 1fr; gap: .45rem 1rem; margin: .8rem 0 1rem; }
    dt { color: var(--tc-text-2); } dd { margin: 0; font-weight: 700; }
    .correccion { border-top: 1px solid var(--tc-border); padding-top: 1rem; display: flex; flex-direction: column; gap: .8rem; }
    .correccion input { width: 100%; }
    .dos { display: grid; grid-template-columns: 1fr 1fr; gap: .7rem; }
    .error { color: var(--tc-bad); font-size: .9rem; }
    @media (max-width: 1100px) { .kpis { grid-template-columns: repeat(2, 1fr); } .filtros { grid-template-columns: 1fr 1fr; } .buscar { grid-column: 1 / -1; } }
    @media (max-width: 768px) { .modal-grid { grid-template-columns: 1fr; } :host ::ng-deep .rango-cal { width: 100%; margin-left: 0; } }
    @media (max-width: 560px) { .kpis, .filtros { grid-template-columns: 1fr; } }
  `]
})
export class ReporteHorasComponent implements OnInit {
  private reportes = inject(ReporteService);
  private catalogos = inject(CatalogoService);
  private empleados = inject(EmpleadoService);
  private marcaciones = inject(MarcacionService);
  private excel = inject(ExcelService);
  private auth = inject(AuthService);
  private toast = inject(MessageService);
  private route = inject(ActivatedRoute);

  @ViewChild('cal') calendario?: CalendarioMesComponent;

  filas = signal<FilaReporte[]>([]);
  cargando = signal(true);
  cargos = signal<Cargo[]>([]);
  centros = signal<CentroCosto[]>([]);
  jefes = signal<EmpleadoMini[]>([]);
  esRrhh = computed(() => this.auth.rol() === 'RRHH');

  rangos: { valor: Rango; label: string }[] = [
    { valor: 'ayer', label: 'Ayer' },
    { valor: 'semana', label: 'Esta semana' },
    { valor: 'semanaAnt', label: 'Semana pasada' },
    { valor: 'mes', label: 'Este mes' },
    { valor: 'mesAnt', label: 'Mes pasado' }
  ];
  estados = Object.entries(ESTADOS).map(([value, label]) => ({ value, label }));

  rango: Rango = 'semana';
  fechas: Date[] | null = null;
  desde = new Date();
  hasta = new Date();
  texto = signal('');
  filtroJefe: number | null = null;
  filtroCargo: number | null = null;
  filtroCentro: number | null = null;
  filtroEstado: EstadoDia | null = null;
  filtroCumple: boolean | null = null;

  private cumpleSignal = signal<boolean | null>(null);

  filtradas = computed(() => {
    const t = this.texto().toLowerCase().trim();
    const cumple = this.cumpleSignal();
    return this.filas().filter(f =>
      (!t || `${f.nombres} ${f.apellidos} ${f.documento}`.toLowerCase().includes(t)) &&
      (cumple === null || f.cumple_horas === cumple));
  });

  resumen = computed(() => {
    const filas = this.filas();
    return {
      cumplen: filas.filter(f => f.cumple_horas).length,
      faltan: filas.filter(f => !f.cumple_horas).length,
      horas: filas.reduce((s, f) => s + f.horas_trabajadas, 0),
      esperadas: filas[0]?.horas_esperadas ?? 0
    };
  });

  // modal
  modal = false;
  empleado = signal<FilaReporte | null>(null);
  dia = signal<DiaCalendario | null>(null);
  diasMes = signal<DiaCalendario[]>([]);
  corr = { entrada: '', salida: '', motivo: '' };
  guardando = signal(false);
  errorCorr = signal('');

  ini = iniciales;
  hora = horaCorta;

  ngOnInit() {
    this.catalogos.cargos().subscribe(c => this.cargos.set(c));
    this.catalogos.centros().subscribe(c => this.centros.set(c));
    if (this.esRrhh()) this.empleados.jefes().subscribe(j => this.jefes.set(j));

    const q = this.route.snapshot.queryParamMap;
    if (q.get('cumple') !== null) this.filtrarCumple(q.get('cumple') === 'true');
    this.elegirRango((q.get('rango') as Rango) || 'semana');
  }

  filtrarCumple(valor: boolean | null) {
    this.filtroCumple = valor;
    this.cumpleSignal.set(valor);
  }

  elegirRango(r: Rango) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const lunes = new Date(hoy);
    lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));

    switch (r) {
      case 'ayer': {
        const ayer = new Date(hoy);
        do { ayer.setDate(ayer.getDate() - 1); } while (ayer.getDay() === 0 || ayer.getDay() === 6);
        this.desde = ayer;
        this.hasta = ayer;
        break;
      }
      case 'semana':
        this.desde = lunes;
        this.hasta = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 4);
        break;
      case 'semanaAnt':
        this.desde = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() - 7);
        this.hasta = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() - 3);
        break;
      case 'mes':
        this.desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        this.hasta = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
        break;
      case 'mesAnt':
        this.desde = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
        this.hasta = new Date(hoy.getFullYear(), hoy.getMonth(), 0);
        break;
    }
    this.rango = r;
    this.fechas = null;
    this.cargar();
  }

  rangoManual() {
    if (this.fechas?.[0] && this.fechas?.[1]) {
      this.desde = this.fechas[0];
      this.hasta = this.fechas[1];
      this.rango = 'otro';
      this.cargar();
    }
  }

  cargar() {
    this.cargando.set(true);
    this.reportes.horas({
      desde: fechaIso(this.desde),
      hasta: fechaIso(this.hasta),
      jefe_id: this.filtroJefe,
      cargo_id: this.filtroCargo,
      centro_costo_id: this.filtroCentro,
      estado: this.filtroEstado
    }).subscribe({
      next: filas => {
        this.filas.set(filas);
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) });
        this.cargando.set(false);
      }
    });
  }

  porcentaje(f: FilaReporte) {
    if (!f.horas_esperadas) return 0;
    return Math.min((f.horas_trabajadas / f.horas_esperadas) * 100, 100);
  }

  abrir(f: FilaReporte) {
    this.empleado.set(f);
    this.dia.set(null);
    this.modal = true;
  }

  elegirDia(d: DiaCalendario) {
    this.dia.set(d);
    this.errorCorr.set('');
    this.corr = { entrada: d.hora_entrada?.substring(0, 5) ?? '', salida: d.hora_salida?.substring(0, 5) ?? '', motivo: '' };
  }

  guardarCorreccion(valido: boolean | null) {
    const d = this.dia();
    const e = this.empleado();
    if (!d || !e) return;
    if (!valido) {
      this.errorCorr.set('La hora de entrada y el motivo (mínimo 5 letras) son obligatorios');
      return;
    }
    if (this.corr.salida && this.corr.salida <= this.corr.entrada) {
      this.errorCorr.set('La salida debe ser después de la entrada');
      return;
    }

    const datos = { hora_entrada: this.corr.entrada, hora_salida: this.corr.salida || null, observacion: this.corr.motivo };
    const peticion: Observable<unknown> = d.marcacion_id
      ? this.marcaciones.corregir(d.marcacion_id, datos)
      : this.marcaciones.crear({ ...datos, empleado_id: e.empleado_id, fecha: d.fecha });

    this.guardando.set(true);
    peticion.subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Guardado', detail: 'La marcación se actualizó' });
        this.guardando.set(false);
        this.calendario?.cargar();
        this.dia.set(null);
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        this.errorCorr.set(mensajeError(err));
        this.guardando.set(false);
      }
    });
  }

  exportar() {
    const filas = this.filtradas().map(f => ({
      'Documento': f.documento,
      'Nombres': f.nombres,
      'Apellidos': f.apellidos,
      'Cargo': f.cargo,
      'Centro de costo': f.centro_costo,
      'Jefe': f.jefe ?? '',
      'Horas esperadas': f.horas_esperadas,
      'Horas trabajadas': f.horas_trabajadas,
      'Diferencia': f.diferencia,
      'Días completos': f.dias_completos,
      'Días sin salida': f.dias_incompletos,
      'Días sin marcar': f.dias_sin_marcar,
      'Estado': ESTADOS[f.estado],
      'Cumple meta': f.cumple_horas ? 'Sí' : 'No'
    }));
    this.excel.exportar(filas, 'Reporte de horas', `reporte_horas_${fechaIso(this.desde)}_${fechaIso(this.hasta)}`);
  }

  exportarMes() {
    const e = this.empleado();
    if (!e) return;
    const filas = this.diasMes()
      .filter(d => !d.futuro && (d.hora_entrada || (!d.fin_semana && !d.festivo)))
      .map(d => ({
        'Fecha': d.fecha,
        'Documento': e.documento,
        'Empleado': `${e.nombres} ${e.apellidos}`,
        'Entrada': horaCorta(d.hora_entrada),
        'Salida': horaCorta(d.hora_salida),
        'Horas': d.horas,
        'Estado': ESTADOS[d.estado]
      }));
    this.excel.exportar(filas, 'Marcaciones', `marcaciones_${e.documento}`);
  }
}
