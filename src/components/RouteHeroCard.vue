<template>
  <section class="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
    <!-- Hafif arka plan -->
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      <div class="absolute -top-20 -left-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl"></div>
      <div class="absolute -bottom-24 -right-16 h-60 w-60 rounded-full bg-secondary/10 blur-3xl"></div>
    </div>

    <div class="relative px-4 pt-5 pb-4 sm:px-6 sm:pt-6">
      <!-- Nereden → Nereye -->
      <div class="flex flex-col md:flex-row md:items-center gap-4 md:gap-3">
        <!-- Nereden: yük görseli + bilgi (sağında) -->
        <div class="flex items-center gap-3 sm:gap-4 md:flex-1 min-w-0">
          <div class="shrink-0 h-24 w-28 sm:h-28 sm:w-32">
            <svg viewBox="0 0 160 130" class="h-full w-full" role="img" aria-label="Yüklenecek yük">
              <ellipse cx="80" cy="118" rx="62" ry="7" fill="#0f172a" fill-opacity="0.08" />
              <!-- Palet -->
              <rect x="22" y="100" width="116" height="8" rx="2" fill="#b45309" />
              <rect x="28" y="108" width="12" height="7" fill="#92400e" />
              <rect x="74" y="108" width="12" height="7" fill="#92400e" />
              <rect x="120" y="108" width="12" height="7" fill="#92400e" />
              <!-- Alt sıra koliler -->
              <rect x="26" y="62" width="52" height="38" rx="3" fill="#f59e0b" />
              <rect x="82" y="62" width="52" height="38" rx="3" fill="#fbbf24" />
              <rect x="47" y="62" width="10" height="38" fill="#fde68a" fill-opacity="0.7" />
              <rect x="103" y="62" width="10" height="38" fill="#fef3c7" fill-opacity="0.8" />
              <!-- Üst koli -->
              <rect x="50" y="26" width="60" height="36" rx="3" fill="#00A0AE" />
              <rect x="75" y="26" width="10" height="36" fill="#ffffff" fill-opacity="0.35" />
              <!-- Etiket / ok işaretleri -->
              <path d="M58 40 l4 -5 l4 5 M62 35 v10" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
              <path d="M94 40 l4 -5 l4 5 M98 35 v10" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
              <rect x="32" y="84" width="16" height="9" rx="1.5" fill="#ffffff" fill-opacity="0.85" />
              <!-- Konum iğnesi -->
              <g class="rh-bob">
                <path d="M128 8 c-8 0 -13 6 -13 13 c0 9 13 21 13 21 s13 -12 13 -21 c0 -7 -5 -13 -13 -13z" fill="#FF4F6D" />
                <circle cx="128" cy="21" r="4.5" fill="#ffffff" />
              </g>
            </svg>
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wide text-primary">Nereden · Yükleme</p>
            <p class="truncate text-lg sm:text-xl font-black text-gray-900 leading-tight">{{ fromCity || '—' }}</p>
            <p v-if="fromDistrict" class="truncate text-sm text-gray-600">{{ fromDistrict }}</p>
            <p class="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              <i class="pi pi-clock text-[10px]"></i>{{ fromWhen || 'Saat belirlenecek' }}
            </p>
          </div>
        </div>

        <!-- Ortadaki yol -->
        <div class="flex md:flex-col items-center justify-center gap-2 md:w-40 lg:w-56 shrink-0 py-1 md:py-0" aria-hidden="true">
          <div class="relative h-10 w-full max-w-[220px] mx-auto">
            <div class="absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-primary/40"></div>
            <span class="absolute left-0 top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-primary"></span>
            <span class="absolute right-0 top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-secondary"></span>
            <span class="rh-drive absolute top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white border border-gray-200 shadow text-primary">
              <i class="pi pi-truck text-sm"></i>
            </span>
          </div>
        </div>

        <!-- Nereye: bilgi (solunda) + kamyondan indirme görseli -->
        <div class="flex items-center justify-end gap-3 sm:gap-4 md:flex-1 min-w-0 flex-row-reverse md:flex-row">
          <div class="min-w-0 text-left md:text-right">
            <p class="text-[11px] font-bold uppercase tracking-wide text-secondary">Nereye · Teslim</p>
            <p class="truncate text-lg sm:text-xl font-black text-gray-900 leading-tight">{{ toCity || '—' }}</p>
            <p v-if="toDistrict" class="truncate text-sm text-gray-600">{{ toDistrict }}</p>
            <p class="mt-1 inline-flex items-center gap-1.5 rounded-full bg-secondary/10 px-2.5 py-0.5 text-xs font-semibold text-secondary">
              <i class="pi pi-clock text-[10px]"></i>{{ toWhen || 'Saat belirlenecek' }}
            </p>
          </div>
          <div class="shrink-0 h-24 w-32 sm:h-28 sm:w-40">
            <svg viewBox="0 0 190 130" class="h-full w-full" role="img" aria-label="Kamyondan yük indiriliyor">
              <ellipse cx="95" cy="118" rx="84" ry="7" fill="#0f172a" fill-opacity="0.08" />
              <!-- Kasa (arkası açık, sola bakıyor) -->
              <rect x="70" y="30" width="96" height="66" rx="4" fill="#00A0AE" />
              <rect x="70" y="30" width="96" height="10" rx="4" fill="#00808C" />
              <rect x="74" y="44" width="40" height="48" rx="2" fill="#0f172a" fill-opacity="0.55" />
              <!-- Kasadaki koliler -->
              <rect x="80" y="70" width="18" height="18" rx="2" fill="#fbbf24" />
              <rect x="96" y="58" width="16" height="30" rx="2" fill="#f59e0b" />
              <!-- Açık kapı -->
              <rect x="60" y="34" width="10" height="58" rx="2" fill="#00808C" />
              <!-- Kabin -->
              <path d="M166 50 h12 c4 0 7 3 8 7 l2 16 v23 h-22z" fill="#FF4F6D" />
              <rect x="170" y="55" width="12" height="14" rx="2" fill="#e0f2fe" />
              <!-- Tekerlekler -->
              <circle cx="92" cy="100" r="11" fill="#1f2937" />
              <circle cx="92" cy="100" r="4.5" fill="#9ca3af" />
              <circle cx="150" cy="100" r="11" fill="#1f2937" />
              <circle cx="150" cy="100" r="4.5" fill="#9ca3af" />
              <rect x="66" y="92" width="122" height="6" rx="2" fill="#334155" />
              <!-- Rampa -->
              <path d="M72 92 L22 114" stroke="#94a3b8" stroke-width="5" stroke-linecap="round" />
              <!-- Rampadan inen koli -->
              <g class="rh-slide">
                <g transform="rotate(-24 46 98)">
                  <rect x="36" y="86" width="20" height="16" rx="2" fill="#f59e0b" />
                  <rect x="44" y="86" width="4" height="16" fill="#fde68a" fill-opacity="0.8" />
                </g>
              </g>
              <!-- Yere indirilmiş koliler -->
              <rect x="4" y="96" width="22" height="18" rx="2" fill="#fbbf24" />
              <rect x="8" y="80" width="16" height="16" rx="2" fill="#f59e0b" />
              <!-- Hareket çizgileri -->
              <path d="M62 80 h-8 M64 86 h-12" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>
        </div>
      </div>

      <!-- Alt satır: süre · fiyat · km -->
      <div class="mt-5 grid grid-cols-3 items-center gap-2 border-t border-gray-100 pt-4">
        <div class="flex items-center gap-2 min-w-0">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
            <i class="pi pi-stopwatch text-sm"></i>
          </span>
          <div class="min-w-0">
            <p class="text-[10px] sm:text-[11px] font-medium text-gray-500">Tahmini süre</p>
            <p class="truncate text-sm sm:text-base font-bold text-gray-900">{{ duration || '—' }}</p>
          </div>
        </div>
        <div class="text-center min-w-0">
          <p class="text-[10px] sm:text-[11px] font-medium text-gray-500">Fiyat</p>
          <p class="truncate text-lg sm:text-2xl font-black text-primary leading-tight">{{ price || 'Görüşülecek' }}</p>
          <p v-if="kdv" class="text-[11px] font-semibold text-primary">+KDV</p>
        </div>
        <div class="flex items-center justify-end gap-2 min-w-0">
          <div class="min-w-0 text-right">
            <p class="text-[10px] sm:text-[11px] font-medium text-gray-500">Mesafe</p>
            <p class="truncate text-sm sm:text-base font-bold text-gray-900">{{ distance || '—' }}</p>
          </div>
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
            <i class="pi pi-map text-sm"></i>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
