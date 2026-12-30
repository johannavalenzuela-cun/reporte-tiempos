# TempoCheck

Aplicación web para controlar las horas trabajadas de los empleados (marcaciones de entrada/salida, reportes de horas, empleados, cargos y centros de costo).

Está hecha con tres piezas que se ejecutan por separado:

| Pieza        | Tecnología        | Carpeta     | Dirección cuando está corriendo |
|--------------|-------------------|-------------|---------------------------------|
| Base de datos| PostgreSQL        | -           | puerto 5432                     |
| Backend (API)| Python + FastAPI  | `backend/`  | http://localhost:8000           |
| Frontend     | Angular 17        | `frontend/` | http://localhost:4200           |

El frontend (lo que se ve en el navegador) le pide los datos al backend, y el backend los guarda en PostgreSQL. **Las tres piezas tienen que estar encendidas al mismo tiempo** para que la aplicación funcione.

> Esta guía está escrita para **Windows**. Los comandos están para **Git Bash** (se instala junto con Git). Si prefiere PowerShell o CMD, al final hay una tabla con los comandos equivalentes.

## Versión publicada en la nube

| Qué | Dirección |
|-----|-----------|
| Aplicación | https://tempocheck-qa-2026.web.app |
| Documentación de la API (Swagger) | https://tempocheck-api-661565777401.us-east4.run.app/docs |
| Estado de la API | https://tempocheck-qa-2026.web.app/api/health |

- El frontend está en **Firebase Hosting** y el backend en **Cloud Run** (región `us-east4`), los dos en la capa gratuita de Google Cloud. La base de datos PostgreSQL está en **Neon** (plan gratuito).
- Firebase envía a Cloud Run todas las peticiones que empiezan por `/api` (ver `frontend/firebase.json`).
- Usuarios para entrar a la versión publicada:

| Rol | Usuario | Contraseña |
|-----|---------|------------|
| Talento humano (RRHH) | `admin` | `tempoCheck123456780` |
| Supervisor | `cmendoza` | `tempoCheck123456781` |
| Empleado | `aperez` | `tempoCheck123456782` |

La documentación del proyecto (requerimientos, diagramas de arquitectura y modelo de datos, colección de Postman, matriz de pruebas y evidencias en `Evidencias_QA.zip`) está en la carpeta [`docs/`](docs/).

## Entrega del proyecto

| Qué | Enlace |
|-----|--------|
| Documento final (PDF) | [docs/Final Proyecto ACA.pdf](docs/Final%20Proyecto%20ACA.pdf) |
| Video de sustentación | https://drive.google.com/file/d/1rcJROjE9TuHrF3dSWrWk5FQZz7ANf8Ic/view?usp=sharing |

---

## Paso 1. Instalar los programas (solo la primera vez)

Instale estos cuatro programas. Si ya tiene alguno, puede saltarlo.

### 1.1 Git
- Descargar: https://git-scm.com/download/win
- Instalar con las opciones por defecto (siguiente, siguiente...). Esto también instala **Git Bash**, la terminal que se usa en esta guía.

### 1.2 Python 3.12 (o 3.13)
- Descargar: https://www.python.org/downloads/ (buscar la versión **3.12.x**)
- **MUY IMPORTANTE:** en la primera pantalla del instalador marcar la casilla **"Add python.exe to PATH"** antes de darle *Install Now*.
- **No use Python 3.14.** Con esa versión fallan la instalación de `psycopg` y el arranque de SQLAlchemy. Si ya tiene la 3.14, instale también la 3.12 con `py install 3.12` y cree el entorno virtual con `py -3.12 -m venv .venv` (Paso 4).

### 1.3 Node.js 20 (LTS)
- Descargar: https://nodejs.org/ (elegir la versión **20 LTS**; Angular 17 funciona con Node 18 o 20).
- Instalar con las opciones por defecto. Esto instala también `npm`.

### 1.4 PostgreSQL
- Descargar: https://www.postgresql.org/download/windows/ (instalador de EDB, cualquier versión reciente, por ejemplo la 16, 17 o 18).
- Durante la instalación:
  - Le va a pedir una **contraseña para el usuario `postgres`**. **Anótela**, se necesita más adelante.
  - Dejar el puerto en **5432**.
  - Dejar marcado **pgAdmin 4** (programa gráfico para ver la base de datos).
  - Al final puede cerrar *Stack Builder* sin instalar nada.

### 1.5 Verificar que todo quedó instalado
Abra **Git Bash** (búsquelo en el menú Inicio) y escriba uno por uno:

