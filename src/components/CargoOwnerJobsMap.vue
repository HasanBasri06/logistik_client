<template>
  <section class="relative flex-1 min-h-[560px] rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-sm">
    <div ref="mapEl" class="absolute inset-0 z-0" />

    <!-- Üst bilgi şeridi -->
    <div class="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
      <div class="pointer-events-auto rounded-xl bg-white/95 backdrop-blur px-4 py-2.5 shadow-md border border-gray-100">
        <p class="text-sm font-bold text-gray-900 flex items-center gap-2">
          Yüklerim nerede?
          <span
            v-if="onRoadCount"
            class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold"
            :class="liveConnected ? 'bg-secondary/10 text-secondary' : 'bg-gray-100 text-gray-500'"
            :title="liveConnected ? 'Araç konumları anlık güncelleniyor' : 'Canlı bağlantı yok, konumlar periyodik yenileniyor'"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="liveConnected ? 'bg-secondary animate-pulse' : 'bg-gray-400'"></span>
            {{ liveConnected ? 'CANLI' : 'Periyodik' }}
          </span>
        </p>
        <p class="text-xs text-gray-500">
          <template v-if="loading && !items.length">Yükleniyor…</template>
          <template v-else-if="loadError">İlanlar yüklenemedi</template>
          <template v-else>{{ onRoadCount }} yolda · {{ jobCount - onRoadCount }} başlamadı · {{ listingCount }} teklif bekleyen ilan</template>
        </p>
      </div>
      <div
        class="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl bg-white/95 backdrop-blur px-3 py-2 shadow-md border border-gray-100 text-[11px] text-gray-600"
        :class="{ 'lg:mr-[21rem]': selected }"
      >
        <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-secondary"></span>Yoldaki araç (canlı)</span>
        <span v-if="items.length" class="flex items-center gap-1.5">
          <span class="w-4 h-1 rounded-full" style="background: linear-gradient(90deg, #2563eb, #16a34a, #9333ea, #ea580c)"></span>Rota (her ilan ayrı renk)
        </span>
        <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>Teklif bekleyen yük</span>
        <span v-if="selected || jobCount" class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-gray-800"></span>Teslim</span>
      </div>
    </div>

    <!-- Hiç ilan yoksa -->
    <div
      v-if="!loading && !loadError && !items.length"
      class="absolute inset-0 z-10 flex items-center justify-center pointer-events-none"
    >
      <div class="pointer-events-auto rounded-2xl bg-white/95 backdrop-blur px-6 py-5 shadow-lg border border-gray-100 text-center max-w-xs">
        <span class="mx-auto w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
          <i class="pi pi-map text-xl"></i>
        </span>
        <p class="mt-3 text-sm font-semibold text-gray-900">Haritada gösterilecek ilanın yok</p>
        <p class="mt-1 text-xs text-gray-500">Yayındaki ilanların ve yoldaki işlerin burada görünür.</p>
        <RouterLink
          to="/cargo-owner/posts"
          class="mt-3 inline-block px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90"
        >İlanlarıma git</RouterLink>
      </div>
    </div>

    <!-- Sağ detay paneli (kapatılabilir) -->
    <Transition name="detail-panel">
      <aside
        v-if="selected"
        class="absolute z-20 top-3 right-3 left-3 sm:left-auto sm:w-80 bottom-[124px] flex flex-col rounded-2xl bg-white shadow-xl border border-gray-200 overflow-hidden"
        role="dialog"
        aria-label="İlan detayı"
      >
        <div class="shrink-0 px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
          <div class="min-w-0">
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
              :class="statusMeta(selected).cls"
            >
              <i :class="['pi', statusMeta(selected).icon, 'text-[10px]']"></i>{{ statusMeta(selected).label }}
            </span>
            <h3 class="mt-1.5 text-sm font-bold text-gray-900 leading-snug">{{ cityOf(selected.from) }} → {{ cityOf(selected.to) }}</h3>
          </div>
          <button
            type="button"
            class="shrink-0 w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center cursor-pointer"
            aria-label="Kapat"
            @click="closeDetail"
          >
            <i class="pi pi-times text-sm"></i>
          </button>
        </div>

        <div class="flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-4 text-sm">
          <!-- Güzergah -->
          <ol class="relative flex flex-col gap-3 pl-6">
            <span class="absolute left-[7px] top-2 bottom-2 w-0.5 bg-gray-200" aria-hidden="true"></span>
            <li class="relative">
              <span
                class="absolute -left-6 top-1 w-4 h-4 rounded-full border-[3px] border-white shadow"
                :style="{ background: colorOf(selected) }"
              ></span>
              <p class="text-[11px] text-gray-500">Yükleme</p>
              <p class="font-semibold text-gray-900">{{ selected.from || '—' }}</p>
              <p v-if="selected.departure_date || selected.departure_time" class="text-xs text-gray-500">
                <i class="pi pi-calendar text-[10px]"></i>
                {{ [selected.departure_date, shortTime(selected.departure_time)].filter(Boolean).join(' · ') }}
              </p>
            </li>
            <li class="relative">
              <span class="absolute -left-6 top-1 w-4 h-4 rounded-full bg-gray-800 border-[3px] border-white shadow"></span>
              <p class="text-[11px] text-gray-500">Teslim</p>
              <p class="font-semibold text-gray-900">{{ selected.to || '—' }}</p>
              <p v-if="selected.time_arrival" class="text-xs text-gray-500">
                <i class="pi pi-clock text-[10px]"></i> {{ shortTime(selected.time_arrival) }}
              </p>
            </li>
          </ol>

          <!-- Aktif iş: taşıyıcı, araç, ilerleme -->
          <template v-if="selected.kind === 'job'">
            <div class="rounded-xl bg-gray-50 border border-gray-100 p-3 flex items-center gap-3">
              <img
                v-if="selected.driver?.image"
                :src="selected.driver.image"
                :alt="selected.driver?.name"
                class="w-10 h-10 rounded-full object-cover shrink-0"
              />
              <span v-else class="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center shrink-0">
                {{ (selected.driver?.name || '?')[0] }}
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-[11px] text-gray-500">Taşıyıcı</p>
                <p class="font-semibold text-gray-900 truncate">{{ selected.driver?.name || 'Taşıyıcı' }}</p>
                <a
                  v-if="selected.driver?.phone"
                  :href="`tel:${telHref(selected.driver.phone)}`"
                  class="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <i class="pi pi-phone text-[10px]"></i>{{ formatPhone(selected.driver.phone) }}
                </a>
              </div>
              <a
                v-if="selected.driver?.phone"
                :href="`tel:${telHref(selected.driver.phone)}`"
                class="shrink-0 w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary/90"
                aria-label="Taşıyıcıyı ara"
                title="Ara"
              >
                <i class="pi pi-phone text-sm"></i>
              </a>
            </div>
            <div v-if="selected.car" class="flex items-center gap-3">
              <img v-if="selected.car.image" :src="selected.car.image" :alt="selected.car.name" class="w-16 h-12 object-contain shrink-0" />
              <div class="min-w-0">
                <p class="text-[11px] text-gray-500">Araç</p>
                <p class="font-semibold text-gray-900 truncate">
                  {{ selected.car.name }}<template v-if="selected.car.detail"> / {{ selected.car.detail }}</template>
                </p>
              </div>
            </div>
            <div>
              <div class="flex items-center justify-between text-xs text-gray-600 mb-1">
                <span>{{ selected.started_at ? (selected.current_city ? `${selected.current_city} civarında` : 'Yolda') : 'Henüz yola çıkmadı' }}</span>
                <span class="font-semibold">%{{ Math.round(selected.progress || 0) }}</span>
              </div>
              <div class="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div class="h-full bg-primary rounded-full transition-all duration-700" :style="{ width: `${Math.round(selected.progress || 0)}%` }"></div>
              </div>
              <p v-if="selected.started_at && selected.live_point?.at" class="mt-1.5 text-[11px] text-gray-500">
                <i class="pi pi-map-marker text-[10px]"></i> Son konum {{ relTime(selected.live_point.at) }}
              </p>
              <p v-else-if="selected.started_at" class="mt-1.5 text-[11px] text-gray-500">Araçtan ilk konum bekleniyor…</p>
            </div>
            <button
              v-if="selected.started_at"
              type="button"
              class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
              :class="follow ? 'border-secondary bg-secondary/10 text-secondary' : 'border-gray-200 text-gray-700 hover:bg-gray-50'"
              @click="toggleFollow"
            >
              <i class="pi pi-compass text-xs"></i>{{ follow ? 'Araç takip ediliyor' : 'Aracı takip et' }}
            </button>
          </template>

          <!-- Teklif bekleyen ilan -->
          <template v-else>
            <div v-if="selected.vehicles?.length">
              <p class="text-[11px] text-gray-500 mb-1">Araçlar</p>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="v in selected.vehicles"
                  :key="v"
                  class="px-2 py-1 rounded-lg bg-gray-100 text-xs font-medium text-gray-700"
                >{{ v }}</span>
              </div>
            </div>
            <div class="rounded-xl bg-amber-50 border border-amber-100 p-3 flex items-center gap-3">
              <span class="w-10 h-10 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center shrink-0">
                {{ selected.requests_count }}
              </span>
              <p class="text-xs text-amber-800">
                {{ selected.requests_count ? 'teklif geldi. İlanı açıp teklifleri inceleyebilirsin.' : 'Henüz teklif gelmedi.' }}
              </p>
            </div>
          </template>

          <dl class="grid grid-cols-2 gap-3 text-xs">
            <div v-if="selected.weight">
              <dt class="text-gray-500">Ağırlık</dt>
              <dd class="font-semibold text-gray-900">{{ selected.weight }}</dd>
            </div>
            <div>
              <dt class="text-gray-500">Fiyat</dt>
              <dd class="font-semibold text-gray-900">{{ selected.amount ? formatTl(selected.amount) : 'Görüşülecek' }}</dd>
            </div>
          </dl>
        </div>

        <div class="shrink-0 p-3 border-t border-gray-100">
          <RouterLink
            :to="`/product/${selected.slug}`"
            class="block w-full text-center px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90"
          >İlanı aç</RouterLink>
        </div>
      </aside>
    </Transition>

    <!-- Alt ilan karuseli: fareyle tutup sürükle / tekerlekle kaydır (kaydırma çubuğu yok);
         tıklayınca haritada o ilana yakınlaşır ve detay açılır -->
    <div
      v-if="items.length"
      ref="carouselEl"
      class="jobs-carousel absolute bottom-3 left-3 right-3 z-10 flex gap-2 overflow-x-auto select-none"
      :class="dragging ? 'is-dragging' : ''"
      @pointerdown="onCarouselPointerDown"
      @wheel="onCarouselWheel"
      @click.capture="onCarouselClickCapture"
      @dragstart.prevent
    >
      <button
        v-for="it in items"
        :key="it.key"
        type="button"
        class="relative shrink-0 w-64 text-left rounded-xl bg-white/95 backdrop-blur pl-4 pr-3 py-2.5 shadow-md border-2 transition-colors cursor-pointer overflow-hidden"
        :class="selectedKey === it.key ? '' : 'border-transparent'"
        :style="selectedKey === it.key ? { borderColor: colorOf(it) } : null"
        @click="select(it)"
      >
        <!-- Haritadaki rota rengi -->
        <span class="absolute left-0 top-0 bottom-0 w-1.5" :style="{ background: colorOf(it) }" aria-hidden="true"></span>
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs font-semibold text-gray-900 truncate">{{ cityOf(it.from) }} → {{ cityOf(it.to) }}</p>
          <span class="shrink-0 px-1.5 py-0.5 rounded-full text-[10px] font-semibold" :class="statusMeta(it).cls">
            {{ statusMeta(it).short }}
          </span>
        </div>
        <template v-if="it.kind === 'job'">
          <p class="mt-0.5 text-[11px] text-gray-500 truncate">
            {{ it.driver?.name ?? 'Taşıyıcı' }}<template v-if="it.car?.name"> · {{ it.car.name }}</template>
          </p>
          <div class="mt-2 flex items-center gap-2">
            <div class="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div class="h-full bg-primary rounded-full" :style="{ width: `${Math.round(it.progress || 0)}%` }"></div>
            </div>
            <span class="text-[11px] font-semibold text-gray-600">%{{ Math.round(it.progress || 0) }}</span>
          </div>
        </template>
        <template v-else>
          <p class="mt-0.5 text-[11px] text-gray-500 truncate">{{ (it.vehicles || []).join(', ') || 'Araç seçilmedi' }}</p>
          <p class="mt-2 text-[11px] font-semibold text-amber-700">
            <i class="pi pi-tags text-[10px]"></i> {{ it.requests_count }} teklif
            <span v-if="it.departure_date" class="ml-2 font-normal text-gray-500">{{ it.departure_date }}</span>
          </p>
        </template>
      </button>
    </div>
  </section>
