# Analisiscenso · Tablero del Censo 2022

Tablero web interactivo con los resultados definitivos del **Censo Nacional de Población, Hogares y Viviendas 2022** (INDEC).

Este repositorio se creó para presentar el **TP 02 — Tableros con los datos del Censo 2022**, del curso *Inteligencia Artificial Generativa para Todos* (Nodo Tecnológico de Catamarca).

## Qué incluye

Un sitio estático de una sola página con 11 secciones y 20 visualizaciones:

- Indicadores (KPI), medidores semicirculares y barras de progreso.
- Barras horizontales, barras apiladas (porcentaje y valores absolutos), burbujas, dispersión, líneas, área, radar y pirámide de población.
- Mapa de calor de servicios por provincia.
- Gráfico de torta, dona y área polar.
- Embudo educativo, tablas ordenables por columna y filtros interactivos.

Todos los datos salen de la planilla `datos/datos_censo_2022.xlsx`, que se lee y se transforma en `js/datos.js` con un script reproducible.

## Estructura

```
.
├── index.html                     Página del tablero
├── css/
│   └── estilos.css                Tema visual y diseño responsive
├── js/
│   ├── datos.js                   Datos generados desde el Excel
│   └── app.js                     Gráficos e interacciones
├── vendor/
│   └── chart.umd.min.js           Chart.js 4.4.7 (incluido, sin CDN)
├── datos/
│   └── datos_censo_2022.xlsx      Planilla original del INDEC
├── herramientas/
│   └── generar_datos.py           Genera js/datos.js desde el Excel
├── .gitignore
└── README.md
```

## Ver el sitio localmente

Con abrir `index.html` en el navegador alcanza (no hay dependencias externas ni compilación). Si preferís servirlo por HTTP:

```bash
python -m http.server 8000
```

y entrar en <http://localhost:8000>.

## Datos y reproducibilidad

- **Fuente:** INDEC, Censo Nacional de Población, Hogares y Viviendas 2022. Resultados definitivos. <https://censo.gob.ar/index.php/datos_definitivos/>
- Para regenerar `js/datos.js` después de cambiar la planilla:

```bash
pip install openpyxl
python herramientas/generar_datos.py
```

El script lee `datos/datos_censo_2022.xlsx`, no modifica el original y reescribe `js/datos.js`.

## Publicación

El sitio está en línea en Vercel: **<https://analisiscenso-tau.vercel.app/>**.

Es estático, así que se publicó importando este repositorio sin configuración adicional (Vercel detecta `index.html` en la raíz). Cada `push` a `main` vuelve a desplegar automáticamente.

## Tecnologías

- HTML5, CSS3 y JavaScript sin frameworks ni build.
- [Chart.js 4.4.7](https://www.chartjs.org/) (MIT), incluido en `vendor/`.
- Python 3 + openpyxl para la extracción de datos.

## Historial de modificaciones

| Fecha | Cambio | Detalle |
|---|---|---|
| 2026-12-11 | Publicación en Vercel | Sitio en línea en <https://analisiscenso-tau.vercel.app/> con deploy automático desde `main`. |
| 2026-12-11 | Publicación inicial del tablero | Se agregan `index.html`, `css/`, `js/`, `vendor/`, `datos/` y `herramientas/` con el tablero completo del Censo 2022. |
| 2026-12-11 | README del repositorio | Descripción inicial del proyecto creada desde GitHub (commit `eeefced`). |

> La bitácora de trabajo (`HISTORIAL.md`) se mantiene local y no se publica en este repositorio.