/**
 * İlan detayının üstündeki rota kartı (harita yerine): solda yük görseli + yükleme yeri, sağda
 * kamyondan indirme görseli + teslim yeri; altta süre (Google) · fiyat · mesafe (Google).
 */
defineProps({
  fromCity: { type: String, default: '' },
  fromDistrict: { type: String, default: '' },
  /** "06.12.2026 · 08:00" */
  fromWhen: { type: String, default: '' },
  toCity: { type: String, default: '' },
  toDistrict: { type: String, default: '' },
  toWhen: { type: String, default: '' },
  price: { type: String, default: '' },
  kdv: { type: Boolean, default: false },
  /** Google Directions: "7 saat 12 dk" */
  duration: { type: String, default: '' },
  /** Google Directions: "585 km" */
  distance: { type: String, default: '' },
});
</script>

<style scoped>
/* Ortadaki tır yol boyunca gidip gelir */
.rh-drive {
  animation: rh-drive 6s ease-in-out infinite alternate;
}
@keyframes rh-drive {
  from {
    left: 4%;
  }
  to {
    left: calc(96% - 2.25rem);
  }
}
/* Rampadaki koli aşağı kayar */
.rh-slide {
  animation: rh-slide 2.6s ease-in infinite;
}
@keyframes rh-slide {
  0% {
    transform: translate(18px, -8px);
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  80% {
    transform: translate(-6px, 3px);
    opacity: 1;
  }
  100% {
    transform: translate(-8px, 4px);
    opacity: 0;
  }
}
/* Konum iğnesi hafifçe zıplar */
.rh-bob {
  animation: rh-bob 1.8s ease-in-out infinite;
}
@keyframes rh-bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .rh-drive,
  .rh-slide,
  .rh-bob {
    animation: none;
  }
}
</style>
