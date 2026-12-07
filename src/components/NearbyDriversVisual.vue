<template>
  <div class="nearby-visual w-full select-none" aria-hidden="true">
    <svg viewBox="0 0 800 460" class="h-auto w-full overflow-visible">
      <defs>
        <clipPath id="nd-map-clip">
          <rect width="800" height="460" rx="28" />
        </clipPath>
        <filter id="nd-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#0f172a" flood-opacity="0.14" />
        </filter>
        <!-- Araç işaretçisi (merkez 0,0) -->
        <g id="nd-marker">
          <circle r="19" fill="#ffffff" stroke="#00A0AE" stroke-width="3" />
          <g transform="translate(-12 -8)">
            <rect x="0" y="2" width="14" height="10" rx="1.5" fill="#00A0AE" />
            <path d="M15 12 V6 Q15 4 17 4 H20 Q22 4 23 6 L24.5 8.5 V12 Z" fill="#FF4F6D" />
            <circle cx="4" cy="13.5" r="2.6" fill="#1e293b" />
            <circle cx="19" cy="13.5" r="2.6" fill="#1e293b" />
          </g>
        </g>
        <!-- Hareket yolları -->
        <path v-for="t in trucks" :id="`nd-path-${t.id}`" :key="`p-${t.id}`" :d="t.path" />
      </defs>

      <!-- Harita -->
      <g clip-path="url(#nd-map-clip)">
        <rect width="800" height="460" fill="#EEF7F8" />

        <!-- su + park + yapı adaları -->
        <path d="M640 460 C660 400 720 380 800 370 V460 Z" fill="#CFE8F3" />
        <path d="M60 300 C90 270 150 280 160 320 C170 360 110 380 80 360 C55 345 45 320 60 300 Z" fill="#D5F0DF" />
        <path d="M600 160 C630 140 690 150 700 185 C708 215 660 230 630 220 C600 210 585 180 600 160 Z" fill="#D5F0DF" />
        <g fill="#DDEDEF">
          <rect x="250" y="40" width="70" height="50" rx="8" />
          <rect x="330" y="30" width="56" height="64" rx="8" />
          <rect x="440" y="300" width="70" height="56" rx="8" />
          <rect x="300" y="320" width="60" height="70" rx="8" />
          <rect x="660" y="250" width="80" height="60" rx="8" />
          <rect x="40" y="170" width="70" height="50" rx="8" />
        </g>

        <!-- Yollar -->
        <g fill="none" stroke-linecap="round">
          <path v-for="(r, i) in roads" :key="`rb-${i}`" :d="r" stroke="#D3E4E7" stroke-width="22" />
          <path v-for="(r, i) in roads" :key="`rw-${i}`" :d="r" stroke="#ffffff" stroke-width="17" />
        </g>

        <!-- Mesafe halkaları -->
        <g fill="none" stroke="#00A0AE" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="5 7">
          <circle cx="420" cy="230" r="120" />
          <circle cx="420" cy="230" r="215" />
        </g>

        <!-- En yakın sürücünün rotası -->
        <path class="nd-route" :d="nearestRoute" fill="none" stroke="#00A0AE" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 11" />

        <!-- Radar dalgaları -->
        <circle v-for="i in 3" :key="`wave-${i}`" class="nd-wave" :style="{ animationDelay: `${(i - 1) * 1.2}s` }" cx="420" cy="230" r="30" fill="#00A0AE" fill-opacity="0.18" />

        <!-- Mesafe etiketleri -->
        <g font-size="12" font-weight="700" fill="#00808C">
          <rect x="398" y="100" width="44" height="20" rx="10" fill="#ffffff" />
          <text x="420" y="114" text-anchor="middle">1 km</text>
        </g>

        <!-- Araçlar -->
        <g v-for="t in trucks" :key="t.id">
          <animateMotion :dur="`${t.dur}s`" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" :begin="`-${t.offset}s`">
            <mpath :href="`#nd-path-${t.id}`" />
          </animateMotion>
          <g :class="t.nearest ? 'nd-nearest' : ''">
            <circle v-if="t.nearest" class="nd-nearest-ring" r="19" fill="none" stroke="#FF4F6D" stroke-width="3" />
            <use href="#nd-marker" />
          </g>
          <g transform="translate(0 -34)">
            <rect x="-30" y="-12" width="60" height="22" rx="11" :fill="t.nearest ? '#FF4F6D' : '#0f172a'" />
            <text y="4" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff">{{ t.label }}</text>
          </g>
        </g>

        <!-- Yükünüz (merkez) -->
        <g transform="translate(420 230)">
          <circle r="30" fill="#00A0AE" stroke="#ffffff" stroke-width="5" />
          <g transform="translate(-11 -11)">
            <rect width="22" height="22" rx="3" fill="#F6D7AE" />
            <rect width="22" height="6" rx="2" fill="#E2B27A" />
            <rect x="9" width="4" height="22" fill="#FBE9D0" />
          </g>
          <g transform="translate(0 50)">
            <rect x="-56" y="-14" width="112" height="28" rx="14" fill="#0f172a" />
            <text y="5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Yükünüz burada</text>
          </g>
        </g>
      </g>

      <!-- Yakındaki sürücüler listesi -->
      <g class="nd-list" filter="url(#nd-shadow)">
        <rect x="22" y="232" width="262" height="206" rx="20" fill="#ffffff" />
      </g>
      <g class="nd-list">
        <text x="42" y="264" font-size="15" font-weight="800" fill="#0f172a">Yakındaki Sürücüler</text>
        <circle class="nd-live" cx="252" cy="259" r="5" fill="#22C55E" />
        <g v-for="(d, i) in drivers" :key="d.name" :transform="`translate(34 ${280 + i * 50})`">
          <rect width="238" height="44" rx="12" :fill="i === 0 ? '#FFF1F3' : '#F8FAFC'" />
          <circle cx="22" cy="22" r="14" :fill="d.bg" />
          <text x="22" y="26.5" text-anchor="middle" font-size="11" font-weight="800" :fill="d.fg">{{ d.initials }}</text>
          <text x="44" y="19" font-size="12.5" font-weight="700" fill="#0f172a">{{ d.name }}</text>
          <text x="44" y="34" font-size="10.5" fill="#64748b">{{ d.vehicle }} · ★ {{ d.rating }}</text>
          <text x="226" y="19" text-anchor="end" font-size="12" font-weight="800" :fill="i === 0 ? '#E63556' : '#00808C'">{{ d.km }}</text>
          <text x="226" y="34" text-anchor="end" font-size="10.5" fill="#64748b">{{ d.eta }}</text>
        </g>
      </g>

      <!-- Eşleşme bildirimi -->
      <g class="nd-toast">
        <g filter="url(#nd-shadow)">
          <rect x="516" y="372" width="262" height="66" rx="18" fill="#ffffff" />
        </g>
        <circle cx="550" cy="405" r="17" fill="#22C55E" />
        <path d="M542 405 l5.5 5.5 l9 -10" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
        <text x="578" y="400" font-size="14" font-weight="800" fill="#0f172a">Sürücü eşleşti</text>
        <text x="578" y="419" font-size="12" fill="#64748b">Ahmet Y. · 1,2 km · ~4 dk</text>
      </g>
    </svg>
  </div>
