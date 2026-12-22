import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { SelectButtonModule } from 'primeng/selectbutton';
import { SkeletonModule } from 'primeng/skeleton';
import { ConfirmationService, MessageService } from 'primeng/api';

import { EmpleadoService, MarcacionService } from '../../core/services/api.service';
import { Empleado, Marcacion } from '../../core/models';
import { fechaIso, horaCorta, iniciales, mensajeError } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { EstadoChipComponent } from '../../shared/components/estado-chip.component';

@Component({
  selector: 'app-marcaciones',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, ReactiveFormsModule, TableModule, ButtonModule, DropdownModule, CalendarModule,
            InputTextModule, DialogModule, TooltipModule, SelectButtonModule, SkeletonModule, PageHeaderComponent, EstadoChipComponent],
  template: `
    <div class="panel">
      <app-page-header titulo="Marcaciones" subtitulo="Historial de entradas y salidas. Desde aquí puedes registrar o corregir marcaciones."
                       [migas]="[{ label: 'Inicio', link: '/' }, { label: 'Marcaciones' }]">
        <button pButton icon="pi pi-plus" label="Registro manual" class="p-button-outlined" (click)="nueva()"></button>
      </app-page-header>

      <div class="filtros">
        <p-dropdown [options]="empleados()" [(ngModel)]="fEmpleado" optionValue="id" [filter]="true" filterBy="nombres,apellidos,documento"
                    [showClear]="true" placeholder="Todos los empleados" (onChange)="cargar()">
          <ng-template let-e pTemplate="item">{{ e.nombres }} {{ e.apellidos }}</ng-template>
          <ng-template let-e pTemplate="selectedItem">{{ e.nombres }} {{ e.apellidos }}</ng-template>
        </p-dropdown>
        <p-calendar [(ngModel)]="fFechas" selectionMode="range" dateFormat="dd/mm/yy" [showIcon]="true" [readonlyInput]="true"
                    placeholder="Rango de fechas" (onSelect)="fFechas?.[1] && cargar()" [showButtonBar]="true" (onClearClick)="cargar()" />
        <p-selectButton [options]="origenes" [(ngModel)]="fOrigen" optionLabel="label" optionValue="value" (onChange)="cargar()" />
      </div>

      @if (cargando()) {
        <p-skeleton height="380px" borderRadius="14px" />
      } @else {
        <p-table [value]="lista()" [paginator]="lista().length > 12" [rows]="12" [tableStyle]="{ 'min-width': '60rem' }">
          <ng-template pTemplate="header">
            <tr>
              <th pSortableColumn="fecha">Fecha <p-sortIcon field="fecha" /></th>
              <th>Empleado</th>
              <th class="text-center">Entrada</th>
              <th class="text-center">Salida</th>
              <th pSortableColumn="horas" class="text-center">Horas <p-sortIcon field="horas" /></th>
              <th class="text-center">Estado</th>
              <th>Origen</th>
              <th></th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-m>
            <tr>
              <td><strong>{{ m.fecha | date: 'dd/MM/yyyy' }}</strong><small class="bloque texto-3">{{ m.fecha | date: 'EEEE' }}</small></td>
              <td>
                <div class="persona"><span class="avatar">{{ ini(m.empleado.nombres, m.empleado.apellidos) }}</span>
                  {{ m.empleado.nombres }} {{ m.empleado.apellidos }}</div>
              </td>
              <td class="text-center hora">{{ hora(m.hora_entrada) }}</td>
              <td class="text-center hora">{{ hora(m.hora_salida) }}</td>
              <td class="text-center"><b>{{ m.horas | number: '1.1-2' }}</b></td>
              <td class="text-center"><app-estado-chip [estado]="m.estado" /></td>
              <td>
                @if (m.origen === 'MANUAL') {
                  <span class="chip info" [pTooltip]="m.observacion">Manual</span>
                } @else {
                  <span class="chip teal">App</span>
                }
              </td>
              <td class="text-right nowrap">
                <button pButton icon="pi pi-pencil" class="p-button-text" pTooltip="Corregir" aria-label="Corregir" (click)="editar(m)"></button>
                <button pButton icon="pi pi-trash" class="p-button-text p-button-danger" pTooltip="Eliminar" aria-label="Eliminar" (click)="eliminar(m)"></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td colspan="8"><div class="vacio"><i class="pi pi-history"></i><strong>Sin marcaciones</strong>No hay registros con esos filtros</div></td></tr>
          </ng-template>
        </p-table>
      }
    </div>

    <p-dialog [(visible)]="dialogo" [modal]="true" [draggable]="false" [style]="{ width: '520px', maxWidth: '95vw' }"
              [header]="editando() ? 'Corregir marcación' : 'Registro manual'">
      <form [formGroup]="form" (ngSubmit)="guardar()" class="dlg" novalidate>
        @if (editando(); as m) {
          <div class="resumen"><b>{{ m.empleado.nombres }} {{ m.empleado.apellidos }}</b> · {{ m.fecha | date: 'fullDate' }}</div>
        } @else {
          <div class="campo">
            <label>Empleado <span class="requerido">*</span></label>
            <p-dropdown [options]="empleados()" formControlName="empleado_id" optionValue="id" [filter]="true"
                        filterBy="nombres,apellidos" placeholder="Selecciona" appendTo="body">
              <ng-template let-e pTemplate="item">{{ e.nombres }} {{ e.apellidos }}</ng-template>
              <ng-template let-e pTemplate="selectedItem">{{ e.nombres }} {{ e.apellidos }}</ng-template>
            </p-dropdown>
          </div>
          <div class="campo">
            <label>Fecha <span class="requerido">*</span></label>
            <p-calendar formControlName="fecha" dateFormat="dd/mm/yy" [maxDate]="hoy" [showIcon]="true" appendTo="body" />
          </div>
        }
        <div class="dos">
          <div class="campo">
            <label>Hora entrada <span class="requerido">*</span></label>
            <input pInputText type="time" formControlName="hora_entrada" />
          </div>
          <div class="campo">
            <label>Hora salida</label>
            <input pInputText type="time" formControlName="hora_salida" />
          </div>
        </div>
        <div class="campo">
          <label>Motivo <span class="requerido">*</span></label>
          <input pInputText formControlName="observacion" placeholder="¿Por qué se registra o corrige a mano?" />
          <span class="ayuda">Queda guardado para tener trazabilidad del cambio</span>
        </div>
        @if (error()) { <span class="error">{{ error() }}</span> }
        <div class="botones">
          <button pButton type="button" label="Cancelar" class="p-button-text" (click)="dialogo = false"></button>
          <button pButton type="submit" label="Guardar" icon="pi pi-check" [loading]="guardando()"></button>
        </div>
      </form>
    </p-dialog>
  `,
  styles: [`
    .filtros { display: grid; grid-template-columns: 1.4fr 1fr auto; gap: .75rem; margin-bottom: 1.2rem; }
    .persona { display: flex; align-items: center; gap: .7rem; }
    .persona .avatar { width: 34px; height: 34px; font-size: .8rem; border-radius: 10px; }
    .bloque { display: block; font-size: .85rem; }
    .bloque::first-letter { text-transform: uppercase; }
    .hora { font-variant-numeric: tabular-nums; font-weight: 600; }
    .nowrap { white-space: nowrap; }
    .dlg { display: flex; flex-direction: column; gap: 1rem; }
    .dlg input { width: 100%; }
    .dos { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; }
    .resumen { background: var(--tc-primary-50); color: var(--tc-primary-700); padding: .75rem 1rem; border-radius: 10px; }
    .error { color: var(--tc-bad); font-size: .92rem; }
    .botones { display: flex; justify-content: flex-end; gap: .5rem; }
    @media (max-width: 768px) { .filtros { grid-template-columns: 1fr; } }
  `]
})
export class MarcacionesComponent implements OnInit {
  private api = inject(MarcacionService);
  private empleadosApi = inject(EmpleadoService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);