</template>

<script setup>
/**
 * Yük sahibi Genel Bakış: yoldaki işler + teklif bekleyen (yayındaki) tüm ilanlar haritada.
 * Aktif işlerin güzergahı (yükleme → teslim) her zaman çizilir; yola çıkan aracın konumu socket'ten
 * (`job.progress`, user.{id} kanalı) anlık gelir, işaret yerinde kayarak ilerler, gidilen yol koyu çizilir.
 * Karuseldeki ya da haritadaki bir ilana tıklanınca o ilana yakınlaşır ve sağda kapatılabilir detay paneli açılır.
 * Veri: GET /shipments/active-routes → routes (aktif işler), listings (teklif bekleyen ilanlar).
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '@/api';
import { useAuthStore } from '@/stores/auth';
import { getEcho } from '@/echo';

const authStore = useAuthStore();

const mapEl = ref(null);
const items = ref([]);
const loading = ref(true);
const loadError = ref(false);
const selectedKey = ref(null);
/** Seçili yoldaki aracı harita ortasında tut (kullanıcı haritayı sürükleyince kapanır) */
const follow = ref(true);
/** Socket bağlı mı (canlı rozet) */
const liveConnected = ref(false);
/** "x dk önce" yazıları için saat */
const now = ref(Date.now());

