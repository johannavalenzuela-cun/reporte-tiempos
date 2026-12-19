import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  Cargo, CentroCosto, Dashboard, DiaCalendario, Empleado, EmpleadoMini, EmpleadoPayload, Festivo,
  FiltrosReporte, FilaReporte, Marcacion, MiJornada
} from '../models';
import { params } from '../utils';

const API = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class EmpleadoService {
  private http = inject(HttpClient);

  listar(filtros: { q?: string; cargo_id?: number | null; centro_costo_id?: number | null; activo?: boolean | null } = {}) {
    return this.http.get<Empleado[]>(`${API}/empleados`, { params: params(filtros) });
  }

  obtener(id: number) {
    return this.http.get<Empleado>(`${API}/empleados/${id}`);
  }

  jefes() {
    return this.http.get<EmpleadoMini[]>(`${API}/empleados/jefes`);
  }

  crear(datos: EmpleadoPayload) {
    return this.http.post<Empleado>(`${API}/empleados`, datos);
  }

  actualizar(id: number, datos: EmpleadoPayload) {
    return this.http.put<Empleado>(`${API}/empleados/${id}`, datos);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${API}/empleados/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private http = inject(HttpClient);

  cargos() {
    return this.http.get<Cargo[]>(`${API}/cargos`);
  }

  guardarCargo(c: Partial<Cargo>) {
    const body = { nombre: c.nombre, area: c.area };
    return c.id
      ? this.http.put<Cargo>(`${API}/cargos/${c.id}`, body)
      : this.http.post<Cargo>(`${API}/cargos`, body);
  }

  eliminarCargo(id: number) {
    return this.http.delete<void>(`${API}/cargos/${id}`);
  }

  centros() {
    return this.http.get<CentroCosto[]>(`${API}/centros-costo`);
  }

  guardarCentro(c: Partial<CentroCosto>) {
    const body = { codigo: c.codigo, nombre: c.nombre, descripcion: c.descripcion || null };
    return c.id
      ? this.http.put<CentroCosto>(`${API}/centros-costo/${c.id}`, body)
      : this.http.post<CentroCosto>(`${API}/centros-costo`, body);
  }

  eliminarCentro(id: number) {
    return this.http.delete<void>(`${API}/centros-costo/${id}`);
  }

  festivos() {
    return this.http.get<Festivo[]>(`${API}/festivos`);
  }

  guardarFestivo(f: Partial<Festivo>) {
    const body = { fecha: f.fecha, nombre: f.nombre };
    return f.id
      ? this.http.put<Festivo>(`${API}/festivos/${f.id}`, body)
      : this.http.post<Festivo>(`${API}/festivos`, body);
  }

  eliminarFestivo(id: number) {
    return this.http.delete<void>(`${API}/festivos/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class MarcacionService {
  private http = inject(HttpClient);

  listar(filtros: { empleado_id?: number | null; desde?: string | null; hasta?: string | null; origen?: string | null }) {
    return this.http.get<Marcacion[]>(`${API}/marcaciones`, { params: params(filtros) });
  }

  miJornada() {
    return this.http.get<MiJornada>(`${API}/marcaciones/mi-jornada`);
  }

  marcar() {
    return this.http.post<Marcacion>(`${API}/marcaciones/marcar`, {});
  }

  crear(datos: { empleado_id: number; fecha: string; hora_entrada: string; hora_salida: string | null; observacion: string }) {
    return this.http.post<Marcacion>(`${API}/marcaciones`, datos);
  }

  corregir(id: number, datos: { hora_entrada: string; hora_salida: string | null; observacion: string }) {
    return this.http.put<Marcacion>(`${API}/marcaciones/${id}`, datos);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${API}/marcaciones/${id}`);
  }

  calendario(empleadoId: number, anio: number, mes: number) {
    return this.http.get<DiaCalendario[]>(`${API}/reportes/calendario/${empleadoId}`, { params: params({ anio, mes }) });
  }
}

@Injectable({ providedIn: 'root' })
export class ReporteService {
  private http = inject(HttpClient);

  horas(filtros: FiltrosReporte) {
    return this.http.get<FilaReporte[]>(`${API}/reportes/horas`, { params: params(filtros) });
  }

  dashboard() {
    return this.http.get<Dashboard>(`${API}/reportes/dashboard`);
  }
}
