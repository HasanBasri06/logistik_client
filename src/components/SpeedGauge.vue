<template>
  <div class="relative w-full select-none" role="meter" :aria-valuenow="shown" aria-valuemin="0" :aria-valuemax="max" :aria-label="`Hız ${shown} km/s`">
    <svg viewBox="0 0 240 132" class="w-full h-auto">
      <defs>
        <linearGradient :id="`sg-grad-${uid}`" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#10b981" />
          <stop offset="55%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#ef4444" />
        </linearGradient>
        <filter :id="`sg-glow-${uid}`" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <!-- Arka yay -->
      <path :d="arcPath" fill="none" stroke="currentColor" class="text-gray-200" stroke-width="14" stroke-linecap="round" />
      <!-- Değer yayı -->
      <path
        :d="arcPath"
        fill="none"
        :stroke="`url(#sg-grad-${uid})`"
        stroke-width="14"
        stroke-linecap="round"
        :stroke-dasharray="`${ARC_LEN} ${ARC_LEN}`"
        :stroke-dashoffset="ARC_LEN * (1 - ratio)"
        class="sg-anim"
        :opacity="active ? 1 : 0.35"
      />

      <!-- Ölçek çizgileri ve sayılar -->
      <g v-for="t in ticks" :key="t.v">
        <line :x1="t.x1" :y1="t.y1" :x2="t.x2" :y2="t.y2" stroke="currentColor" class="text-gray-400" :stroke-width="t.major ? 2 : 1" />
        <text v-if="t.major" :x="t.tx" :y="t.ty" text-anchor="middle" dominant-baseline="middle" class="fill-gray-400" font-size="9" font-weight="600">{{ t.v }}</text>
      </g>

      <!-- İbre -->
      <g class="sg-anim" :style="{ transform: `rotate(${angle}deg)`, transformOrigin: '120px 120px' }">
        <path d="M120 120 L116 118 L120 44 L124 118 Z" :fill="active ? '#0f172a' : '#94a3b8'" :filter="active ? `url(#sg-glow-${uid})` : undefined" />
      </g>
      <circle cx="120" cy="120" r="9" :fill="active ? '#0f172a' : '#94a3b8'" />
      <circle cx="120" cy="120" r="3.5" fill="#fff" />
    </svg>

    <!-- Dijital değer -->
    <div class="-mt-1 flex flex-col items-center">
      <p class="text-3xl font-black tabular-nums leading-none" :class="active ? 'text-gray-900' : 'text-gray-400'">{{ shown }}</p>
      <p class="text-[11px] font-semibold text-gray-500">km/s</p>
    </div>
  </div>
</template>

<script setup>
/**
 * Yarım daire hız göstergesi (0 – max km/s): renkli yay, ölçek ve yumuşak dönen ibre.
 * `active` false iken (araç yolda değil / sinyal yok) gri görünür.
 */
import { computed, getCurrentInstance } from 'vue';

const props = defineProps({
  speed: { type: Number, default: 0 },
  max: { type: Number, default: 140 },
  active: { type: Boolean, default: true },
});

const uid = getCurrentInstance()?.uid ?? Math.round(Math.random() * 1e6);

const CX = 120;
const CY = 120;
const R = 92;
// 180° → 0° (soldan sağa) yarım daire
const arcPath = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;
const ARC_LEN = Math.PI * R;

const clamped = computed(() => Math.min(props.max, Math.max(0, Number(props.speed) || 0)));
const ratio = computed(() => clamped.value / props.max);
const shown = computed(() => Math.round(clamped.value));
/** İbre yukarı bakıyor (0°); -90° = 0 km/s, +90° = max */
const angle = computed(() => -90 + ratio.value * 180);

const ticks = computed(() => {
  const out = [];
  const step = 10;
  for (let v = 0; v <= props.max; v += step) {
    const a = Math.PI - (v / props.max) * Math.PI;
    const major = v % 20 === 0;
    const r1 = R - 12;
    const r2 = R - (major ? 20 : 16);
    const rt = R - 30;
    out.push({
      v,
      major,
      x1: CX + r1 * Math.cos(a),
      y1: CY - r1 * Math.sin(a),
      x2: CX + r2 * Math.cos(a),
      y2: CY - r2 * Math.sin(a),
      tx: CX + rt * Math.cos(a),
      ty: CY - rt * Math.sin(a),
    });
  }
  return out;
});
</script>

<style scoped>
.sg-anim {
  transition: transform 0.8s cubic-bezier(0.34, 1.3, 0.64, 1), stroke-dashoffset 0.8s ease;
}
@media (prefers-reduced-motion: reduce) {
  .sg-anim {
    transition: none;
  }
}
</style>
