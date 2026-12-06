import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

log = logging.getLogger("tempocheck")


def registrar_manejadores(app: FastAPI):

    @app.exception_handler(RequestValidationError)
    async def validacion(request: Request, exc: RequestValidationError):
        errores = []
        for e in exc.errors():
            campo = ".".join(str(x) for x in e["loc"] if x != "body")
            msg = e["msg"].replace("Value error, ", "")
            errores.append({"campo": campo, "mensaje": msg})
        return JSONResponse(status_code=400, content={"detail": "Datos invalidos", "errores": errores})

    @app.exception_handler(IntegrityError)
    async def integridad(request: Request, exc: IntegrityError):
        log.warning("IntegrityError: %s", exc.orig)
        return JSONResponse(status_code=409, content={"detail": "El registro entra en conflicto con datos existentes"})

    @app.exception_handler(Exception)
    async def general(request: Request, exc: Exception):
        log.exception("Error no controlado")
        return JSONResponse(status_code=500, content={"detail": "Error interno del servidor"})
