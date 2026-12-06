from datetime import date, datetime, time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import Cargo, CentroCosto, Empleado, Marcacion, Usuario
from app.security import hash_password
from app.services import calculos

# para las pruebas se usa sqlite en memoria, asi no se toca la base de postgres
engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

AHORA = datetime(2026, 11, 18, 8, 0, 0)  # miercoles


def override_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def db():
    Base.metadata.create_all(engine)
    s = TestingSession()

    centro = CentroCosto(codigo="ADM-01", nombre="Administracion")
    cargo = Cargo(nombre="Analista", area="Tecnologia")
    s.add_all([centro, cargo])
    s.flush()

    jefe = Empleado(documento="1000000001", nombres="Ana", apellidos="Jefe", email="ana@test.co",
                    fecha_ingreso=date(2024, 1, 10), cargo_id=cargo.id, centro_costo_id=centro.id)
    s.add(jefe)
    s.flush()
    emp = Empleado(documento="1000000002", nombres="Luis", apellidos="Empleado", email="luis@test.co",
                   fecha_ingreso=date(2024, 2, 1), cargo_id=cargo.id, centro_costo_id=centro.id, jefe_id=jefe.id)
    otro = Empleado(documento="1000000003", nombres="Sofia", apellidos="Otra", email="sofia@test.co",
                    fecha_ingreso=date(2024, 3, 1), cargo_id=cargo.id, centro_costo_id=centro.id)
    s.add_all([emp, otro])
    s.flush()

    s.add_all([
        Usuario(username="rrhh", password_hash=hash_password("clave123"), rol="RRHH"),
        Usuario(username="jefe", password_hash=hash_password("clave123"), rol="SUPERVISOR", empleado_id=jefe.id),
        Usuario(username="luis", password_hash=hash_password("clave123"), rol="EMPLEADO", empleado_id=emp.id),
        Marcacion(empleado_id=otro.id, fecha=date(2026, 11, 17), hora_entrada=time(8), hora_salida=time(17)),
    ])
    s.commit()
    yield s
    s.close()
    Base.metadata.drop_all(engine)


@pytest.fixture()
def client(db, monkeypatch):
    monkeypatch.setattr(calculos, "ahora", lambda: AHORA)
    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def token(client, username):
    r = client.post("/api/auth/login", json={"username": username, "password": "clave123"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
