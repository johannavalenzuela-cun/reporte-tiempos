from calendar import monthrange
from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Empleado, Festivo, Marcacion, Usuario
from app.schemas import Dashboard, DiaCalendario, FestivoOut, FilaReporte, PuntoSemana
from app.security import get_usuario_actual, requiere_rol
from app.services import calculos
from app.services.alcance import limitar_empleados, validar_acceso

router = APIRouter(prefix="/api/reportes", tags=["Reportes"])
festivos_router = APIRouter(prefix="/api/festivos", tags=["Festivos"])

supervisa = requiere_rol("RRHH", "SUPERVISOR")


def festivos_entre(db: Session, desde: date, hasta: date) -> dict[date, str]:
    filas = db.scalars(select(Festivo).where(Festivo.fecha.between(desde, hasta))).all()
    return {f.fecha: f.nombre for f in filas}


def generar_reporte(db: Session, empleados: list[Empleado], desde: date, hasta: date) -> list[FilaReporte]:
    festivos = set(festivos_entre(db, desde, hasta))
    # no contar dias que todavia no pasan
    fin_real = min(hasta, calculos.ahora().date())
    laborales = calculos.dias_laborales(desde, fin_real, festivos) if fin_real >= desde else 0
    esperadas = calculos.horas_esperadas(laborales)

    ids = [e.id for e in empleados]
    marcaciones = db.scalars(select(Marcacion).where(
        Marcacion.empleado_id.in_(ids), Marcacion.fecha.between(desde, hasta))).unique().all()
    por_empleado = defaultdict(list)
    for m in marcaciones:
        por_empleado[m.empleado_id].append(m)

    filas = []
    for e in empleados:
        marc = por_empleado[e.id]
        horas = round(sum(m.horas for m in marc), 2)
        completos = sum(1 for m in marc if m.estado == "COMPLETO")
        incompletos = len(marc) - completos
        marcados_laborales = sum(1 for m in marc if calculos.es_laboral(m.fecha, festivos))
        sin_marcar = max(laborales - marcados_laborales, 0)

        if not marc:
            estado = "SIN_MARCAR"
        elif incompletos == 0 and sin_marcar == 0:
            estado = "COMPLETO"
        else:
            estado = "INCOMPLETO"

        filas.append(FilaReporte(
            empleado_id=e.id, documento=e.documento, nombres=e.nombres, apellidos=e.apellidos,
            cargo=e.cargo.nombre, area=e.cargo.area, centro_costo=e.centro_costo.nombre,
            jefe=e.jefe.nombre_completo if e.jefe else None, jefe_id=e.jefe_id,
            horas_esperadas=esperadas, horas_trabajadas=horas, diferencia=round(horas - esperadas, 2),
            dias_completos=completos, dias_incompletos=incompletos, dias_sin_marcar=sin_marcar,
            dias_laborales=laborales, estado=estado, cumple_horas=horas >= esperadas,
        ))
    return filas


@router.get("/horas", response_model=list[FilaReporte])
def reporte_horas(
    desde: date,
    hasta: date,
    jefe_id: int | None = None,
    cargo_id: int | None = None,
    centro_costo_id: int | None = None,
    empleado_id: int | None = None,
    estado: str | None = Query(None, pattern="^(COMPLETO|INCOMPLETO|SIN_MARCAR)$"),
    cumple: bool | None = None,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(supervisa),
):
    if desde > hasta:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La fecha inicial no puede ser mayor a la final")
    if (hasta - desde).days > 366:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El rango maximo es de un año")

    q = limitar_empleados(select(Empleado).where(Empleado.activo.is_(True)), usuario)
    if jefe_id:
        q = q.where(Empleado.jefe_id == jefe_id)
    if cargo_id:
        q = q.where(Empleado.cargo_id == cargo_id)
    if centro_costo_id:
        q = q.where(Empleado.centro_costo_id == centro_costo_id)
    if empleado_id:
        q = q.where(Empleado.id == empleado_id)
    empleados = db.scalars(q.order_by(Empleado.apellidos)).unique().all()

    filas = generar_reporte(db, empleados, desde, hasta)
    if estado:
        filas = [f for f in filas if f.estado == estado]
    if cumple is not None:
        filas = [f for f in filas if f.cumple_horas == cumple]
    return filas


