import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/services/auth.service';
import { mensajeError } from '../../core/utils';
import { LogoComponent } from '../../shared/components/logo.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, InputTextModule, PasswordModule, ButtonModule, LogoComponent],
  template: `
    <div class="login">
      <section class="lado">
        <div class="cuadricula"></div>
        <span class="bloque b1"></span><span class="bloque b2"></span><span class="bloque b3"></span>
        <span class="punto p1"></span><span class="punto p2"></span>
        <app-logo [claro]="true" [tam]="40" />
        <div class="bienvenida">
          <h2>Bienvenido</h2>
          <p>Registra tu entrada y salida, revisa tus horas de la semana y lleva el control de la jornada de tu equipo en un solo lugar.</p>
        </div>
      </section>

      <section class="derecha">
        <form class="caja" [formGroup]="form" (ngSubmit)="entrar()" novalidate>
          <span class="raya"></span>
          <app-logo [texto]="false" [tam]="54" />
          <h1>Iniciar sesión</h1>
          <p class="sub">Ingresa con tu usuario de TempoCheck</p>

          <div class="campo">
            <label for="usuario">Usuario</label>
            <input id="usuario" pInputText formControlName="username" placeholder="ej. aperez" autocomplete="username" />
            @if (form.controls.username.touched && form.controls.username.invalid) {
              <span class="error">Ingresa tu usuario (mínimo 3 caracteres)</span>
            }
          </div>

          <div class="campo">
            <label for="clave">Contraseña</label>
            <p-password inputId="clave" formControlName="password" [feedback]="false" [toggleMask]="true"
                        styleClass="w-full" inputStyleClass="w-full" placeholder="••••••••" autocomplete="current-password" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <span class="error">Ingresa tu contraseña</span>
            }
          </div>

          @if (error()) {
            <div class="alerta"><i class="pi pi-exclamation-circle"></i>{{ error() }}</div>
          }

          <button pButton type="submit" class="w-full entrar" label="Ingresar" [loading]="cargando()"></button>

          <details class="demo">
            <summary>Usuarios de prueba</summary>
            <ul>
              <li><b>admin</b> / Admin123* <span>talento humano</span></li>
              <li><b>cmendoza</b> / Tempo123* <span>supervisor</span></li>
              <li><b>aperez</b> / Tempo123* <span>empleado</span></li>
            </ul>
          </details>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .login { min-height: 100vh; display: grid; grid-template-columns: 1.05fr 1fr; }
    .lado {
      position: relative; overflow: hidden; padding: 2.5rem; color: #fff;
      background: linear-gradient(160deg, #312e81 0%, #4338ca 55%, #4f46e5 100%);
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .cuadricula {
      position: absolute; inset: 0; opacity: .14;
      background-image: linear-gradient(#fff 2px, transparent 2px), linear-gradient(90deg, #fff 2px, transparent 2px);
      background-size: 360px 300px; background-position: -40px 180px;
      -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent 85%); mask-image: linear-gradient(to bottom, #000 55%, transparent 85%);
    }
    .bloque { position: absolute; border-radius: 14px; background: rgba(255,255,255,.08); }
    .b1 { width: 260px; height: 120px; top: 24px; left: 130px; }
    .b2 { width: 240px; height: 180px; top: 500px; left: 52%; background: rgba(94, 234, 212, .14); }
    .b3 { width: 130px; height: 200px; top: 230px; right: -20px; }
    .punto { position: absolute; width: 26px; height: 26px; border-radius: 50%; background: rgba(255,255,255,.22); box-shadow: 0 0 0 14px rgba(255,255,255,.06); }
    .p1 { top: 170px; left: 84px; } .p2 { top: 470px; left: 77%; background: rgba(94,234,212,.45); }
    app-logo, .bienvenida { position: relative; }
    .bienvenida h2 { color: #fff; font-size: 2.3rem; font-weight: 800; margin-bottom: .7rem; }
    .bienvenida p { max-width: 420px; font-size: 1.08rem; line-height: 1.6; color: #e0e7ff; margin: 0; }

    .derecha { background: var(--tc-bg); display: flex; align-items: center; justify-content: center; padding: 2rem 1rem; }
    .caja {
      width: 100%; max-width: 440px; background: #fff; border-radius: 20px; padding: 2.4rem 2.2rem 2rem;
      box-shadow: 0 10px 40px rgba(30, 34, 53, .08); border: 1px solid var(--tc-border);
      display: flex; flex-direction: column; gap: 1.1rem; text-align: left;
    }
    .raya { width: 56px; height: 4px; border-radius: 4px; background: var(--tc-accent); align-self: center; margin-bottom: .2rem; }
    .caja > app-logo { align-self: center; }
    h1 { text-align: center; font-size: 1.75rem; font-weight: 800; margin-top: -.2rem; }
    .sub { text-align: center; color: var(--tc-text-2); margin: -.75rem 0 .4rem; }
    .entrar { padding: .85rem; font-size: 1.05rem; margin-top: .3rem; }
    .alerta { background: var(--tc-bad-bg); color: #be123c; border-radius: 10px; padding: .75rem .9rem; font-size: .95rem; display: flex; gap: .55rem; align-items: center; }
    .demo { font-size: .9rem; color: var(--tc-text-2); border-top: 1px dashed var(--tc-border); padding-top: .9rem; }
    .demo summary { cursor: pointer; font-weight: 600; color: var(--tc-primary); }
    .demo ul { margin: .6rem 0 0; padding-left: 1.1rem; display: grid; gap: .3rem; }
    .demo li span { color: var(--tc-text-3); margin-left: .3rem; }
    @media (max-width: 900px) { .login { grid-template-columns: 1fr; } .lado { display: none; } }
  `]
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  cargando = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(4)]]
  });

  entrar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    const { username, password } = this.form.getRawValue();

    this.auth.login(username.trim(), password).subscribe({
      next: () => {
        const destino = this.route.snapshot.queryParamMap.get('returnUrl') || this.auth.rutaInicio();
        this.router.navigateByUrl(destino);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(mensajeError(e));
        this.cargando.set(false);
      }
    });
  }
}
