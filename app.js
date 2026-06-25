/**
 * ═══════════════════════════════════════════════════════════════
 *  VPH GLOBAL — SIMULADOR EPIDEMIOLÓGICO
 *  app.js  |  Lógica completa cliente-side
 * ═══════════════════════════════════════════════════════════════
 *
 *  Módulos:
 *    1. DATOS BASE — Dataset epidemiológico real por región/año
 *    2. MODELO MATEMÁTICO — Proyección de prevalencia y mortalidad
 *    3. MAPA LEAFLET — Coropleta mundial con polígonos regionales
 *    4. CONTROLES — Sliders, hitos históricos, badges
 *    5. KPIs — Métricas globales en tiempo real
 *    6. GRÁFICO — Chart.js líneas de tendencia 1950–2026
 *    7. REPRODUCCIÓN AUTOMÁTICA
 *    8. INICIALIZACIÓN
 */

'use strict';

/* ═══════════════════════════════════════════════════════════════
   1. DATOS BASE — Epidemiología real del VPH por región
═══════════════════════════════════════════════════════════════

   Fuentes:
   - WHO/ICO Information Centre on HPV and Cancer (2023)
   - Bruni et al., eJCC, 2023 — Global HPV prevalence
   - OPS/PAHO: Cáncer cervicouterino en Latinoamérica
   - CDC MMWR: HPV Vaccination Coverage Reports 2006–2022
*/

/**
 * Hitos históricos clave que la simulación debe reflejar.
 * Cada hito produce una inflexión visible en la curva.
 */
const HITOS = [
  { año: 1950, icono: '🦠', texto: 'Inicio del período estudiado' },
  { año: 1963, icono: '🔬', texto: 'Papanicolaou masificado en EE.UU.' },
  { año: 1988, icono: '📋', texto: 'OMS recomienda cribado cervical global' },
  { año: 2006, icono: '💉', texto: 'Aprobación vacuna Gardasil® (FDA)' },
  { año: 2009, icono: '🌍', texto: 'OMS incluye vacuna VPH en calendarios' },
  { año: 2020, icono: '📉', texto: 'Estrategia OMS 90-70-90 (COVID impacta coberturas)' },
  { año: 2026, icono: '📊', texto: 'Año actual — seguimiento global' },
];

/**
 * Dataset de regiones globales con parámetros epidemiológicos base.
 *
 * Campos:
 *   id            — Identificador único
 *   nombre        — Nombre de la región
 *   emoji         — Emoji representativo
 *   poblacion     — Población total actual (millones)
 *   prevalencia0  — % de prevalencia VPH en 1950 (estimado histórico)
 *   prevalencia26 — % de prevalencia real 2023-2026 (sin intervención)
 *   mortalidadBase— Casos cáncer cervicouterino / 100 000 mujeres (año base)
 *   vaccCovMax    — Cobertura máxima alcanzable con vacuna (2026, %)
 *   vaccStart     — Año de inicio de programas de vacunación en la región
 *   screening0    — Cobertura histórica de tamizaje en 1950 (%)
 *   riesgoNivel   — 'crítico' | 'alto' | 'moderado' | 'bajo'
 *   descripcion   — Contexto epidemiológico
 *   poligono      — Coordenadas de polígono simplificado [lat, lng]
 *   centro        — Centro geográfico [lat, lng]
 */
