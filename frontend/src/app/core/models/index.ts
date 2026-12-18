export type Rol = 'RRHH' | 'SUPERVISOR' | 'EMPLEADO';
export type EstadoDia = 'COMPLETO' | 'INCOMPLETO' | 'SIN_MARCAR';

export interface Usuario {
  id: number;
  username: string;
  rol: Rol;
  empleado_id: number | null;
  nombre: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  usuario: Usuario;
}

export interface Cargo {
  id: number;
  nombre: string;
  area: string;
}

export interface CentroCosto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
}

export interface Festivo {
  id: number;
  fecha: string;
  nombre: string;
}

export interface EmpleadoMini {
  id: number;
  nombres: string;
  apellidos: string;
}

export interface Empleado {
  id: number;
  documento: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string | null;
  fecha_ingreso: string;
  activo: boolean;
  cargo: Cargo;
  centro_costo: CentroCosto;
  jefe: EmpleadoMini | null;
  username: string | null;
  rol: Rol | null;
}

export interface EmpleadoPayload {
  documento: string;
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string | null;
  fecha_ingreso: string;
  activo: boolean;
  cargo_id: number;
  centro_costo_id: number;
  jefe_id: number | null;
  acceso?: { username: string; password: string; rol: Rol } | null;
  rol?: Rol | null;
}

export interface Marcacion {
  id: number;
  empleado_id: number;
  empleado: EmpleadoMini;
  fecha: string;
  hora_entrada: string;
  hora_salida: string | null;
  horas: number;
  estado: EstadoDia;
  origen: 'APP' | 'MANUAL';
  observacion: string | null;
}

export interface MiJornada {
  fecha: string;
  hora_servidor: string;
  marcacion: Marcacion | null;
  siguiente_accion: 'ENTRADA' | 'SALIDA';
  horas_semana: number;
  meta_semana: number;
}

export interface DiaCalendario {
  fecha: string;
  hora_entrada: string | null;
  hora_salida: string | null;
  horas: number;
  estado: EstadoDia;
  festivo: string | null;
  fin_semana: boolean;
  futuro: boolean;
  marcacion_id: number | null;
}

export interface FilaReporte {
  empleado_id: number;
  documento: string;
  nombres: string;
  apellidos: string;
  cargo: string;
  area: string;
  centro_costo: string;
  jefe: string | null;
  jefe_id: number | null;
  horas_esperadas: number;
  horas_trabajadas: number;
  diferencia: number;
  dias_completos: number;
  dias_incompletos: number;
  dias_sin_marcar: number;
  dias_laborales: number;
  estado: EstadoDia;
  cumple_horas: boolean;
}

export interface FiltrosReporte {
  desde: string;
  hasta: string;
  jefe_id?: number | null;
  cargo_id?: number | null;
  centro_costo_id?: number | null;
  estado?: EstadoDia | null;
  cumple?: boolean | null;
}

export interface Dashboard {
  total_empleados: number;
  cumplen_horas: number;
  no_cumplen: number;
  sin_marcar_hoy: number;
  en_jornada: number;
  promedio_horas_semana: number;
  semana: { dia: string; fecha: string; horas_promedio: number; presentes: number }[];
  pendientes_hoy: EmpleadoMini[];
}
