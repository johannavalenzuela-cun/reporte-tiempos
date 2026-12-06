"""Crea las tablas y carga datos de prueba.

Uso:  python -m scripts.seed
OJO: borra todo lo que haya en la base.
"""
import random
from datetime import date, datetime, time, timedelta

from app.database import Base, SessionLocal, engine
from app.models import Cargo, CentroCosto, Empleado, Festivo, Marcacion, Usuario
from app.security import hash_password
from app.services.calculos import ahora

random.seed(7)

FESTIVOS = [
    ("2026-01-01", "Año Nuevo"), ("2026-01-12", "Reyes Magos"), ("2026-03-23", "San José"),
    ("2026-04-02", "Jueves Santo"), ("2026-04-03", "Viernes Santo"), ("2026-05-01", "Día del Trabajo"),
    ("2026-05-18", "Ascensión del Señor"), ("2026-06-08", "Corpus Christi"), ("2026-06-15", "Sagrado Corazón"),
    ("2026-06-29", "San Pedro y San Pablo"), ("2026-07-20", "Independencia"), ("2026-08-07", "Batalla de Boyacá"),
    ("2026-08-17", "Asunción de la Virgen"), ("2026-10-12", "Día de la Raza"), ("2026-11-02", "Todos los Santos"),
    ("2026-11-16", "Independencia de Cartagena"), ("2026-12-08", "Inmaculada Concepción"),
    ("2026-12-25", "Navidad"), ("2027-01-01", "Año Nuevo"), ("2027-01-11", "Reyes Magos"),
]

CENTROS = [
    ("ADM-01", "Administración", "Gerencia, contabilidad y talento humano"),
    ("COM-01", "Comercial", "Ventas y atención al cliente"),
    ("OPE-01", "Operaciones", "Logística y bodega"),
    ("TEC-01", "Tecnología", "Soporte y desarrollo"),
]

CARGOS = [
    ("Jefe de Talento Humano", "Administración"), ("Auxiliar Contable", "Administración"),
    ("Coordinador Comercial", "Comercial"), ("Asesor Comercial", "Comercial"),
    ("Coordinador de Operaciones", "Operaciones"), ("Auxiliar de Bodega", "Operaciones"),
    ("Analista de Soporte", "Tecnología"), ("Desarrollador", "Tecnología"),
]

# documento, nombres, apellidos, cargo, centro, jefe (indice), usuario, rol
EMPLEADOS = [
    ("1020456789", "Laura", "Gómez Ríos", 0, 0, None, "admin", "RRHH"),
    ("1030567123", "Carlos", "Mendoza Vargas", 4, 2, 0, "cmendoza", "SUPERVISOR"),
    ("1015678234", "Paola", "Ruiz Castaño", 2, 1, 0, "pruiz", "SUPERVISOR"),
    ("1012345678", "Andrés", "Pérez Salazar", 5, 2, 1, "aperez", "EMPLEADO"),
    ("1023456789", "Diana", "Moreno Pineda", 5, 2, 1, "dmoreno", "EMPLEADO"),
    ("1034567890", "Julián", "Rojas Becerra", 5, 2, 1, "jrojas", "EMPLEADO"),
    ("1045678901", "Natalia", "Herrera León", 6, 3, 1, "nherrera", "EMPLEADO"),
    ("1056789012", "Santiago", "Castro Muñoz", 7, 3, 1, "scastro", "EMPLEADO"),
    ("1067890123", "Valentina", "Ortiz Cárdenas", 3, 1, 2, "vortiz", "EMPLEADO"),
    ("1078901234", "Felipe", "Ramírez Gil", 3, 1, 2, "framirez", "EMPLEADO"),
    ("1089012345", "Camila", "Torres Arango", 3, 1, 2, "ctorres", "EMPLEADO"),
    ("1090123456", "Sebastián", "Díaz Quintero", 3, 1, 2, "sdiaz", "EMPLEADO"),
    ("1001234567", "Mariana", "López Suárez", 1, 0, 0, "mlopez", "EMPLEADO"),
    ("1002345678", "Daniel", "Sánchez Ospina", 7, 3, 1, "dsanchez", "EMPLEADO"),
    ("1003456789", "Juliana", "Restrepo Mejía", 1, 0, 0, None, None),
]

INICIO_DATOS = date(2026, 9, 1)


def hora(h: float) -> time:
    minutos = int(h * 60)
    return time(minutos // 60, minutos % 60)


def main():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    db = SessionLocal()

    festivos = {date.fromisoformat(f): n for f, n in FESTIVOS}
    db.add_all(Festivo(fecha=f, nombre=n) for f, n in festivos.items())

    centros = [CentroCosto(codigo=c, nombre=n, descripcion=d) for c, n, d in CENTROS]
    cargos = [Cargo(nombre=n, area=a) for n, a in CARGOS]
    db.add_all(centros + cargos)
    db.flush()

    empleados = []
    for i, (doc, nom, ape, cargo, centro, jefe, user, rol) in enumerate(EMPLEADOS):
        e = Empleado(
            documento=doc, nombres=nom, apellidos=ape,
            email=f"{(user or nom.lower() + str(i))}@tempocheck.co",
            telefono=f"31{random.randint(10000000, 99999999)}",
            fecha_ingreso=date(2023, 1, 16) + timedelta(days=random.randint(0, 900)),
            cargo_id=cargos[cargo].id, centro_costo_id=centros[centro].id,
            jefe_id=empleados[jefe].id if jefe is not None else None,
            activo=i != 14,
        )
        if user:
            clave = "Admin123*" if rol == "RRHH" else "Tempo123*"
            e.usuario = Usuario(username=user, password_hash=hash_password(clave), rol=rol)
        db.add(e)
        db.flush()
        empleados.append(e)

    momento = ahora()
    hoy = momento.date()
    total = 0
    for e in empleados:
        if not e.activo:
            continue
        # algunos empleados son mas cumplidos que otros
        juicio = random.uniform(0.82, 1.0)
        d = INICIO_DATOS
        while d <= hoy:
            if d.weekday() < 5 and d not in festivos and random.random() < juicio + 0.05:
                entrada = random.choice([7, 7.5, 8]) + random.uniform(-0.25, 0.4)
                salida = entrada + (random.uniform(8.6, 9.9) if random.random() < juicio else random.uniform(6.5, 8.6))
                sin_salida = random.random() > juicio + 0.12

                if d == hoy:
                    if hora(entrada) > momento.time():
                        d += timedelta(days=1)
                        continue
                    sin_salida = hora(salida) > momento.time()

                db.add(Marcacion(
                    empleado_id=e.id, fecha=d, hora_entrada=hora(entrada),
                    hora_salida=None if sin_salida else hora(salida), origen="APP",
                    creado=datetime.combine(d, hora(entrada)),
                ))
                total += 1
            d += timedelta(days=1)

    # un par de correcciones hechas por RRHH
    db.flush()
    for m in db.query(Marcacion).filter(Marcacion.hora_salida.is_(None), Marcacion.fecha < hoy).limit(3):
        m.hora_salida = time(17, 0)
        m.origen = "MANUAL"
        m.observacion = "Olvido marcar la salida, confirmado con el jefe"

    db.commit()
    db.close()
    print(f"Listo: {len(empleados)} empleados, {total} marcaciones")


if __name__ == "__main__":
    main()
