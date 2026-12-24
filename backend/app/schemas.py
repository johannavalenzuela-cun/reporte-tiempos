from datetime import date, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

Rol = Literal["RRHH", "SUPERVISOR", "EMPLEADO"]
EstadoDia = Literal["COMPLETO", "INCOMPLETO", "SIN_MARCAR"]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- auth ----------
class LoginIn(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=4, max_length=100)


class UsuarioOut(ORM):
    id: int
    username: str
    rol: Rol
    empleado_id: int | None
    nombre: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut


# ---------- catalogos ----------
class CargoIn(BaseModel):
    nombre: str = Field(min_length=3, max_length=100)
    area: str = Field(min_length=2, max_length=100)

    @field_validator("nombre", "area")
    @classmethod
    def limpiar(cls, v: str) -> str:
        return v.strip()


class CargoOut(ORM):
    id: int
    nombre: str
    area: str


class CentroCostoIn(BaseModel):
    codigo: str = Field(min_length=2, max_length=20, pattern=r"^[A-Z0-9-]+$")
    nombre: str = Field(min_length=3, max_length=100)
    descripcion: str | None = Field(default=None, max_length=255)


class CentroCostoOut(ORM):
    id: int
    codigo: str
    nombre: str
    descripcion: str | None


# ---------- empleados ----------
class AccesoIn(BaseModel):
    username: str = Field(min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9._]+$")
    password: str = Field(min_length=6, max_length=100)
    rol: Rol = "EMPLEADO"


class EmpleadoBase(BaseModel):
    documento: str = Field(pattern=r"^\d{6,12}$", description="Solo numeros, entre 6 y 12 digitos")
    nombres: str = Field(min_length=2, max_length=80)
    apellidos: str = Field(min_length=2, max_length=80)
    email: EmailStr
    telefono: str | None = Field(default=None, pattern=r"^\d{7,10}$")
    fecha_ingreso: date
    activo: bool = True
    cargo_id: int = Field(gt=0)
    centro_costo_id: int = Field(gt=0)
    jefe_id: int | None = None

    @field_validator("fecha_ingreso")
    @classmethod
    def no_futura(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("La fecha de ingreso no puede ser futura")
        return v


class EmpleadoCreate(EmpleadoBase):
    acceso: AccesoIn | None = None


class EmpleadoUpdate(EmpleadoBase):
    rol: Rol | None = None


class EmpleadoMini(ORM):
    id: int
    nombres: str
    apellidos: str


class EmpleadoOut(ORM):
    id: int
    documento: str
    nombres: str
    apellidos: str
    email: str
    telefono: str | None
    fecha_ingreso: date
    activo: bool
    cargo: CargoOut
    centro_costo: CentroCostoOut
    jefe: EmpleadoMini | None
    username: str | None = None
    rol: Rol | None = None


# ---------- marcaciones ----------
class MarcacionIn(BaseModel):
    empleado_id: int = Field(gt=0)
    fecha: date
    hora_entrada: time
    hora_salida: time | None = None
    observacion: str = Field(min_length=5, max_length=255, description="Motivo del registro manual")

    @model_validator(mode="after")
    def validar_horas(self):
        if self.fecha > date.today():
            raise ValueError("No se pueden registrar marcaciones en fechas futuras")
        if self.hora_salida and self.hora_salida <= self.hora_entrada:
            raise ValueError("La hora de salida debe ser mayor a la hora de entrada")
        return self


class MarcacionUpdate(BaseModel):
    hora_entrada: time
    hora_salida: time | None = None
    observacion: str = Field(min_length=5, max_length=255)

    @model_validator(mode="after")
    def validar_horas(self):
        if self.hora_salida and self.hora_salida <= self.hora_entrada:
            raise ValueError("La hora de salida debe ser mayor a la hora de entrada")
        return self


class MarcacionOut(ORM):
    id: int
    empleado_id: int
    empleado: EmpleadoMini
    fecha: date
    hora_entrada: time
    hora_salida: time | None
    horas: float
    estado: EstadoDia
    origen: str
    observacion: str | None


class MiJornadaOut(BaseModel):
    fecha: date
    hora_servidor: time
    marcacion: MarcacionOut | None
    siguiente_accion: Literal["ENTRADA", "SALIDA"]
    horas_semana: float
    meta_semana: float


# ---------- reportes ----------
class FilaReporte(BaseModel):
    empleado_id: int
    documento: str
    nombres: str
    apellidos: str
    cargo: str
    area: str
    centro_costo: str
    jefe: str | None
    jefe_id: int | None
    horas_esperadas: float
    horas_trabajadas: float
    diferencia: float
    dias_completos: int
    dias_incompletos: int
    dias_sin_marcar: int
    dias_laborales: int
    estado: EstadoDia
    cumple_horas: bool


class DiaCalendario(BaseModel):
    fecha: date
    hora_entrada: time | None
    hora_salida: time | None
    horas: float
    estado: EstadoDia
    festivo: str | None
    fin_semana: bool
    futuro: bool
    marcacion_id: int | None


class PuntoSemana(BaseModel):
    dia: str
    fecha: date
    horas_promedio: float
    presentes: int


class Dashboard(BaseModel):
    total_empleados: int
    cumplen_horas: int
    no_cumplen: int
    sin_marcar_hoy: int
    en_jornada: int
    promedio_horas_semana: float
    semana: list[PuntoSemana]
    pendientes_hoy: list[EmpleadoMini]


class FestivoIn(BaseModel):
    fecha: date
    nombre: str = Field(min_length=3, max_length=100)

    @field_validator("nombre")
    @classmethod
    def limpiar(cls, v: str) -> str:
        return v.strip()


class FestivoOut(ORM):
    id: int
    fecha: date
    nombre: str
