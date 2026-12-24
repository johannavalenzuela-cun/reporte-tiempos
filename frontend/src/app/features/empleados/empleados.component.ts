import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule } from 'primeng/tooltip';
import { PaginatorModule } from 'primeng/paginator';
import { ConfirmationService, MessageService } from 'primeng/api';

import { CatalogoService, EmpleadoService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { Cargo, CentroCosto, Empleado } from '../../core/models';
import { iniciales, mensajeError } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonModule, InputTextModule, DropdownModule, SkeletonModule, TooltipModule,
            PaginatorModule, PageHeaderComponent, StatCardComponent],
  template: `
    <div class="panel">
      <app-page-header titulo="Empleados" [subtitulo]="esRrhh() ? 'Consulta y administra el personal de la empresa' : 'Personas a tu cargo'"
                       [migas]="[{ label: 'Inicio', link: '/' }, { label: 'Empleados' }]">
        @if (esRrhh()) {
          <a pButton routerLink="/empleados/nuevo" icon="pi pi-plus" label="Nuevo empleado" class="p-button-outlined"></a>
        }
      </app-page-header>

      <div class="kpis">
        <app-stat-card label="Total" [valor]="todos().length" icono="pi-folder" tono="indigo"
                       [activa]="estado() === null" [clic]="true" (click)="estado.set(null)" />
        <app-stat-card label="Activos" [valor]="activos()" icono="pi-user-plus" tono="green"
                       [activa]="estado() === true" [clic]="true" (click)="estado.set(true)" />
        <app-stat-card label="Inactivos" [valor]="todos().length - activos()" icono="pi-user-minus" tono="slate"
                       [activa]="estado() === false" [clic]="true" (click)="estado.set(false)" />
        <app-stat-card label="Con acceso" [valor]="conAcceso()" icono="pi-key" tono="teal" detalle="tienen usuario en el sistema" />
      </div>

      <div class="filtros">
        <span class="p-input-icon-left buscar">
          <i class="pi pi-search"></i>
          <input pInputText [ngModel]="texto()" (ngModelChange)="texto.set($event)" placeholder="Buscar por nombre, documento o correo..." />
        </span>
        <p-dropdown [options]="cargos()" [ngModel]="cargo()" (ngModelChange)="cargo.set($event)" optionLabel="nombre"
                    optionValue="id" [showClear]="true" placeholder="Todos los cargos" [filter]="true" />
        <p-dropdown [options]="centros()" [ngModel]="centro()" (ngModelChange)="centro.set($event)" optionLabel="nombre"
                    optionValue="id" [showClear]="true" placeholder="Todos los centros" />
      </div>

      @if (cargando()) {
        @for (i of [1, 2, 3]; track i) { <p-skeleton height="96px" borderRadius="14px" styleClass="mb-3" /> }
      } @else {
        <div class="lista">
          @for (e of pagina(); track e.id) {
            <article class="item" [class.inactivo]="!e.activo">
              <span class="avatar lg" [class.teal]="e.rol === 'SUPERVISOR' || e.rol === 'RRHH'">{{ ini(e.nombres, e.apellidos) }}</span>
              <div class="info">
                <div class="linea1">
                  <span class="doc">CC {{ e.documento }}</span>
                  <span class="chip con-punto" [class.ok]="e.activo">{{ e.activo ? 'Activo' : 'Inactivo' }}</span>
                </div>
                <h3>{{ e.nombres }} {{ e.apellidos }}</h3>
                <div class="linea3">
                  <span class="texto-2"><i class="pi pi-envelope"></i>{{ e.email }}</span>
                  <span class="chip">{{ e.cargo.nombre }}</span>
                  <span class="chip info">{{ e.centro_costo.nombre }}</span>
                  @if (e.rol) { <span class="chip teal"><i class="pi pi-key"></i>{{ e.username }}</span> }
                </div>
              </div>
              <div class="jefe">
                <small>Jefe directo</small>
                <span>{{ e.jefe ? e.jefe.nombres + ' ' + e.jefe.apellidos : '—' }}</span>
              </div>
              @if (esRrhh()) {
                <div class="acciones">
                  <a pButton [routerLink]="['/empleados', e.id, 'editar']" icon="pi pi-pencil" class="p-button-text" pTooltip="Editar" aria-label="Editar"></a>
                  <button pButton icon="pi pi-trash" class="p-button-text p-button-danger" pTooltip="Eliminar" aria-label="Eliminar" (click)="eliminar(e)"></button>
                </div>
              }
            </article>
          } @empty {
            <div class="vacio"><i class="pi pi-users"></i><strong>No hay empleados</strong>No se encontró nadie con esos filtros</div>
          }
        </div>
        @if (filtrados().length > filas) {
          <p-paginator [rows]="filas" [totalRecords]="filtrados().length" [first]="primero()" (onPageChange)="primero.set($event.first ?? 0)" />
        }
      }
    </div>
  `,
  styles: [`
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.4rem; }
    .filtros { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: .75rem; margin-bottom: 1.2rem; }
    .buscar, .buscar input { width: 100%; }
    .lista { display: flex; flex-direction: column; gap: .85rem; }
    .item {
      display: flex; align-items: center; gap: 1.1rem; border: 1px solid var(--tc-border); border-radius: var(--tc-radius);
      padding: 1.1rem 1.25rem; transition: box-shadow .15s, border-color .15s; position: relative; overflow: hidden;
    }
    .item::after { content: ''; position: absolute; left: 1.25rem; bottom: 0; width: 80px; height: 3px; border-radius: 3px 3px 0 0; background: var(--tc-accent); }
    .item.inactivo::after { background: #cfd3e0; }
    .item:hover { box-shadow: var(--tc-shadow); border-color: #d6d9e6; }
    .item.inactivo { background: #fbfbfd; }
    .item.inactivo h3 { color: var(--tc-text-2); }
    .info { flex: 1; min-width: 0; }
    .linea1 { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
    .doc { font-family: ui-monospace, Consolas, monospace; font-size: .88rem; color: var(--tc-text-2); }
    h3 { font-size: 1.12rem; margin: .2rem 0 .45rem; }
    .linea3 { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; font-size: .93rem; }
    .linea3 .chip { flex: 0 0 auto; }
    .linea3 .pi { margin-right: .35rem; font-size: .85rem; }
    .jefe { width: 190px; display: flex; flex-direction: column; font-size: .95rem; }
    .jefe small { color: var(--tc-text-3); font-size: .8rem; text-transform: uppercase; font-weight: 700; letter-spacing: .04em; }
    .acciones { display: flex; gap: .2rem; }
    @media (max-width: 1100px) { .kpis { grid-template-columns: repeat(2, 1fr); } .jefe { display: none; } }
    @media (max-width: 640px) {
      .kpis, .filtros { grid-template-columns: 1fr; }
      .item { flex-wrap: wrap; } .acciones { width: 100%; justify-content: flex-end; }
    }
  `]
})
export class EmpleadosComponent implements OnInit {
  private empleadosApi = inject(EmpleadoService);
  private catalogos = inject(CatalogoService);
  private auth = inject(AuthService);
  private confirm = inject(ConfirmationService);
  private toast = inject(MessageService);