const selected = computed(() => items.value.find((i) => i.key === selectedKey.value) ?? null);
const jobCount = computed(() => items.value.filter((i) => i.kind === 'job').length);
const listingCount = computed(() => items.value.filter((i) => i.kind === 'listing').length);
const onRoadCount = computed(() => items.value.filter((i) => i.kind === 'job' && i.started_at).length);

let map = null;
/** Araç / yük işaretleri: key → marker */
const markers = new Map();
let markerLayer = null;
/** Tüm ilanların güzergahları (her zaman görünür, seçilen öne çıkar): key → { coords, group, done, rest, ends } */
const jobLines = new Map();
let jobRoutesLayer = null;
let refreshTimer = null;
let refreshTicks = 0;
let clockTimer = null;
let reloadTimer = null;

/**
 * Rotalar karışmasın diye her ilana ayrı renk: palet her açılışta karıştırılır, ilan rengini sayfa
 * açık kaldıkça korur (yenilemede renk değişmez).
 */
const ROUTE_PALETTE = [
  '#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#db2777',
  '#65a30d', '#4f46e5', '#ca8a04', '#0d9488', '#dc2626', '#7c3aed',
].sort(() => Math.random() - 0.5);
const routeColors = new Map();
function colorOf(it) {
  if (!routeColors.has(it.key)) {
    const used = new Set(routeColors.values());
    const free = ROUTE_PALETTE.find((c) => !used.has(c));
    routeColors.set(it.key, free ?? `hsl(${Math.floor(Math.random() * 360)} 70% 45%)`);
  }
  return routeColors.get(it.key);
}
/** Seçili değilken rotalar soluk, seçilen tam opak */
const DIM = 0.3;

