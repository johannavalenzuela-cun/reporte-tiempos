import { Routes } from '@angular/router';
import { authGuard, inicioGuard, loginGuard, rolGuard } from './core/guards/auth.guard';

const GESTION = { roles: ['RRHH', 'SUPERVISOR'] };
const SOLO_RRHH = { roles: ['RRHH'] };

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [loginGuard],
    loadComponent: () => import('./features/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/layout.component').then(m => m.LayoutComponent),
    children: [
      { path: '', pathMatch: 'full', canActivate: [inicioGuard], children: [] },
      {
        path: 'dashboard',
        canActivate: [rolGuard], data: GESTION,
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'mi-jornada',
        loadComponent: () => import('./features/mi-jornada/mi-jornada.component').then(m => m.MiJornadaComponent)
      },
      {
        path: 'reportes/horas',
        canActivate: [rolGuard], data: GESTION,
        loadComponent: () => import('./features/reporte-horas/reporte-horas.component').then(m => m.ReporteHorasComponent)
      },
      {
        path: 'empleados',
        canActivate: [rolGuard], data: GESTION,
        loadComponent: () => import('./features/empleados/empleados.component').then(m => m.EmpleadosComponent)
      },
      {
        path: 'empleados/nuevo',
        canActivate: [rolGuard], data: SOLO_RRHH,
        loadComponent: () => import('./features/empleados/empleado-form.component').then(m => m.EmpleadoFormComponent)
      },
      {
        path: 'empleados/:id/editar',
        canActivate: [rolGuard], data: SOLO_RRHH,
        loadComponent: () => import('./features/empleados/empleado-form.component').then(m => m.EmpleadoFormComponent)
      },
      {
        path: 'marcaciones',
        canActivate: [rolGuard], data: SOLO_RRHH,
        loadComponent: () => import('./features/marcaciones/marcaciones.component').then(m => m.MarcacionesComponent)
      },
      {
        path: 'catalogos',
        canActivate: [rolGuard], data: SOLO_RRHH,
        loadComponent: () => import('./features/catalogos/catalogos.component').then(m => m.CatalogosComponent)
      },
      {
        path: 'sin-permiso',
        data: { tipo: '403' },
        loadComponent: () => import('./features/errores/pagina-error.component').then(m => m.PaginaErrorComponent)
      },
      {
        path: '**',
        data: { tipo: '404' },
        loadComponent: () => import('./features/errores/pagina-error.component').then(m => m.PaginaErrorComponent)
      }
    ]
  }
];
