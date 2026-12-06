from datetime import date, time

from app.services.calculos import calcular_horas, dias_laborales, estado_dia, horas_esperadas


def test_calcular_horas_jornada_normal():
    assert calcular_horas(time(8, 0), time(17, 48)) == 9.8
    assert calcular_horas(time(8, 0), None) == 0
    assert calcular_horas(time(17, 0), time(8, 0)) == 0


def test_estado_del_dia():
    assert estado_dia(time(8), time(17)) == "COMPLETO"
    assert estado_dia(time(8), None) == "INCOMPLETO"
    assert estado_dia(None, None) == "SIN_MARCAR"


def test_dias_laborales_sin_fines_de_semana_ni_festivos():
    # 1 al 15 de nov 2026: 10 dias habiles, el 2 de nov es festivo
    festivos = {date(2026, 11, 2)}
    assert dias_laborales(date(2026, 11, 1), date(2026, 11, 15), festivos) == 9


def test_horas_esperadas_semana_completa():
    assert horas_esperadas(5) == 44
    assert horas_esperadas(1) == 8.8