```bash
git --version
python --version
node --version
npm --version
```

Cada comando debe mostrar un número de versión. Si alguno dice *"command not found"*, cierre Git Bash, vuelva a abrirlo e intente de nuevo; si sigue fallando, reinstale ese programa (en Python, revisar lo de *Add to PATH*).

> Si `python --version` abre la Microsoft Store en vez de mostrar la versión, vaya a *Configuración → Aplicaciones → Configuración avanzada de aplicaciones → Alias de ejecución de aplicaciones* y desactive los dos de "python".

---

## Paso 2. Descargar el proyecto (solo la primera vez)

En Git Bash, vaya a la carpeta donde quiere guardar el proyecto (por ejemplo el Escritorio) y clónelo:

```bash
cd ~/Desktop
git clone https://github.com/johannavalenzuela-cun/reporte-tiempos.git tempocheck
cd tempocheck
```

> No descargue el proyecto como `.zip`: así no se pueden hacer commits. Use siempre `git clone`.

El clon queda en la rama `develop`, que es donde trabaja el equipo (ver "Trabajo en equipo con Git" al final).

---

## Paso 3. Crear la base de datos (solo la primera vez)

Hay que crear una base de datos vacía llamada `tempocheck`. Elija **una** de las dos opciones:

**Opción A – con pgAdmin (gráfico, más fácil):**
1. Abrir **pgAdmin 4** e ingresar la contraseña de `postgres`.
2. En el panel izquierdo: *Servers → PostgreSQL → clic derecho en Databases → Create → Database...*
3. En *Database* escribir `tempocheck` y darle *Save*.

**Opción B – con la terminal:**

```bash
"/c/Program Files/PostgreSQL/18/bin/psql.exe" -U postgres -c "CREATE DATABASE tempocheck"
```

(Cambie `18` por el número de versión de PostgreSQL que instaló. Le pedirá la contraseña de `postgres`.)

---

## Paso 4. Preparar el backend (solo la primera vez)

Desde la carpeta `tempocheck`, en Git Bash:

```bash
cd backend

# 1. crear el entorno virtual de Python (una carpeta .venv con las librerías del proyecto)
python -m venv .venv

# 2. activarlo (al inicio de la línea debe aparecer "(.venv)")
source .venv/Scripts/activate

# 3. instalar las librerías del proyecto (tarda un par de minutos)
pip install -r requirements-dev.txt

# 4. crear el archivo de configuración a partir del ejemplo
cp .env.example .env
```

> El paso 4 (`cp .env.example .env`) solo se hace **una vez**. Si lo repite, se borra la configuración que ya tenía.

### Configurar el archivo `.env`

Abra el archivo `backend/.env` con cualquier editor (Bloc de notas o VS Code). Se ve así:

```
DATABASE_URL=postgresql+psycopg://usuario:clave@localhost:5432/tempocheck
SECRET_KEY=poner-una-clave-larga
CORS_ORIGINS=http://localhost:4200,http://localhost:4201
TOKEN_MINUTOS=480
ZONA_HORARIA=America/Bogota
HORAS_SEMANA=42
```

`HORAS_SEMANA` es la meta de horas por semana. Es 42 por la Ley 2101 de 2021 (jornada máxima en Colombia desde el 15 de julio de 2026).

Cambie solo estas dos líneas:

- **`DATABASE_URL`**: reemplace `usuario` por `postgres` y `clave` por la contraseña que puso al instalar PostgreSQL. Por ejemplo, si su contraseña es `miClave123`:
  ```
  DATABASE_URL=postgresql+psycopg://postgres:miClave123@localhost:5432/tempocheck
  ```
  (Si la contraseña tiene caracteres especiales como `@`, `#`, `/` o `:`, es más fácil cambiarla por una sin ellos.)
- **`SECRET_KEY`**: escriba cualquier texto largo y difícil de adivinar (se usa para firmar las sesiones), por ejemplo `tempocheck-2026-clave-secreta-de-prueba-x9k2`.

Guarde el archivo.

### Crear las tablas y cargar datos de prueba

Con el entorno virtual activo (debe verse `(.venv)`) y dentro de `backend`:

```bash
python -m scripts.seed
```

Esto crea todas las tablas y llena la base con empleados, marcaciones y usuarios de ejemplo.

> Este comando **borra todo** lo que haya en la base y la vuelve a llenar. Úselo solo la primera vez o cuando quiera reiniciar los datos.

