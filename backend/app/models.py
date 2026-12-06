from datetime import date, datetime, time

from sqlalchemy import (Boolean, CheckConstraint, Date, DateTime, ForeignKey, Integer, String,
                        Time, UniqueConstraint, func)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.services.calculos import calcular_horas, estado_dia

ROLES = ("RRHH", "SUPERVISOR", "EMPLEADO")


class CentroCosto(Base):
    __tablename__ = "centros_costo"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    codigo: Mapped[str] = mapped_column(String(20), unique=True)
    nombre: Mapped[str] = mapped_column(String(100))
    descripcion: Mapped[str | None] = mapped_column(String(255))


class Cargo(Base):
    __tablename__ = "cargos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(100), unique=True)
    area: Mapped[str] = mapped_column(String(100))


class Empleado(Base):
    __tablename__ = "empleados"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    documento: Mapped[str] = mapped_column(String(15), unique=True)
    nombres: Mapped[str] = mapped_column(String(80))
    apellidos: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(120), unique=True)
    telefono: Mapped[str | None] = mapped_column(String(15))
    fecha_ingreso: Mapped[date] = mapped_column(Date)
    activo: Mapped[bool] = mapped_column(Boolean, default=True)
    cargo_id: Mapped[int] = mapped_column(ForeignKey("cargos.id", ondelete="RESTRICT"))
    centro_costo_id: Mapped[int] = mapped_column(ForeignKey("centros_costo.id", ondelete="RESTRICT"))
    jefe_id: Mapped[int | None] = mapped_column(ForeignKey("empleados.id", ondelete="SET NULL"))

    cargo: Mapped[Cargo] = relationship(lazy="joined")
    centro_costo: Mapped[CentroCosto] = relationship(lazy="joined")
    jefe: Mapped["Empleado | None"] = relationship(remote_side=[id], lazy="joined", join_depth=1)
    usuario: Mapped["Usuario | None"] = relationship(back_populates="empleado", cascade="all, delete-orphan")

    @property
    def nombre_completo(self) -> str:
        return f"{self.nombres} {self.apellidos}"


class Usuario(Base):
    __tablename__ = "usuarios"
    __table_args__ = (CheckConstraint("rol IN ('RRHH','SUPERVISOR','EMPLEADO')", name="ck_usuario_rol"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    rol: Mapped[str] = mapped_column(String(20))
    activo: Mapped[bool] = mapped_column(Boolean, default=True)
    empleado_id: Mapped[int | None] = mapped_column(ForeignKey("empleados.id", ondelete="CASCADE"), unique=True)

    empleado: Mapped[Empleado | None] = relationship(back_populates="usuario", lazy="joined")


class Marcacion(Base):
    __tablename__ = "marcaciones"
    __table_args__ = (
        UniqueConstraint("empleado_id", "fecha", name="uq_marcacion_empleado_fecha"),
        CheckConstraint("origen IN ('APP','MANUAL')", name="ck_marcacion_origen"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    empleado_id: Mapped[int] = mapped_column(ForeignKey("empleados.id", ondelete="CASCADE"), index=True)
    fecha: Mapped[date] = mapped_column(Date, index=True)
    hora_entrada: Mapped[time] = mapped_column(Time)
    hora_salida: Mapped[time | None] = mapped_column(Time)
    origen: Mapped[str] = mapped_column(String(10), default="APP")
    observacion: Mapped[str | None] = mapped_column(String(255))
    creado: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    actualizado: Mapped[datetime | None] = mapped_column(DateTime, onupdate=func.now())

    empleado: Mapped[Empleado] = relationship(lazy="joined")

    @property
    def horas(self) -> float:
        return calcular_horas(self.hora_entrada, self.hora_salida)

    @property
    def estado(self) -> str:
        return estado_dia(self.hora_entrada, self.hora_salida)


class Festivo(Base):
    __tablename__ = "festivos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    fecha: Mapped[date] = mapped_column(Date, unique=True)
    nombre: Mapped[str] = mapped_column(String(100))
