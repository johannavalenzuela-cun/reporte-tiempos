import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { CalendarModule } from 'primeng/calendar';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';

import { CatalogoService } from '../../core/services/api.service';
import { Cargo, CentroCosto, Festivo } from '../../core/models';
import { deIso, fechaIso, mensajeError } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

type Tab = 'cargos' | 'centros' | 'festivos';

const NOMBRES: Record<Tab, string> = { cargos: 'cargo', centros: 'centro de costo', festivos: 'festivo' };

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [DatePipe, FormsModule, TableModule, ButtonModule, InputTextModule, DialogModule, CalendarModule, TooltipModule, PageHeaderComponent],
  template: `
    <div class="panel">
      <app-page-header titulo="Catálogos" subtitulo="Cargos, centros de costo y días festivos"
                       [migas]="[{ label: 'Inicio', link: '/' }, { label: 'Catálogos' }]">
        <button pButton icon="pi pi-plus" [label]="'Nuevo ' + nombre()" class="p-button-outlined" (click)="abrir()"></button>
      </app-page-header>

      <div class="tabs">
        <button type="button" [class.on]="tab() === 'cargos'" (click)="tab.set('cargos')"><i class="pi pi-briefcase"></i>Cargos <span>{{ cargos().length }}</span></button>
        <button type="button" [class.on]="tab() === 'centros'" (click)="tab.set('centros')"><i class="pi pi-building"></i>Centros de costo <span>{{ centros().length }}</span></button>
        <button type="button" [class.on]="tab() === 'festivos'" (click)="tab.set('festivos')"><i class="pi pi-calendar"></i>Festivos <span>{{ festivos().length }}</span></button>
      </div>

      @if (tab() === 'cargos') {
        <p-table [value]="cargos()" [paginator]="cargos().length > 10" [rows]="10" sortField="area">
          <ng-template pTemplate="header">
            <tr><th pSortableColumn="nombre">Cargo <p-sortIcon field="nombre" /></th><th pSortableColumn="area">Área <p-sortIcon field="area" /></th><th></th></tr>
          </ng-template>
          <ng-template pTemplate="body" let-c>
            <tr>
              <td><strong>{{ c.nombre }}</strong></td>
              <td><span class="chip">{{ c.area }}</span></td>
              <td class="text-right acciones">
                <button pButton icon="pi pi-pencil" class="p-button-text" pTooltip="Editar" aria-label="Editar" (click)="abrir(c)"></button>
                <button pButton icon="pi pi-trash" class="p-button-text p-button-danger" pTooltip="Eliminar" aria-label="Eliminar" (click)="eliminar(c)"></button>
              </td>
            </tr>
          </ng-template>
        </p-table>
      } @else if (tab() === 'centros') {
        <p-table [value]="centros()" [paginator]="centros().length > 10" [rows]="10">
          <ng-template pTemplate="header">
            <tr><th>Código</th><th>Nombre</th><th>Descripción</th><th></th></tr>
          </ng-template>
          <ng-template pTemplate="body" let-c>
            <tr>
              <td><span class="chip info codigo">{{ c.codigo }}</span></td>
              <td><strong>{{ c.nombre }}</strong></td>
              <td class="texto-2">{{ c.descripcion ?? '—' }}</td>
              <td class="text-right acciones">
                <button pButton icon="pi pi-pencil" class="p-button-text" pTooltip="Editar" aria-label="Editar" (click)="abrir(c)"></button>
                <button pButton icon="pi pi-trash" class="p-button-text p-button-danger" pTooltip="Eliminar" aria-label="Eliminar" (click)="eliminar(c)"></button>
              </td>
            </tr>
          </ng-template>
        </p-table>
      } @else {
        <p-table [value]="festivos()" [paginator]="festivos().length > 10" [rows]="10">
          <ng-template pTemplate="header">
            <tr><th>Fecha</th><th>Nombre</th><th></th></tr>
          </ng-template>
          <ng-template pTemplate="body" let-f>
            <tr>
              <td><strong>{{ f.fecha + 'T00:00:00' | date: 'dd/MM/yyyy' }}</strong><small class="bloque texto-3">{{ f.fecha + 'T00:00:00' | date: 'EEEE' }}</small></td>
              <td>{{ f.nombre }}</td>
              <td class="text-right acciones">
                <button pButton icon="pi pi-pencil" class="p-button-text" pTooltip="Editar" aria-label="Editar" (click)="abrir(f)"></button>
                <button pButton icon="pi pi-trash" class="p-button-text p-button-danger" pTooltip="Eliminar" aria-label="Eliminar" (click)="eliminar(f)"></button>
              </td>
            </tr>
          </ng-template>
        </p-table>
      }
    </div>

    <p-dialog [(visible)]="dialogo" [modal]="true" [draggable]="false" [style]="{ width: '480px', maxWidth: '95vw' }"
              [header]="(item.id ? 'Editar ' : 'Nuevo ') + nombre()">
      <form #f="ngForm" (ngSubmit)="guardar(f.valid)" class="dlg" novalidate>
        @if (tab() === 'cargos') {
          <div class="campo">
            <label>Nombre del cargo <span class="requerido">*</span></label>
            <input pInputText name="nombre" [(ngModel)]="item.nombre" required minlength="3" maxlength="100" #n="ngModel" />
            @if (n.invalid && (n.touched || enviado)) { <span class="error">Mínimo 3 caracteres</span> }
          </div>
          <div class="campo">
            <label>Área <span class="requerido">*</span></label>
            <input pInputText name="area" [(ngModel)]="item.area" required minlength="2" maxlength="100" #a="ngModel" />
            @if (a.invalid && (a.touched || enviado)) { <span class="error">Escribe el área</span> }
          </div>
        } @else if (tab() === 'centros') {
          <div class="campo">
            <label>Código <span class="requerido">*</span></label>
            <input pInputText name="codigo" [(ngModel)]="item.codigo" required pattern="^[A-Z0-9-]{2,20}$" #c="ngModel"
                   (ngModelChange)="item.codigo = $event?.toUpperCase()" placeholder="ADM-01" />
            @if (c.invalid && (c.touched || enviado)) { <span class="error">Mayúsculas, números o guion (2 a 20)</span> }
          </div>
          <div class="campo">
            <label>Nombre <span class="requerido">*</span></label>
            <input pInputText name="nombre" [(ngModel)]="item.nombre" required minlength="3" maxlength="100" #n2="ngModel" />
            @if (n2.invalid && (n2.touched || enviado)) { <span class="error">Mínimo 3 caracteres</span> }
          </div>
          <div class="campo">
            <label>Descripción</label>
            <input pInputText name="descripcion" [(ngModel)]="item.descripcion" maxlength="255" />
          </div>
        } @else {
          <div class="campo">
            <label>Fecha <span class="requerido">*</span></label>
            <p-calendar name="fecha" [(ngModel)]="fechaFestivo" dateFormat="dd/mm/yy" [showIcon]="true" appendTo="body" required #fe="ngModel" />
            @if (fe.invalid && (fe.touched || enviado)) { <span class="error">Elige la fecha</span> }
          </div>
          <div class="campo">
            <label>Nombre del festivo <span class="requerido">*</span></label>
            <input pInputText name="nombreFestivo" [(ngModel)]="item.nombre" required minlength="3" maxlength="100" #nf="ngModel" />
            @if (nf.invalid && (nf.touched || enviado)) { <span class="error">Mínimo 3 caracteres</span> }
          </div>
        }
        @if (error()) { <span class="error">{{ error() }}</span> }
        <div class="botones">
          <button pButton type="button" label="Cancelar" class="p-button-text" (click)="dialogo = false"></button>
          <button pButton type="submit" label="Guardar" icon="pi pi-check" [loading]="guardando()"></button>
        </div>
      </form>
    </p-dialog>
  `,
  styles: [`
    .tabs { display: inline-flex; border: 1px solid var(--tc-border); border-radius: 12px; padding: 4px; margin-bottom: 1.2rem; background: #f8f9fc; }
    .tabs button {
      border: none; background: none; font-family: inherit; font-size: 1rem; font-weight: 600; color: var(--tc-text-2);
      padding: .6rem 1.1rem; border-radius: 9px; cursor: pointer; display: flex; align-items: center; gap: .5rem;
    }
    .tabs button span { background: #e9ebf3; border-radius: 999px; padding: 0 .5rem; font-size: .82rem; }
    .tabs button.on { background: #fff; color: var(--tc-primary-700); box-shadow: 0 1px 3px rgba(30,34,53,.08); }
    .tabs button.on span { background: var(--tc-primary-50); color: var(--tc-primary); }
    .codigo { font-family: ui-monospace, Consolas, monospace; }
    .acciones { white-space: nowrap; }
    .bloque { display: block; }
    .dlg { display: flex; flex-direction: column; gap: 1rem; }
    .dlg input { width: 100%; }
    .error { color: var(--tc-bad); font-size: .9rem; }
    .botones { display: flex; justify-content: flex-end; gap: .5rem; }
  `]
})
export class CatalogosComponent implements OnInit {
  private api = inject(CatalogoService);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);

  tab = signal<Tab>('cargos');
  cargos = signal<Cargo[]>([]);
  centros = signal<CentroCosto[]>([]);
  festivos = signal<Festivo[]>([]);

  dialogo = false;
  enviado = false;
  item: Partial<Cargo & CentroCosto & Festivo> = {};
  fechaFestivo: Date | null = null;
  guardando = signal(false);
  error = signal('');

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.api.cargos().subscribe(c => this.cargos.set(c));
    this.api.centros().subscribe(c => this.centros.set(c));
    this.api.festivos().subscribe(f => this.festivos.set(f));
  }

  nombre() {
    return NOMBRES[this.tab()];
  }

  abrir(item?: Cargo | CentroCosto | Festivo) {
    this.item = item ? { ...item } : {};
    this.fechaFestivo = this.item.fecha ? deIso(this.item.fecha) : null;
    this.enviado = false;
    this.error.set('');
    this.dialogo = true;
  }

  guardar(valido: boolean | null) {
    this.enviado = true;
    if (!valido) return;

    let peticion: Observable<unknown>;
    if (this.tab() === 'cargos') peticion = this.api.guardarCargo(this.item);
    else if (this.tab() === 'centros') peticion = this.api.guardarCentro(this.item);
    else peticion = this.api.guardarFestivo({ ...this.item, fecha: fechaIso(this.fechaFestivo!) });
    this.guardando.set(true);
    peticion.subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Guardado', detail: 'Los cambios se guardaron' });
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

  eliminar(item: Cargo | CentroCosto | Festivo) {
    const tab = this.tab();
    this.confirm.confirm({
      header: 'Eliminar ' + NOMBRES[tab],
      message: `¿Eliminar "${item.nombre}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        let peticion: Observable<unknown>;
        if (tab === 'cargos') peticion = this.api.eliminarCargo(item.id);
        else if (tab === 'centros') peticion = this.api.eliminarCentro(item.id);
        else peticion = this.api.eliminarFestivo(item.id);
        peticion.subscribe({
          next: () => {
            this.toast.add({ severity: 'success', summary: 'Eliminado', detail: `"${item.nombre}" se eliminó` });
            this.cargar();
          },
          error: (e: HttpErrorResponse) =>
            this.toast.add({ severity: 'warn', summary: 'No se pudo eliminar', detail: mensajeError(e), life: 6000 })
        });
      }
    });
  }
}
