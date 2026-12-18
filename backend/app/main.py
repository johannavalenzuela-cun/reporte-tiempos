import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.errores import registrar_manejadores
from app.routers import auth, cargos, centros, empleados, festivos, marcaciones, reportes

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="TempoCheck API",
    description="API para el control de horas trabajadas de los empleados.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

registrar_manejadores(app)

for r in (auth.router, cargos.router, centros.router, empleados.router,
          marcaciones.router, reportes.router, festivos.router):
    app.include_router(r)


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "ok"}
