import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '../core/services/auth.service';
import { Rol } from '../core/models';
import { LogoComponent } from '../shared/components/logo.component';

interface ItemMenu {
  label: string;
  icono: string;
  ruta: string;
  roles?: Rol[];
  requiereEmpleado?: boolean;
}

const MENU: ItemMenu[] = [
  { label: 'Inicio', icono: 'pi-home', ruta: '/dashboard', roles: ['RRHH', 'SUPERVISOR'] },
  { label: 'Mi jornada', icono: 'pi-clock', ruta: '/mi-jornada', requiereEmpleado: true },
  { label: 'Reporte de horas', icono: 'pi-chart-bar', ruta: '/reportes/horas', roles: ['RRHH', 'SUPERVISOR'] },
  { label: 'Empleados', icono: 'pi-users', ruta: '/empleados', roles: ['RRHH', 'SUPERVISOR'] },
  { label: 'Marcaciones', icono: 'pi-history', ruta: '/marcaciones', roles: ['RRHH'] },
  { label: 'Cargos y centros', icono: 'pi-sitemap', ruta: '/catalogos', roles: ['RRHH'] }
];

const NOMBRE_ROL: Record<Rol, string> = {
  RRHH: 'Talento humano',
  SUPERVISOR: 'Supervisor',
  EMPLEADO: 'Empleado'
};

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TooltipModule, LogoComponent],
  template: `
    <div class="app" [class.mini]="colapsado()" [class.movil-abierto]="menuMovil()">
      <aside class="sidebar">
        <div class="side-top">
          <app-logo [texto]="!colapsado()" [tam]="36" />
          <button type="button" class="btn-colapsar" (click)="colapsado.set(!colapsado())" [attr.aria-label]="colapsado() ? 'Expandir menú' : 'Contraer menú'">
            <i class="pi" [class.pi-angle-left]="!colapsado()" [class.pi-angle-right]="colapsado()"></i>
          </button>
        </div>

        <nav class="menu">
          @for (item of menu(); track item.ruta) {
            <a [routerLink]="item.ruta" routerLinkActive="activo" [attr.aria-label]="item.label"
               [pTooltip]="colapsado() ? item.label : ''" tooltipPosition="right">
              <i class="pi {{ item.icono }}"></i>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="side-bottom">
          <div class="perfil">
            <span class="avatar">{{ inicialesUsuario() }}</span>
            <div class="perfil-info">
              <strong>{{ auth.usuario()?.nombre }}</strong>
              <small>{{ rolTexto() }}</small>
            </div>
          </div>
          <a class="salir" role="button" tabindex="0" aria-label="Cerrar sesión" (click)="auth.logout()" (keydown.enter)="auth.logout()" [pTooltip]="colapsado() ? 'Cerrar sesión' : ''" tooltipPosition="right">
            <i class="pi pi-sign-out"></i><span>Cerrar sesión</span>
          </a>
        </div>
      </aside>

      <div class="velo" (click)="menuMovil.set(false)"></div>

      <div class="principal">
        <header class="topbar">
          <button type="button" class="btn-menu" (click)="menuMovil.set(true)" aria-label="Abrir menú">
            <i class="pi pi-bars"></i>
          </button>
          <span class="fecha capital">{{ hoy }}</span>
          <span class="marca">Control de jornada <b>|</b> TempoCheck</span>
        </header>
        <main class="contenido">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .app { min-height: 100vh; display: flex; }

    .sidebar {
      width: 256px; flex-shrink: 0; background: var(--tc-side); border-right: 1px solid var(--tc-border);
      display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh;
      transition: width .2s ease; z-index: 30;
    }
    .side-top { display: flex; align-items: center; justify-content: space-between; padding: 1.1rem 1rem 1.4rem 1.15rem; }
    .btn-colapsar {
      width: 30px; height: 30px; border-radius: 50%; border: 1px solid var(--tc-border); background: #fff;
      color: var(--tc-text-2); cursor: pointer; display: flex; align-items: center; justify-content: center;
    }
    .btn-colapsar:hover { color: var(--tc-primary); }

    .menu { display: flex; flex-direction: column; gap: .3rem; padding: 0 .75rem; flex: 1; }
    .menu a, .salir {
      display: flex; align-items: center; gap: .85rem; padding: .78rem .9rem; border-radius: 11px;
      color: var(--tc-text-2); font-weight: 500; font-size: 1rem; cursor: pointer; position: relative;
      white-space: nowrap; transition: background .12s, color .12s;
    }
    .menu a .pi, .salir .pi { font-size: 1.15rem; width: 1.2rem; text-align: center; }
    .menu a:hover { background: rgba(79, 70, 229, .06); color: var(--tc-text); }
    .menu a.activo { background: #fff; color: var(--tc-primary-700); font-weight: 700; box-shadow: 0 1px 3px rgba(30,34,53,.06); }
    .menu a.activo::before {
      content: ''; position: absolute; left: -.75rem; top: 20%; bottom: 20%; width: 4px; border-radius: 0 4px 4px 0;
      background: var(--tc-primary);
    }
    .menu a.activo .pi { color: var(--tc-primary); }

    .side-bottom { border-top: 1px solid var(--tc-border); padding: 1rem .75rem 1.2rem; display: flex; flex-direction: column; gap: .4rem; }
    .perfil { display: flex; align-items: center; gap: .7rem; padding: .3rem .4rem .6rem; }
    .perfil .avatar { background: var(--tc-primary); color: #fff; }
    .perfil-info { min-width: 0; }
    .perfil-info strong { display: block; font-size: .95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .perfil-info small { color: var(--tc-text-3); font-size: .84rem; }
    .salir { color: var(--tc-bad); }
    .salir:hover { background: var(--tc-bad-bg); }

    .mini .sidebar { width: 78px; }
    .mini .side-top { flex-direction: column; gap: .8rem; padding-left: 1rem; }
    .mini .menu a span, .mini .salir span, .mini .perfil-info { display: none; }
    .mini .menu a, .mini .salir { justify-content: center; }
    .mini .perfil { justify-content: center; }

    .principal { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      height: 64px; background: #fff; border-bottom: 1px solid var(--tc-border); display: flex; align-items: center;
      gap: 1rem; padding: 0 2rem; position: sticky; top: 0; z-index: 20;
    }
    .fecha { color: var(--tc-text-2); font-size: .95rem; }
    .marca { margin-left: auto; font-weight: 800; color: var(--tc-primary-700); font-size: 1.05rem; }
    .marca b { color: var(--tc-accent); margin: 0 .2rem; }
    .btn-menu { display: none; border: none; background: none; font-size: 1.3rem; color: var(--tc-text); cursor: pointer; }
    .contenido { padding: 2rem 2rem 3rem; flex: 1; }
    .velo { display: none; }

    @media (max-width: 992px) {
      .sidebar { position: fixed; left: 0; transform: translateX(-100%); transition: transform .2s ease; width: 270px !important; }
      .mini .menu a span, .mini .salir span, .mini .perfil-info { display: initial; }
      .btn-colapsar { display: none; }
      .movil-abierto .sidebar { transform: none; box-shadow: 0 0 40px rgba(0,0,0,.15); }
      .movil-abierto .velo { display: block; position: fixed; inset: 0; background: rgba(20, 22, 40, .35); z-index: 25; }
      .btn-menu { display: block; }
      .topbar { padding: 0 1rem; }
      .fecha { display: none; }
      .contenido { padding: 1.25rem .9rem 2rem; }
    }
  `]
})
export class LayoutComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  colapsado = signal(false);
  menuMovil = signal(false);
  hoy = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  menu = computed(() => {
    const u = this.auth.usuario();
    if (!u) return [];
    return MENU.filter(i => (!i.roles || i.roles.includes(u.rol)) && (!i.requiereEmpleado || u.empleado_id));
  });

  rolTexto = computed(() => {
    const rol = this.auth.rol();
    return rol ? NOMBRE_ROL[rol] : '';
  });

  inicialesUsuario = computed(() => {
    const partes = (this.auth.usuario()?.nombre ?? '').split(' ');
    return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase();
  });

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.menuMovil.set(false));
  }
}