  lista = signal<Marcacion[]>([]);
  empleados = signal<Empleado[]>([]);
  cargando = signal(true);

  fEmpleado: number | null = null;
  fFechas: Date[] | null = null;
  fOrigen: string | null = null;
  origenes = [
    { label: 'Todas', value: null },
    { label: 'App', value: 'APP' },
    { label: 'Manuales', value: 'MANUAL' }
  ];

  dialogo = false;
  editando = signal<Marcacion | null>(null);
  guardando = signal(false);
  error = signal('');
  hoy = new Date();

  form = this.fb.group({
    empleado_id: [null as number | null],
    fecha: [null as Date | null],
    hora_entrada: ['', Validators.required],
    hora_salida: [''],
    observacion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]]
  });

  hora = horaCorta;
  ini = iniciales;

  ngOnInit() {
    this.empleadosApi.listar({ activo: true }).subscribe(e => this.empleados.set(e));
    // por defecto los ultimos 30 dias
    const desde = new Date();
    desde.setDate(desde.getDate() - 30);
    this.fFechas = [desde, new Date()];
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.api.listar({
      empleado_id: this.fEmpleado,
      desde: this.fFechas?.[0] ? fechaIso(this.fFechas[0]) : null,
      hasta: this.fFechas?.[1] ? fechaIso(this.fFechas[1]) : null,
      origen: this.fOrigen
    }).subscribe({
      next: l => {
        this.lista.set(l);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false)
    });
  }

  nueva() {
    this.editando.set(null);
    this.error.set('');
    this.form.reset({ fecha: new Date() });
    this.form.controls.empleado_id.setValidators(Validators.required);
    this.form.controls.fecha.setValidators(Validators.required);
    this.form.updateValueAndValidity();
    this.dialogo = true;
  }

  editar(m: Marcacion) {
    this.editando.set(m);
    this.error.set('');
    this.form.controls.empleado_id.clearValidators();
    this.form.controls.fecha.clearValidators();
    this.form.reset({
      hora_entrada: m.hora_entrada.substring(0, 5),
      hora_salida: m.hora_salida?.substring(0, 5) ?? '',
      observacion: m.observacion ?? ''
    });
    this.dialogo = true;
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Completa los campos obligatorios. El motivo debe tener al menos 5 caracteres.');
      return;
    }
    const v = this.form.getRawValue();
    if (v.hora_salida && v.hora_salida <= v.hora_entrada!) {
      this.error.set('La hora de salida debe ser mayor a la de entrada');
      return;
    }

    const base = { hora_entrada: v.hora_entrada!, hora_salida: v.hora_salida || null, observacion: v.observacion!.trim() };
    const m = this.editando();
    const peticion: Observable<unknown> = m
      ? this.api.corregir(m.id, base)
      : this.api.crear({ ...base, empleado_id: v.empleado_id!, fecha: fechaIso(v.fecha!) });

    this.guardando.set(true);
    peticion.subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Guardado', detail: m ? 'Marcación corregida' : 'Marcación registrada' });
        this.guardando.set(false);
        this.dialogo = false;
        this.cargar();
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(mensajeError(e));
        this.guardando.set(false);
      }
    });
  }

  eliminar(m: Marcacion) {
    this.confirm.confirm({
      header: 'Eliminar marcación',
      message: `Se eliminará la marcación de ${m.empleado.nombres} del ${m.fecha}. ¿Continuar?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.api.eliminar(m.id).subscribe({
        next: () => {
          this.toast.add({ severity: 'success', summary: 'Eliminada', detail: 'La marcación fue eliminada' });
          this.cargar();
        },
        error: (e: HttpErrorResponse) => this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) })
      })
    });
  }
}