const TURKEY_CENTER = [39.0, 35.2];
/** Genel görünüm: tüm Türkiye (açılışta ve detay kapanınca) */
const TURKEY_BOUNDS = L.latLngBounds([36.0, 26.2], [42.0, 44.6]);
const OVERVIEW_PADDING = { paddingTopLeft: [0, 40], paddingBottomRight: [0, 70] };
const SECONDARY = '#FF4F6D';
const AMBER = '#F59E0B';
const DARK = '#1f2937';
const GRAY = '#6b7280';

const dot = (color, size = 16) =>
  L.divIcon({
    className: '',
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:pointer"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

const truckHtml = (color) =>
  `<span style="position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);color:#fff;cursor:pointer"><i class="pi pi-truck" style="font-size:14px"></i></span>`;

/** Yoldaki araç: nabız halkalı */
const liveTruckIcon = L.divIcon({
  className: '',
  html: `<span class="cojm-live-pulse"></span>${truckHtml(SECONDARY)}`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

/** Taşıyıcı belli ama yola çıkmadı: yükleme noktasında gri araç */
const idleTruckIcon = L.divIcon({
  className: '',
  html: truckHtml(GRAY),
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const packageIcon = L.divIcon({
  className: '',
  html: `<span style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:${AMBER};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);color:#fff;cursor:pointer"><i class="pi pi-box" style="font-size:13px"></i></span>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const ll = (p) => (p && p.lat != null && p.lng != null ? [Number(p.lat), Number(p.lng)] : null);

function cityOf(label) {
  return String(label ?? '').split(' / ')[0] || '—';
}

function shortTime(t) {
  return t ? String(t).slice(0, 5) : '';
}

/** 5xx xxx xx xx → "0532 123 45 67" */
function formatPhone(p) {
  const d = String(p ?? '').replace(/\D/g, '').replace(/^90(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (d.length !== 10) return String(p ?? '');
  return `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}`;
}

/** Arama bağlantısı: +90 ile */
function telHref(p) {
  const d = String(p ?? '').replace(/\D/g, '').replace(/^90(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  return d.length === 10 ? `+90${d}` : String(p ?? '');
}

function formatTl(v) {
  return `${Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ₺`;
}

/** "az önce", "3 dk önce", "2 sa önce" */
function relTime(iso) {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return '';
  const sec = Math.max(0, Math.round((now.value - t) / 1000));
  if (sec < 45) return 'az önce';
  if (sec < 3600) return `${Math.round(sec / 60)} dk önce`;
  if (sec < 86400) return `${Math.round(sec / 3600)} sa önce`;
  return `${Math.round(sec / 86400)} gün önce`;
}

function statusMeta(it) {
  if (it.kind === 'listing') {
    return { label: 'Teklif bekliyor', short: 'Teklif bekliyor', icon: 'pi-hourglass', cls: 'bg-amber-100 text-amber-800' };
  }
  if (it.started_at) return { label: 'Yolda · canlı takip', short: 'Yolda', icon: 'pi-send', cls: 'bg-primary/10 text-primary' };
  return { label: 'Taşıyıcı belli · yola çıkmadı', short: 'Başlamadı', icon: 'pi-clock', cls: 'bg-gray-100 text-gray-700' };
}

/** OSRM ile yol çizgisi; olmazsa düz çizgi */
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

/** Bir ilanın nokta listesi (yakınlaşma için) */
function pointsOf(it) {
  const pts = [ll(it.from_point), ll(it.to_point)].filter(Boolean);
  if (it.kind === 'job') {
    const v = ll(it.live_point) ?? ll(it.from_point);
    if (v) pts.push(v);
  }
  return pts;
}

/** Haritadaki konum işareti: aktif işte araç (anlık konum; yola çıkmadıysa yükleme noktası), bekleyen ilanda yük */
function positionOf(it) {
  if (it.kind !== 'job') return ll(it.from_point);
  return (it.started_at && ll(it.live_point)) || ll(it.from_point);
}

function iconOf(it) {
  if (it.kind !== 'job') return packageIcon;
  return it.started_at ? liveTruckIcon : idleTruckIcon;
}

/** İşareti yeni konuma kaydırarak taşır (socket'ten gelen her konumda zıplamasın) */
function animateTo(marker, to, ms = 1200) {
  const from = marker.getLatLng();
  if (Math.abs(from.lat - to[0]) < 1e-7 && Math.abs(from.lng - to[1]) < 1e-7) return;
  cancelAnimationFrame(marker._cojmAnim);
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    marker.setLatLng([from.lat + (to[0] - from.lat) * e, from.lng + (to[1] - from.lng) * e]);
    if (k < 1) marker._cojmAnim = requestAnimationFrame(step);
  };
  marker._cojmAnim = requestAnimationFrame(step);
}

function syncMarker(it) {
  const p = positionOf(it);
  let m = markers.get(it.key);
  if (!p) {
    if (m) {
      markerLayer.removeLayer(m);
      markers.delete(it.key);
    }
    return;
  }
  const icon = iconOf(it);
  if (!m) {
    const key = it.key;
    m = L.marker(p, { icon, zIndexOffset: it.kind === 'job' ? 1000 : 0 })
      .addTo(markerLayer)
      .bindTooltip(`${cityOf(it.from)} → ${cityOf(it.to)}`, { direction: 'top', offset: [0, -16] })
      .on('click', () => {
        const cur = items.value.find((x) => x.key === key);
        if (cur) select(cur);
      });
    m._cojmIcon = icon;
    markers.set(it.key, m);
    return;
  }
  if (m._cojmIcon !== icon) {
    m.setIcon(icon);
    m._cojmIcon = icon;
  }
  animateTo(m, p);
}

/** Güzergah üzerinde araca en yakın noktanın sırası */
function nearestIndex(coords, p) {
  const k = Math.cos((p[0] * Math.PI) / 180);
  let best = 0;
  let bestD = Infinity;
  coords.forEach(([lat, lng], i) => {
    const d = (lat - p[0]) ** 2 + ((lng - p[1]) * k) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** Gidilen yol koyu, kalan yol açık */
function updateTraveled(it) {
  const e = jobLines.get(it.key);
  if (!e) return;
  const v = it.started_at ? ll(it.live_point) : null;
  if (!v || e.coords.length < 2) {
    e.rest.setLatLngs(e.coords);
    e.done.setLatLngs([]);
    return;
  }
  const i = nearestIndex(e.coords, v);
  e.done.setLatLngs([...e.coords.slice(0, i + 1), v]);
  e.rest.setLatLngs([v, ...e.coords.slice(i + 1)]);
}

/** Rotanın görünümü: seçili olan tam opak ve önde, diğerleri soluk */
function styleRoute(key) {
  const e = jobLines.get(key);
  if (!e) return;
  const on = selectedKey.value === key;
  const op = on ? 1 : DIM;
  e.done.setStyle({ opacity: op, weight: on ? 7 : 5 });
  e.rest.setStyle({ opacity: on ? 0.9 : DIM * 0.8, weight: on ? 5 : 4 });
  e.ends.forEach((m) => m.setOpacity(on ? 1 : 0.55));
  if (on) {
    e.rest.bringToFront();
    e.done.bringToFront();
  }
}

function styleAllRoutes() {
  for (const k of jobLines.keys()) styleRoute(k);
}

/** Tüm ilanların nereden → nereye güzergahları (her ilan kendi renginde) */
async function syncJobRoutes() {
  const jobs = items.value;
  const keys = new Set(jobs.map((j) => j.key));
  for (const [k, e] of jobLines) {
    if (!keys.has(k)) {
      jobRoutesLayer.removeLayer(e.group);
      jobLines.delete(k);
    }
  }
  for (const it of jobs) {
    if (jobLines.has(it.key)) {
      updateTraveled(it);
      continue;
    }
    const a = ll(it.from_point);
    const b = ll(it.to_point);
    if (!a || !b) continue;
    const color = colorOf(it);
    const key = it.key;
    const group = L.layerGroup().addTo(jobRoutesLayer);
    const ends = [
      L.marker(a, { icon: dot(color, 14) }).addTo(group).bindTooltip(`Yükleme: ${it.from}`),
      L.marker(b, { icon: dot(DARK, 14) }).addTo(group).bindTooltip(`Teslim: ${it.to}`),
    ];
    // Aktif işte kalan yol kesik, teklif bekleyen ilanda tüm rota noktalı
    const restDash = it.kind === 'job' ? '10 8' : '3 9';
    const entry = {
      coords: [a, b],
      group,
      ends,
      rest: L.polyline([a, b], { color, weight: 4, opacity: DIM, dashArray: restDash, lineCap: 'round' }).addTo(group),
      done: L.polyline([], { color, weight: 5, opacity: DIM }).addTo(group),
    };
    // Rotaya tıklamak da o ilanı seçer
    for (const layer of [entry.rest, entry.done]) {
      layer.on('click', () => {
        const cur = items.value.find((x) => x.key === key);
        if (cur) select(cur);
      });
    }
    jobLines.set(key, entry);
    updateTraveled(it);
    styleRoute(key);
    const line = await routeLine(a, b);
    if (!map || jobLines.get(key) !== entry) continue;
    entry.coords = line;
    updateTraveled(items.value.find((x) => x.key === key) ?? it);
    styleRoute(key);
  }
}

/** Tüm işaretleri ve güzergahları verilerle eşitle (işaretler silinip yeniden çizilmez, yerinde hareket eder) */
function draw() {
  if (!map) return;
  const keys = new Set(items.value.map((i) => i.key));
  for (const [k, m] of markers) {
    if (!keys.has(k)) {
      markerLayer.removeLayer(m);
      markers.delete(k);
    }
  }
  for (const it of items.value) syncMarker(it);
  void syncJobRoutes();
}

/** Seçilen ilana yakınlaş (rotası styleRoute ile öne çıkar) */
function flyToItem(it) {
  if (!map) return;
  const wide = mapEl.value?.clientWidth >= 640;
  const opts = { paddingTopLeft: [40, 90], paddingBottomRight: [wide ? 360 : 40, 150], maxZoom: 10, duration: 0.8 };
  const line = jobLines.get(it.key)?.coords ?? [];
  const pts = [...pointsOf(it), ...line];
  if (pts.length) map.flyToBounds(L.latLngBounds(pts), opts);
}

async function load() {
  loading.value = true;
  try {
    const res = await api.get('/shipments/active-routes');
    const content = res.data?.content ?? {};
    items.value = [
      ...(content.routes ?? []).map((r) => ({ ...r, kind: 'job', key: `job-${r.shipment_id}` })),
      ...(content.listings ?? []).map((l) => ({ ...l, kind: 'listing', key: `listing-${l.shipment_id}` })),
    ];
    if (selectedKey.value && !selected.value) closeDetail();
    loadError.value = false;
    draw();
  } catch (_) {
    loadError.value = true;
  } finally {
    loading.value = false;
  }
}

function scheduleReload() {
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => void load(), 800);
}

/** Araca / karta tıklanınca: o ilanın rotasını göster, yakınlaş ve detayı aç */
function select(it) {
  selectedKey.value = it.key;
  follow.value = it.kind === 'job' && !!it.started_at;
  styleAllRoutes();
  flyToItem(it);
}

/** Detay kapanınca tüm ilanları yeniden genişten göster */
function closeDetail() {
  selectedKey.value = null;
  follow.value = false;
  styleAllRoutes();
  fitAll();
}

function fitAll() {
  if (selectedKey.value) {
    closeDetail();
    return;
  }
  map?.flyToBounds(TURKEY_BOUNDS, { ...OVERVIEW_PADDING, duration: 0.8 });
}

function toggleFollow() {
  follow.value = !follow.value;
  const p = selected.value && positionOf(selected.value);
  if (follow.value && p && map) map.panTo(p, { animate: true });
}

/** Socket: araç sahibinin her konum gönderiminde / yola çıkışta / teslim ve iptalde gelir */
function onJobProgress(payload) {
  const id = Number(payload?.shipment_id);
  if (!id) return;
  const it = items.value.find((i) => i.kind === 'job' && Number(i.shipment_id) === id);
  // Listede olmayan iş (yeni kabul edilen) ya da biten / iptal edilen iş: listeyi tazele
  if (!it || (payload.status && payload.status !== 'accepted')) {
    scheduleReload();
    return;
  }
  if (payload.started_at) it.started_at = payload.started_at;
  else if (payload.lat != null && !it.started_at) it.started_at = new Date().toISOString();
  if (payload.progress != null) it.progress = Number(payload.progress);
  if (payload.current_city) it.current_city = payload.current_city;
  if (payload.lat != null && payload.lng != null) {
    it.live_point = { lat: Number(payload.lat), lng: Number(payload.lng), at: new Date().toISOString() };
  }
  syncMarker(it);
  updateTraveled(it);
  if (follow.value && selectedKey.value === it.key && map) {
    const p = positionOf(it);
    if (p) map.panTo(p, { animate: true, duration: 1 });
  }
}

let livePusher = null;
function onConnState(s) {
  liveConnected.value = s?.current === 'connected';
}
function stopLive() {
  livePusher?.unbind('job.progress', onJobProgress);
  livePusher?.connection?.unbind('state_change', onConnState);
  livePusher = null;
  liveConnected.value = false;
}
function startLive(uid) {
  stopLive();
  const echo = uid ? getEcho() : null;
  if (!echo) return;
  // Özel kanala abone ol (zaten aboneyse aynı kanal döner); olay bağlantı düzeyinde bağlanır
  echo.private(`user.${uid}`);
  livePusher = echo.connector?.pusher ?? null;
  livePusher?.bind('job.progress', onJobProgress);
  livePusher?.connection?.bind('state_change', onConnState);
  liveConnected.value = livePusher?.connection?.state === 'connected';
}

/* ---------- Alt karusel: sürükleyerek / tekerlekle kaydırma ---------- */
const carouselEl = ref(null);
const dragging = ref(false);
let drag = null;
let momentumRaf = 0;
let suppressClick = false;

function onCarouselPointerDown(e) {
  // Dokunmatikte tarayıcının kendi kaydırması kullanılır
  if (e.pointerType !== 'mouse' || e.button !== 0 || !carouselEl.value) return;
  cancelAnimationFrame(momentumRaf);
  const now = performance.now();
  drag = { startX: e.clientX, startScroll: carouselEl.value.scrollLeft, moved: false, lastX: e.clientX, lastT: now, v: 0 };
  window.addEventListener('pointermove', onCarouselPointerMove);
  window.addEventListener('pointerup', onCarouselPointerUp);
}

function onCarouselPointerMove(e) {
  const el = carouselEl.value;
  if (!drag || !el) return;
  const dx = e.clientX - drag.startX;
  if (!drag.moved && Math.abs(dx) > 5) {
    drag.moved = true;
    dragging.value = true;
  }
  if (!drag.moved) return;
  el.scrollLeft = drag.startScroll - dx;
  const now = performance.now();
  const dt = now - drag.lastT;
  if (dt > 0) drag.v = 0.8 * ((e.clientX - drag.lastX) / dt) + 0.2 * drag.v;
  drag.lastX = e.clientX;
  drag.lastT = now;
}

function onCarouselPointerUp() {
  window.removeEventListener('pointermove', onCarouselPointerMove);
  window.removeEventListener('pointerup', onCarouselPointerUp);
  const d = drag;
  drag = null;
  dragging.value = false;
  if (!d?.moved) return;
  // Sürükleme bırakılınca kartın tıklaması tetiklenmesin
  suppressClick = true;
  setTimeout(() => {
    suppressClick = false;
  }, 60);
  // Bırakınca hızla bir süre kaymaya devam et
  let v = -d.v * 16;
  const step = () => {
    const el = carouselEl.value;
    if (!el || Math.abs(v) < 0.5) return;
    el.scrollLeft += v;
    v *= 0.92;
    momentumRaf = requestAnimationFrame(step);
  };
  if (performance.now() - d.lastT < 80) momentumRaf = requestAnimationFrame(step);
}

function onCarouselClickCapture(e) {
  if (!suppressClick) return;
  suppressClick = false;
  e.stopPropagation();
  e.preventDefault();
}

/** Dikey tekerlek de karuseli yatay kaydırır */
function onCarouselWheel(e) {
  const el = carouselEl.value;
  if (!el) return;
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (!delta) return;
  e.preventDefault();
  cancelAnimationFrame(momentumRaf);
  el.scrollLeft += e.deltaMode === 1 ? delta * 32 : delta;
}

function onKeydown(e) {
  if (e.key === 'Escape' && selectedKey.value) closeDetail();
}

watch(
  () => authStore.user?.id,
  (uid) => {
    if (map) startLive(uid);
  }
);

onMounted(() => {
  // zoomSnap 0.25: Türkiye görünümü tam sayı zoom'a yuvarlanıp fazla uzaklaşmasın
  map = L.map(mapEl.value, { zoomControl: true, attributionControl: true, zoomSnap: 0.25 }).setView(TURKEY_CENTER, 6);
  map.zoomControl.setPosition('bottomleft');
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);
  jobRoutesLayer = L.layerGroup().addTo(map);
  markerLayer = L.layerGroup().addTo(map);
  // Kullanıcı haritayı elle kaydırırsa araç takibini bırak
  map.on('dragstart', () => {
    follow.value = false;
  });
  // Kapsayıcı boyutu flex ile sonradan belirleniyor
  map.fitBounds(TURKEY_BOUNDS, OVERVIEW_PADDING);
  setTimeout(() => {
    map?.invalidateSize();
    if (!selectedKey.value) map?.fitBounds(TURKEY_BOUNDS, OVERVIEW_PADDING);
  }, 100);
  window.addEventListener('keydown', onKeydown);
  startLive(authStore.user?.id);
  void load();
  // Socket yedeği: socket bağlı değilse 15 sn'de bir, bağlıysa 60 sn'de bir tam yenileme
  refreshTimer = setInterval(() => {
    refreshTicks++;
    if (document.visibilityState !== 'visible') return;
    if (!liveConnected.value || refreshTicks % 4 === 0) void load();
  }, 15000);
  clockTimer = setInterval(() => {
    now.value = Date.now();
  }, 10000);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(momentumRaf);
  window.removeEventListener('pointermove', onCarouselPointerMove);
  window.removeEventListener('pointerup', onCarouselPointerUp);
  clearInterval(refreshTimer);
  clearInterval(clockTimer);
  clearTimeout(reloadTimer);
  stopLive();
  window.removeEventListener('keydown', onKeydown);
  for (const m of markers.values()) cancelAnimationFrame(m._cojmAnim);
  markers.clear();
  jobLines.clear();
  map?.remove();
  map = null;
});
</script>

<style>
/* Leaflet divIcon içeriği scoped stilden etkilenmez: global ve önekli */
.cojm-live-pulse {
  position: absolute;
  inset: -6px;
  border-radius: 9999px;
  background: rgba(255, 79, 109, 0.35);
  animation: cojm-pulse 1.8s ease-out infinite;
  pointer-events: none;
}
@keyframes cojm-pulse {
  0% {
    transform: scale(0.7);
    opacity: 0.9;
  }
  100% {
    transform: scale(1.6);
    opacity: 0;
  }
}
</style>

<style scoped>
/* Karusel: kaydırma çubuğu gizli, fareyle tut-sürükle */
.jobs-carousel {
  scrollbar-width: none;
  -ms-overflow-style: none;
  cursor: grab;
}
.jobs-carousel::-webkit-scrollbar {
  display: none;
}
.jobs-carousel.is-dragging,
.jobs-carousel.is-dragging * {
  cursor: grabbing !important;
}
.detail-panel-enter-active,
.detail-panel-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.detail-panel-enter-from,
.detail-panel-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
