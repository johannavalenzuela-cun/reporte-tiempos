import { HttpErrorResponse, HttpParams } from '@angular/common/http';

export function fechaIso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

export function deIso(fecha: string): Date {
  return new Date(fecha + 'T00:00:00');
}

export function horaCorta(hora: string | null): string {
  return hora ? hora.substring(0, 5) : '--:--';
}

export function iniciales(nombres: string, apellidos: string): string {
  return ((nombres?.[0] ?? '') + (apellidos?.[0] ?? '')).toUpperCase();
}

// quita los null/undefined para no mandarlos como "null" en la url
export function params(obj: object): HttpParams {
  let p = new HttpParams();
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
  });
  return p;
}

export function mensajeError(err: HttpErrorResponse): string {
  if (err.status === 0) return 'No hay conexión con el servidor';
  const body = err.error;
  if (body?.errores?.length) {
    return body.errores.map((e: { campo: string; mensaje: string }) => `${e.campo}: ${e.mensaje}`).join(' · ');
  }
  return body?.detail ?? 'Ocurrió un error inesperado';
}

export const ESTADOS: Record<string, string> = {
  COMPLETO: 'Completo',
  INCOMPLETO: 'Incompleto',
  SIN_MARCAR: 'Sin marcar'
};