---

## Paso 5. Preparar el frontend (solo la primera vez)

Abra **otra ventana** de Git Bash en la carpeta `tempocheck` y ejecute:

```bash
cd frontend
npm install
```

Tarda unos minutos y crea la carpeta `node_modules`. Es normal que aparezcan avisos (*warnings*) amarillos; solo hay problema si termina con `ERR!`.

---

## Paso 6. Encender la aplicación (cada vez que la quiera usar)

Necesita **dos terminales abiertas al tiempo** (y PostgreSQL encendido, que normalmente arranca solo con Windows).

**Terminal 1 – Backend:**

```bash
cd tempocheck/backend
source .venv/Scripts/activate
uvicorn app.main:app --reload
```

Debe aparecer algo como `Uvicorn running on http://127.0.0.1:8000`. **No cierre esta ventana.**

Puede comprobar que funciona abriendo http://localhost:8000/docs en el navegador (es la documentación interactiva de la API, Swagger).

**Terminal 2 – Frontend:**

```bash
cd tempocheck/frontend
npm start
```

Cuando diga `Compiled successfully` / `Local: http://localhost:4200/`, abra en el navegador:

### http://localhost:4200

Si el puerto 4200 está ocupado, Angular pregunta si quiere usar otro: responda `Y` (quedará en http://localhost:4201, que también está permitido).

**Para apagar:** en cada terminal presione `Ctrl + C`.

---

## Paso 7. Entrar a la aplicación

Use cualquiera de estos usuarios de prueba (los crea el paso de `seed`):

| Usuario  | Clave     | Rol        | Qué puede ver                                  |
|----------|-----------|------------|------------------------------------------------|
| admin    | Admin123* | RRHH       | Todo: dashboard, empleados (crear/editar), marcaciones, catálogos y reportes de todos |
| cmendoza | Tempo123* | Supervisor | Dashboard, empleados y reporte de horas de su equipo |
| pruiz    | Tempo123* | Supervisor | Dashboard, empleados y reporte de horas de su equipo |
| aperez   | Tempo123* | Empleado   | Solo "Mi jornada" (sus propias marcaciones)    |

---

## Correr las pruebas automáticas (opcional)

Con el entorno virtual activo, dentro de `backend`:

```bash
pytest
```

Las pruebas usan una base de datos temporal en memoria, así que **no tocan** los datos de PostgreSQL. Son 19: 4 de cálculos de horas, 12 de la API y 3 de festivos.

Estas mismas pruebas corren solas en GitHub (pestaña **Actions**) cada vez que se abre un pull request hacia `develop` o `main`.

### Pruebas de la API con Postman

La colección está en `docs/Postman/TempoCheck_QA_56_Peticiones_Entrega.postman_collection.json` (56 peticiones).

1. En Postman: **Import** y elegir el archivo de la colección.
2. En la colección, pestaña **Variables**, poner en `base` la dirección de la API: `http://localhost:8000` o `https://tempocheck-api-661565777401.us-east4.run.app`, y escribir las contraseñas en `clave_admin`, `clave_supervisor` y `clave_empleado`.
3. Clic derecho en la colección → **Run collection** → **Run**, sin entorno y con una sola iteración. Cada petición tiene sus aserciones en la pestaña **Tests**, y los datos de prueba que se crean se borran al final.

### Pruebas de interfaz con Playwright

Están en la carpeta `pruebas-interfaz/`. Abren un navegador, entran a la aplicación, revisan formularios con datos inválidos, permisos, páginas de error y las vistas en 360, 768 y 1280 px, y guardan una captura por caso en `pruebas-interfaz/capturas/`.

```bash
cd pruebas-interfaz
npm install
npx playwright install chromium

# contra la aplicación local (el frontend debe estar encendido)
npx playwright test

# contra la versión publicada
BASE_URL=https://tempocheck-qa-2026.web.app npx playwright test

# ver el resultado en el navegador
npx playwright show-report
```

Si la versión publicada usa otras claves, se pasan antes del comando: `CLAVE_RRHH=... CLAVE_SUPERVISOR=... CLAVE_EMPLEADO=... npx playwright test`.

---

## Resumen rápido

| ¿Cuándo?              | Qué hacer                                                                 |
|-----------------------|---------------------------------------------------------------------------|
| Solo la primera vez   | Pasos 1 a 5 (instalar, clonar, crear base, preparar backend y frontend)   |
| Cada vez que la use   | Paso 6: terminal 1 → backend, terminal 2 → frontend, abrir localhost:4200 |
| Reiniciar los datos   | En `backend` con `(.venv)` activo: `python -m scripts.seed`               |

---

## Copias de seguridad de la base de datos

Se hacen con `pg_dump`, que viene con PostgreSQL. La copia queda en un archivo `.sql` con las tablas y los datos.

```bash
# copia de la base local
pg_dump -U postgres -h localhost -d tempocheck -F p -f respaldo_tempocheck_$(date +%Y%m%d).sql

# restaurar la copia en una base vacía
psql -U postgres -h localhost -d tempocheck -f respaldo_tempocheck_AAAAMMDD.sql
```

Para la base de Neon se usa la cadena de conexión del panel de Neon (sin el `+psycopg`): `pg_dump "postgresql://usuario:clave@servidor/neondb?sslmode=require" -f respaldo_neon.sql`. El archivo de respaldo **no se sube al repositorio**, porque tiene datos de personas.

Neon también guarda un historial corto de cambios que permite volver la base a un momento anterior (opción **Restore** en el panel). En el plan gratuito ese historial dura poco, por eso la copia con `pg_dump` sigue siendo necesaria.

---

## Problemas comunes

| Problema | Solución |
|----------|----------|
| `No matching distribution found for psycopg-binary` o `TypeError: descriptor '__getitem__' requires a 'typing.Union'` | Está usando Python 3.14. Borre la carpeta `.venv` y créela con Python 3.12: `py -3.12 -m venv .venv` (Paso 1.2). |
| `python: command not found` | Python no quedó en el PATH. Reinstalarlo marcando *Add python.exe to PATH*, y cerrar/abrir la terminal. |
| `No module named ...` al correr `uvicorn` o `seed` | No se activó el entorno virtual. Ejecutar `source .venv/Scripts/activate` dentro de `backend` (debe verse `(.venv)`). |
| `password authentication failed for user "postgres"` | La contraseña en `DATABASE_URL` del `.env` está mal. |
| `database "tempocheck" does not exist` | Falta el Paso 3 (crear la base). |
| `connection refused` / `could not connect to server` | PostgreSQL no está encendido. Abrir *Servicios* de Windows (`services.msc`) e iniciar el servicio `postgresql-x64-NN`. |
| La página abre pero el login dice error de conexión | El backend (Terminal 1) no está corriendo, o se cerró esa ventana. |
| Error de **CORS** en la consola del navegador | El frontend está en un puerto que no aparece en `CORS_ORIGINS` del `.env`. Agregarlo separado por coma y reiniciar el backend. |
| `ng: command not found` o falla `npm start` | Falta correr `npm install` dentro de `frontend`. |
| `psql: command not found` | Usar la ruta completa como en el Paso 3, opción B, o crear la base con pgAdmin. |

---

## Nota para quien use PowerShell o CMD en vez de Git Bash

| Git Bash                          | CMD                              | PowerShell                        |
|-----------------------------------|----------------------------------|-----------------------------------|
| `source .venv/Scripts/activate`   | `.venv\Scripts\activate`         | `.venv\Scripts\Activate.ps1`      |
| `cp .env.example .env`            | `copy .env.example .env`         | `Copy-Item .env.example .env`     |
| `"/c/Program Files/PostgreSQL/18/bin/psql.exe" ...` | `"C:\Program Files\PostgreSQL\18\bin\psql.exe" ...` | `& "C:\Program Files\PostgreSQL\18\bin\psql.exe" ...` |

En PowerShell, si al activar el entorno o al usar `npm` sale un error de *"la ejecución de scripts está deshabilitada"*, ejecute una sola vez:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

y responda `S` (o `Y`).

El resto de comandos (`python`, `pip`, `uvicorn`, `pytest`, `npm`) son iguales en las tres terminales.

---

## Trabajo en equipo con Git

- La rama principal de trabajo es **`develop`**. `main` solo recibe la versión final.
- Cada tarea se hace en una rama nueva que sale de `develop`:

```bash
git checkout develop
git pull
git checkout -b back/nombre-de-la-tarea
```

- Al terminar, suba la rama y abra un **pull request hacia `develop`** en GitHub. Otro integrante lo revisa y lo aprueba.
- Antes del primer commit, configure su nombre y el **mismo correo de su cuenta de GitHub**; si no coincide, los commits no aparecen a su nombre:

```bash
git config user.name "Nombre Apellido"
git config user.email "correo-de-su-cuenta-github"
```