const REGIONES = {
  latam: {
    id: 'latam',
    nombre: 'América Latina',
    emoji: '🌎',
    poblacion: 660,
    prevalencia0:   28,    // Alta en décadas iniciales por escaso diagnóstico
    prevalencia26:  18,    // Reducción parcial por tamizaje
    mortalidadBase: 15.0,  // Casos / 100K mujeres — entre los más altos del mundo
    vaccCovMax:     45,
    vaccStart:      2010,
    screening0:     3,
    riesgoNivel:    'crítico',
    descripcion:    'Segunda región con mayor mortalidad por cáncer cervicouterino. Desigualdad en acceso a tamizaje.',
    centro:         [-15, -60],
    poligono: [
      [14, -117], [14, -60], [-5, -35], [-56, -35], [-56, -81], [-18, -81],
      [0, -80], [8, -77], [8, -75], [12, -85], [16, -92], [14, -117]
    ],
  },
  africa: {
    id: 'africa',
    nombre: 'África Subsahariana',
    emoji: '🌍',
    poblacion: 1050,
    prevalencia0:   32,
    prevalencia26:  24,
    mortalidadBase: 34.8,  // Mayor tasa del mundo (WHO 2023)
    vaccCovMax:     25,
    vaccStart:      2013,
    screening0:     1,
    riesgoNivel:    'crítico',
    descripcion:    'Región con mayor mortalidad por cáncer de cuello uterino en el mundo. Infraestructura sanitaria limitada.',
    centro:         [5, 20],
    poligono: [
      [37, -6], [37, 51], [11, 51], [12, 44], [4, 42], [-5, 40],
      [-26, 32], [-34, 26], [-34, 18], [-29, 17], [-17, 12],
      [6, 1], [6, -16], [12, -16], [16, -17], [21, -17], [37, -6]
    ],
  },
  norteamerica: {
    id: 'norteamerica',
    nombre: 'Norteamérica',
    emoji: '🇺🇸',
    poblacion: 498,
    prevalencia0:   26,
    prevalencia26:  8.5,   // Reducción importante por vacunación y tamizaje
    mortalidadBase: 6.5,
    vaccCovMax:     72,
    vaccStart:      2006,
    screening0:     15,    // Papanicolaou se masificó primero aquí (1963)
    riesgoNivel:    'moderado',
    descripcion:    'Primera región en aprobar y masificar la vacuna (2006). Alta cobertura de tamizaje desde los años 60.',
    centro:         [45, -100],
    poligono: [
      [72, -141], [72, -52], [47, -52], [42, -70], [36, -75],
      [25, -80], [20, -87], [14, -87], [14, -117], [27, -110],
      [32, -117], [49, -117], [49, -95], [72, -95], [72, -141]
    ],
  },
  europa: {
    id: 'europa',
    nombre: 'Europa',
    emoji: '🇪🇺',
    poblacion: 447,
    prevalencia0:   22,
    prevalencia26:  6.2,
    mortalidadBase: 7.1,
    vaccCovMax:     68,
    vaccStart:      2007,
    screening0:     8,
    riesgoNivel:    'bajo',
    descripcion:    'Cobertura vacunal alta en Europa Occidental. Europa del Este presenta mayores tasas de mortalidad por menor acceso.',
    centro:         [52, 15],
    poligono: [
      [71, 28], [71, -25], [60, -25], [55, -8], [48, -6],
      [36, -9], [36, 28], [41, 29], [42, 28], [47, 32],
      [48, 40], [60, 30], [71, 28]
    ],
  },
  asiapac: {
    id: 'asiapac',
    nombre: 'Asia-Pacífico',
    emoji: '🌏',
    poblacion: 2400,
    prevalencia0:   24,
    prevalencia26:  11,
    mortalidadBase: 12.5,
    vaccCovMax:     38,
    vaccStart:      2008,
    screening0:     2,
    riesgoNivel:    'alto',
    descripcion:    'Gran heterogeneidad: Japón/Australia con alta cobertura vs. India/Bangladesh con acceso muy limitado.',
    centro:         [20, 110],
    poligono: [
      [55, 60], [55, 145], [40, 145], [25, 145], [-10, 145],
      [-45, 168], [-45, 110], [-10, 110], [5, 100], [12, 104],
      [20, 92], [25, 68], [35, 60], [55, 60]
    ],
  },
  oriente_medio: {
    id: 'oriente_medio',
    nombre: 'Oriente Medio & N. África',
    emoji: '🕌',
    poblacion: 360,
    prevalencia0:   18,
    prevalencia26:  10.5,
    mortalidadBase: 8.9,
    vaccCovMax:     30,
    vaccStart:      2012,
    screening0:     2,
    riesgoNivel:    'moderado',
    descripcion:    'Datos históricamente subreportados. Barreras culturales al tamizaje ginecológico.',
    centro:         [28, 40],
    poligono: [
      [37, 28], [37, 61], [25, 61], [22, 58], [13, 43],
      [12, 44], [11, 51], [11, 35], [15, 36], [22, 37],
      [30, 34], [31, 25], [34, 25], [37, 28]
    ],
  },
};

/* ═══════════════════════════════════════════════════════════════
   2. MODELO MATEMÁTICO DE SIMULACIÓN EPIDEMIOLÓGICA
═══════════════════════════════════════════════════════════════

   El modelo combina tres efectos interactuantes:

   A) PREVALENCIA BASE — Curva histórica en ausencia de intervención.
      Modelada como una curva sigmoide que sube 1950→1985, luego
      se estabiliza por efecto del diagnóstico mejorado (Pap).

   B) EFECTO VACUNACIÓN — A partir de 2006, cada punto % de cobertura
      vacunal reduce la prevalencia en el grupo objetivo (mujeres jóvenes)
      con una eficacia del 97 % contra VPH 16/18 (RCT Gardasil).
      El efecto acumulativo tarda ~10 años en notarse a nivel poblacional.

   C) EFECTO TAMIZAJE — Reduce la MORTALIDAD por cáncer cervicouterino
      (detección precoz → tratamiento curativo), pero no la prevalencia
      del virus en sí. Modela el impacto del Papanicolaou.

   Fórmulas principales:

   prevalencia(t, r) = prevBase(t, r) × [1 − efectoVacuna(t, vaccSlider, r)]
   cáncer(t, r)      = poblMujeres(r) × prevalencia(t, r) × progresión × [1 − efectoScreen(screenSlider)]
*/

