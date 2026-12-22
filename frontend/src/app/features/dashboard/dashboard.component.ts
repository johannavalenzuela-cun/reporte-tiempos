import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { SkeletonModule } from 'primeng/skeleton';
import { ButtonModule } from 'primeng/button';
import { ReporteService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { Dashboard } from '../../core/models';
import { fechaIso, iniciales } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe, RouterLink, ChartModule, SkeletonModule, ButtonModule, PageHeaderComponent, StatCardComponent],
  template: `
    <div class="panel">
      <app-page-header [titulo]="'Hola, ' + primerNombre()" subtitulo="Así va la jornada del equipo esta semana"
                       [migas]="[{ label: 'Inicio' }]">
        <a pButton routerLink="/reportes/horas" icon="pi pi-chart-bar" label="Ver reporte" class="p-button-outlined"></a>
      </app-page-header>

      @if (datos(); as d) {
        <div class="kpis">
          <app-stat-card label="Empleados activos" [valor]="d.total_empleados" icono="pi-users" tono="indigo"
                         [clic]="true" (click)="ir('/empleados')" />
          <app-stat-card label="Cumplen la meta" [valor]="d.cumplen_horas" icono="pi-check-circle" tono="green"
                         detalle="horas de la semana al día" [clic]="true" (click)="irReporte(true)" />
          <app-stat-card label="Por debajo" [valor]="d.no_cumplen" icono="pi-exclamation-triangle" tono="amber"
                         detalle="les faltan horas" [clic]="true" (click)="irReporte(false)" />
          <app-stat-card label="Sin marcar hoy" [valor]="d.sin_marcar_hoy" icono="pi-user-minus" tono="rose"
                         [detalle]="d.en_jornada + ' en jornada ahora'" />
        </div>

        <div class="fila">
          <div class="tarjeta grafica">
            <div class="tarjeta-titulo">
              <span>Horas promedio por día</span>
              <span class="chip teal">Promedio semana: {{ d.promedio_horas_semana | number: '1.1-1' }} h</span>
            </div>
            <p-chart type="bar" [data]="grafica()" [options]="opciones" height="290px" />
          </div>

          <div class="tarjeta pendientes">
            <div class="tarjeta-titulo">
              <span>Pendientes por marcar hoy</span>
              <span class="chip bad">{{ d.sin_marcar_hoy }}</span>
            </div>
            @for (e of d.pendientes_hoy; track e.id) {
              <div class="persona">
                <span class="avatar">{{ ini(e.nombres, e.apellidos) }}</span>
                <span>{{ e.nombres }} {{ e.apellidos }}</span>
              </div>
            } @empty {
              <div class="vacio"><i class="pi pi-check-circle"></i><strong>Todo al día</strong>Todos marcaron entrada hoy</div>
            }
          </div>
        </div>
      } @else {
        <div class="kpis">
          @for (i of [1, 2, 3, 4]; track i) { <p-skeleton height="92px" borderRadius="14px" /> }
        </div>
        <p-skeleton height="340px" borderRadius="14px" />
      }
    </div>
  `,
  styles: [`
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.4rem; }
    .fila { display: grid; grid-template-columns: 2fr 1fr; gap: 1.2rem; }
    .persona { display: flex; align-items: center; gap: .75rem; padding: .55rem 0; border-bottom: 1px solid #f0f1f6; font-weight: 500; }
    .persona:last-child { border-bottom: none; }
    @media (max-width: 1100px) { .kpis { grid-template-columns: repeat(2, 1fr); } .fila { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 560px) { .kpis { grid-template-columns: 1fr; } }
  `]
})
export class DashboardComponent implements OnInit {
  private reportes = inject(ReporteService);
  private auth = inject(AuthService);
  private router = inject(Router);

  datos = signal<Dashboard | null>(null);
  primerNombre = computed(() => (this.auth.usuario()?.nombre ?? '').split(' ')[0]);
  ini = iniciales;

  grafica = computed(() => {
    const d = this.datos();
    if (!d) return {};
    const hoy = fechaIso(new Date());
    return {
      labels: d.semana.map(s => s.dia),
      datasets: [
        { type: 'bar', label: 'Horas promedio', data: d.semana.map(s => s.horas_promedio), backgroundColor: '#818cf8',
          hoverBackgroundColor: '#4f46e5', borderRadius: 8, maxBarThickness: 46, yAxisID: 'y' },
        { type: 'line', label: 'Personas que marcaron', data: d.semana.map(s => (s.fecha > hoy ? null : s.presentes)), borderColor: '#14b8a6',
          backgroundColor: '#14b8a6', tension: .35, pointRadius: 4, yAxisID: 'y1' }
      ]
    };
  });

  opciones = {
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, font: { family: 'Figtree', size: 13 } } } },
    scales: {
      y: { beginAtZero: true, suggestedMax: 10, grid: { color: '#eef0f5' }, title: { display: true, text: 'Horas' } },
      y1: { beginAtZero: true, position: 'right', grid: { display: false }, ticks: { precision: 0 }, title: { display: true, text: 'Personas' } },
      x: { grid: { display: false } }
    }
  };

  ngOnInit() {
    this.reportes.dashboard().subscribe(d => this.datos.set(d));
  }

  ir(ruta: string) {
    this.router.navigate([ruta]);
  }

  irReporte(cumple: boolean) {
    this.router.navigate(['/reportes/horas'], { queryParams: { rango: 'semana', cumple } });
  }
}
