import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputSwitchModule } from 'primeng/inputswitch';
import { PasswordModule } from 'primeng/password';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageService } from 'primeng/api';

import { CatalogoService, EmpleadoService } from '../../core/services/api.service';
import { Cargo, CentroCosto, Empleado, EmpleadoMini, EmpleadoPayload, Rol } from '../../core/models';
import { deIso, fechaIso, mensajeError } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

function noFutura(c: AbstractControl): ValidationErrors | null {
  return c.value && c.value > new Date() ? { futura: true } : null;
}

@Component({
  selector: 'app-empleado-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule, DropdownModule, CalendarModule,
            InputSwitchModule, PasswordModule, SkeletonModule, PageHeaderComponent],
  template: `
    <div class="panel angosto">
      <app-page-header [titulo]="id ? 'Editar empleado' : 'Nuevo empleado'"
                       [subtitulo]="id ? 'Actualiza la información del empleado' : 'Completa los datos para registrar un empleado'"
                       [migas]="[{ label: 'Inicio', link: '/' }, { label: 'Empleados', link: '/empleados' }, { label: id ? 'Editar' : 'Nuevo' }]" />

      <div class="pasos">
        @for (p of pasos; track p.n) {
          <div class="paso" [class.hecho]="seccionValida(p.n)">
            <span class="circulo"><i [class]="'pi ' + p.icono"></i></span>
            <span>{{ p.label }}</span>
          </div>
        }
      </div>

      @if (cargando()) {
        <p-skeleton height="420px" borderRadius="14px" />
      } @else {
        <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <section class="tarjeta">
            <div class="tarjeta-titulo">Datos personales</div>
            <div class="grid-form">
              <div class="campo">
                <label for="documento">Documento <span class="requerido">*</span></label>
                <input id="documento" pInputText formControlName="documento" inputmode="numeric" placeholder="Solo números" />
                @if (invalido('documento')) { <span class="error">Entre 6 y 12 dígitos, sin puntos</span> }
              </div>
              <div class="campo">
                <label for="nombres">Nombres <span class="requerido">*</span></label>
                <input id="nombres" pInputText formControlName="nombres" />
                @if (invalido('nombres')) { <span class="error">Mínimo 2 letras</span> }
              </div>
              <div class="campo">
                <label for="apellidos">Apellidos <span class="requerido">*</span></label>
                <input id="apellidos" pInputText formControlName="apellidos" />
                @if (invalido('apellidos')) { <span class="error">Mínimo 2 letras</span> }
              </div>
              <div class="campo">
                <label for="email">Correo <span class="requerido">*</span></label>
                <input id="email" type="email" pInputText formControlName="email" placeholder="nombre@empresa.co" />
                @if (invalido('email')) { <span class="error">Escribe un correo válido</span> }
              </div>
              <div class="campo">
                <label for="telefono">Celular</label>
                <input id="telefono" pInputText formControlName="telefono" inputmode="numeric" placeholder="3001234567" />
                @if (invalido('telefono')) { <span class="error">Entre 7 y 10 dígitos</span> }
              </div>
            </div>
          </section>

          <section class="tarjeta">
            <div class="tarjeta-titulo">Información laboral</div>
            <div class="grid-form">
              <div class="campo">
                <label>Cargo <span class="requerido">*</span></label>
                <p-dropdown [options]="cargos()" formControlName="cargo_id" optionLabel="nombre" optionValue="id"
                            placeholder="Selecciona" [filter]="true" appendTo="body" />
                @if (invalido('cargo_id')) { <span class="error">Selecciona un cargo</span> }
              </div>
              <div class="campo">
                <label>Centro de costo <span class="requerido">*</span></label>
                <p-dropdown [options]="centros()" formControlName="centro_costo_id" optionValue="id" placeholder="Selecciona" appendTo="body">
                  <ng-template let-c pTemplate="item">{{ c.codigo }} · {{ c.nombre }}</ng-template>
                  <ng-template let-c pTemplate="selectedItem">{{ c.codigo }} · {{ c.nombre }}</ng-template>
                </p-dropdown>
                @if (invalido('centro_costo_id')) { <span class="error">Selecciona un centro de costo</span> }
              </div>
              <div class="campo">
                <label>Jefe directo</label>
                <p-dropdown [options]="jefesDisponibles()" formControlName="jefe_id" optionValue="id" placeholder="Sin jefe"
                            [showClear]="true" appendTo="body">
                  <ng-template let-j pTemplate="item">{{ j.nombres }} {{ j.apellidos }}</ng-template>
                  <ng-template let-j pTemplate="selectedItem">{{ j.nombres }} {{ j.apellidos }}</ng-template>
                </p-dropdown>
              </div>
              <div class="campo">
                <label>Fecha de ingreso <span class="requerido">*</span></label>
                <p-calendar formControlName="fecha_ingreso" dateFormat="dd/mm/yy" [showIcon]="true" [maxDate]="hoy" appendTo="body" />
                @if (invalido('fecha_ingreso')) { <span class="error">Fecha obligatoria y no puede ser futura</span> }
              </div>
              <div class="campo switch">
                <label>Empleado activo</label>
                <p-inputSwitch formControlName="activo" />
                <span class="ayuda">Si está inactivo no aparece en los reportes ni puede ingresar</span>
              </div>
            </div>
          </section>

          <section class="tarjeta" formGroupName="acceso">
            <div class="tarjeta-titulo">
              Acceso al sistema
              @if (!id || !empleado()?.username) {
                <p-inputSwitch formControlName="habilitado" />
              }
            </div>

            @if (id && empleado()?.username) {
              <div class="grid-form">
                <div class="campo">
                  <label>Usuario</label>
                  <input pInputText [value]="empleado()?.username" disabled />
                </div>
                <div class="campo">
                  <label>Rol</label>
                  <p-dropdown [options]="roles" formControlName="rol" optionLabel="label" optionValue="value" appendTo="body" />
                </div>
              </div>
            } @else if (form.controls.acceso.controls.habilitado.value) {
              <div class="grid-form">
                <div class="campo">
                  <label>Usuario <span class="requerido">*</span></label>
                  <input pInputText formControlName="username" placeholder="ej. jperez" />
                  @if (invalidoAcceso('username')) { <span class="error">Mínimo 3 caracteres, sin espacios</span> }
                </div>
                <div class="campo">
                  <label>Contraseña <span class="requerido">*</span></label>
                  <p-password formControlName="password" [toggleMask]="true" [feedback]="false" styleClass="w-full" inputStyleClass="w-full" />
                  @if (invalidoAcceso('password')) { <span class="error">Mínimo 6 caracteres</span> }
                </div>
                <div class="campo">
                  <label>Rol</label>
                  <p-dropdown [options]="roles" formControlName="rol" optionLabel="label" optionValue="value" appendTo="body" />
                </div>
              </div>
            } @else {
              <p class="texto-3 m-0">Activa esta opción si el empleado va a marcar su jornada desde la aplicación.</p>
            }
          </section>

          <div class="botones">
            <a pButton routerLink="/empleados" label="Cancelar" class="p-button-text"></a>
            <button pButton type="submit" [label]="id ? 'Guardar cambios' : 'Registrar empleado'" icon="pi pi-check" [loading]="guardando()"></button>
          </div>
        </form>
      }
    </div>
  `,
  styles: [`
    .angosto { max-width: 1040px; }
    form { display: flex; flex-direction: column; gap: 1.2rem; }
    .pasos { display: flex; gap: 0; margin-bottom: 1.5rem; }
    .paso { flex: 1; display: flex; align-items: center; gap: .6rem; font-weight: 600; color: var(--tc-text-2); position: relative; }
    .paso:not(:last-child)::after { content: ''; flex: 1; height: 2px; background: var(--tc-border); margin: 0 .8rem; border-radius: 2px; }
    .circulo { width: 42px; height: 42px; border-radius: 12px; border: 1px solid var(--tc-border); background: #f8f9fc; display: flex; align-items: center; justify-content: center; }
    .paso.hecho { color: var(--tc-primary-700); }
    .paso.hecho .circulo { background: var(--tc-primary); color: #fff; border-color: var(--tc-primary); }
    .paso.hecho:not(:last-child)::after { background: var(--tc-primary-100); }
    .switch { justify-content: flex-start; }
    .botones { display: flex; justify-content: flex-end; gap: .6rem; }
    @media (max-width: 640px) { .paso span:last-child { display: none; } }
  `]
})
export class EmpleadoFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(EmpleadoService);
  private catalogos = inject(CatalogoService);
  private router = inject(Router);
  private toast = inject(MessageService);

  // viene de la ruta /empleados/:id/editar
  @Input() id?: string;

  cargos = signal<Cargo[]>([]);
  centros = signal<CentroCosto[]>([]);
  jefes = signal<EmpleadoMini[]>([]);
  empleado = signal<Empleado | null>(null);
  cargando = signal(false);
  guardando = signal(false);
  hoy = new Date();

  jefesDisponibles = computed(() => this.jefes().filter(j => j.id !== Number(this.id)));

  pasos = [
    { n: 1, label: 'Datos personales', icono: 'pi-user' },
    { n: 2, label: 'Información laboral', icono: 'pi-briefcase' },
    { n: 3, label: 'Acceso', icono: 'pi-key' }
  ];

  roles: { label: string; value: Rol }[] = [
    { label: 'Empleado', value: 'EMPLEADO' },
    { label: 'Supervisor', value: 'SUPERVISOR' },
    { label: 'Talento humano', value: 'RRHH' }
  ];

  form = this.fb.group({
    documento: ['', [Validators.required, Validators.pattern(/^\d{6,12}$/)]],
    nombres: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    apellidos: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    telefono: ['', Validators.pattern(/^\d{7,10}$/)],
    cargo_id: [null as number | null, Validators.required],
    centro_costo_id: [null as number | null, Validators.required],
    jefe_id: [null as number | null],
    fecha_ingreso: [null as Date | null, [Validators.required, noFutura]],
    activo: [true],
    acceso: this.fb.group({
      habilitado: [false],
      username: [''],
      password: [''],
      rol: ['EMPLEADO' as Rol]
    })
  });

  ngOnInit() {
    this.catalogos.cargos().subscribe(c => this.cargos.set(c));
    this.catalogos.centros().subscribe(c => this.centros.set(c));
    this.api.jefes().subscribe(j => this.jefes.set(j));

    this.form.controls.acceso.controls.habilitado.valueChanges.subscribe(on => this.validadoresAcceso(!!on));

    if (this.id) {
      this.cargando.set(true);
      this.api.obtener(Number(this.id)).subscribe({
        next: e => {
          this.empleado.set(e);
          this.form.patchValue({
            documento: e.documento, nombres: e.nombres, apellidos: e.apellidos, email: e.email,
            telefono: e.telefono ?? '', cargo_id: e.cargo.id, centro_costo_id: e.centro_costo.id,
            jefe_id: e.jefe?.id ?? null, fecha_ingreso: deIso(e.fecha_ingreso), activo: e.activo,
            acceso: { rol: e.rol ?? 'EMPLEADO' }
          });
          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(err) });
          this.router.navigate(['/empleados']);
        }
      });
    }
  }

  private validadoresAcceso(on: boolean) {
    const { username, password } = this.form.controls.acceso.controls;
    username.setValidators(on ? [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z0-9._]+$/)] : null);
    password.setValidators(on ? [Validators.required, Validators.minLength(6)] : null);
    username.updateValueAndValidity();
    password.updateValueAndValidity();
  }

  invalido(campo: keyof typeof this.form.controls) {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  invalidoAcceso(campo: 'username' | 'password') {
    const c = this.form.controls.acceso.controls[campo];
    return c.invalid && c.touched;
  }

  seccionValida(n: number) {
    const c = this.form.controls;
    if (n === 1) return c.documento.valid && c.nombres.valid && c.apellidos.valid && c.email.valid && c.telefono.valid;
    if (n === 2) return c.cargo_id.valid && c.centro_costo_id.valid && c.fecha_ingreso.valid;
    return c.acceso.valid && (c.acceso.controls.habilitado.value || !!this.empleado()?.username);
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.add({ severity: 'warn', summary: 'Revisa el formulario', detail: 'Hay campos con errores o sin llenar' });
      return;
    }
    const v = this.form.getRawValue();
    const datos: EmpleadoPayload = {
      documento: v.documento!.trim(),
      nombres: v.nombres!.trim(),
      apellidos: v.apellidos!.trim(),
      email: v.email!.trim(),
      telefono: v.telefono || null,
      fecha_ingreso: fechaIso(v.fecha_ingreso!),
      activo: !!v.activo,
      cargo_id: v.cargo_id!,
      centro_costo_id: v.centro_costo_id!,
      jefe_id: v.jefe_id ?? null
    };

    if (this.id) {
      datos.rol = this.empleado()?.username ? v.acceso.rol : null;
    } else if (v.acceso.habilitado) {
      datos.acceso = { username: v.acceso.username!.trim(), password: v.acceso.password!, rol: v.acceso.rol! };
    }

    const peticion = this.id ? this.api.actualizar(Number(this.id), datos) : this.api.crear(datos);
    this.guardando.set(true);
    peticion.subscribe({
      next: e => {
        this.toast.add({ severity: 'success', summary: this.id ? 'Cambios guardados' : 'Empleado registrado', detail: `${e.nombres} ${e.apellidos}` });
        this.router.navigate(['/empleados']);
      },
      error: (err: HttpErrorResponse) => {
        this.toast.add({ severity: 'error', summary: 'No se pudo guardar', detail: mensajeError(err), life: 6000 });
        this.guardando.set(false);
      }
    });
  }
}
