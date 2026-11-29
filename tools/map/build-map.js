// Genera la geometría del mapa y la inyecta en ../../index.html entre los marcadores
//   /* @@MAP_DATA_START */ ... /* @@MAP_DATA_END */
// Uso: cd tools/map && npm install && npm run build
// Datos: world-atlas (Natural Earth 1:50m, dominio público). Fronteras de 1939 aprox.
'use strict';
const fs = require('fs');
const path = require('path');
const d3 = require('d3-geo');
const { Delaunay } = require('d3-delaunay');
const pc = require('polygon-clipping');
const topojson = require('topojson-client');
const simplify = require('topojson-simplify');
const { GROUPS, DODECANESE_BOX, REGIONS, SEA_ZONES, STATE_DATA } = require('./regions');

const W = 1000, H = 800;
const OUT_HTML = process.env.OUT_HTML || path.join(__dirname, '..', '..', 'index.html');
const SIMPLIFY_QUANTILE = Number(process.env.SIMPLIFY_Q || 0.35);

// ---------- 1. Fuente simplificada (preserva fronteras compartidas) ----------
let world = JSON.parse(JSON.stringify(require('world-atlas/countries-50m.json')));
world = simplify.presimplify(world, simplify.sphericalTriangleArea);
world = simplify.simplify(world, simplify.quantile(world, SIMPLIFY_QUANTILE));
const countries = topojson.feature(world, world.objects.countries).features;

// ---------- 2. Proyección ----------
const projection = d3.geoConicConformal().rotate([-15, 0]).parallels([40, 62])
  .fitExtent([[0, 0], [W, H]], { type: 'MultiPoint', coordinates: [
    [-10.5, 36], [-10.5, 53], [-7, 58.5], [44, 42], [44, 62], [25, 71], [-5, 31.5], [13, 30], [22, 30], [33, 30.5] ] });
const P = (lonlat) => projection(lonlat);

const RECT = [[[0, 0], [W, 0], [W, H], [0, H], [0, 0]]];

function projectFeature(f) {
  const g = f.geometry;
  if (!g) return [];
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const out = [];
  for (const poly of polys) {
    let minLon = 999, maxLon = -999, minLat = 999, maxLat = -999;
    for (const [lon, lat] of poly[0]) {
      minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
      minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
    }
    if (maxLon < -35 || minLon > 65 || maxLat < 20 || minLat > 78) continue;
    out.push(poly.map(ring => ring.map(P)));
  }
  if (!out.length) return [];
  return pc.intersection(out, RECT);
}

const countryGeom = {};
for (const f of countries) {
  const g = projectFeature(f);
  if (g.length) countryGeom[f.properties.name] = g;
}

function unionAll(list) {
  const nonEmpty = list.filter(g => g && g.length);
  if (!nonEmpty.length) return [];
  return pc.union(...nonEmpty);
}

function boxPoly([x0, y0, x1, y1], n = 12) {
  const pts = [];
  for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, y0]);
  for (let i = 0; i < n; i++) pts.push([x1, y0 + (y1 - y0) * i / n]);
  for (let i = 0; i < n; i++) pts.push([x1 - (x1 - x0) * i / n, y1]);
  for (let i = 0; i < n; i++) pts.push([x0, y1 - (y1 - y0) * i / n]);
  pts.push(pts[0]);
  return [[pts.map(P)]];
}

// ---------- 3. Máscaras por grupo ----------
const masks = {};
for (const [g, names] of Object.entries(GROUPS)) {
  for (const n of names) if (!countryGeom[n]) console.warn('País sin geometría en el recorte:', n);
  masks[g] = unionAll(names.map(n => countryGeom[n]));
}
const dodBox = boxPoly(DODECANESE_BOX);
masks.DOD = pc.intersection(masks.DOD, dodBox);
masks.GRE = pc.difference(masks.GRE, dodBox);

