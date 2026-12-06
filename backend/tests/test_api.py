from tests.conftest import token


def test_login_correcto(client):
    r = client.post("/api/auth/login", json={"username": "rrhh", "password": "clave123"})
    assert r.status_code == 200
    assert r.json()["usuario"]["rol"] == "RRHH"


def test_login_incorrecto(client):
    r = client.post("/api/auth/login", json={"username": "rrhh", "password": "malamala"})
    assert r.status_code == 401


def test_sin_token_responde_401(client):
    assert client.get("/api/empleados").status_code == 401


def test_crud_cargo(client):
    h = token(client, "rrhh")
    r = client.post("/api/cargos", json={"nombre": "Contador", "area": "Administracion"}, headers=h)
    assert r.status_code == 201
    cargo_id = r.json()["id"]

    r = client.put(f"/api/cargos/{cargo_id}", json={"nombre": "Contador Senior", "area": "Administracion"}, headers=h)
    assert r.status_code == 200 and r.json()["nombre"] == "Contador Senior"

    assert client.delete(f"/api/cargos/{cargo_id}", headers=h).status_code == 204
    assert client.get(f"/api/cargos/{cargo_id}", headers=h).status_code == 404


def test_no_borra_cargo_con_empleados(client):
    h = token(client, "rrhh")
    assert client.delete("/api/cargos/1", headers=h).status_code == 409


def test_crear_empleado_con_datos_invalidos(client):
    h = token(client, "rrhh")
    r = client.post("/api/empleados", json={"documento": "abc", "nombres": "A", "email": "no-es-correo"}, headers=h)
    assert r.status_code == 400
    campos = [e["campo"] for e in r.json()["errores"]]
    assert "documento" in campos and "email" in campos


def test_empleado_documento_repetido(client):
    h = token(client, "rrhh")
    datos = {"documento": "1000000002", "nombres": "Pedro", "apellidos": "Prueba", "email": "pedro@test.co",
             "fecha_ingreso": "2025-01-01", "cargo_id": 1, "centro_costo_id": 1}
    assert client.post("/api/empleados", json=datos, headers=h).status_code == 409


def test_empleado_no_puede_crear_cargos(client):
    h = token(client, "luis")
    r = client.post("/api/cargos", json={"nombre": "Hacker", "area": "Nada"}, headers=h)
    assert r.status_code == 403


def test_marcar_entrada_y_salida(client, monkeypatch):
    from datetime import datetime
    from app.services import calculos

    h = token(client, "luis")
    r = client.post("/api/marcaciones/marcar", headers=h)
    assert r.status_code == 201
    assert r.json()["estado"] == "INCOMPLETO"

    # marcar otra vez enseguida no se permite
    assert client.post("/api/marcaciones/marcar", headers=h).status_code == 400

    monkeypatch.setattr(calculos, "ahora", lambda: datetime(2026, 11, 18, 17, 30))
    r = client.post("/api/marcaciones/marcar", headers=h)
    assert r.status_code == 200
    assert r.json()["hora_salida"] == "17:30:00"
    assert r.json()["horas"] == 9.5


def test_supervisor_no_ve_empleado_de_otro_equipo(client):
    h = token(client, "jefe")
    assert client.get("/api/empleados/2", headers=h).status_code == 200
    assert client.get("/api/empleados/3", headers=h).status_code == 403


def test_correccion_manual_salida_menor_a_entrada(client):
    h = token(client, "rrhh")
    r = client.put("/api/marcaciones/1", json={"hora_entrada": "10:00", "hora_salida": "09:00",
                                               "observacion": "prueba de error"}, headers=h)
    assert r.status_code == 400


def test_reporte_horas(client):
    h = token(client, "rrhh")
    r = client.get("/api/reportes/horas?desde=2026-11-16&hasta=2026-11-20", headers=h)
    assert r.status_code == 200
    fila = next(f for f in r.json() if f["documento"] == "1000000003")
    assert fila["horas_trabajadas"] == 9
    # el reporte va hasta "hoy" (miercoles 18), o sea 3 dias habiles * 8.8
    assert fila["horas_esperadas"] == 26.4
