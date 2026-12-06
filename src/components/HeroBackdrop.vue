<template>
  <div class="hero-backdrop pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    <svg class="absolute inset-0 h-full w-full" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice">
      <defs>
        <!-- Nokta ızgarası -->
        <pattern id="hb-dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="#00A0AE" fill-opacity="0.16" />
        </pattern>

        <!-- Kuş bakışı tır (yolun yönüne bakar: +x ileri), küçük ölçek -->
        <g id="hb-truck">
          <g transform="scale(0.55)">
            <ellipse cx="-4" cy="0" rx="26" ry="10" fill="#0f172a" fill-opacity="0.12" />
            <rect x="-28" y="-7.5" width="34" height="15" rx="2" fill="#00A0AE" />
            <rect x="-26" y="-5.5" width="30" height="11" rx="1.2" fill="#ffffff" fill-opacity="0.22" />
            <line x1="-17" y1="-7.5" x2="-17" y2="7.5" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.8" />
            <line x1="-6" y1="-7.5" x2="-6" y2="7.5" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.8" />
            <rect x="6" y="-2" width="3" height="4" fill="#334155" />
            <rect x="9" y="-7" width="12" height="14" rx="2.5" fill="#FF4F6D" />
            <rect x="17" y="-5.5" width="3" height="11" rx="1" fill="#1e293b" fill-opacity="0.65" />
            <rect x="15" y="-9" width="2" height="2" rx="0.6" fill="#FF4F6D" />
            <rect x="15" y="7" width="2" height="2" rx="0.6" fill="#FF4F6D" />
          </g>
        </g>

        <path v-for="r in roads" :id="`hb-road-${r.id}`" :key="r.id" :d="r.d" />

        <!-- Yazının tam arkasında desenler silikleşsin (yanları görünür kalır) -->
        <radialGradient id="hb-center-fade" cx="50%" cy="44%" r="50%">
          <stop offset="0%" stop-color="#000" />
          <stop offset="22%" stop-color="#000" />
          <stop offset="46%" stop-color="#fff" />
          <stop offset="100%" stop-color="#fff" />
        </radialGradient>
        <mask id="hb-mask">
          <rect width="1200" height="700" fill="url(#hb-center-fade)" />
        </mask>
      </defs>

      <g mask="url(#hb-mask)">
        <rect width="1200" height="700" fill="url(#hb-dots)" />

        <!-- Topografik (eş yükselti) çizgiler -->
        <g fill="none" stroke="#00A0AE" stroke-opacity="0.12" stroke-width="1.2">
          <path d="M -20 120 C 120 60 220 170 360 110 S 560 40 700 90" />
          <path d="M -20 150 C 130 95 230 200 370 140 S 570 70 720 120" />
          <path d="M 560 650 C 700 600 820 690 960 630 S 1140 560 1240 610" />
          <path d="M 540 680 C 690 630 810 720 950 660 S 1130 590 1240 640" />
        </g>

        <!-- Köşe halkaları -->
        <g fill="none" stroke="#FF4F6D" stroke-opacity="0.11" stroke-width="1.4">
          <circle cx="1130" cy="100" r="62" />
          <circle cx="1130" cy="100" r="42" />
          <circle cx="1130" cy="100" r="22" />
        </g>
        <g fill="none" stroke="#00A0AE" stroke-opacity="0.11" stroke-width="1.4">
          <circle cx="66" cy="620" r="70" />
          <circle cx="66" cy="620" r="48" />
          <circle cx="66" cy="620" r="26" />
        </g>

        <!-- Yollar: asfalt + kesik şerit -->
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <use v-for="r in roads" :key="`a-${r.id}`" :href="`#hb-road-${r.id}`" stroke="#94a3b8" stroke-opacity="0.17" stroke-width="13" />
          <use
            v-for="r in roads"
            :key="`l-${r.id}`"
            :href="`#hb-road-${r.id}`"
            stroke="#ffffff"
            stroke-opacity="0.95"
            stroke-width="1.2"
            stroke-dasharray="6 6"
          />
        </g>

        <!-- Hareket eden tırlar -->
        <g class="hero-trucks">
          <template v-for="r in roads" :key="`t-${r.id}`">
            <use v-for="(t, i) in r.trucks" :key="`${r.id}-${i}`" href="#hb-truck">
              <animateMotion
                v-if="t.reverse"
                :dur="`${r.dur}s`"
                repeatCount="indefinite"
                rotate="auto-reverse"
                :begin="`-${t.offset * r.dur}s`"
                keyPoints="1;0"
                keyTimes="0;1"
                calcMode="linear"
              >
                <mpath :href="`#hb-road-${r.id}`" />
              </animateMotion>
              <animateMotion v-else :dur="`${r.dur}s`" repeatCount="indefinite" rotate="auto" :begin="`-${t.offset * r.dur}s`">
                <mpath :href="`#hb-road-${r.id}`" />
              </animateMotion>
            </use>
          </template>
        </g>
      </g>
    </svg>
  </div>