// ---------- 4. Regiones por Voronoi dentro de cada máscara ----------
function voronoiSplit(items, mask) {
  // items: [{key, seeds:[[lon,lat]...]}]  -> {key: multipolygon}
  const pts = [], owner = [];
  for (const it of items) for (const s of it.seeds) { pts.push(P(s)); owner.push(it.key); }
  const result = {};
  if (items.length === 1) { result[items[0].key] = mask; return result; }
  const vor = Delaunay.from(pts).voronoi([-3000, -3000, 4000, 4000]);
  const pieces = {};
  pts.forEach((_, i) => {
    const cell = vor.cellPolygon(i);
    if (!cell) return;
    const part = pc.intersection([[cell]], mask);
    if (part.length) (pieces[owner[i]] ||= []).push(part);
  });
  for (const [k, list] of Object.entries(pieces)) result[k] = unionAll(list);
  return result;
}

const regionGeom = {};
for (const g of Object.keys(GROUPS)) {
  const items = REGIONS.filter(r => r.group === g).map(r => ({ key: r.id, seeds: r.seeds }));
  if (!items.length) continue;
  Object.assign(regionGeom, voronoiSplit(items, masks[g]));
}
for (const r of REGIONS) if (!regionGeom[r.id] || !regionGeom[r.id].length) throw new Error('Región sin geometría: ' + r.id);

// ---------- 5. Tierra sin asignar y mar ----------
const allLand = unionAll(Object.values(countryGeom));
const assigned = unionAll(Object.values(masks));
const otherLand = pc.difference(allLand, assigned);

function pointInRing(pt, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function pointInPoly(pt, poly) {
  if (!pointInRing(pt, poly[0])) return false;
  for (let h = 1; h < poly.length; h++) if (pointInRing(pt, poly[h])) return false;
  return true;
}

const oceanAll = pc.difference(RECT, allLand);
const liveSeeds = SEA_ZONES.filter(z => z.id).flatMap(z => z.seeds.map(P));
const ocean = oceanAll.filter(poly => liveSeeds.some(s => pointInPoly(s, poly))); // descarta lagos
const seaGeom = voronoiSplit(SEA_ZONES.map(z => ({ key: z.id || '_none', seeds: z.seeds })), ocean);
delete seaGeom._none;

// ---------- 6. Utilidades geométricas ----------
const round = (v) => Math.round(v * 10) / 10;
function cleanRing(ring) {
  const out = [];
  for (const p of ring) {
    const q = [round(p[0]), round(p[1])];
    const last = out[out.length - 1];
    if (!last || last[0] !== q[0] || last[1] !== q[1]) out.push(q);
  }
  if (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
  return out;
}
function toPath(mp) {
  let d = '';
  for (const poly of mp) for (const ring of poly) {
    const r = cleanRing(ring);
    if (r.length < 3) continue;
    d += 'M' + r.map(p => p[0] + ' ' + p[1]).join('L') + 'Z';
  }
  return d;
}
function ringArea(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return a / 2; }
function polyArea(poly) { return Math.abs(ringArea(poly[0])) - poly.slice(1).reduce((s, h) => s + Math.abs(ringArea(h)), 0); }
function mpArea(mp) { return mp.reduce((s, p) => s + polyArea(p), 0); }
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const x = a[0] + t * dx, y = a[1] + t * dy;
  return Math.hypot(p[0] - x, p[1] - y);
}
// Punto de etiqueta: el punto interior más alejado del borde (búsqueda en rejilla).
function labelPoint(mp) {
  let best = null;
  const biggest = mp.reduce((a, b) => (polyArea(b) > polyArea(a) ? b : a));
  const xs = biggest[0].map(p => p[0]), ys = biggest[0].map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const N = 40;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const pt = [x0 + (x1 - x0) * i / N, y0 + (y1 - y0) * j / N];
    if (!pointInPoly(pt, biggest)) continue;
    let d = Infinity;
    for (const ring of biggest) for (let k = 0; k < ring.length - 1; k++) d = Math.min(d, segDist(pt, ring[k], ring[k + 1]));
    if (!best || d > best.d) best = { pt, d };
  }
  return best ? { x: round(best.pt[0]), y: round(best.pt[1]) } : { x: round((x0 + x1) / 2), y: round((y0 + y1) / 2) };
}

