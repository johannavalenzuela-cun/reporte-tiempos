from datetime import date, datetime, time, timedelta

from app.config import settings

DIAS = ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado", "Domingo"]


def calcular_horas(entrada: time | None, salida: time | None) -> float:
    if not entrada or not salida:
        return 0.0
    inicio = datetime.combine(date.min, entrada)
    fin = datetime.combine(date.min, salida)
    if fin <= inicio:
        return 0.0
    return round((fin - inicio).total_seconds() / 3600, 2)


def estado_dia(entrada: time | None, salida: time | None) -> str:
    if entrada and salida:
        return "COMPLETO"
    if entrada:
        return "INCOMPLETO"
    return "SIN_MARCAR"


def es_laboral(dia: date, festivos: set[date]) -> bool:
    return dia.weekday() < 5 and dia not in festivos


def dias_laborales(desde: date, hasta: date, festivos: set[date]) -> int:
    total = 0
    d = desde
    while d <= hasta:
        if es_laboral(d, festivos):
            total += 1
        d += timedelta(days=1)
    return total


def horas_esperadas(num_dias: int) -> float:
    # meta semanal de 42 horas (Ley 2101 de 2021) repartida en 5 dias
    return round(num_dias * settings.horas_semana / 5, 2)


def inicio_semana(d: date) -> date:
    return d - timedelta(days=d.weekday())


def ahora() -> datetime:
    from zoneinfo import ZoneInfo
    return datetime.now(ZoneInfo(settings.zona_horaria)).replace(tzinfo=None, microsecond=0)