@router.get("/dashboard", response_model=Dashboard)
def dashboard(db: Session = Depends(get_db), usuario: Usuario = Depends(supervisa)):
    hoy = calculos.ahora().date()
    lunes = calculos.inicio_semana(hoy)
    empleados = db.scalars(limitar_empleados(
        select(Empleado).where(Empleado.activo.is_(True)), usuario)).unique().all()
    filas = generar_reporte(db, empleados, lunes, hoy)

    ids = [e.id for e in empleados]
    marc_semana = db.scalars(select(Marcacion).where(
        Marcacion.empleado_id.in_(ids), Marcacion.fecha.between(lunes, lunes + timedelta(days=4)))).unique().all()

    marc_hoy = {m.empleado_id: m for m in marc_semana if m.fecha == hoy}
    semana = []
    for i in range(5):
        dia = lunes + timedelta(days=i)
        del_dia = [m for m in marc_semana if m.fecha == dia]
        horas = [m.horas for m in del_dia if m.horas > 0]
        semana.append(PuntoSemana(dia=calculos.DIAS[i], fecha=dia, presentes=len(del_dia),
                                  horas_promedio=round(sum(horas) / len(horas), 2) if horas else 0))

    total = len(empleados)
    horas_total = sum(f.horas_trabajadas for f in filas)
    return Dashboard(
        total_empleados=total,
        cumplen_horas=sum(1 for f in filas if f.cumple_horas),
        no_cumplen=sum(1 for f in filas if not f.cumple_horas),
        sin_marcar_hoy=total - len(marc_hoy),
        en_jornada=sum(1 for m in marc_hoy.values() if m.hora_salida is None),
        promedio_horas_semana=round(horas_total / total, 2) if total else 0,
        semana=semana,
        pendientes_hoy=[e for e in empleados if e.id not in marc_hoy][:8],
    )


@router.get("/calendario/{empleado_id}", response_model=list[DiaCalendario])
def calendario(
    empleado_id: int,
    anio: int = Query(ge=2020, le=2100),
    mes: int = Query(ge=1, le=12),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_usuario_actual),
):
    validar_acceso(usuario, db.get(Empleado, empleado_id))

    desde = date(anio, mes, 1)
    hasta = date(anio, mes, monthrange(anio, mes)[1])
    hoy = calculos.ahora().date()
    festivos = festivos_entre(db, desde, hasta)
    marcaciones = {m.fecha: m for m in db.scalars(select(Marcacion).where(
        Marcacion.empleado_id == empleado_id, Marcacion.fecha.between(desde, hasta))).unique()}

    dias = []
    d = desde
    while d <= hasta:
        m = marcaciones.get(d)
        dias.append(DiaCalendario(
            fecha=d,
            hora_entrada=m.hora_entrada if m else None,
            hora_salida=m.hora_salida if m else None,
            horas=m.horas if m else 0,
            estado=m.estado if m else "SIN_MARCAR",
            festivo=festivos.get(d),
            fin_semana=d.weekday() >= 5,
            futuro=d > hoy,
            marcacion_id=m.id if m else None,
        ))
        d += timedelta(days=1)
    return dias


@festivos_router.get("", response_model=list[FestivoOut], dependencies=[Depends(get_usuario_actual)])
def listar_festivos(anio: int | None = None, db: Session = Depends(get_db)):
    q = select(Festivo).order_by(Festivo.fecha)
    if anio:
        q = q.where(Festivo.fecha.between(date(anio, 1, 1), date(anio, 12, 31)))
    return db.scalars(q).all()