  todos = signal<Empleado[]>([]);
  cargos = signal<Cargo[]>([]);
  centros = signal<CentroCosto[]>([]);
  cargando = signal(true);

  texto = signal('');
  cargo = signal<number | null>(null);
  centro = signal<number | null>(null);
  estado = signal<boolean | null>(true);
  primero = signal(0);
  filas = 8;

  esRrhh = computed(() => this.auth.rol() === 'RRHH');
  activos = computed(() => this.todos().filter(e => e.activo).length);
  conAcceso = computed(() => this.todos().filter(e => e.username).length);

  filtrados = computed(() => {
    const t = this.texto().toLowerCase().trim();
    return this.todos().filter(e =>
      (!t || `${e.nombres} ${e.apellidos} ${e.documento} ${e.email}`.toLowerCase().includes(t)) &&
      (this.cargo() === null || e.cargo.id === this.cargo()) &&
      (this.centro() === null || e.centro_costo.id === this.centro()) &&
      (this.estado() === null || e.activo === this.estado()));
  });

  pagina = computed(() => {
    const desde = this.filtrados().length > this.filas ? this.primero() : 0;
    return this.filtrados().slice(desde, desde + this.filas);
  });

  ini = iniciales;

  ngOnInit() {
    this.cargar();
    this.catalogos.cargos().subscribe(c => this.cargos.set(c));
    this.catalogos.centros().subscribe(c => this.centros.set(c));
  }

  cargar() {
    this.cargando.set(true);
    this.empleadosApi.listar().subscribe({
      next: lista => {
        this.todos.set(lista);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false)
    });
  }

  eliminar(e: Empleado) {
    this.confirm.confirm({
      header: 'Eliminar empleado',
      message: `¿Seguro que quieres eliminar a ${e.nombres} ${e.apellidos}? Esta acción no se puede deshacer.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.empleadosApi.eliminar(e.id).subscribe({
          next: () => {
            this.toast.add({ severity: 'success', summary: 'Eliminado', detail: 'El empleado fue eliminado' });
            this.cargar();
          },
          error: (err: HttpErrorResponse) =>
            this.toast.add({ severity: 'warn', summary: 'No se pudo eliminar', detail: mensajeError(err), life: 6000 })
        });
      }
    });
  }
}