/**
 * Estado global mutable de la simulación.
 */
let estado = {
  año:         1950,
  vaccSlider:  0,     // 0–100 %
  screenSlider: 20,   // 0–100 %
  regionActiva: null,
  serieHistorica: [], // Array de snapshots {año, prevGlobal, cancerGlobal, immune}
};

/**
 * Calcula la prevalencia base de VPH en una región para un año dado,
 * SIN aplicar intervenciones. Refleja la tendencia histórica natural.
 *
 * Curva:
 *  - 1950–1970: Crecimiento rápido (desconocimiento, sin tamizaje)
 *  - 1970–2000: Meseta alta; el Papanicolaou detecta más pero el virus persiste
 *  - 2000–2026: Ligera bajada natural por madurez de programas de salud
 *
 * @param {number} año     - Año de simulación
 * @param {Object} region  - Objeto de región
 * @returns {number}       - Porcentaje de prevalencia base (0–100)
 */
function prevalenciaBase(año, region) {
  const { prevalencia0: p0, prevalencia26: p26 } = region;
  const t = año - 1950;

  // Curva sigmoide de saturación → máximo alrededor de 1975–1985
  const pMax = p0 * 1.28;  // pico histórico (~ +28 % sobre valor inicial)

  if (año <= 1975) {
    // Fase de ascenso exponencial 1950–1975
    return p0 + (pMax - p0) * (t / 25);
  } else if (año <= 1985) {
    // Pico y meseta 1975–1985
    return pMax;
  } else {
    // Descenso lento 1985–2026 hasta p26 (tendencia real sin vacuna)
    const progreso = (año - 1985) / (2026 - 1985);
    return pMax - (pMax - p26) * Math.min(1, progreso);
  }
}

/**
 * Calcula el factor de reducción por vacunación en [0, 1].
 *
 * Supuestos:
 *  - La vacuna solo está disponible a partir de vaccStart de la región.
 *  - El efecto es proporcional al slider de cobertura.
 *  - Tarda ~8 años en manifestarse a nivel poblacional (inercia de cohortes).
 *  - Eficacia máxima contra VPH 16/18: 97 % (protege un 70 % de los casos totales).
 *
 * @param {number} año       - Año de simulación
 * @param {number} cobertura - Cobertura vacunal global (0–100)
 * @param {Object} region    - Objeto de región
 * @returns {number}         - Reducción relativa en prevalencia [0, 1]
 */
function efectoVacunacion(año, cobertura, region) {
  const añoInicioEfecto = region.vaccStart + 8;  // efecto visible tras 8 años
  if (año < añoInicioEfecto) return 0;

  // Años de vacunación activa con efecto
  const añosActivos = año - añoInicioEfecto;

  // Rampa de acumulación: el efecto crece hasta ~ año 20 de programa
  const rampUp = Math.min(1, añosActivos / 20);

  // Cobertura máxima regional (limitada por infraestructura)
  const cobReal = Math.min(cobertura, region.vaccCovMax) / 100;

  // Eficacia biológica de la vacuna (cuadrivalente contra VPH 16/18/6/11)
  const eficaciaBio = 0.97;

  // Fracción de cánceres atribuibles a VPH 16/18
  const fraccionCubierta = 0.70;

  return rampUp * cobReal * eficaciaBio * fraccionCubierta;
}

/**
 * Calcula la prevalencia EFECTIVA de VPH en una región
 * aplicando el efecto de vacunación.
 *
 * @param {number} año       - Año
 * @param {number} cobertura - Slider vacunación (0–100)
 * @param {Object} region    - Región
 * @returns {number}         - Prevalencia efectiva (%)
 */
function prevalenciaEfectiva(año, cobertura, region) {
  const base = prevalenciaBase(año, region);
  const reduccion = efectoVacunacion(año, cobertura, region);
  return Math.max(0, base * (1 - reduccion));
}

/**
 * Calcula los casos ESTIMADOS de cáncer cervicouterino por año
 * en una región, dado el estado de la simulación.
 *
 * Fórmula:
 *   casos = PoblMujeres × prevEfectiva × tasaProgresion × (1 − efectoTamizaje)
 *
 * Donde:
 *  - PoblMujeres = 50 % de la población total
 *  - tasaProgresion = proporción de infecciones persistentes que progresan a cáncer
 *    (≈ 0.004 — 4 por cada 1000 infectadas por año)
 *  - efectoTamizaje = screenSlider/100 × 0.75 (detección precoz reduce progresión)
 *
 * @param {number} año      - Año de simulación
 * @param {number} cobertura - Slider vacunación
 * @param {number} tamizaje  - Slider tamizaje (0–100)
 * @param {Object} region    - Región
 * @returns {number}         - Casos anuales de cáncer (en miles)
 */
