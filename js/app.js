/* =====================================================================
   Censo 2022 · Tablero de datos
   Lógica de gráficos, contadores e interacciones.
   Requiere: Chart.js (vendor) + js/datos.js
   ===================================================================== */
(function () {
  "use strict";

  const D = window.CENSO;
  if (!D || !window.Chart) { return; }

  const CAT = "Catamarca";
  const nf = new Intl.NumberFormat("es-AR");
  const nf1 = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const C = {
    ambar: "#ffb13d",
    coral: "#ff6b6b",
    teal: "#35e0c4",
    violeta: "#9b8cff",
    azul: "#4cc9f0",
    lima: "#b6f26b",
    rosa: "#ff8fb1",
    gris: "#7b8794",
    texto: "#eaf0fb",
    suave: "#a9b6d0"
  };
  const SANS = '"Segoe UI", system-ui, -apple-system, Arial, sans-serif';
  const SERIF = '"Iowan Old Style", "Palatino Linotype", Georgia, serif';

  const conAlfa = (hex, alfa) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`;
  };
  const fmt = (n) => nf.format(n);
  const fmt1 = (n) => nf1.format(n);
  const compacto = (v) => {
    if (Math.abs(v) >= 1e9) return fmt1(v / 1e9) + " MM";
    if (Math.abs(v) >= 1e6) return fmt1(v / 1e6) + " M";
    if (Math.abs(v) >= 1e3) return fmt1(v / 1e3) + " mil";
    return fmt(v);
  };

  /* ------------------------------------------------------------ Chart.js */

  Chart.defaults.font.family = SANS;
  Chart.defaults.font.size = 11;
  Chart.defaults.color = C.suave;
  Chart.defaults.borderColor = "rgba(255,255,255,0.07)";
  Chart.defaults.plugins.legend.labels.color = C.suave;
  Chart.defaults.plugins.legend.labels.boxWidth = 9;
  Chart.defaults.plugins.legend.labels.boxHeight = 9;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.padding = 14;
  Chart.defaults.plugins.tooltip.backgroundColor = "#0d1526";
  Chart.defaults.plugins.tooltip.borderColor = "rgba(255,255,255,0.16)";
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.titleColor = C.texto;
  Chart.defaults.plugins.tooltip.bodyColor = C.suave;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.displayColors = true;
  Chart.defaults.plugins.tooltip.boxPadding = 4;

  /* Texto en el centro de los medidores (semicírculos). */
  Chart.register({
    id: "centroTexto",
    afterDatasetsDraw(chart, _args, opciones) {
      if (!opciones || opciones.texto === undefined) return;
      const { ctx, chartArea } = chart;
      const cx = (chartArea.left + chartArea.right) / 2;
      const cy = (chartArea.top + chartArea.bottom) / 2 + (opciones.desplazamiento || 0);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = opciones.color || C.texto;
      ctx.font = `600 ${opciones.tamano || 28}px ${SERIF}`;
      ctx.fillText(opciones.texto, cx, cy);
      if (opciones.sufijo) {
        const ancho = ctx.measureText(opciones.texto).width;
        ctx.textAlign = "left";
        ctx.font = `500 13px ${SANS}`;
        ctx.fillStyle = C.suave;
        ctx.fillText(opciones.sufijo, cx + ancho / 2 + 3, cy + 2);
      }
      if (opciones.pie) {
        ctx.textAlign = "center";
        ctx.font = `500 10px ${SANS}`;
        ctx.fillStyle = C.suave;
        ctx.fillText(opciones.pie, cx, cy + 22);
      }
      ctx.restore();
    }
  });

  const ejeBase = {
    grid: { color: "rgba(255,255,255,0.055)", drawTicks: false },
    border: { display: false },
    ticks: { color: C.suave, padding: 8 }
  };

  /* ---------------------------------------------------------- contadores */

  function formatearContador(valor, decimales) {
    return new Intl.NumberFormat("es-AR", {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales
    }).format(valor);
  }

  function animarContador(el) {
    const fin = parseFloat(el.dataset.contador);
    const decimales = parseInt(el.dataset.decimales || "0", 10);
    if (!isFinite(fin)) return;
    if (reducir) { el.textContent = formatearContador(fin, decimales); return; }
    const inicio = performance.now();
    const duracion = 1500;
    function paso(ahora) {
      const t = Math.min(1, (ahora - inicio) / duracion);
      const suave = 1 - Math.pow(1 - t, 3);
      el.textContent = formatearContador(fin * suave, decimales);
      if (t < 1) requestAnimationFrame(paso);
      else el.textContent = formatearContador(fin, decimales);
    }
    requestAnimationFrame(paso);
  }

  const observadorContadores = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) { animarContador(e.target); observadorContadores.unobserve(e.target); }
    });
  }, { threshold: 0.35 });
  document.querySelectorAll("[data-contador]").forEach((el) => observadorContadores.observe(el));

  /* ---------------------------------------------------------- medidores */

  function crearMedidor(idCanvas, valor, color) {
    const canvas = document.getElementById(idCanvas);
    if (!canvas) return;
    new Chart(canvas, {
      type: "doughnut",
      data: {
        datasets: [{
          data: [valor, Math.max(0, 100 - valor)],
          backgroundColor: [color, "rgba(255,255,255,0.07)"],
          borderWidth: 0,
          circumference: 180,
          rotation: -180,
          cutout: "78%"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 1200 },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
          centroTexto: { texto: fmt1(valor), sufijo: "%", tamano: 27, desplazamiento: 16, color: C.texto }
        },
        layout: { padding: { top: 4, bottom: 0 } }
      }
    });
  }

  /* -------------------------------------------------------------- KPIs */

  const totalPais = D.provincias.reduce((a, p) => a + p.p2022, 0);

  function unidadDe(indicador) {
    if (/habitantes por km²/i.test(indicador)) return " hab/km²";
    if (/km²/i.test(indicador)) return " km²";
    if (/\(%\)/i.test(indicador)) return "%";
    if (/años/i.test(indicador)) return " años";
    return "";
  }

  function construirKpis() {
    const cont = document.getElementById("kpis");
    if (!cont) return;
    cont.innerHTML = D.totales.map((t) => {
      const unidad = unidadDe(t.indicador);
      const decimalesPais = Number.isInteger(t.argentina) ? 0 : 1;
      const decimalesCat = Number.isInteger(t.catamarca) ? 0 : 1;
      return `
        <article class="kpi">
          <p class="kpi__rot">${t.indicador.replace(/\s*\(%\)/, "")}</p>
          <p class="kpi__val">
            <span data-contador="${t.argentina}" data-decimales="${decimalesPais}">${formatearContador(t.argentina, decimalesPais)}</span><span class="kpi__unidad">${unidad}</span>
          </p>
          <p class="kpi__comp">Catamarca <b><span data-contador="${t.catamarca}" data-decimales="${decimalesCat}">${formatearContador(t.catamarca, decimalesCat)}</span>${unidad}</b></p>
        </article>`;
    }).join("");
    cont.querySelectorAll("[data-contador]").forEach((el) => observadorContadores.observe(el));
  }

  /* ------------------------------------------------- Catamarca vs país */

  const serviciosCat = (() => {
    const s = D.servicios.find((x) => x.provincia === CAT);
    const pais = Object.fromEntries(D.radar.map((r) => [r.indicador, r.argentina]));
    return [
      { nombre: "Agua de red", cat: s.agua, pais: pais["Agua de red"] },
      { nombre: "Cloaca", cat: s.cloaca, pais: pais["Cloaca"] },
      { nombre: "Gas de red para cocinar", cat: s.gas, pais: pais["Gas de red para cocinar"] },
      { nombre: "Internet en la vivienda", cat: s.internet, pais: pais["Internet en la vivienda"] },
      { nombre: "Computadora o tablet", cat: s.computadora, pais: pais["Computadora o tablet"] }
    ];
  })();

  function construirBarrasCatamarca() {
    const ul = document.getElementById("barras-catamarca");
    if (!ul) return;
    ul.innerHTML = serviciosCat.map((s) => `
      <li class="barra-servicio">
        <div class="barra-servicio__cab">
          <span>${s.nombre}</span>
          <span><b>${fmt1(s.cat)} %</b></span>
        </div>
        <div class="barra-servicio__pista">
          <span class="barra-servicio__relleno" data-ancho="${s.cat}"></span>
          <i class="barra-servicio__marca" style="left:${s.pais}%" title="Promedio nacional: ${fmt1(s.pais)} %"></i>
        </div>
      </li>`).join("");

    const nota = document.getElementById("nota-internet");
    if (nota) {
      const dif = (serviciosCat[3].pais - serviciosCat[3].cat).toFixed(1).replace(".", ",");
      nota.textContent = `Catamarca está ${dif} puntos porcentuales por debajo del promedio del país. La brecha se repite, en menor medida, en cloacas y gas de red; el agua de red es la excepción favorable.`;
    }

    const animarBarras = () => {
      ul.querySelectorAll(".barra-servicio__relleno").forEach((el) => {
        el.style.width = el.dataset.ancho + "%";
      });
    };
    if (reducir) animarBarras();
    else {
      const obs = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { animarBarras(); obs.disconnect(); }
      }, { threshold: 0.2 });
      obs.observe(ul);
    }
  }

  /* -------------------------------------------------------------- tablas */

  function crearTabla(tabla, filas, columnas, opciones) {
    opciones = opciones || {};
    const tbody = tabla.querySelector("tbody");
    const ths = Array.prototype.slice.call(tabla.querySelectorAll("thead th"));
    let estado = { col: -1, dir: 1 };

    function render(lista) {
      tbody.innerHTML = lista.map((f) => {
        const resaltar = opciones.resaltar && opciones.resaltar(f);
        const celdas = columnas.map((c) => {
          let clase = c.clase || "";
          if (c.claseFn) clase += " " + c.claseFn(f);
          const valor = c.formato ? c.formato(f) : f[c.clave];
          return `<td${clase.trim() ? ` class="${clase.trim()}"` : ""}>${valor}</td>`;
        }).join("");
        return `<tr${resaltar ? ' class="fila--cat"' : ""}>${celdas}</tr>`;
      }).join("");
    }

    ths.forEach((th, i) => {
      th.addEventListener("click", () => {
        const col = columnas[i];
        if (!col) return;
        if (estado.col === i) estado.dir *= -1;
        else { estado.col = i; estado.dir = col.tipo === "texto" ? 1 : -1; }
        const lista = filas.slice().sort((a, b) => {
          const va = a[col.clave];
          const vb = b[col.clave];
          if (col.tipo === "texto") return estado.dir * String(va).localeCompare(String(vb), "es");
          return estado.dir * (va - vb);
        });
        ths.forEach((t) => t.removeAttribute("aria-sort"));
        th.setAttribute("aria-sort", estado.dir === 1 ? "ascending" : "descending");
        render(lista);
      });
    });

    render(filas);
  }

  function construirTablas() {
    const provincias = D.provincias.slice().sort((a, b) => b.p2022 - a.p2022);
    const tablaProv = document.getElementById("tabla-provincias");
    if (tablaProv) {
      crearTabla(tablaProv, provincias, [
        { clave: "provincia", tipo: "texto" },
        { clave: "p2010", tipo: "numero", formato: (f) => fmt(f.p2010) },
        { clave: "p2022", tipo: "numero", formato: (f) => fmt(f.p2022) },
        { clave: "crecimiento", tipo: "numero", formato: (f) => fmt1(f.crecimiento) + " %", claseFn: (f) => f.crecimiento >= 20 ? "celda--crec" : "" },
        { clave: "mujeres", tipo: "numero", formato: (f) => fmt(f.mujeres) },
        { clave: "varones", tipo: "numero", formato: (f) => fmt(f.varones) },
        { clave: "superficie", tipo: "numero", formato: (f) => fmt1(f.superficie) },
        { clave: "densidad", tipo: "numero", formato: (f) => fmt1(f.densidad) }
      ], { resaltar: (f) => f.provincia === CAT });

      const leyenda = document.getElementById("leyenda-provincias");
      if (leyenda) leyenda.textContent = "24 provincias · Catamarca resaltada";
    }

    const deptos = D.deptos.slice().sort((a, b) => b.p2022 - a.p2022);
    const tablaDep = document.getElementById("tabla-deptos");
    if (tablaDep) {
      crearTabla(tablaDep, deptos, [
        { clave: "departamento", tipo: "texto" },
        { clave: "p2010", tipo: "numero", formato: (f) => fmt(f.p2010) },
        { clave: "p2022", tipo: "numero", formato: (f) => fmt(f.p2022) },
        { clave: "varAbs", tipo: "numero", formato: (f) => (f.varAbs > 0 ? "+" : "") + fmt(f.varAbs) },
        { clave: "varPct", tipo: "numero", formato: (f) => fmt1(f.varPct) + " %" }
      ], { resaltar: (f) => f.departamento === "Capital" });
    }

    const tablaNivel = document.getElementById("tabla-nivel");
    if (tablaNivel) {
      const tbody = tablaNivel.querySelector("tbody");
      tbody.innerHTML = D.nivel.map((n) => `
        <tr>
          <td>${n.nivel}</td>
          <td>${n.incompleto == null ? "—" : fmt(n.incompleto)}</td>
          <td>${n.completo == null ? "—" : fmt(n.completo)}</td>
        </tr>`).join("");
    }
  }

  /* ---------------------------------------------------------- tarjetas mini */

  function completarMiniaturas() {
    const set = (id, texto) => {
      const el = document.getElementById(id);
      if (el) el.textContent = texto;
    };
    set("mini-crecimiento", "14,4 %");
    set("mini-territorio", "2,8 %");
    set("mini-mayores", "10,1 %");
  }

  /* ----------------------------------------------------- gráfico provincias */

  let chartProvincias = null;
  function crearProvincias() {
    const canvas = document.getElementById("grafico-provincias");
    if (!canvas) return;
    const orden = D.provincias.slice().sort((a, b) => b.p2022 - a.p2022);
    chartProvincias = new Chart(canvas, {
      type: "bar",
      data: {
        labels: orden.map((p) => p.provincia),
        datasets: [{
          label: "Población 2022",
          data: orden.map((p) => p.p2022),
          backgroundColor: orden.map((p) => p.provincia === CAT ? C.ambar : "rgba(53,224,196,0.55)"),
          hoverBackgroundColor: orden.map((p) => p.provincia === CAT ? "#ffc766" : "rgba(53,224,196,0.85)"),
          borderRadius: 4,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => `${fmt(c.raw)} hab. · ${fmt1((c.raw / totalPais) * 100)} % del país`
            }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, { ticks: { callback: (v) => compacto(v), color: C.suave } }),
          y: { grid: { display: false }, border: { display: false }, ticks: { color: "#c3cee3", font: { size: 11 } } }
        }
      }
    });

    const chips = document.querySelectorAll("[data-anio]");
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        const anio = chip.dataset.anio;
        const ds = chartProvincias.data.datasets[0];
        ds.label = "Población " + anio;
        ds.data = orden.map((p) => anio === "2010" ? p.p2010 : p.p2022);
        chartProvincias.update();
      });
    });
  }

  /* -------------------------------------------------------- burbujas */

  let chartBurbujas = null;
  function crearBurbujas() {
    const canvas = document.getElementById("grafico-burbujas");
    if (!canvas) return;
    const incluirCaba = document.getElementById("burbujas-caba");
    const conCaba = incluirCaba ? incluirCaba.checked : false;
    const datos = D.provincias
      .filter((p) => conCaba || p.provincia !== "Ciudad Autónoma de Buenos Aires")
      .map((p) => ({
        x: p.superficie / 1000,
        y: p.densidad,
        r: 4 + 19 * Math.sqrt(p.p2022 / 17523996),
        provincia: p.provincia,
        poblacion: p.p2022,
        superficie: p.superficie
      }));

    if (chartBurbujas) chartBurbujas.destroy();
    chartBurbujas = new Chart(canvas, {
      type: "bubble",
      data: {
        datasets: [{
          label: "Provincias",
          data: datos,
          backgroundColor: datos.map((d) => d.provincia === CAT ? conAlfa(C.ambar, 0.85) : conAlfa(C.azul, 0.35)),
          borderColor: datos.map((d) => d.provincia === CAT ? C.ambar : conAlfa(C.azul, 0.9)),
          borderWidth: 1.5,
          hoverBackgroundColor: datos.map((d) => d.provincia === CAT ? C.ambar : conAlfa(C.azul, 0.7))
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 800 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => items[0].raw.provincia,
              label: (c) => [
                `${fmt(c.raw.poblacion)} habitantes`,
                `${fmt1(c.raw.superficie)} km²`,
                `${fmt1(c.raw.y)} hab/km²`
              ]
            }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, {
            type: "linear",
            title: { display: true, text: "Superficie (miles de km²)", color: C.suave, font: { size: 10 } },
            ticks: { callback: (v) => fmt(v), color: C.suave }
          }),
          y: Object.assign({}, ejeBase, {
            type: conCaba ? "logarithmic" : "linear",
            min: conCaba ? 0.1 : 0,
            max: conCaba ? undefined : 90,
            title: { display: true, text: "Densidad (hab/km²)" + (conCaba ? " · escala log" : ""), color: C.suave, font: { size: 10 } },
            ticks: { callback: (v) => fmt1(v), color: C.suave }
          })
        }
      }
    });

    if (incluirCaba && !incluirCaba.dataset.listo) {
      incluirCaba.dataset.listo = "1";
      incluirCaba.addEventListener("change", crearBurbujas);
    }
  }

  /* -------------------------------------------------------- crecimiento */

  function crearCrecimiento() {
    const canvas = document.getElementById("grafico-crecimiento");
    if (!canvas) return;
    const orden = D.provincias.slice().sort((a, b) => b.crecimiento - a.crecimiento);
    const color = (v) => {
      if (v >= 20) return conAlfa(C.teal, 0.82);
      if (v >= 15) return conAlfa(C.azul, 0.75);
      if (v >= 10) return conAlfa(C.ambar, 0.75);
      return conAlfa(C.coral, 0.82);
    };
    new Chart(canvas, {
      type: "bar",
      data: {
        labels: orden.map((p) => p.provincia),
        datasets: [{
          label: "Crecimiento 2010–2022",
          data: orden.map((p) => p.crecimiento),
          backgroundColor: orden.map((p) => p.provincia === CAT ? C.ambar : color(p.crecimiento)),
          borderRadius: 4,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: (c) => `+${fmt1(c.raw)} % en doce años` }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, { ticks: { callback: (v) => fmt1(v) + " %", color: C.suave } }),
          y: { grid: { display: false }, border: { display: false }, ticks: { color: "#c3cee3", font: { size: 10 } } }
        }
      }
    });
  }

  /* ---------------------------------------------------------- cocina */

  let chartCocina = null;
  const SERIES_COCINA = [
    { clave: "electricidad", rot: "Electricidad", color: C.azul },
    { clave: "gasRed", rot: "Gas de red", color: C.ambar },
    { clave: "gasTubo", rot: "Gas en tubo o a granel", color: C.lima },
    { clave: "garrafa", rot: "Gas en garrafa", color: C.coral },
    { clave: "lena", rot: "Leña o carbón", color: C.violeta },
    { clave: "otro", rot: "Otro", color: C.gris }
  ];

  function crearCocina() {
    const canvas = document.getElementById("grafico-cocina");
    if (!canvas) return;
    const orden = D.cocina.slice().sort((a, b) => (b.gasRed / b.total) - (a.gasRed / a.total));
    const modoInicial = "pct";

    function datos(modo) {
      return SERIES_COCINA.map((s) => orden.map((f) => modo === "pct" ? (f[s.clave] / f.total) * 100 : f[s.clave]));
    }

    chartCocina = new Chart(canvas, {
      type: "bar",
      data: {
        labels: orden.map((f) => f.provincia).map((n) => n === "Ciudad Autónoma de Buenos Aires" ? "CABA" : n),
        datasets: SERIES_COCINA.map((s, i) => ({
          label: s.rot,
          data: datos(modoInicial)[i],
          backgroundColor: s.color,
          borderWidth: 0,
          borderRadius: i === 0 ? { topLeft: 4, bottomLeft: 4 } : (i === SERIES_COCINA.length - 1 ? { topRight: 4, bottomRight: 4 } : 0),
          barPercentage: 0.82,
          categoryPercentage: 0.86
        }))
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 800 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => {
                const fila = orden[c.dataIndex];
                const abs = fila[SERIES_COCINA[c.datasetIndex].clave];
                const pct = (abs / fila.total) * 100;
                return `${c.dataset.label}: ${fmt(abs)} hogares (${fmt1(pct)} %)`;
              },
              footer: (items) => {
                const fila = orden[items[0].dataIndex];
                return `Total: ${fmt(fila.total)} hogares`;
              }
            }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, {
            stacked: true,
            max: modoInicial === "pct" ? 100 : undefined,
            ticks: { callback: (v) => modoInicial === "pct" ? fmt(v) + " %" : compacto(v), color: C.suave }
          }),
          y: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: "#c3cee3", font: { size: 10 } } }
        }
      }
    });

    const leyenda = document.getElementById("leyenda-cocina");
    if (leyenda) {
      leyenda.innerHTML = SERIES_COCINA.map((s) => `<span><i class="muestra" style="background:${s.color}"></i>${s.rot}</span>`).join("");
    }

    const chips = document.querySelectorAll("[data-modo]");
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        const modo = chip.dataset.modo;
        const nuevos = datos(modo);
        chartCocina.data.datasets.forEach((ds, i) => { ds.data = nuevos[i]; });
        chartCocina.options.scales.x.max = modo === "pct" ? 100 : undefined;
        chartCocina.options.scales.x.ticks.callback = (v) => modo === "pct" ? fmt(v) + " %" : compacto(v);
        chartCocina.update();
      });
    });
  }

  /* ------------------------------------------------------ mapa de calor */

  function colorCalor(valor) {
    const t = Math.max(0, Math.min(1, valor / 100));
    const h = 220 - 185 * t;
    const s = 55 + 30 * t;
    const l = 17 + 45 * t;
    return { fondo: `hsl(${h}, ${s}%, ${l}%)`, texto: l > 46 ? "#081020" : "#eaf0fb" };
  }

  function crearMapaCalor() {
    const cont = document.getElementById("mapa-calor");
    if (!cont) return;
    const columnas = [
      { clave: "agua", rot: "Agua de red" },
      { clave: "cloaca", rot: "Cloaca" },
      { clave: "gas", rot: "Gas de red" },
      { clave: "internet", rot: "Internet" },
      { clave: "computadora", rot: "Computadora o tablet" }
    ];
    const filas = D.servicios.slice().sort((a, b) => b.internet - a.internet);

    let html = `<div class="mapa-calor__encabezado">Provincia</div>`;
    html += columnas.map((c) => `<div class="mapa-calor__encabezado">${c.rot}</div>`).join("");
    filas.forEach((f) => {
      const claseFila = f.provincia === CAT ? " mapa-calor__fila--cat" : "";
      html += `<div class="mapa-calor__fila${claseFila}" style="display:contents">`;
      html += `<div class="mapa-calor__prov" title="${f.provincia}">${f.provincia}</div>`;
      columnas.forEach((c) => {
        const v = f[c.clave];
        const col = colorCalor(v);
        html += `<div class="mapa-calor__celda" style="background:${col.fondo};color:${col.texto}" title="${f.provincia} · ${c.rot}: ${fmt1(v)} %">${fmt1(v)}</div>`;
      });
      html += `</div>`;
    });
    cont.innerHTML = html;
  }

  /* ------------------------------------------------------------ radar */

  function crearRadar() {
    const canvas = document.getElementById("grafico-radar");
    if (!canvas) return;
    new Chart(canvas, {
      type: "radar",
      data: {
        labels: D.radar.map((r) => r.indicador
          .replace("Obra social o prepaga (% de personas)", "Obra social")
          .replace("Gas de red para cocinar", "Gas de red")
          .replace("Internet en la vivienda", "Internet")
          .replace("Computadora o tablet", "Computadora")),
        datasets: [
          {
            label: "Argentina",
            data: D.radar.map((r) => r.argentina),
            borderColor: C.violeta,
            backgroundColor: conAlfa(C.violeta, 0.14),
            pointBackgroundColor: C.violeta,
            pointRadius: 3,
            borderWidth: 2
          },
          {
            label: "Catamarca",
            data: D.radar.map((r) => r.catamarca),
            borderColor: C.ambar,
            backgroundColor: conAlfa(C.ambar, 0.18),
            pointBackgroundColor: C.ambar,
            pointRadius: 3,
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { position: "bottom" },
          tooltip: {
            callbacks: { label: (c) => `${c.dataset.label}: ${fmt1(c.raw)} %` }
          }
        },
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { display: false, stepSize: 20 },
            grid: { color: "rgba(255,255,255,0.09)" },
            angleLines: { color: "rgba(255,255,255,0.09)" },
            pointLabels: { color: C.suave, font: { size: 11 } }
          }
        }
      }
    });
  }

  /* -------------------------------------------------------- dispersión */

  let chartDispersion = null;
  function crearDispersion() {
    const canvas = document.getElementById("grafico-dispersion");
    if (!canvas) return;
    const incluirCaba = document.getElementById("dispersion-caba");
    const conCaba = incluirCaba ? incluirCaba.checked : false;
    const datos = D.dispersion
      .filter((p) => conCaba || p.provincia !== "Ciudad Autónoma de Buenos Aires")
      .map((p) => ({ x: p.densidad, y: p.internet, provincia: p.provincia }));

    if (chartDispersion) chartDispersion.destroy();
    chartDispersion = new Chart(canvas, {
      type: "scatter",
      data: {
        datasets: [{
          label: "Provincias",
          data: datos,
          backgroundColor: datos.map((d) => d.provincia === CAT ? C.ambar : conAlfa(C.teal, 0.8)),
          borderColor: datos.map((d) => d.provincia === CAT ? C.ambar : conAlfa(C.teal, 0.95)),
          pointRadius: datos.map((d) => d.provincia === CAT ? 8 : 5.5),
          pointHoverRadius: datos.map((d) => d.provincia === CAT ? 10 : 8)
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 800 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => items[0].raw.provincia,
              label: (c) => [`Densidad: ${fmt1(c.raw.x)} hab/km²`, `Internet: ${fmt1(c.raw.y)} % de hogares`]
            }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, {
            type: conCaba ? "logarithmic" : "linear",
            min: conCaba ? 0.1 : 0,
            max: conCaba ? undefined : 90,
            title: { display: true, text: "Densidad (hab/km²)" + (conCaba ? " · escala log" : ""), color: C.suave, font: { size: 10 } },
            ticks: { callback: (v) => fmt1(v), color: C.suave }
          }),
          y: Object.assign({}, ejeBase, {
            min: 40,
            max: 95,
            title: { display: true, text: "Hogares con internet (%)", color: C.suave, font: { size: 10 } },
            ticks: { callback: (v) => fmt(v) + " %", color: C.suave }
          })
        }
      }
    });

    if (incluirCaba && !incluirCaba.dataset.listo) {
      incluirCaba.dataset.listo = "1";
      incluirCaba.addEventListener("change", crearDispersion);
    }
  }

  function crearRanking() {
    const lista = document.getElementById("ranking-internet");
    if (!lista) return;
    const orden = D.dispersion.slice().sort((a, b) => b.internet - a.internet);
    const filas = orden.slice(0, 5).concat(orden.slice(-5));
    lista.innerHTML = filas.map((p, i) => {
      const pos = i < 5 ? i + 1 : orden.length - (filas.length - i) + 1;
      const nombre = p.provincia === "Ciudad Autónoma de Buenos Aires" ? "CABA" : p.provincia;
      return `<li>
        <span class="ranking__pos">${pos}</span>
        <span class="ranking__nom">${nombre}</span>
        <span class="ranking__val">${fmt1(p.internet)} %</span>
      </li>`;
    }).join("");
  }

  /* --------------------------------------------------------- censos */

  let chartCensos = null;
  function crearCensos() {
    const canvas = document.getElementById("grafico-censos");
    if (!canvas) return;
    chartCensos = new Chart(canvas, {
      type: "line",
      data: {
        labels: D.censos.map((c) => c.anio),
        datasets: [{
          label: "Población total",
          data: D.censos.map((c) => c.poblacion),
          borderColor: C.ambar,
          backgroundColor: conAlfa(C.ambar, 0.16),
          fill: false,
          tension: 0.3,
          borderWidth: 2.5,
          pointBackgroundColor: "#0b1224",
          pointBorderColor: C.ambar,
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: (c) => `${fmt(c.raw)} habitantes` }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, { grid: { display: false } }),
          y: Object.assign({}, ejeBase, { ticks: { callback: (v) => compacto(v), color: C.suave } })
        }
      }
    });

    const chips = document.querySelectorAll("[data-tipo]");
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        const esArea = chip.dataset.tipo === "area";
        const ds = chartCensos.data.datasets[0];
        ds.fill = esArea;
        ds.backgroundColor = conAlfa(C.ambar, esArea ? 0.2 : 0.16);
        ds.tension = esArea ? 0.35 : 0.3;
        chartCensos.update();
      });
    });
  }

  /* --------------------------------------------------- mayores de 65 */

  function crearMayores() {
    const canvas = document.getElementById("grafico-mayores");
    if (!canvas) return;
    new Chart(canvas, {
      type: "line",
      data: {
        labels: D.mayores65.map((m) => m.anio),
        datasets: [
          {
            label: "Argentina",
            data: D.mayores65.map((m) => m.argentina),
            borderColor: C.violeta,
            backgroundColor: conAlfa(C.violeta, 0.12),
            tension: 0.3,
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#0b1224",
            pointBorderColor: C.violeta,
            pointBorderWidth: 2,
            fill: true
          },
          {
            label: "Catamarca",
            data: D.mayores65.map((m) => m.catamarca),
            borderColor: C.ambar,
            backgroundColor: conAlfa(C.ambar, 0.1),
            tension: 0.3,
            borderWidth: 2.5,
            pointRadius: 4,
            pointBackgroundColor: "#0b1224",
            pointBorderColor: C.ambar,
            pointBorderWidth: 2,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { position: "bottom" },
          tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${fmt1(c.raw)} %` } }
        },
        scales: {
          x: Object.assign({}, ejeBase, { grid: { display: false } }),
          y: Object.assign({}, ejeBase, { min: 0, max: 14, ticks: { callback: (v) => fmt(v) + " %", color: C.suave } })
        }
      }
    });
  }

  /* ------------------------------------------------------------ edades */

  function crearEdades() {
    const canvas = document.getElementById("grafico-edades");
    if (!canvas) return;
    const orden = D.edades.slice().reverse();
    new Chart(canvas, {
      type: "bar",
      data: {
        labels: orden.map((e) => e.edad),
        datasets: [
          {
            label: "Mujeres",
            data: orden.map((e) => -e.mujeres),
            backgroundColor: conAlfa(C.violeta, 0.82),
            borderRadius: 3,
            borderSkipped: false
          },
          {
            label: "Varones",
            data: orden.map((e) => e.varones),
            backgroundColor: conAlfa(C.teal, 0.82),
            borderRadius: 3,
            borderSkipped: false
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => `${c.dataset.label}: ${fmt(Math.abs(c.raw))}`
            }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, {
            min: -2000000,
            max: 2000000,
            ticks: { callback: (v) => compacto(Math.abs(v)), color: C.suave, stepSize: 500000 }
          }),
          y: { stacked: false, grid: { display: false }, border: { display: false }, ticks: { color: "#c3cee3", font: { size: 10 } } }
        }
      }
    });
  }

  /* ------------------------------------------------------- salud y sexo */

  let chartSalud = null;
  let tipoSalud = "torta";
  let jurisdiccionSalud = "argentina";
  const COBERTURA = D.salud
    .filter((s) => s.categoria.startsWith("Cobertura de salud:"))
    .map((s) => ({ etiqueta: s.categoria.replace("Cobertura de salud: ", "").replace(" (incluye PAMI)", ""), argentina: s.argentina, catamarca: s.catamarca }));
  const SEXO = D.salud
    .filter((s) => s.categoria.startsWith("Sexo registrado al nacer:"))
    .map((s) => ({ etiqueta: s.categoria.replace("Sexo registrado al nacer: ", ""), argentina: s.argentina, catamarca: s.catamarca }));

  const COLORES_COBERTURA = [C.teal, C.ambar, C.coral];

  function crearSalud() {
    const canvas = document.getElementById("grafico-salud");
    if (!canvas) return;
    if (chartSalud) chartSalud.destroy();

    const claves = COBERTURA.map((c) => c[jurisdiccionSalud]);
    const etiquetas = COBERTURA.map((c) => {
      const base = c.etiqueta.charAt(0).toUpperCase() + c.etiqueta.slice(1);
      return base.replace("No tiene", "No tiene cobertura");
    });
    const total = claves.reduce((a, b) => a + b, 0);
    const nota = document.getElementById("nota-cobertura");
    if (nota) nota.textContent = jurisdictionNombre() + " · " + fmt(total) + " personas";

    const comun = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: reducir ? 0 : 800 },
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: (c) => {
              const v = Array.isArray(c.raw) ? c.raw[0] : c.raw;
              const p = Array.isArray(c.raw) ? c.raw[1] : ((v / total) * 100);
              return `${c.label}: ${fmt(v)} (${fmt1(p)} %)`;
            }
          }
        }
      }
    };

    if (tipoSalud === "polar") {
      chartSalud = new Chart(canvas, {
        type: "polarArea",
        data: {
          labels: etiquetas,
          datasets: [{
            label: jurisdictionNombre(),
            data: claves,
            backgroundColor: COLORES_COBERTURA.map((c) => conAlfa(c, 0.7)),
            borderColor: COLORES_COBERTURA,
            borderWidth: 1.5
          }]
        },
        options: Object.assign({}, comun, {
          scales: { r: { grid: { color: "rgba(255,255,255,0.08)" }, angleLines: { color: "rgba(255,255,255,0.08)" }, ticks: { display: false } } }
        })
      });
    } else {
      chartSalud = new Chart(canvas, {
        type: "doughnut",
        data: {
          labels: etiquetas,
          datasets: [{
            label: jurisdictionNombre(),
            data: claves,
            backgroundColor: COLORES_COBERTURA.map((c) => conAlfa(c, 0.85)),
            borderColor: "#0c1426",
            borderWidth: 2,
            cutout: tipoSalud === "dona" ? "62%" : "0%"
          }]
        },
        options: comun
      });
    }
  }

  function jurisdictionNombre() {
    return jurisdiccionSalud === "catamarca" ? "Catamarca" : "Argentina";
  }

  let chartSexo = null;
  let jurisdiccionSexo = "argentina";
  function crearSexo() {
    const canvas = document.getElementById("grafico-sexo");
    if (!canvas) return;
    if (chartSexo) chartSexo.destroy();

    const mujeres = SEXO[0][jurisdiccionSexo];
    const varones = SEXO[1][jurisdiccionSexo];
    const total = mujeres + varones;
    const pctMujeres = (mujeres / total) * 100;

    chartSexo = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: ["Mujeres", "Varones"],
        datasets: [{
          data: [mujeres, varones],
          backgroundColor: [conAlfa(C.violeta, 0.85), conAlfa(C.teal, 0.85)],
          borderColor: "#0c1426",
          borderWidth: 2,
          cutout: "68%"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 800 },
        plugins: {
          legend: { position: "bottom" },
          tooltip: { callbacks: { label: (c) => `${c.label}: ${fmt(c.raw)} (${fmt1((c.raw / total) * 100)} %)` } }
        }
      }
    });

    const centro = document.getElementById("centro-sexo");
    if (centro) {
      centro.innerHTML = `<strong>${fmt1(pctMujeres)} %</strong><span>mujeres</span>`;
    }

    const detalle = document.getElementById("detalle-sexo");
    if (detalle) {
      detalle.innerHTML = `
        <div><dt>Mujeres</dt><dd>${fmt(mujeres)}</dd></div>
        <div><dt>Varones</dt><dd>${fmt(varones)}</dd></div>
        <div><dt>Total</dt><dd>${fmt(total)}</dd></div>
        <div><dt>Índice de feminidad</dt><dd>${fmt1((mujeres / varones) * 100)}</dd></div>`;
    }
  }

  function conectarSalud() {
    const chipsTipo = document.querySelectorAll("[data-tipo-salud]");
    chipsTipo.forEach((chip) => {
      chip.addEventListener("click", () => {
        chipsTipo.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        tipoSalud = chip.dataset.tipoSalud;
        crearSalud();
      });
    });
    const chipsJur = document.querySelectorAll("[data-jurisdiccion]");
    chipsJur.forEach((chip) => {
      chip.addEventListener("click", () => {
        chipsJur.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        jurisdiccionSalud = chip.dataset.jurisdiccion;
        crearSalud();
      });
    });
    const chipsSexo = document.querySelectorAll("[data-sexo]");
    chipsSexo.forEach((chip) => {
      chip.addEventListener("click", () => {
        chipsSexo.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        jurisdiccionSexo = chip.dataset.sexo;
        crearSexo();
      });
    });
  }

  /* --------------------------------------------------------- educación */

  function crearEmbudo() {
    const cont = document.getElementById("embudo");
    if (!cont) return;
    const base = D.educacion[0].personas;
    cont.innerHTML = D.educacion.map((e, i) => {
      const pct = (e.personas / base) * 100;
      return `
        <div class="embudo__fila">
          <div class="embudo__barra" data-ancho="${Math.max(pct, 26)}" style="width:100%">
            <span>${fmt(e.personas)}</span>
            <span>${fmt1(pct)} %</span>
          </div>
          <p class="embudo__rot"><strong>${e.etapa}</strong></p>
        </div>`;
    }).join("");

    const animar = () => {
      cont.querySelectorAll(".embudo__barra").forEach((el) => {
        el.style.width = el.dataset.ancho + "%";
      });
    };
    if (reducir) animar();
    else {
      const obs = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { animar(); obs.disconnect(); }
      }, { threshold: 0.2 });
      obs.observe(cont);
    }
  }

  function crearNivel() {
    const canvas = document.getElementById("grafico-nivel");
    if (!canvas) return;
    const filas = D.nivel.filter((n) => n.incompleto != null && n.completo != null);
    new Chart(canvas, {
      type: "bar",
      data: {
        labels: filas.map((n) => n.nivel),
        datasets: [
          {
            label: "Incompleto",
            data: filas.map((n) => n.incompleto),
            backgroundColor: conAlfa(C.coral, 0.8),
            borderRadius: { topLeft: 4, bottomLeft: 4 },
            borderSkipped: false
          },
          {
            label: "Completo",
            data: filas.map((n) => n.completo),
            backgroundColor: conAlfa(C.teal, 0.8),
            borderRadius: { topRight: 4, bottomRight: 4 },
            borderSkipped: false
          }
        ]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { position: "bottom" },
          tooltip: {
            callbacks: {
              footer: (items) => {
                const f = filas[items[0].dataIndex];
                return `Total: ${fmt(f.total)} personas`;
              }
            }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, { stacked: true, ticks: { callback: (v) => compacto(v), color: C.suave } }),
          y: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: "#c3cee3", font: { size: 11 } } }
        }
      }
    });
  }

  /* -------------------------------------------------------------- deptos */

  function crearDeptos() {
    const canvas = document.getElementById("grafico-deptos");
    if (!canvas) return;
    const orden = D.deptos.slice().sort((a, b) => b.p2022 - a.p2022);
    new Chart(canvas, {
      type: "bar",
      data: {
        labels: orden.map((d) => d.departamento),
        datasets: [{
          label: "Población 2022",
          data: orden.map((d) => d.p2022),
          backgroundColor: orden.map((d) => d.departamento === "Capital" ? C.ambar : "rgba(155,140,255,0.62)"),
          hoverBackgroundColor: orden.map((d) => d.departamento === "Capital" ? "#ffc766" : "rgba(155,140,255,0.9)"),
          borderRadius: 4,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => {
                const d = orden[c.dataIndex];
                return [`${fmt(d.p2022)} habitantes`, `Variación 2010–2022: ${d.varPct > 0 ? "+" : ""}${fmt1(d.varPct)} %`];
              }
            }
          }
        },
        scales: {
          x: Object.assign({}, ejeBase, { ticks: { callback: (v) => compacto(v), color: C.suave } }),
          y: { grid: { display: false }, border: { display: false }, ticks: { color: "#c3cee3", font: { size: 10 } } }
        }
      }
    });
  }

  function crearDeptosVar() {
    const canvas = document.getElementById("grafico-deptos-var");
    if (!canvas) return;
    const orden = D.deptos.slice().sort((a, b) => b.varPct - a.varPct);
    const color = (v) => v >= 20 ? conAlfa(C.teal, 0.82) : v >= 12 ? conAlfa(C.ambar, 0.78) : conAlfa(C.coral, 0.82);
    new Chart(canvas, {
      type: "bar",
      data: {
        labels: orden.map((d) => d.departamento),
        datasets: [{
          label: "Variación 2010–2022",
          data: orden.map((d) => d.varPct),
          backgroundColor: orden.map((d) => d.departamento === "Capital" ? C.ambar : color(d.varPct)),
          borderRadius: 4,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reducir ? 0 : 900 },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => `+${fmt1(c.raw)} % (${fmt(orden[c.dataIndex].varAbs)} personas)` } }
        },
        scales: {
          x: Object.assign({}, ejeBase, { ticks: { callback: (v) => fmt1(v) + " %", color: C.suave } }),
          y: { grid: { display: false }, border: { display: false }, ticks: { color: "#c3cee3", font: { size: 10 } } }
        }
      }
    });
  }

  /* ---------------------------------------------------- navegación y UI */

  function conectarNavegacion() {
    const enlaces = Array.prototype.slice.call(document.querySelectorAll(".menu a"));
    const secciones = enlaces
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        enlaces.forEach((a) => {
          const activo = a.getAttribute("href") === "#" + e.target.id;
          a.classList.toggle("activo", activo);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secciones.forEach((s) => observador.observe(s));

    const progreso = document.getElementById("progreso");
    const barra = document.getElementById("barra");
    function actualizarProgreso() {
      const alto = document.documentElement.scrollHeight - window.innerHeight;
      const avance = alto > 0 ? (window.scrollY / alto) * 100 : 0;
      if (progreso) progreso.style.width = avance.toFixed(2) + "%";
      if (barra) barra.classList.toggle("barra--fija", window.scrollY > 20);
    }
    window.addEventListener("scroll", actualizarProgreso, { passive: true });
    actualizarProgreso();
  }

  function conectarRevelado() {
    const objetivos = document.querySelectorAll(".revelar");
    if (reducir || !("IntersectionObserver" in window)) {
      objetivos.forEach((o) => o.classList.add("revelado"));
      return;
    }
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("revelado"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    objetivos.forEach((o) => obs.observe(o));
  }

  /* ----------------------------------------------------------- arranque */

  function iniciar() {
    construirKpis();
    construirBarrasCatamarca();
    construirTablas();
    completarMiniaturas();
    crearMedidor("medidor-internet-pais", 76.5, C.violeta);
    crearMedidor("medidor-internet-cat", 63.7, C.ambar);
    crearProvincias();
    crearBurbujas();
    crearCrecimiento();
    crearCocina();
    crearMapaCalor();
    crearRadar();
    crearDispersion();
    crearRanking();
    crearCensos();
    crearMayores();
    crearEdades();
    crearSalud();
    crearSexo();
    conectarSalud();
    crearEmbudo();
    crearNivel();
    crearDeptos();
    crearDeptosVar();
    conectarNavegacion();
    conectarRevelado();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