// Segmentos de borde de cada feature
function segments(mp) {
  const segs = [];
  for (const poly of mp) for (const ring of poly) for (let i = 0; i < ring.length - 1; i++) segs.push([ring[i], ring[i + 1]]);
  return segs;
}
// Rejilla espacial para buscar segmentos cercanos
function buildIndex(features) {
  const cell = 10, grid = new Map();
  features.forEach((f, fi) => f.segs.forEach((s, si) => {
    const xa = Math.floor(Math.min(s[0][0], s[1][0]) / cell), xb = Math.floor(Math.max(s[0][0], s[1][0]) / cell);
    const ya = Math.floor(Math.min(s[0][1], s[1][1]) / cell), yb = Math.floor(Math.max(s[0][1], s[1][1]) / cell);
    for (let x = xa; x <= xb; x++) for (let y = ya; y <= yb; y++) {
      const k = x + ',' + y;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push([fi, si]);
    }
  }));
  return { cell, grid };
}

// ---------- 7. Vecindad y bordes compartidos ----------
const features = [
  ...REGIONS.map(r => ({ kind: 'region', id: r.id, mp: regionGeom[r.id] })),
  ...Object.entries(seaGeom).map(([id, mp]) => ({ kind: 'sea', id, mp }))
];
features.forEach(f => { f.segs = segments(f.mp); });
const index = buildIndex(features);
const shared = new Map(); // "i|j" -> {len, segs:[]}
features.forEach((f, fi) => {
  f.segs.forEach(s => {
    const mid = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2];
    const key = Math.floor(mid[0] / index.cell) + ',' + Math.floor(mid[1] / index.cell);
    const cands = index.grid.get(key) || [];
    const hit = new Set();
    for (const [gi, si] of cands) {
      if (gi === fi || hit.has(gi)) continue;
      const t = features[gi].segs[si];
      if (segDist(mid, t[0], t[1]) < 0.05) {
        hit.add(gi);
        if (fi < gi) {
          const k = fi + '|' + gi;
          if (!shared.has(k)) shared.set(k, { len: 0, segs: [] });
          const e = shared.get(k);
          e.len += Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
          e.segs.push(s);
        }
      }
    }
  });
});

const neighbors = {}, seaAdj = {}, seaNeighbors = {}, borderPairs = [];
for (const f of features) { if (f.kind === 'region') { neighbors[f.id] = []; seaAdj[f.id] = []; } else seaNeighbors[f.id] = []; }
for (const [k, e] of shared) {
  if (e.len < 0.8) continue;
  const [i, j] = k.split('|').map(Number);
  const a = features[i], b = features[j];
  if (a.kind === 'region' && b.kind === 'region') {
    neighbors[a.id].push(b.id); neighbors[b.id].push(a.id);
    // une segmentos consecutivos en polilíneas
    let d = '', last = null;
    for (const s of e.segs) {
      const p0 = s[0].map(round), p1 = s[1].map(round);
      if (!last || last[0] !== p0[0] || last[1] !== p0[1]) d += 'M' + p0[0] + ' ' + p0[1];
      d += 'L' + p1[0] + ' ' + p1[1];
      last = p1;
    }
    borderPairs.push([a.id, b.id, d]);
  } else if (a.kind === 'sea' && b.kind === 'sea') {
    seaNeighbors[a.id].push(b.id); seaNeighbors[b.id].push(a.id);
  } else {
    const [r, s] = a.kind === 'region' ? [a, b] : [b, a];
    seaAdj[r.id].push(s.id);
  }
}
// Mares conectados por estrechos que el recorte no une
const addSeaLink = (a, b) => { if (!seaNeighbors[a].includes(b)) { seaNeighbors[a].push(b); seaNeighbors[b].push(a); } };
addSeaLink('EAST_MED', 'BLACK_SEA');   // Bósforo / Dardanelos
addSeaLink('WEST_MED', 'NORTH_ATLANTIC'); // Gibraltar