function casosCanzerRegion(año, cobertura, tamizaje, region) {
  const pobMujeres    = (region.poblacion * 1_000_000) / 2;
  const prev          = prevalenciaEfectiva(año, cobertura, region) / 100;
  const tasaProgresion = 0.0042;  // 4.2 por mil infectadas → cáncer invasivo

  // El tamizaje reduce la progresión (tratamiento precoz de lesiones)
  const eficienciaTam = (tamizaje / 100) * 0.78;  // eficacia del Pap + ADN

  // Reducción adicional por tamizaje (solo aplica post-1963, inicio masificación)
  const screeningFactor = año >= 1963
    ? (1 - eficienciaTam * Math.min(1, (año - 1963) / 20))
    : 1;

  const casos = pobMujeres * prev * tasaProgresion * screeningFactor;
  return casos / 1000; // en miles
}

/**
 * Calcula el porcentaje de población global inmunizada activamente.
 * Incluye tanto la inmunidad por vacuna como la inmunidad natural transitoria.
 *
 * @param {number} año       - Año de simulación
 * @param {number} cobertura - Slider vacunación
 * @returns {number}         - Porcentaje inmunizado (0–100)
 */
function porcentajeInmunizado(año, cobertura) {
  if (año < 2006) return 0;  // Sin vacuna antes de 2006
  const añosVacuna = año - 2006;
  const rampa = Math.min(1, añosVacuna / 18);  // Rampa de 18 años para saturación
  return rampa * (cobertura / 100) * 40;       // Máx ~40 % de la pob. global inmunizada
}

/**
 * Calcula un snapshot global (promedio ponderado de todas las regiones)
 * para el año y parámetros actuales.
 *
 * @param {number} año       - Año
 * @param {number} cobertura - Slider vacunación
 * @param {number} tamizaje  - Slider tamizaje
 * @returns {Object}         - {prevGlobal, cancerGlobal, immune, muertesEvitadas}
 */
function snapshotGlobal(año, cobertura, tamizaje) {
  let pobTotal    = 0;
  let prevPond    = 0;
  let cancerTotal = 0;

  Object.values(REGIONES).forEach(reg => {
    const prev   = prevalenciaEfectiva(año, cobertura, reg);
    const cancer = casosCanzerRegion(año, cobertura, tamizaje, reg);
    prevPond    += prev * reg.poblacion;
    pobTotal    += reg.poblacion;
    cancerTotal += cancer;
  });

  const prevGlobal = prevPond / pobTotal;
  const immune     = porcentajeInmunizado(año, cobertura);

  // Muertes evitadas = comparativa contra escenario sin intervención (año base 2006)
  let cancerSinVacuna = 0;
  if (año >= 2006) {
    Object.values(REGIONES).forEach(reg => {
      cancerSinVacuna += casosCanzerRegion(año, 0, tamizaje, reg);
    });
  }
  const muertesEvitadas = Math.max(0, cancerSinVacuna - cancerTotal) * 0.52; // mortalidad ~52%

  return {
    prevGlobal:    parseFloat(prevGlobal.toFixed(2)),
    cancerGlobal:  parseFloat(cancerTotal.toFixed(1)),
    immune:        parseFloat(immune.toFixed(1)),
    muertesEvitadas: parseFloat(muertesEvitadas.toFixed(1)),
  };
}

/**
 * Pre-computa la serie histórica completa (1950–2026)
 * para el escenario actual de sliders.
 * Se usa para renderizar el gráfico.
 */
function calcularSerieHistorica() {
  const cobertura = estado.vaccSlider;
  const tamizaje  = estado.screenSlider;
  const serie = [];

  for (let a = 1950; a <= 2026; a++) {
    const snap = snapshotGlobal(a, cobertura, tamizaje);
    serie.push({ año: a, ...snap });
  }

  estado.serieHistorica = serie;
}

/* ═══════════════════════════════════════════════════════════════
   3. MAPA LEAFLET — COROPLETA MUNDIAL
═══════════════════════════════════════════════════════════════ */

let mapInstance   = null;
let regionLayers  = {};

/**
 * Convierte la prevalencia (%) en un color espectral del semáforo epidemiológico.
 *
 *  ≤ 8 %  → cian  (baja prevalencia)
 *  ~15 %  → púrpura (moderada)
 *  ≥ 25 % → magenta/rojo (alta — crisis)
 *
 * @param {number} prev - Prevalencia en %
 * @returns {string}    - Color CSS RGB
 */
