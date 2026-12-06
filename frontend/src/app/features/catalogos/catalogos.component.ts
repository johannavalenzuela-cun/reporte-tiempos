import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';

import { CatalogoService } from '../../core/services/api.service';
import { Cargo, CentroCosto } from '../../core/models';
import { mensajeError } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

type Tab = 'cargos' | 'centros';

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [FormsModule, TableModule, ButtonModule, InputTextModule, DialogModule, TooltipModule, PageHeaderComponent],
  template: `
    <div class="panel">
      <app-page-header titulo="Cargos y centros de costo" subtitulo="Listas que se usan al registrar empleados"
                       [migas]="[{ label: 'Inicio', link: '/' }, { label: 'Cargos y centros' }]">
        <button pButton icon="pi pi-plus" [label]="tab() === 'cargos' ? 'Nuevo cargo' : 'Nuevo centro'" class="p-button-outlined" (click)="abrir()"></button>
      </app-page-header>

      <div class="tabs">
        <button type="button" [class.on]="tab() === 'cargos'" (click)="tab.set('cargos')"><i class="pi pi-briefcase"></i>Cargos <span>{{ cargos().length }}</span></button>
        <button type="button" [class.on]="tab() === 'centros'" (click)="tab.set('centros')"><i class="pi pi-building"></i>Centros de costo <span>{{ centros().length }}</span></button>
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
                <button pButton icon="pi pi-pencil" class="p-button-text" pTooltip="Editar" (click)="abrir(c)"></button>
                <button pButton icon="pi pi-trash" class="p-button-text p-button-danger" pTooltip="Eliminar" (click)="eliminar(c)"></button>
              </td>
            </tr>
          </ng-template>
        </p-table>
      } @else {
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
                <button pButton icon="pi pi-pencil" class="p-button-text" pTooltip="Editar" (click)="abrir(c)"></button>
                <button pButton icon="pi pi-trash" class="p-button-text p-button-danger" pTooltip="Eliminar" (click)="eliminar(c)"></button>
              </td>
            </tr>
          </ng-template>
        </p-table>
      }
    </div>

    <p-dialog [(visible)]="dialogo" [modal]="true" [draggable]="false" [style]="{ width: '480px', maxWidth: '95vw' }"
              [header]="(item.id ? 'Editar ' : 'Nuevo ') + (tab() === 'cargos' ? 'cargo' : 'centro de costo')">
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
        } @else {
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

  dialogo = false;
  enviado = false;
  item: Partial<Cargo & CentroCosto> = {};
  guardando = signal(false);
  error = signal('');

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.api.cargos().subscribe(c => this.cargos.set(c));
    this.api.centros().subscribe(c => this.centros.set(c));
  }

  abrir(item?: Cargo | CentroCosto) {
    this.item = item ? { ...item } : {};
    this.enviado = false;
    this.error.set('');
    this.dialogo = true;
  }

  guardar(valido: boolean | null) {
    this.enviado = true;
    if (!valido) return;

    const peticion: Observable<unknown> = this.tab() === 'cargos' ? this.api.guardarCargo(this.item) : this.api.guardarCentro(this.item);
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

  eliminar(item: Cargo | CentroCosto) {
    const esCargo = this.tab() === 'cargos';
    this.confirm.confirm({
      header: esCargo ? 'Eliminar cargo' : 'Eliminar centro de costo',
      message: `¿Eliminar "${item.nombre}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        const peticion: Observable<unknown> = esCargo ? this.api.eliminarCargo(item.id) : this.api.eliminarCentro(item.id);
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
