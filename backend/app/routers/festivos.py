from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Festivo
from app.schemas import FestivoIn, FestivoOut
from app.security import get_usuario_actual, requiere_rol

router = APIRouter(prefix="/api/festivos", tags=["Festivos"])
solo_rrhh = requiere_rol("RRHH")


def obtener(db: Session, festivo_id: int) -> Festivo:
    festivo = db.get(Festivo, festivo_id)
    if not festivo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Festivo no encontrado")
    return festivo


def validar_fecha(db: Session, fecha: date, excluir: int | None = None):
    q = select(Festivo).where(Festivo.fecha == fecha)
    if excluir:
        q = q.where(Festivo.id != excluir)
    if db.scalar(q):
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe un festivo en esa fecha")


@router.get("", response_model=list[FestivoOut], dependencies=[Depends(get_usuario_actual)])
def listar(anio: int | None = None, db: Session = Depends(get_db)):
    q = select(Festivo).order_by(Festivo.fecha)
    if anio:
        q = q.where(Festivo.fecha.between(date(anio, 1, 1), date(anio, 12, 31)))
    return db.scalars(q).all()


@router.get("/{festivo_id}", response_model=FestivoOut, dependencies=[Depends(get_usuario_actual)])
def detalle(festivo_id: int, db: Session = Depends(get_db)):
    return obtener(db, festivo_id)


@router.post("", response_model=FestivoOut, status_code=201, dependencies=[Depends(solo_rrhh)])
def crear(datos: FestivoIn, db: Session = Depends(get_db)):
    validar_fecha(db, datos.fecha)
    festivo = Festivo(**datos.model_dump())
    db.add(festivo)
    db.commit()
    return festivo


@router.put("/{festivo_id}", response_model=FestivoOut, dependencies=[Depends(solo_rrhh)])
def actualizar(festivo_id: int, datos: FestivoIn, db: Session = Depends(get_db)):
    festivo = obtener(db, festivo_id)
    validar_fecha(db, datos.fecha, excluir=festivo_id)
    festivo.fecha = datos.fecha
    festivo.nombre = datos.nombre
    db.commit()
    return festivo


@router.delete("/{festivo_id}", status_code=204, dependencies=[Depends(solo_rrhh)])
def eliminar(festivo_id: int, db: Session = Depends(get_db)):
    db.delete(obtener(db, festivo_id))
    db.commit()
    return Response(status_code=204)