function colorPorPrevalencia(prev) {
  // Normalizar a [0,1] en rango [4, 32]
  const t = Math.min(1, Math.max(0, (prev - 4) / 28));

  if (t < 0.5) {
    // Cian → Púrpura
    const tt = t * 2;
    const r = Math.round(34  + (192 - 34)  * tt);
    const g = Math.round(211 + (132 - 211) * tt);
    const b = Math.round(238 + (252 - 238) * tt);
    return `rgb(${r},${g},${b})`;
  } else {
    // Púrpura → Magenta/Rojo
    const tt = (t - 0.5) * 2;
    const r = Math.round(192 + (248 - 192) * tt);
    const g = Math.round(132 + (113 - 132) * tt);
    const b = Math.round(252 + (130 - 252) * tt);
    return `rgb(${r},${g},${b})`;
  }
}

/**
 * Inicializa el mapa Leaflet con tiles CartoDB Dark Matter.
 */
function initMapa() {
  mapInstance = L.map('map', {
    center:          [20, 10],
    zoom:            2,
    zoomControl:     true,
    attributionControl: true,
    minZoom:         1,
    maxZoom:         6,
    worldCopyJump:   true,
  });

  // Tiles CartoDB Dark Matter — gratuito, sin API key
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '© <a href="https://carto.com/">CARTO</a> | © <a href="https://www.openstreetmap.org/">OSM</a>',
    subdomains:  'abcd',
    maxZoom:     20,
  }).addTo(mapInstance);

  // Dibujar polígonos de todas las regiones
  Object.values(REGIONES).forEach(dibujarRegion);
}

/**
 * Dibuja el polígono de una región en el mapa con color coropleta inicial.
 *
 * @param {Object} region - Objeto de región
 */
function dibujarRegion(region) {
  const prev  = prevalenciaEfectiva(estado.año, estado.vaccSlider, region);
  const color = colorPorPrevalencia(prev);

  const layer = L.polygon(region.poligono, {
    color:       color,
    weight:      1.2,
    opacity:     0.85,
    fillColor:   color,
    fillOpacity: 0.38,
  }).addTo(mapInstance);

  // Tooltip enriquecido
  layer.bindTooltip(buildTooltip(region), {
    className: 'vph-tooltip',
    sticky:    true,
    direction: 'top',
    offset:    [0, -10],
  });

  // Clic → seleccionar región
  layer.on('click', () => seleccionarRegion(region.id));

  // Hover
  layer.on('mouseover', () => {
    if (estado.regionActiva !== region.id) {
      layer.setStyle({ fillOpacity: 0.60, weight: 2 });
    }
  });
  layer.on('mouseout', () => {
    if (estado.regionActiva !== region.id) {
      layer.setStyle({ fillOpacity: 0.38, weight: 1.2 });
    }
  });

  regionLayers[region.id] = layer;
}

/**
 * Construye el HTML del tooltip de una región con datos del año actual.
 *
 * @param {Object} region - Datos de la región
 * @returns {string}      - HTML del tooltip
 */
function buildTooltip(region) {
  const prev   = prevalenciaEfectiva(estado.año, estado.vaccSlider, region);
  const cancer = casosCanzerRegion(estado.año, estado.vaccSlider, estado.screenSlider, region);
  const cob    = Math.min(estado.vaccSlider, region.vaccCovMax);
  const risk   = region.riesgoNivel.toUpperCase();

  const riskColor = {
    'CRÍTICO':  '#f87171',
    'ALTO':     '#f472b6',
    'MODERADO': '#c084fc',
    'BAJO':     '#34d399',
  }[risk] || '#c084fc';

  return `
    <div class="tt-name">
      ${region.emoji} ${region.nombre}
      <span style="font-size:.62rem;font-weight:600;color:${riskColor};margin-left:auto">${risk}</span>
    </div>
    <div class="tt-row"><span>Prevalencia VPH</span><strong>${prev.toFixed(1)} %</strong></div>
    <div class="tt-row"><span>Cáncer Cx/año</span><strong>${cancer.toFixed(0)}K</strong></div>
    <div class="tt-row"><span>Cobertura vacunal</span><strong>${cob.toFixed(0)} %</strong></div>
    <div class="tt-row"><span>Tamizaje activo</span><strong>${estado.año >= 1963 ? 'Sí' : 'No'}</strong></div>
    <div style="margin-top:5px;font-size:.66rem;color:#4a5568;line-height:1.4">${region.descripcion}</div>
  `;
}

/**
 * Actualiza los colores coropleta y tooltips de todos los polígonos
 * con los datos del año y parámetros actuales.
 */
function actualizarCoropleta() {
  Object.values(REGIONES).forEach(region => {
    const prev  = prevalenciaEfectiva(estado.año, estado.vaccSlider, region);
    const color = colorPorPrevalencia(prev);
    const layer = regionLayers[region.id];
    if (!layer) return;

    layer.setStyle({
      color,
      fillColor:   color,
      fillOpacity: estado.regionActiva === region.id ? 0.65 : 0.38,
      weight:      estado.regionActiva === region.id ? 2.5  : 1.2,
    });

    layer.setTooltipContent(buildTooltip(region));
  });
}

