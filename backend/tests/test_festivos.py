from tests.conftest import token


def test_crud_festivo(client):
    h = token(client, "rrhh")
    r = client.post("/api/festivos", json={"fecha": "2026-12-08", "nombre": "Inmaculada Concepcion"}, headers=h)
    assert r.status_code == 201
    festivo_id = r.json()["id"]

    r = client.put(f"/api/festivos/{festivo_id}", json={"fecha": "2026-12-08", "nombre": "Dia de la Inmaculada"}, headers=h)
    assert r.status_code == 200 and r.json()["nombre"] == "Dia de la Inmaculada"

    assert client.delete(f"/api/festivos/{festivo_id}", headers=h).status_code == 204
    assert client.get(f"/api/festivos/{festivo_id}", headers=h).status_code == 404


def test_festivo_repetido_y_datos_invalidos(client):
    h = token(client, "rrhh")
    client.post("/api/festivos", json={"fecha": "2026-12-25", "nombre": "Navidad"}, headers=h)
    r = client.post("/api/festivos", json={"fecha": "2026-12-25", "nombre": "Otra Navidad"}, headers=h)
    assert r.status_code == 409

    r = client.post("/api/festivos", json={"fecha": "no-es-fecha", "nombre": "x"}, headers=h)
    assert r.status_code == 400


def test_empleado_no_puede_crear_festivos(client):
    h = token(client, "luis")
    r = client.post("/api/festivos", json={"fecha": "2026-12-31", "nombre": "Fin de anio"}, headers=h)
    assert r.status_code == 403
