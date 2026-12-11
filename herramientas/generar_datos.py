# -*- coding: utf-8 -*-
"""
Genera js/datos.js a partir de datos/datos_censo_2022.xlsx.

Uso:
    C:\\IAGenerativa\\_env\\Scripts\\python.exe herramientas\\generar_datos.py

El Excel original es el que entrega la cátedra (TP 02). No se modifica:
solo se lee y se vuelca a un objeto JavaScript con nombres claros para
poder armar los gráficos del tablero.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import openpyxl

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "datos" / "datos_censo_2022.xlsx"
SALIDA = RAIZ / "js" / "datos.js"

# Hoja -> (texto de la primera celda del encabezado, cantidad de columnas)
HOJAS = {
    "totales": ("1 Totales", "Indicador", 3),
    "provincias": ("2 Provincias", "Provincia", 8),
    "cocina": ("3 Cocina", "Provincia", 8),
    "servicios": ("4 Servicios", "Provincia", 6),
    "radar": ("5 Catamarca vs pais", "Indicador (% de hogares, salvo salud)", 3),
    "dispersion": ("6 Densidad e internet", "Provincia", 3),
    "censos": ("7 Censos 1869-2022", "Año del censo", 2),
    "mayores65": ("8 Mayores de 65", "Año del censo", 3),
    "salud": ("9 Salud y sexo", "Categoría", 3),
    "educacion": ("10 Educacion", "Etapa", 2),
    "nivel": ("11 Nivel educativo", "Nivel", 4),
    "edades": ("12 Edades", "Edad", 3),
    "deptos": ("13 Deptos Catamarca", "Departamento", 5),
}

FUENTE = (
    "INDEC, Censo Nacional de Población, Hogares y Viviendas 2022. "
    "Resultados definitivos."
)
FUENTE_URL = "https://censo.gob.ar/index.php/datos_definitivos/"


def es_numero(valor) -> bool:
    return isinstance(valor, (int, float)) and not isinstance(valor, bool)


def leer_tabla(ws, etiqueta: str, columnas: int) -> list[list]:
    """Devuelve las filas de datos que están debajo del encabezado."""
    fila_encabezado = None
    for i, fila in enumerate(ws.iter_rows(values_only=True), start=1):
        if fila and str(fila[0]).strip() == etiqueta:
            fila_encabezado = i
            break
    if fila_encabezado is None:
        raise ValueError(f"No se encontró el encabezado «{etiqueta}» en {ws.title}")

    filas = []
    for fila in ws.iter_rows(min_row=fila_encabezado + 1, max_col=columnas,
                             values_only=True):
        if not fila or fila[0] in (None, ""):
            break
        filas.append(list(fila))
    return filas


def num(valor, decimales: int | None = None):
    if valor is None or valor == "":
        return None
    if not es_numero(valor):
        raise ValueError(f"Se esperaba un número y llegó {valor!r}")
    if decimales is not None:
        return round(float(valor), decimales)
    return float(valor) if isinstance(valor, float) else int(valor)


def main() -> int:
    if not ENTRADA.exists():
        print(f"No existe {ENTRADA}", file=sys.stderr)
        return 1

    wb = openpyxl.load_workbook(ENTRADA, data_only=True)
    datos: dict[str, object] = {"fuente": FUENTE, "fuenteUrl": FUENTE_URL}

    # 1 Totales -> lista de indicadores
    datos["totales"] = [
        {"indicador": f[0], "argentina": num(f[1]), "catamarca": num(f[2])}
        for f in leer_tabla(wb[HOJAS["totales"][0]], *HOJAS["totales"][1:])
    ]

    datos["provincias"] = [
        {
            "provincia": f[0],
            "p2010": num(f[1]),
            "p2022": num(f[2]),
            "crecimiento": num(f[3], 1),
            "mujeres": num(f[4]),
            "varones": num(f[5]),
            "superficie": num(f[6], 1),
            "densidad": num(f[7], 1),
        }
        for f in leer_tabla(wb[HOJAS["provincias"][0]], *HOJAS["provincias"][1:])
    ]

    datos["cocina"] = [
        {
            "provincia": f[0],
            "electricidad": num(f[1]),
            "gasRed": num(f[2]),
            "gasTubo": num(f[3]),
            "garrafa": num(f[4]),
            "lena": num(f[5]),
            "otro": num(f[6]),
            "total": num(f[7]),
        }
        for f in leer_tabla(wb[HOJAS["cocina"][0]], *HOJAS["cocina"][1:])
    ]

    datos["servicios"] = [
        {
            "provincia": f[0],
            "agua": num(f[1], 1),
            "cloaca": num(f[2], 1),
            "gas": num(f[3], 1),
            "internet": num(f[4], 1),
            "computadora": num(f[5], 1),
        }
        for f in leer_tabla(wb[HOJAS["servicios"][0]], *HOJAS["servicios"][1:])
    ]

    datos["radar"] = [
        {"indicador": f[0], "argentina": num(f[1], 1), "catamarca": num(f[2], 1)}
        for f in leer_tabla(wb[HOJAS["radar"][0]], *HOJAS["radar"][1:])
    ]

    datos["dispersion"] = [
        {"provincia": f[0], "densidad": num(f[1], 1), "internet": num(f[2], 1)}
        for f in leer_tabla(wb[HOJAS["dispersion"][0]], *HOJAS["dispersion"][1:])
    ]

    datos["censos"] = [
        {"anio": int(f[0]), "poblacion": num(f[1])}
        for f in leer_tabla(wb[HOJAS["censos"][0]], *HOJAS["censos"][1:])
    ]

    datos["mayores65"] = [
        {"anio": int(f[0]), "argentina": num(f[1], 1), "catamarca": num(f[2], 1)}
        for f in leer_tabla(wb[HOJAS["mayores65"][0]], *HOJAS["mayores65"][1:])
    ]

    datos["salud"] = [
        {"categoria": f[0], "argentina": num(f[1]), "catamarca": num(f[2])}
        for f in leer_tabla(wb[HOJAS["salud"][0]], *HOJAS["salud"][1:])
    ]

    datos["educacion"] = [
        {"etapa": f[0], "personas": num(f[1])}
        for f in leer_tabla(wb[HOJAS["educacion"][0]], *HOJAS["educacion"][1:])
    ]

    datos["nivel"] = [
        {
            "nivel": f[0],
            "total": num(f[1]),
            "incompleto": num(f[2]),
            "completo": num(f[3]),
        }
        for f in leer_tabla(wb[HOJAS["nivel"][0]], *HOJAS["nivel"][1:])
    ]

    datos["edades"] = [
        {"edad": f[0], "mujeres": num(f[1]), "varones": num(f[2])}
        for f in leer_tabla(wb[HOJAS["edades"][0]], *HOJAS["edades"][1:])
    ]

    datos["deptos"] = [
        {
            "departamento": f[0],
            "p2010": num(f[1]),
            "p2022": num(f[2]),
            "varAbs": num(f[3]),
            "varPct": num(f[4], 1),
        }
        for f in leer_tabla(wb[HOJAS["deptos"][0]], *HOJAS["deptos"][1:])
    ]

    contenido = (
        "/* Archivo generado por herramientas/generar_datos.py — no editar a mano. */\n"
        "window.CENSO = "
        + json.dumps(datos, ensure_ascii=False, indent=2)
        + ";\n"
    )
    SALIDA.write_text(contenido, encoding="utf-8")

    resumen = ", ".join(f"{k}: {len(v)}" for k, v in datos.items()
                        if isinstance(v, list))
    print(f"OK -> {SALIDA}")
    print(f"Filas: {resumen}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
