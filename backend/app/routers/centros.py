from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import CentroCosto, Empleado
from app.schemas import CentroCostoIn, CentroCostoOut
from app.security import get_usuario_actual, requiere_rol

router = APIRouter(prefix="/api/centros-costo", tags=["Centros de costo"])
solo_rrhh = requiere_rol("RRHH")


def obtener(db: Session, centro_id: int) -> CentroCosto:
    centro = db.get(CentroCosto, centro_id)
    if not centro:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Centro de costo no encontrado")
    return centro


def validar_codigo(db: Session, codigo: str, excluir: int | None = None):
    q = select(CentroCosto).where(CentroCosto.codigo == codigo)
    if excluir:
        q = q.where(CentroCosto.id != excluir)
    if db.scalar(q):
        raise HTTPException(status.HTTP_409_CONFLICT, f"El codigo {codigo} ya esta registrado")


@router.get("", response_model=list[CentroCostoOut], dependencies=[Depends(get_usuario_actual)])
def listar(db: Session = Depends(get_db)):
    return db.scalars(select(CentroCosto).order_by(CentroCosto.codigo)).all()


@router.get("/{centro_id}", response_model=CentroCostoOut, dependencies=[Depends(get_usuario_actual)])
def detalle(centro_id: int, db: Session = Depends(get_db)):
    return obtener(db, centro_id)


@router.post("", response_model=CentroCostoOut, status_code=201, dependencies=[Depends(solo_rrhh)])
def crear(datos: CentroCostoIn, db: Session = Depends(get_db)):
    validar_codigo(db, datos.codigo)
    centro = CentroCosto(**datos.model_dump())
    db.add(centro)
    db.commit()
    return centro


@router.put("/{centro_id}", response_model=CentroCostoOut, dependencies=[Depends(solo_rrhh)])
def actualizar(centro_id: int, datos: CentroCostoIn, db: Session = Depends(get_db)):
    centro = obtener(db, centro_id)
    validar_codigo(db, datos.codigo, excluir=centro_id)
    for k, v in datos.model_dump().items():
        setattr(centro, k, v)
    db.commit()
    return centro


@router.delete("/{centro_id}", status_code=204, dependencies=[Depends(solo_rrhh)])
def eliminar(centro_id: int, db: Session = Depends(get_db)):
    centro = obtener(db, centro_id)
    en_uso = db.scalar(select(func.count()).select_from(Empleado).where(Empleado.centro_costo_id == centro_id))
    if en_uso:
        raise HTTPException(status.HTTP_409_CONFLICT, f"No se puede eliminar, tiene {en_uso} empleado(s) asociados")
    db.delete(centro)
    db.commit()
    return Response(status_code=204)
