<template>
  <div class="relative h-full w-full">
    <div ref="mapEl" class="h-full w-full"></div>
  </div>
</template>

<script setup>
/**
 * Araç sahibinin Genel Bakış'ındaki küçük "Şu anki rota" haritası:
 * yükleme → teslim yolu (OSRM; olmazsa düz çizgi), gidilen kısım koyu, aracın anlık konumu.
 * Konum değişince işaret kayarak ilerler; harita rotaya sığdırılır.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const props = defineProps({
  /** { lat, lng } */
  from: { type: Object, default: null },
  to: { type: Object, default: null },
  live: { type: Object, default: null },
});

const mapEl = ref(null);
let map = null;
let routeLayer = null;
let vehicleMarker = null;
let fullLine = [];
let routeKey = '';

const ll = (p) => (p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) ? [+p.lat, +p.lng] : null);

const routeCache = new Map();
async function routeLine(a, b) {
  const key = `${a.join(',')};${b.join(',')}`;
  if (routeCache.has(key)) return routeCache.get(key);
  let line = [a, b];
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=simplified&geometries=geojson`;
    const coords = (await (await fetch(url)).json())?.routes?.[0]?.geometry?.coordinates;
    if (Array.isArray(coords) && coords.length > 1) line = coords.map(([lng, lat]) => [lat, lng]);
  } catch (_) {
    /* düz çizgi */
  }
  routeCache.set(key, line);
  return line;
}

/** Rotada araca en yakın nokta: gidilen / kalan kısımları ayırmak için */
function splitAt(line, p) {
  if (!p || line.length < 2) return [[], line];
  let best = 0;
  let bestD = Infinity;
  line.forEach(([a, b], i) => {
    const d = (a - p[0]) ** 2 + (b - p[1]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return [[...line.slice(0, best + 1), p], [p, ...line.slice(best + 1)]];
}

const pinIcon = (color) =>
  L.divIcon({
    className: '',
    html: `<span style="display:block;width:14px;height:14px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });

const truckIcon = L.divIcon({
  className: '',
  html: `<span class="vrm-truck"><span class="vrm-pulse"></span><span class="vrm-dot"><i class="pi pi-truck"></i></span></span>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

function drawSegments() {
  if (!map || !routeLayer) return;
  routeLayer.clearLayers();
  const a = ll(props.from);
  const b = ll(props.to);
  if (!a || !b) return;
  const p = ll(props.live);
  const [done, rest] = splitAt(fullLine.length ? fullLine : [a, b], p);
  L.polyline(rest, { color: '#00A0AE', weight: 4, opacity: 0.45, dashArray: '6 7' }).addTo(routeLayer);
  if (done.length > 1) L.polyline(done, { color: '#00A0AE', weight: 5, opacity: 1 }).addTo(routeLayer);
  L.marker(a, { icon: pinIcon('#00A0AE'), interactive: false }).addTo(routeLayer);
  L.marker(b, { icon: pinIcon('#FF4F6D'), interactive: false }).addTo(routeLayer);
}

/** Araç işaretini yeni konuma yumuşakça kaydırır */
let anim = 0;
function moveVehicle() {
  const p = ll(props.live) ?? ll(props.from);
  if (!map || !p) return;
  if (!vehicleMarker) {
    vehicleMarker = L.marker(p, { icon: truckIcon, zIndexOffset: 1000, interactive: false }).addTo(map);
    return;
  }
  cancelAnimationFrame(anim);
  const start = vehicleMarker.getLatLng();
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 900);
    const e = 1 - (1 - k) ** 3;
    vehicleMarker.setLatLng([start.lat + (p[0] - start.lat) * e, start.lng + (p[1] - start.lng) * e]);
    if (k < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}

function fit() {
  const pts = [ll(props.from), ll(props.to), ll(props.live)].filter(Boolean);
  if (!map || !pts.length) return;
  map.fitBounds(L.latLngBounds(pts), { padding: [22, 22], maxZoom: 9 });
}

async function loadRoute() {
  const a = ll(props.from);
  const b = ll(props.to);
  const key = a && b ? `${a};${b}` : '';
  if (key === routeKey) return;
  routeKey = key;
  fullLine = [];
  drawSegments();
  fit();
  if (!a || !b) return;
  const line = await routeLine(a, b);
  if (routeKey !== key) return;
  fullLine = line;
  drawSegments();
}

watch(() => [props.from, props.to], () => {
  loadRoute();
});
watch(
  () => props.live,
  () => {
    drawSegments();
    moveVehicle();
  }
);

let resizeObs = null;
onMounted(() => {
  map = L.map(mapEl.value, { zoomControl: false, attributionControl: false, zoomSnap: 0.25 }).setView([39, 35], 5);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
  routeLayer = L.layerGroup().addTo(map);
  loadRoute();
  moveVehicle();
  resizeObs = new ResizeObserver(() => map?.invalidateSize());
  resizeObs.observe(mapEl.value);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(anim);
  resizeObs?.disconnect();
  map?.remove();
  map = null;
  vehicleMarker = null;
});
</script>

<style>
.vrm-truck {
  position: relative;
  display: block;
  width: 34px;
  height: 34px;
}
.vrm-dot {
  position: absolute;
  inset: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  background: #00a0ae;
  color: #fff;
  font-size: 12px;
  border: 2px solid #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
}
.vrm-pulse {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: rgba(0, 160, 174, 0.35);
  animation: vrm-pulse 1.8s ease-out infinite;
}
@keyframes vrm-pulse {
  from {
    transform: scale(0.6);
    opacity: 1;
  }
  to {
    transform: scale(1.6);
    opacity: 0;
  }
}
</style>
