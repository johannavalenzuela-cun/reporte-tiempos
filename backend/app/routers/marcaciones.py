from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Empleado, Marcacion, Usuario
from app.schemas import MarcacionIn, MarcacionOut, MarcacionUpdate, MiJornadaOut
from app.security import get_usuario_actual, requiere_rol
from app.services import calculos
from app.services.alcance import limitar_empleados, puede_ver

router = APIRouter(prefix="/api/marcaciones", tags=["Marcaciones"])
solo_rrhh = requiere_rol("RRHH")

ESPERA_MINIMA = timedelta(minutes=1)


def obtener(db: Session, marcacion_id: int) -> Marcacion:
    m = db.get(Marcacion, marcacion_id)
    if not m:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Marcacion no encontrada")
    return m


def empleado_de(usuario: Usuario) -> int:
    if not usuario.empleado_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Su usuario no esta asociado a ningun empleado")
    return usuario.empleado_id


@router.get("", response_model=list[MarcacionOut])
def listar(
    empleado_id: int | None = None,
    desde: date | None = None,
    hasta: date | None = None,
    origen: str | None = Query(None, pattern="^(APP|MANUAL)$"),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_usuario_actual),
):
    if desde and hasta and desde > hasta:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La fecha inicial no puede ser mayor a la final")

    visibles = limitar_empleados(select(Empleado.id), usuario)

    q = select(Marcacion).where(Marcacion.empleado_id.in_(visibles))
    if empleado_id:
        q = q.where(Marcacion.empleado_id == empleado_id)
    if desde:
        q = q.where(Marcacion.fecha >= desde)
    if hasta:
        q = q.where(Marcacion.fecha <= hasta)
    if origen:
        q = q.where(Marcacion.origen == origen)
    return db.scalars(q.order_by(Marcacion.fecha.desc(), Marcacion.hora_entrada.desc()).limit(1000)).unique().all()


@router.get("/mi-jornada", response_model=MiJornadaOut)
def mi_jornada(db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    emp_id = empleado_de(usuario)
    momento = calculos.ahora()
    hoy = momento.date()

    marcacion = db.scalar(select(Marcacion).where(Marcacion.empleado_id == emp_id, Marcacion.fecha == hoy))
    semana = db.scalars(select(Marcacion).where(
        Marcacion.empleado_id == emp_id,
        Marcacion.fecha >= calculos.inicio_semana(hoy),
        Marcacion.fecha <= hoy,
    )).all()

    return MiJornadaOut(
        fecha=hoy,
        hora_servidor=momento.time(),
        marcacion=marcacion,
        siguiente_accion="SALIDA" if marcacion else "ENTRADA",
        horas_semana=round(sum(m.horas for m in semana), 2),
        meta_semana=settings.horas_semana,
    )


@router.post("/marcar", response_model=MarcacionOut)
def marcar(response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    """Primera marcacion del dia = entrada, las siguientes actualizan la salida."""
    emp_id = empleado_de(usuario)
    momento = calculos.ahora()

    marcacion = db.scalar(select(Marcacion).where(Marcacion.empleado_id == emp_id,
                                                  Marcacion.fecha == momento.date()))
    if marcacion is None:
        marcacion = Marcacion(empleado_id=emp_id, fecha=momento.date(), hora_entrada=momento.time(), origen="APP")
        db.add(marcacion)
        response.status_code = status.HTTP_201_CREATED
    else:
        ultima = marcacion.hora_salida or marcacion.hora_entrada
        if momento - datetime.combine(momento.date(), ultima) < ESPERA_MINIMA:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Ya registro una marcacion hace menos de un minuto")
        marcacion.hora_salida = momento.time()

    db.commit()
    db.refresh(marcacion)
    return marcacion


@router.get("/{marcacion_id}", response_model=MarcacionOut)
def detalle(marcacion_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    m = obtener(db, marcacion_id)
    if not puede_ver(usuario, m.empleado):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No puede consultar esta marcacion")
    return m


@router.post("", response_model=MarcacionOut, status_code=201, dependencies=[Depends(solo_rrhh)])
def crear_manual(datos: MarcacionIn, db: Session = Depends(get_db)):
    if not db.get(Empleado, datos.empleado_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Empleado no encontrado")
    existe = db.scalar(select(Marcacion).where(Marcacion.empleado_id == datos.empleado_id,
                                               Marcacion.fecha == datos.fecha))
    if existe:
        raise HTTPException(status.HTTP_409_CONFLICT, "El empleado ya tiene marcacion ese dia, edite la existente")

    m = Marcacion(**datos.model_dump(), origen="MANUAL")
    db.add(m)
    db.commit()
    db.refresh(m)
    return m


@router.put("/{marcacion_id}", response_model=MarcacionOut, dependencies=[Depends(solo_rrhh)])
def corregir(marcacion_id: int, datos: MarcacionUpdate, db: Session = Depends(get_db)):
    m = obtener(db, marcacion_id)
    m.hora_entrada = datos.hora_entrada
    m.hora_salida = datos.hora_salida
    m.observacion = datos.observacion
    m.origen = "MANUAL"
    db.commit()
    db.refresh(m)
    return m


@router.delete("/{marcacion_id}", status_code=204, dependencies=[Depends(solo_rrhh)])
def eliminar(marcacion_id: int, db: Session = Depends(get_db)):
    db.delete(obtener(db, marcacion_id))
    db.commit()
    return Response(status_code=204)
