<template>
  <Teleport to="body">
    <div
      class="fixed top-[4.5rem] right-3 sm:right-5 z-[150] flex w-[calc(100%-1.5rem)] sm:w-[380px] flex-col gap-2.5 pointer-events-none"
      aria-live="polite"
    >
      <TransitionGroup name="offer-notif">
        <div
          v-for="n in notifications"
          :key="n.id"
          role="button"
          tabindex="0"
          class="offer-notif pointer-events-auto relative overflow-hidden rounded-2xl bg-white border border-gray-200 shadow-[0_12px_32px_rgba(15,23,42,0.18)] cursor-pointer transition-transform hover:-translate-y-0.5"
          @click="open(n)"
          @keydown.enter="open(n)"
          @mouseenter="pause(n)"
          @mouseleave="resume(n)"
        >
          <!-- Sol vurgu şeridi -->
          <span class="absolute left-0 top-0 bottom-0 w-1.5" :class="n.isUpdate ? 'bg-amber-500' : 'bg-secondary'"></span>

          <div class="flex items-start gap-3 pl-5 pr-3 py-3.5">
            <span
              class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              :class="n.isUpdate ? 'bg-amber-100 text-amber-600' : 'bg-secondary/10 text-secondary'"
            >
              <i class="pi text-base" :class="n.isUpdate ? 'pi-refresh' : 'pi-tag'"></i>
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-[11px] font-bold uppercase tracking-wide" :class="n.isUpdate ? 'text-amber-600' : 'text-secondary'">
                {{ n.isUpdate ? 'Teklif güncellendi' : 'Yeni teklif' }}
              </p>
              <p class="mt-0.5 text-sm font-semibold leading-snug text-gray-900">
                <span class="whitespace-nowrap">{{ n.from || '—' }} → {{ n.to || '—' }}</span>
                ilanınız için teklif {{ n.isUpdate ? 'güncellendi' : 'geldi' }}
              </p>
              <p v-if="n.price || n.bidder" class="mt-1 truncate text-xs text-gray-500">
                <template v-if="n.bidder">{{ n.bidder }}</template>
                <template v-if="n.bidder && n.price"> · </template>
                <span v-if="n.price" class="font-semibold text-gray-800">{{ n.price }}</span>
                <template v-if="n.car"> · {{ n.car }}</template>
              </p>
              <p class="mt-1.5 text-[11px] font-semibold text-primary">Teklifleri görüntüle →</p>
            </div>
            <button
              type="button"
              class="shrink-0 -mr-1 -mt-1 w-7 h-7 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center cursor-pointer"
              aria-label="Bildirimi kapat"
              @click.stop="dismiss(n)"
            >
              <i class="pi pi-times text-[11px]"></i>
            </button>
          </div>

          <!-- Otomatik kapanma süresi -->
          <span
            class="offer-notif-timer absolute left-0 bottom-0 h-0.5"
            :class="[n.isUpdate ? 'bg-amber-500/70' : 'bg-secondary/70', paused.has(n.id) ? 'is-paused' : '']"
            :style="{ animationDuration: `${AUTO_DISMISS_MS}ms` }"
          ></span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup>
/**
 * Yük sahibine gelen teklif bildirimleri (sağ üst). Tıklayınca ilgili ilanın "Teklifler" bölümüne gider.
 * Üzerine gelince süre durur; 8 sn sonra kendiliğinden kapanır.
 */
import { reactive, watch, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { AUTO_DISMISS_MS, useOfferNotifications } from '@/composables/useOfferNotifications';

const router = useRouter();
const { notifications, dismissOfferNotification } = useOfferNotifications();

/** id → { timer, remaining, startedAt } */
const timers = new Map();
const paused = reactive(new Set());

function schedule(n, ms) {
  clearTimeout(timers.get(n.id)?.timer);
  timers.set(n.id, {
    remaining: ms,
    startedAt: Date.now(),
    timer: setTimeout(() => dismiss(n), ms),
  });
}

function pause(n) {
  const t = timers.get(n.id);
  if (!t) return;
  clearTimeout(t.timer);
  t.remaining = Math.max(1000, t.remaining - (Date.now() - t.startedAt));
  paused.add(n.id);
}

function resume(n) {
  const t = timers.get(n.id);
  if (!t) return;
  paused.delete(n.id);
  schedule(n, t.remaining);
}

function dismiss(n) {
  clearTimeout(timers.get(n.id)?.timer);
  timers.delete(n.id);
  paused.delete(n.id);
  dismissOfferNotification(n.id);
}

function open(n) {
  dismiss(n);
  if (!n.slug) return;
  // Zaten o ilandaysa (aynı adres) sayfa değişmez: bölüme doğrudan kaydır
  router.push({ path: `/product/${n.slug}`, hash: '#teklifler' }).finally(() => {
    document.getElementById('teklifler')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// Yeni gelen bildirime süre başlat
watch(
  () => notifications.value.map((n) => n.id),
  () => {
    for (const n of notifications.value) if (!timers.has(n.id)) schedule(n, AUTO_DISMISS_MS);
    for (const id of [...timers.keys()]) {
      if (!notifications.value.some((n) => n.id === id)) {
        clearTimeout(timers.get(id)?.timer);
        timers.delete(id);
      }
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  for (const t of timers.values()) clearTimeout(t.timer);
  timers.clear();
});
</script>

<style scoped>
.offer-notif-enter-active,
.offer-notif-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.offer-notif-enter-from {
  opacity: 0;
  transform: translateX(24px);
}
.offer-notif-leave-to {
  opacity: 0;
  transform: translateX(24px) scale(0.98);
}
.offer-notif-move {
  transition: transform 0.25s ease;
}
.offer-notif-timer {
  width: 100%;
  transform-origin: left;
  animation-name: offer-notif-countdown;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}
.offer-notif-timer.is-paused {
  animation-play-state: paused;
}
@keyframes offer-notif-countdown {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}
</style>