/**
 * Selecciona una región: la resalta y actualiza el panel lateral.
 *
 * @param {string} id - ID de la región
 */
function seleccionarRegion(id) {
  // Deseleccionar anterior
  if (estado.regionActiva) {
    const prev  = prevalenciaEfectiva(estado.año, estado.vaccSlider, REGIONES[estado.regionActiva]);
    const color = colorPorPrevalencia(prev);
    regionLayers[estado.regionActiva]?.setStyle({ fillOpacity: 0.38, weight: 1.2, color, fillColor: color });
  }

  estado.regionActiva = id;
  const region = REGIONES[id];
  const prev   = prevalenciaEfectiva(estado.año, estado.vaccSlider, region);
  const color  = colorPorPrevalencia(prev);

  regionLayers[id]?.setStyle({ fillOpacity: 0.65, weight: 2.5 });

  // Actualizar panel de región
  const dot  = document.getElementById('reg-dot');
  const name = document.getElementById('reg-name');
  const stats = document.getElementById('region-stats');

  if (dot)   { dot.style.background = color; dot.style.boxShadow = `0 0 8px ${color}`; }
  if (name)  name.textContent = `${region.emoji} ${region.nombre}`;
  if (stats) stats.style.display = 'grid';

  const cancer = casosCanzerRegion(estado.año, estado.vaccSlider, estado.screenSlider, region);
  const cob    = Math.min(estado.vaccSlider, region.vaccCovMax);

  document.getElementById('rs-prev').textContent   = prev.toFixed(1) + ' %';
  document.getElementById('rs-vacc').textContent   = cob.toFixed(0) + ' %';
  document.getElementById('rs-cancer').textContent = cancer.toFixed(0) + ' K';

  const riskColors = { crítico: '#f87171', alto: '#f472b6', moderado: '#c084fc', bajo: '#34d399' };
  const riskEl = document.getElementById('rs-risk');
  riskEl.textContent  = region.riesgoNivel.toUpperCase();
  riskEl.style.color  = riskColors[region.riesgoNivel] || '#c084fc';
}

/* ═══════════════════════════════════════════════════════════════
   4. CONTROLES — Sliders, hitos, badges de fase
═══════════════════════════════════════════════════════════════ */

/**
 * Callback maestro llamado por cualquier cambio de control.
 * Orquesta toda la actualización de la UI.
 */
function onControl() {
  estado.año          = parseInt(document.getElementById('sl-year').value, 10);
  estado.vaccSlider   = parseInt(document.getElementById('sl-vacc').value, 10);
  estado.screenSlider = parseInt(document.getElementById('sl-screen').value, 10);

  // Actualizar displays de valores
  document.getElementById('disp-year').textContent   = estado.año;
  document.getElementById('disp-vacc').textContent   = estado.vaccSlider + '%';
  document.getElementById('disp-screen').textContent = estado.screenSlider + '%';
  document.getElementById('nav-year').textContent    = estado.año;

  // Actualizar fill gradient de sliders
  actualizarFillSliders();

  // Actualizar badge de fase histórica y era
  actualizarFase();

  // Bloquear/desbloquear slider de vacunación (solo post-2006)
  const slVacc = document.getElementById('sl-vacc');
  const hint   = document.getElementById('vacc-hint');
  if (estado.año < 2006) {
    slVacc.disabled = true;
    slVacc.style.opacity = '0.35';
    hint.style.color = '#f87171';
    hint.textContent = `⚠️ La vacuna contra el VPH no existía antes de 2006. Avanza el slider de año.`;
  } else {
    slVacc.disabled = false;
    slVacc.style.opacity = '1';
    hint.style.color = '';
    hint.textContent = 'Gardasil® (2006) y Cervarix® (2007) protegen contra VPH 16, 18 y otros.';
  }

  // Actualizar hitos resaltados
  actualizarHitos();

  // Recalcular todo
  calcularSerieHistorica();

  // Actualizar KPIs globales
  const snap = snapshotGlobal(estado.año, estado.vaccSlider, estado.screenSlider);
  actualizarKPIs(snap);

  // Actualizar coropleta del mapa
  actualizarCoropleta();

  // Actualizar panel de región si hay una seleccionada
  if (estado.regionActiva) seleccionarRegion(estado.regionActiva);

  // Actualizar gráfico
  actualizarGrafico();
}

/**
 * Actualiza el degradado fill de los sliders CSS.
 */
function actualizarFillSliders() {
  const sliders = [
    { el: document.getElementById('sl-year'),   min: 1950, max: 2026, val: estado.año },
    { el: document.getElementById('sl-vacc'),   min: 0,    max: 100,  val: estado.vaccSlider },
    { el: document.getElementById('sl-screen'), min: 0,    max: 100,  val: estado.screenSlider },
  ];
  sliders.forEach(({ el, min, max, val }) => {
    if (!el) return;
    const pct = ((val - min) / (max - min)) * 100;
    el.style.setProperty('--pct', pct + '%');
  });
}