// ---------- 8. Salida ----------
const sd = (id) => { if (!STATE_DATA[id]) throw new Error('Falta STATE_DATA: ' + id); return STATE_DATA[id]; };
const regionsOut = REGIONS.map(r => {
  const mp = regionGeom[r.id];
  const obj = {
    id: r.id, name: r.name, ownerCountry: r.owner, coreOf: r.core, vp: sd(r.id)[0],
    coast: seaAdj[r.id].length > 0, population: sd(r.id)[1],
    resources: { steel: r.res[0], oil: r.res[1], aluminium: sd(r.id)[6], chromium: sd(r.id)[7], tungsten: sd(r.id)[8], rubber: 0 },
    buildings: { civFactories: sd(r.id)[2], milFactories: sd(r.id)[3], dockyards: sd(r.id)[4], infrastructure: sd(r.id)[5] },
    neighbors: neighbors[r.id].sort(), seaZones: seaAdj[r.id].sort(),
    labelAt: labelPoint(mp), area: Math.round(mpArea(mp)),
    polygon: toPath(mp)
  };
  return obj;
});
const seasOut = SEA_ZONES.filter(z => z.id).map(z => ({
  id: z.id, name: z.name, labelAt: labelPoint(seaGeom[z.id]),
  neighbors: seaNeighbors[z.id].sort(),
  coastalRegions: REGIONS.filter(r => seaAdj[r.id].includes(z.id)).map(r => r.id),
  polygon: toPath(seaGeom[z.id])
}));

const lines = [];
lines.push('/* @@MAP_DATA_START */');
lines.push('// GENERADO por tools/map/build-map.js — no editar la geometría a mano.');
lines.push('// Fronteras de 1939 aprox. (polígonos simplificados de Natural Earth, dominio público).');
lines.push('// Campos de juego (ownerCountry, coreOf, vp, resources) se editan en tools/map/regions.js o aquí.');
lines.push('const MAP_SIZE = { width: ' + W + ', height: ' + H + ' };');
lines.push('const REGIONS_DATA = [');
for (const r of regionsOut) lines.push('  ' + JSON.stringify(r) + ',');
lines.push('];');
lines.push('const SEA_ZONES_DATA = [');
for (const s of seasOut) lines.push('  ' + JSON.stringify(s) + ',');
lines.push('];');
lines.push('// Bordes compartidos entre regiones vecinas: [regiónA, regiónB, path]. Se dibujan gruesos si cambian de país.');
lines.push('const BORDER_SEGMENTS = [');
for (const b of borderPairs) lines.push('  ' + JSON.stringify(b) + ',');
lines.push('];');
lines.push('// Tierra fuera del recorte jugable (decorativa).');
lines.push('const OTHER_LAND_PATH = ' + JSON.stringify(toPath(otherLand)) + ';');
lines.push('/* @@MAP_DATA_END */');
const block = lines.join('\n');

const html = fs.readFileSync(OUT_HTML, 'utf8');
const re = /\/\* @@MAP_DATA_START \*\/[\s\S]*?\/\* @@MAP_DATA_END \*\//;
if (!re.test(html)) throw new Error('No se encontraron los marcadores @@MAP_DATA en index.html');
fs.writeFileSync(OUT_HTML, html.replace(re, () => block));

const pts = regionsOut.reduce((s, r) => s + (r.polygon.match(/[ML]/g) || []).length, 0);
console.log(`Regiones: ${regionsOut.length}, mares: ${seasOut.length}, bordes: ${borderPairs.length}, puntos en regiones: ${pts}, tamaño bloque: ${(block.length / 1024).toFixed(1)} KB`);
const lonely = regionsOut.filter(r => !r.neighbors.length && !r.seaZones.length).map(r => r.id);
if (lonely.length) console.warn('Regiones aisladas:', lonely);
