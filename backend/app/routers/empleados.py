from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Cargo, CentroCosto, Empleado, Marcacion, Usuario
from app.schemas import EmpleadoCreate, EmpleadoMini, EmpleadoOut, EmpleadoUpdate
from app.security import get_usuario_actual, hash_password, requiere_rol
from app.services.alcance import limitar_empleados, validar_acceso

router = APIRouter(prefix="/api/empleados", tags=["Empleados"])
solo_rrhh = requiere_rol("RRHH")


def a_salida(e: Empleado) -> EmpleadoOut:
    out = EmpleadoOut.model_validate(e)
    if e.usuario:
        out.username = e.usuario.username
        out.rol = e.usuario.rol
    return out


def validar_datos(db: Session, datos, empleado_id: int | None = None):
    if not db.get(Cargo, datos.cargo_id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El cargo seleccionado no existe")
    if not db.get(CentroCosto, datos.centro_costo_id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El centro de costo seleccionado no existe")
    if datos.jefe_id:
        if datos.jefe_id == empleado_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Un empleado no puede ser su propio jefe")
        if not db.get(Empleado, datos.jefe_id):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "El jefe seleccionado no existe")

    q = select(Empleado).where(or_(Empleado.documento == datos.documento,
                                   func.lower(Empleado.email) == datos.email.lower()))
    if empleado_id:
        q = q.where(Empleado.id != empleado_id)
    repetido = db.scalar(q)
    if repetido:
        campo = "documento" if repetido.documento == datos.documento else "correo"
        raise HTTPException(status.HTTP_409_CONFLICT, f"Ya existe un empleado con ese {campo}")


@router.get("", response_model=list[EmpleadoOut])
def listar(
    q: str | None = Query(None, max_length=60),
    cargo_id: int | None = None,
    centro_costo_id: int | None = None,
    jefe_id: int | None = None,
    activo: bool | None = None,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_usuario_actual),
):
    query = limitar_empleados(select(Empleado), usuario)
    if q:
        patron = f"%{q.strip()}%"
        query = query.where(or_(Empleado.nombres.ilike(patron), Empleado.apellidos.ilike(patron),
                                Empleado.documento.ilike(patron), Empleado.email.ilike(patron)))
    if cargo_id:
        query = query.where(Empleado.cargo_id == cargo_id)
    if centro_costo_id:
        query = query.where(Empleado.centro_costo_id == centro_costo_id)
    if jefe_id:
        query = query.where(Empleado.jefe_id == jefe_id)
    if activo is not None:
        query = query.where(Empleado.activo == activo)

    empleados = db.scalars(query.order_by(Empleado.apellidos, Empleado.nombres)).unique().all()
    return [a_salida(e) for e in empleados]


@router.get("/jefes", response_model=list[EmpleadoMini], dependencies=[Depends(get_usuario_actual)])
def jefes(db: Session = Depends(get_db)):
    q = (select(Empleado).join(Usuario, Usuario.empleado_id == Empleado.id)
         .where(Usuario.rol.in_(["SUPERVISOR", "RRHH"]))
         .order_by(Empleado.nombres))
    return db.scalars(q).unique().all()


@router.get("/{empleado_id}", response_model=EmpleadoOut)
def detalle(empleado_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_usuario_actual)):
    empleado = db.get(Empleado, empleado_id)
    validar_acceso(usuario, empleado)
    return a_salida(empleado)


@router.post("", response_model=EmpleadoOut, status_code=201, dependencies=[Depends(solo_rrhh)])
def crear(datos: EmpleadoCreate, db: Session = Depends(get_db)):
    validar_datos(db, datos)
    empleado = Empleado(**datos.model_dump(exclude={"acceso"}))
    empleado.email = empleado.email.lower()

    if datos.acceso:
        username = datos.acceso.username.lower()
        if db.scalar(select(Usuario).where(Usuario.username == username)):
            raise HTTPException(status.HTTP_409_CONFLICT, f"El usuario '{username}' ya existe")
        empleado.usuario = Usuario(username=username, password_hash=hash_password(datos.acceso.password),
                                   rol=datos.acceso.rol)
    db.add(empleado)
    db.commit()
    db.refresh(empleado)
    return a_salida(empleado)


@router.put("/{empleado_id}", response_model=EmpleadoOut, dependencies=[Depends(solo_rrhh)])
def actualizar(empleado_id: int, datos: EmpleadoUpdate, db: Session = Depends(get_db)):
    empleado = db.get(Empleado, empleado_id)
    if not empleado:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Empleado no encontrado")
    validar_datos(db, datos, empleado_id)

    for campo, valor in datos.model_dump(exclude={"rol"}).items():
        setattr(empleado, campo, valor)
    empleado.email = empleado.email.lower()
    if empleado.usuario:
        empleado.usuario.activo = empleado.activo
        if datos.rol:
            empleado.usuario.rol = datos.rol
    db.commit()
    db.refresh(empleado)
    return a_salida(empleado)


@router.delete("/{empleado_id}", status_code=204, dependencies=[Depends(solo_rrhh)])
def eliminar(empleado_id: int, db: Session = Depends(get_db)):
    empleado = db.get(Empleado, empleado_id)
    if not empleado:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Empleado no encontrado")

    marcaciones = db.scalar(select(func.count()).select_from(Marcacion).where(Marcacion.empleado_id == empleado_id))
    if marcaciones:
        raise HTTPException(status.HTTP_409_CONFLICT,
                            f"El empleado tiene {marcaciones} marcaciones registradas, mejor desactivelo")

    db.execute(update(Empleado).where(Empleado.jefe_id == empleado_id).values(jefe_id=None))
    db.delete(empleado)
    db.commit()
    return Response(status_code=204)
