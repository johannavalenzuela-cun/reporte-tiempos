# TempoCheck

Control de horas trabajadas. Angular 17 + FastAPI + PostgreSQL.

Los comandos son para **Git Bash** (Windows). Si usan CMD o PowerShell ver la nota al final.

## Requisitos

- Python 3.12
- Node 18 o superior
- PostgreSQL corriendo en el puerto 5432

## Backend

Desde la carpeta `backend`:

```bash
cd backend

# 1. crear el entorno virtual (solo la primera vez)
python -m venv .venv

# 2. activarlo (cada vez que se abra una terminal nueva)
source .venv/Scripts/activate

# 3. instalar dependencias (solo la primera vez)
pip install -r requirements-dev.txt
```

Crear el archivo `.env` (solo la primera vez, si ya existe NO hacerlo porque se sobreescribe):

```bash
cp .env.example .env
```

Abrir `.env` y poner el usuario y clave de postgres en `DATABASE_URL`.

Crear la base de datos `tempocheck` (con pgAdmin o con psql):

```bash
psql -U postgres -c "CREATE DATABASE tempocheck"
```

Crear las tablas y cargar datos de prueba (ojo: borra lo que haya en la base):

```bash
python -m scripts.seed
```

Levantar la API:

```bash
uvicorn app.main:app --reload
```

- API: http://localhost:8000
- Swagger: http://localhost:8000/docs

Correr las pruebas:

```bash
pytest
```

## Frontend

En otra terminal, desde la carpeta `frontend`:

```bash
cd frontend

# solo la primera vez
npm install

# levantar
npm start
```

Abrir http://localhost:4200

Si el puerto 4200 está ocupado Angular pregunta si usar otro, decir que sí (queda en 4201). Los puertos permitidos están en `CORS_ORIGINS` del `.env` del backend.

## Usuarios de prueba

| Usuario  | Clave     | Rol        |
|----------|-----------|------------|
| admin    | Admin123* | RRHH       |
| cmendoza | Tempo123* | Supervisor |
| pruiz    | Tempo123* | Supervisor |
| aperez   | Tempo123* | Empleado   |

## Nota para CMD / PowerShell

| Git Bash                          | CMD                              | PowerShell                        |
|-----------------------------------|----------------------------------|-----------------------------------|
| `source .venv/Scripts/activate`   | `.venv\Scripts\activate`         | `.venv\Scripts\Activate.ps1`      |
| `cp .env.example .env`            | `copy .env.example .env`         | `Copy-Item .env.example .env`     |

Si `psql` no se reconoce, usar la ruta completa, por ejemplo:
`"/c/Program Files/PostgreSQL/18/bin/psql.exe" -U postgres -c "CREATE DATABASE tempocheck"`
