from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Usuario
from app.schemas import LoginIn, TokenOut, UsuarioOut
from app.security import crear_token, get_usuario_actual, verificar_password

router = APIRouter(prefix="/api/auth", tags=["Autenticacion"])


def usuario_out(u: Usuario) -> UsuarioOut:
    nombre = u.empleado.nombre_completo if u.empleado else u.username
    return UsuarioOut(id=u.id, username=u.username, rol=u.rol, empleado_id=u.empleado_id, nombre=nombre)


@router.post("/login", response_model=TokenOut)
def login(datos: LoginIn, db: Session = Depends(get_db)):
    usuario = db.scalar(select(Usuario).where(Usuario.username == datos.username.strip().lower()))
    if not usuario or not verificar_password(datos.password, usuario.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuario o contraseña incorrectos")
    if not usuario.activo:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "El usuario esta inactivo")
    return TokenOut(access_token=crear_token(usuario), usuario=usuario_out(usuario))


@router.get("/me", response_model=UsuarioOut)
def me(usuario: Usuario = Depends(get_usuario_actual)):
    return usuario_out(usuario)
