from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Cargo, Empleado
from app.schemas import CargoIn, CargoOut
from app.security import get_usuario_actual, requiere_rol

router = APIRouter(prefix="/api/cargos", tags=["Cargos"])
solo_rrhh = requiere_rol("RRHH")


def obtener(db: Session, cargo_id: int) -> Cargo:
    cargo = db.get(Cargo, cargo_id)
    if not cargo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cargo no encontrado")
    return cargo


def validar_nombre(db: Session, nombre: str, excluir: int | None = None):
    q = select(Cargo).where(func.lower(Cargo.nombre) == nombre.lower())
    if excluir:
        q = q.where(Cargo.id != excluir)
    if db.scalar(q):
        raise HTTPException(status.HTTP_409_CONFLICT, f"Ya existe un cargo con el nombre '{nombre}'")


@router.get("", response_model=list[CargoOut], dependencies=[Depends(get_usuario_actual)])
def listar(db: Session = Depends(get_db)):
    return db.scalars(select(Cargo).order_by(Cargo.area, Cargo.nombre)).all()


@router.get("/{cargo_id}", response_model=CargoOut, dependencies=[Depends(get_usuario_actual)])
def detalle(cargo_id: int, db: Session = Depends(get_db)):
    return obtener(db, cargo_id)


@router.post("", response_model=CargoOut, status_code=201, dependencies=[Depends(solo_rrhh)])
def crear(datos: CargoIn, db: Session = Depends(get_db)):
    validar_nombre(db, datos.nombre)
    cargo = Cargo(**datos.model_dump())
    db.add(cargo)
    db.commit()
    return cargo


@router.put("/{cargo_id}", response_model=CargoOut, dependencies=[Depends(solo_rrhh)])
def actualizar(cargo_id: int, datos: CargoIn, db: Session = Depends(get_db)):
    cargo = obtener(db, cargo_id)
    validar_nombre(db, datos.nombre, excluir=cargo_id)
    cargo.nombre = datos.nombre
    cargo.area = datos.area
    db.commit()
    return cargo


@router.delete("/{cargo_id}", status_code=204, dependencies=[Depends(solo_rrhh)])
def eliminar(cargo_id: int, db: Session = Depends(get_db)):
    cargo = obtener(db, cargo_id)
    en_uso = db.scalar(select(func.count()).select_from(Empleado).where(Empleado.cargo_id == cargo_id))
    if en_uso:
        raise HTTPException(status.HTTP_409_CONFLICT, f"No se puede eliminar, hay {en_uso} empleado(s) con este cargo")
    db.delete(cargo)
    db.commit()
    return Response(status_code=204)