/**
 * Actualiza el badge de fase histórica en la navbar.
 */
function actualizarFase() {
  const badge = document.getElementById('phase-badge');
  const text  = document.getElementById('phase-text');
  const era   = document.getElementById('nav-era');
  const año   = estado.año;

  if (año < 1963) {
    badge.className = 'phase-badge';
    text.textContent = 'Expansión Silenciosa';
    era.textContent = 'Sin Diagnóstico Moderno';
  } else if (año < 1988) {
    badge.className = 'phase-badge';
    text.textContent = 'Era Papanicolaou';
    era.textContent = 'Detección Temprana';
  } else if (año < 2006) {
    badge.className = 'phase-badge';
    text.textContent = 'Pre-Vacuna';
    era.textContent = 'Tamizaje Global';
  } else if (año < 2015) {
    badge.className = 'phase-badge phase-vaccine';
    text.textContent = 'Inicio Vacunación';
    era.textContent = 'Era Gardasil®';
  } else {
    badge.className = 'phase-badge phase-modern';
    text.textContent = 'Inmunización Global';
    era.textContent = 'Estrategia OMS 90-70-90';
  }
}

/**
 * Actualiza los pills de hitos históricos en el slider de año.
 */
function actualizarHitos() {
  const cont = document.getElementById('milestone-row');
  if (!cont) return;

  cont.innerHTML = HITOS.map(h => `
    <span class="milestone ${estado.año >= h.año ? 'hit' : ''}"
          title="${h.texto}">
      ${h.icono} ${h.año}
    </span>
  `).join('');
}

/* ═══════════════════════════════════════════════════════════════
   5. KPIs — MÉTRICAS GLOBALES
═══════════════════════════════════════════════════════════════ */

/**
 * Actualiza los cuatro KPIs del panel lateral.
 *
 * @param {Object} snap - Snapshot global {prevGlobal, cancerGlobal, immune, muertesEvitadas}
 */
function actualizarKPIs(snap) {
  if (!snap) return;

  animarValorKPI('kpi-prevalence', snap.prevGlobal.toFixed(1) + ' %');
  animarValorKPI('kpi-cancer',     snap.cancerGlobal.toFixed(0));
  animarValorKPI('kpi-immune',     snap.immune.toFixed(1) + ' %');
  animarValorKPI('kpi-saved',      snap.muertesEvitadas.toFixed(1));
}

/**
 * Anima el cambio de valor en un KPI (flash de brillo).
 *
 * @param {string} id  - ID del elemento
 * @param {string} val - Nuevo valor textual
 */
function animarValorKPI(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = val;
  el.style.transition = 'none';
  el.style.textShadow = '0 0 12px rgba(192,132,252,0.8)';
  setTimeout(() => { el.style.transition = 'text-shadow 0.5s ease'; el.style.textShadow = ''; }, 200);
}

/* ═══════════════════════════════════════════════════════════════
   6. GRÁFICO — Chart.js Tendencia Epidemiológica 1950–2026
═══════════════════════════════════════════════════════════════ */

let chartInstance = null;

/**
 * Construye o actualiza el gráfico de líneas con tres datasets:
 *  1. Prevalencia global (%)
 *  2. Casos de cáncer cervicouterino (miles/año)
 *  3. Porcentaje de población inmunizada
 *
 * Incluye una línea vertical marcando el año seleccionado
 * mediante un plugin inline de Chart.js.
 */
