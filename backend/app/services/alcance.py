from fastapi import HTTPException, status
from sqlalchemy import Select

from app.models import Empleado, Usuario


def limitar_empleados(query: Select, usuario: Usuario) -> Select:
    """RRHH ve a todos, el supervisor solo a su equipo y el empleado solo a si mismo."""
    if usuario.rol == "RRHH":
        return query
    if usuario.rol == "SUPERVISOR":
        return query.where(Empleado.jefe_id == usuario.empleado_id)
    return query.where(Empleado.id == usuario.empleado_id)


def puede_ver(usuario: Usuario, empleado: Empleado) -> bool:
    if usuario.rol == "RRHH":
        return True
    if usuario.rol == "SUPERVISOR":
        return empleado.jefe_id == usuario.empleado_id or empleado.id == usuario.empleado_id
    return empleado.id == usuario.empleado_id


def validar_acceso(usuario: Usuario, empleado: Empleado | None):
    if empleado is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Empleado no encontrado")
    if not puede_ver(usuario, empleado):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No puede consultar informacion de este empleado")