</template>

<script setup>
/**
 * "Size En Yakın Sürücüleri Keşfedin" görseli: yükün konumu etrafında radar dalgaları,
 * yollarda hareket eden yakın araçlar, en yakın sürücünün rotası, sürücü listesi ve eşleşme bildirimi.
 * Görseldeki isimler ve mesafeler temsilidir.
 */

const roads = [
  'M -20 112 C 200 96 320 160 420 230 S 650 330 820 300',
  'M 160 -20 C 190 120 250 260 230 480',
  'M 560 -20 C 540 120 600 260 640 480',
  'M -20 390 C 180 370 330 300 420 230',
  'M 420 230 C 500 160 640 110 820 90',
  'M 420 230 C 410 320 430 400 420 480',
];

/** En yakın sürücü bu rota üzerinde yükün yanına yaklaşıp geri çekilir */
const nearestRoute = 'M 150 103 C 250 104 340 170 392 210';

const trucks = [
  { id: 'a', path: 'M 150 103 C 245 104 315 146 358 182', dur: 12, offset: 0, label: '1,2 km', nearest: true },
  { id: 'b', path: 'M 772 92 C 724 96 676 106 628 122', dur: 16, offset: 4, label: '2,4 km' },
  { id: 'c', path: 'M 556 22 C 549 60 548 100 553 140', dur: 18, offset: 7, label: '2,9 km' },
  { id: 'd', path: 'M 421 448 C 424 420 420 392 419 352', dur: 15, offset: 3, label: '1,8 km' },
  { id: 'f', path: 'M 770 304 C 710 314 650 314 590 300', dur: 14, offset: 5, label: '2,2 km' },
];

const drivers = [
  { initials: 'AY', name: 'Ahmet Y.', vehicle: 'Tır', rating: '4,9', km: '1,2 km', eta: '~4 dk', bg: '#FFE4E9', fg: '#E63556' },
  { initials: 'MK', name: 'Mehmet K.', vehicle: 'Kamyon', rating: '4,8', km: '1,8 km', eta: '~6 dk', bg: '#E0F5F7', fg: '#00808C' },
  { initials: 'AD', name: 'Ali D.', vehicle: 'Panelvan', rating: '4,7', km: '2,4 km', eta: '~8 dk', bg: '#EDE9FE', fg: '#6D28D9' },
];
</script>

<style scoped>
.nearby-visual svg * {
  transform-box: fill-box;
}

.nd-wave {
  transform-origin: center;
  animation: nd-wave 3.6s ease-out infinite;
}
.nd-route {
  animation: nd-dash 1.2s linear infinite;
}
.nd-nearest-ring {
  transform-origin: center;
  animation: nd-ring 1.8s ease-out infinite;
}
.nd-live {
  animation: nd-blink 1.4s ease-in-out infinite;
}
.nd-toast {
  transform-origin: 50% 100%;
  animation: nd-toast 6s ease-out infinite;
}

@keyframes nd-wave {
  0% { transform: scale(0.8); opacity: 0.9; }
  100% { transform: scale(6.5); opacity: 0; }
}
@keyframes nd-dash {
  to { stroke-dashoffset: -26; }
}
@keyframes nd-ring {
  0% { transform: scale(1); opacity: 0.9; }
  100% { transform: scale(1.9); opacity: 0; }
}
@keyframes nd-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
@keyframes nd-toast {
  0%, 20% { opacity: 0; transform: translateY(14px) scale(0.96); }
  28% { opacity: 1; transform: translateY(0) scale(1); }
  85% { opacity: 1; transform: translateY(0) scale(1); }
  93%, 100% { opacity: 0; transform: translateY(14px) scale(0.96); }
}

/* Küçük ekranda liste okunamayacak kadar küçülür: yalnızca harita + bildirim */
@media (max-width: 639px) {
  .nd-list {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nearby-visual * {
    animation: none !important;
  }
  .nd-wave {
    display: none;
  }
}
</style>
