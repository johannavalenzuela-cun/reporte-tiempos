import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse, Rol, Usuario } from '../models';

interface Sesion {
  token: string;
  usuario: Usuario;
}

const KEY = 'tc_sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private sesion = signal<Sesion | null>(this.leerSesion());

  usuario = computed(() => this.sesion()?.usuario ?? null);
  token = computed(() => this.sesion()?.token ?? null);
  logueado = computed(() => this.sesion() !== null);
  rol = computed(() => this.usuario()?.rol ?? null);

  login(username: string, password: string) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { username, password }).pipe(
      tap(res => {
        const s = { token: res.access_token, usuario: res.usuario };
        localStorage.setItem(KEY, JSON.stringify(s));
        this.sesion.set(s);
      })
    );
  }

  logout() {
    localStorage.removeItem(KEY);
    this.sesion.set(null);
    this.router.navigate(['/login']);
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this.rol();
    return rol !== null && roles.includes(rol);
  }

  rutaInicio(): string {
    return this.rol() === 'EMPLEADO' ? '/mi-jornada' : '/dashboard';
  }

  private leerSesion(): Sesion | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