function actualizarGrafico() {
  const ctx = document.getElementById('epiChart')?.getContext('2d');
  if (!ctx) return;

  const años    = estado.serieHistorica.map(s => s.año);
  const prevArr = estado.serieHistorica.map(s => s.prevGlobal);
  const cancArr = estado.serieHistorica.map(s => s.cancerGlobal);
  const immArr  = estado.serieHistorica.map(s => s.immune);

  const datasets = [
    {
      label:           'Prevalencia (%)',
      data:            prevArr,
      borderColor:     '#c084fc',
      backgroundColor: 'rgba(192,132,252,0.08)',
      borderWidth:     2,
      pointRadius:     0,
      tension:         0.4,
      fill:            false,
      yAxisID:         'yLeft',
    },
    {
      label:           'Cáncer (miles/año)',
      data:            cancArr,
      borderColor:     '#f472b6',
      backgroundColor: 'rgba(244,114,182,0.08)',
      borderWidth:     2,
      pointRadius:     0,
      tension:         0.4,
      fill:            false,
      yAxisID:         'yRight',
    },
    {
      label:           'Inmunizados (%)',
      data:            immArr,
      borderColor:     '#34d399',
      backgroundColor: 'rgba(52,211,153,0.08)',
      borderWidth:     1.5,
      borderDash:      [5, 3],
      pointRadius:     0,
      tension:         0.4,
      fill:            false,
      yAxisID:         'yLeft',
    },
  ];

  // Plugin: línea vertical del año actual
  const lineaAñoPlugin = {
    id: 'lineaAño',
    afterDraw(chart) {
      const idx = estado.año - 1950;
      const meta = chart.getDatasetMeta(0);
      if (!meta?.data?.[idx]) return;
      const x = meta.data[idx].x;
      const { ctx: c, chartArea: { top, bottom } } = chart;
      c.save();
      c.beginPath();
      c.setLineDash([4, 4]);
      c.strokeStyle = 'rgba(34,211,238,0.5)';
      c.lineWidth = 1.5;
      c.moveTo(x, top);
      c.lineTo(x, bottom);
      c.stroke();
      // Punto luminoso en el eje X
      c.beginPath();
      c.arc(x, bottom, 4, 0, Math.PI * 2);
      c.fillStyle = '#22d3ee';
      c.fill();
      c.restore();
    },
  };

  if (chartInstance) {
    // Actualizar datos sin recrear
    chartInstance.data.datasets.forEach((ds, i) => { ds.data = datasets[i].data; });
    chartInstance.update('none');
    return;
  }

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels: años, datasets },
    options: {
      responsive:          true,
      maintainAspectRatio: false,
      interaction:         { mode: 'index', intersect: false },
      scales: {
        x: {
          ticks: {
            color:         '#3a4155',
            font:          { size: 9 },
            maxRotation:   0,
            autoSkip:      true,
            maxTicksLimit: 8,
          },
          grid: { color: 'rgba(255,255,255,0.03)' },
        },
        yLeft: {
          position: 'left',
          ticks: { color: '#3a4155', font: { size: 9 }, callback: v => v + '%' },
          grid: { color: 'rgba(255,255,255,0.03)' },
          min: 0,
        },
        yRight: {
          position: 'right',
          ticks: { color: '#3a4155', font: { size: 9 }, callback: v => v + 'K' },
          grid: { drawOnChartArea: false },
          min: 0,
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(5,8,16,0.95)',
          borderColor:     'rgba(192,132,252,0.2)',
          borderWidth:     1,
          titleColor:      '#eef0ff',
          bodyColor:       '#7b85a0',
          padding:         8,
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y}`,
          },
        },
      },
      animation: { duration: 0 },
    },
    plugins: [lineaAñoPlugin],
  });
}

/* ═══════════════════════════════════════════════════════════════
   7. REPRODUCCIÓN AUTOMÁTICA — Play / Pause
═══════════════════════════════════════════════════════════════ */

let playInterval = null;
let isPlaying    = false;

/**
 * Alterna reproducción automática del slider de años.
 * Avanza 1 año cada 110 ms (≈ 70 años en ~7 segundos).
 */
function togglePlay() {
  isPlaying ? pausar() : reproducir();
}

function reproducir() {
  isPlaying = true;
  const btn = document.getElementById('btn-play');
  const icon = document.getElementById('play-icon');
  const label = document.getElementById('play-label');
  btn?.classList.add('playing');
  if (icon) icon.className = 'fa-solid fa-pause';
  if (label) label.textContent = 'Pausar';

  // Si está al final, reiniciar al inicio
  if (estado.año >= 2026) {
    document.getElementById('sl-year').value = '1950';
    estado.año = 1950;
  }

  playInterval = setInterval(() => {
    const sl = document.getElementById('sl-year');
    if (!sl) { pausar(); return; }
    let nuevoAño = parseInt(sl.value, 10) + 1;
    if (nuevoAño > 2026) { nuevoAño = 2026; pausar(); }
    sl.value = nuevoAño;
    onControl();
  }, 110);
}

function pausar() {
  isPlaying = false;
  clearInterval(playInterval);
  const btn = document.getElementById('btn-play');
  const icon = document.getElementById('play-icon');
  const label = document.getElementById('play-label');
  btn?.classList.remove('playing');
  if (icon) icon.className = 'fa-solid fa-play';
  if (label) label.textContent = 'Reproducir Historia';
}

/**
 * Reinicia la simulación a los valores por defecto (1950).
 */
function resetSim() {
  pausar();
  document.getElementById('sl-year').value   = '1950';
  document.getElementById('sl-vacc').value   = '0';
  document.getElementById('sl-screen').value = '20';
  onControl();
}

/* ═══════════════════════════════════════════════════════════════
   8. INICIALIZACIÓN
═══════════════════════════════════════════════════════════════ */

window.addEventListener('DOMContentLoaded', () => {
  // Inicializar el mapa Leaflet
  initMapa();

  // Calcular primera serie y actualizar toda la UI
  onControl();
});