</template>

<script setup>
/**
 * Anasayfa hero arka planı: nokta ızgarası, topografik çizgiler, halkalar ve başlığın etrafında,
 * yazıya yakın kıvrımlı yollarda ilerleyen küçük kuş bakışı tırlar (SVG animateMotion).
 * Yollar noktalardan yumuşak (Catmull-Rom → Bezier) eğrilerle üretilir.
 */

/** Noktalardan yumuşak eğri (kapalı ya da açık) */
function smoothPath(pts, closed = false) {
  const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? `${d} Z` : d;
}

/** Başlığın etrafında dalgalı halka */
function wavyLoop(cx, cy, rx, ry, amp, waves, steps = 48) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const k = 1 + (amp / Math.min(rx, ry)) * Math.sin(a * waves);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smoothPath(pts, true);
}

/** Dikey yılan yol (yazının sağı / solu) */
function serpentineV(x, amp, period, phase = 0) {
  const pts = [];
  for (let y = -60; y <= 760; y += 20) pts.push([x + amp * Math.sin((y / period) * Math.PI * 2 + phase), y]);
  return smoothPath(pts);
}

/** Yatay dalgalı yol (üst / alt) */
function serpentineH(y, amp, period, phase = 0) {
  const pts = [];
  for (let x = -60; x <= 1260; x += 24) pts.push([x, y + amp * Math.sin((x / period) * Math.PI * 2 + phase)]);
  return smoothPath(pts);
}

/** Bir yolda eşit aralıklı tırlar; `rev` olanlar ters yönde gider */
const spread = (count, revEvery = 0) =>
  Array.from({ length: count }, (_, i) => ({ offset: i / count, reverse: revEvery ? i % revEvery === 1 : false }));

const roads = [
  { id: 'loop', d: wavyLoop(600, 315, 395, 225, 22, 7), dur: 60, trucks: spread(7) },
  { id: 'left', d: serpentineV(235, 34, 260, 0.6), dur: 26, trucks: spread(4, 2) },
  { id: 'right', d: serpentineV(965, 34, 260, 2.2), dur: 26, trucks: spread(4, 2) },
  { id: 'left2', d: serpentineV(95, 26, 210, 1.4), dur: 30, trucks: spread(3, 2) },
  { id: 'right2', d: serpentineV(1105, 26, 210, 0.2), dur: 30, trucks: spread(3, 2) },
  { id: 'top', d: serpentineH(42, 18, 230, 0.3), dur: 36, trucks: spread(4, 2) },
  { id: 'bottom', d: serpentineH(668, 18, 230, 2.1), dur: 36, trucks: spread(4, 2) },
];
</script>

<style scoped>
/* Alt kısım doğrusal olarak silikleşir (aşağı indikçe opaklık azalır) */
.hero-backdrop {
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%);
}
/* Hareket azaltma tercihinde tırlar gizlenir (desenler kalır) */
@media (prefers-reduced-motion: reduce) {
  .hero-trucks {
    display: none;
  }
}
</style>
