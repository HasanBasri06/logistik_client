<template>
    <div class="space-y-5">
        <div v-if="loading && !info" class="flex justify-center rounded-2xl border border-gray-200 bg-white py-20">
            <i class="pi pi-spin pi-spinner text-2xl text-primary" aria-label="Yükleniyor"></i>
        </div>

        <div v-else-if="loadError" class="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p class="text-sm font-semibold text-red-700">{{ loadError }}</p>
            <button
                type="button"
                class="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-red-700 shadow-sm hover:bg-red-100"
                @click="load"
            >
                <i class="pi pi-refresh text-xs"></i> Tekrar dene
            </button>
        </div>

        <template v-else-if="info">
            <!-- Abonelik durumu -->
            <section class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div
                    class="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-8"
                    :class="isActive ? 'bg-linear-to-br from-primary/10 via-white to-white' : 'bg-linear-to-br from-red-50 via-white to-white'"
                >
                    <div class="flex items-start gap-4">
                        <span
                            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
                            :class="isActive ? 'bg-primary/15 text-primary' : 'bg-red-500/10 text-red-600'"
                        >
                            <i :class="['pi text-2xl', isActive ? 'pi-verified' : 'pi-lock']" aria-hidden="true"></i>
                        </span>
                        <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                                <h2 class="text-xl font-extrabold text-gray-900">Aboneliğim</h2>
                                <span
                                    class="rounded-full px-2.5 py-0.5 text-xs font-bold"
                                    :class="isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'"
                                >
                                    {{ isActive ? 'Aktif' : info.package ? 'Süresi doldu' : 'Abonelik yok' }}
                                </span>
                            </div>
                            <p class="mt-1 text-sm text-gray-600">
                                <template v-if="info.package">
                                    {{ info.package.name }}<template v-if="info.package.months"> · {{ info.package.months }} ay</template>
                                </template>
                                <template v-else>Henüz bir paket satın almadınız.</template>
                            </p>
                            <p v-if="displayEnd" class="mt-1 text-sm" :class="isActive ? 'text-gray-500' : 'font-semibold text-red-600'">
                                {{ isActive ? 'Bitiş tarihi' : 'Sona erdi' }}: {{ formatDateTime(displayEnd) }}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        class="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition-colors"
                        :class="isActive ? 'bg-primary hover:bg-primary/90' : 'bg-red-600 hover:bg-red-700'"
                        @click="openPackages"
                    >
                        <i class="pi pi-credit-card" aria-hidden="true"></i>
                        {{ isActive ? 'Paketi Uzat / Değiştir' : 'Aboneliği Yenile' }}
                    </button>
                </div>

                <!-- Kalan süre -->
                <div v-if="isActive" class="border-t border-gray-100 px-6 py-4 md:px-8">
                    <div class="flex items-center justify-between text-sm">
                        <span class="font-semibold text-gray-700">Kalan süre</span>
                        <span class="font-bold text-primary">{{ info.days_left }} gün</span>
                    </div>
                    <div class="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                        <div class="h-full rounded-full bg-primary transition-all" :style="{ width: `${remainingPct}%` }"></div>
                    </div>
                </div>
                <!-- Otomatik yenileme: Aboneliğim kutusunun içinde -->
                <div class="flex items-center justify-between gap-4 border-t border-gray-100 px-6 py-4 md:px-8">
                    <div class="min-w-0">
                        <p class="text-sm font-semibold text-gray-700">Otomatik yenileme</p>
                        <p class="mt-0.5 text-xs leading-relaxed text-gray-500">
                            <template v-if="!isActive">Otomatik yenileme için önce aktif bir paket gerekir.</template>
                            <template v-else-if="info.has_saved_card">Açıkken paketiniz bitişten önce kayıtlı kartınızdan yenilenir.</template>
                            <template v-else>Kayıtlı kart yok: ilk ödemede kartınız PayTR’de güvenle saklanır.</template>
                        </p>
                    </div>
                    <button
                        type="button"
                        role="switch"
                        :aria-checked="info.auto_renew"
                        aria-label="Otomatik yenileme"
                        class="relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60"
                        :class="info.auto_renew ? 'bg-primary' : 'bg-gray-300'"
                        :disabled="autoRenewSaving || !isActive"
                        @click="toggleAutoRenew"
                    >
                        <span
                            class="absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform"
                            :class="info.auto_renew ? 'translate-x-5' : ''"
                        ></span>
                    </button>
                </div>

                <div v-if="!isActive" class="border-t border-red-100 bg-red-50/60 px-6 py-3 text-sm text-red-700 md:px-8">
                    Aboneliğiniz yenilenene kadar ilanlar, işler ve hesap sayfalarınız kilitli kalır.
                </div>
            </section>

            <!-- Ödeme geçmişi -->
            <section class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <h3 class="text-base font-bold text-gray-900">Ödeme geçmişi</h3>
                <div v-if="!info.history.length" class="mt-4 text-sm text-gray-500">Henüz ödeme kaydı yok.</div>
                <div v-else class="mt-4 overflow-x-auto">
                    <table class="w-full min-w-[560px] text-left text-sm">
                        <thead>
                            <tr class="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-400">
                                <th class="py-2 pr-3 font-semibold">Ürün</th>
                                <th class="py-2 pr-3 font-semibold">Başlangıç</th>
                                <th class="py-2 pr-3 font-semibold">Bitiş</th>
                                <th class="py-2 pr-3 font-semibold">Tutar</th>
                                <th class="py-2 font-semibold">Durum</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="h in info.history" :key="h.id" class="border-b border-gray-50 last:border-0">
                                <td class="py-3 pr-3 font-medium text-gray-900">{{ h.name }}</td>
                                <td class="py-3 pr-3 text-gray-600">{{ formatDate(h.paid_at) }}</td>
                                <td class="py-3 pr-3 text-gray-600">{{ formatDate(h.ends_at) }}</td>
                                <td class="py-3 pr-3 text-gray-900">{{ h.price != null ? formatTl(h.price) : '—' }}</td>
                                <td class="py-3">
                                    <span
                                        class="rounded-full px-2 py-0.5 text-xs font-semibold"
                                        :class="h.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'"
                                    >
                                        {{ h.status === 'active' ? 'Aktif' : 'Pasif' }}
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>
        </template>
    </div>
</template>

<script setup>
/**
 * Ayarlar > Aboneliğim: paket durumu, yenileme, otomatik yenileme ve ödeme geçmişi.
 * Veri: GET /payment/subscription
 */
import { computed, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { toast } from 'vue-sonner';
import api from '@/api';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();
const { showPremiumModal } = storeToRefs(authStore);

const info = ref(null);
const loading = ref(false);
const loadError = ref('');
const autoRenewSaving = ref(false);

const isActive = computed(() => !!info.value?.active && !authStore.isSubscriptionExpired);
/**
 * Hesap kilidi users.end_payment_date / payment_confirm ile belirlenir; süresi dolmuşsa o tarih gösterilir
 * (sunucu "Y-m-d H:i:s", İstanbul saati), aksi halde aktif paketin bitişi.
 */
const displayEnd = computed(() => {
    const raw = authStore.user?.end_payment_date;
    if (authStore.isSubscriptionExpired && raw) {
        const iso = String(raw).trim().replace(' ', 'T');
        return /(Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}+03:00`;
    }
    return info.value?.end_date || null;
});
const remainingPct = computed(() => {
    const total = Number(info.value?.total_days || 0);
    const left = Number(info.value?.days_left || 0);
    if (!total) return 0;
    return Math.max(2, Math.min(100, Math.round((left / total) * 100)));
});

async function load() {
    loading.value = true;
    loadError.value = '';
    try {
        const res = await api.get('/payment/subscription');
        const c = res.data?.content ?? {};
        info.value = {
            ...c,
            vehicles: Array.isArray(c.vehicles) ? c.vehicles : [],
            history: Array.isArray(c.history) ? c.history : [],
        };
    } catch (e) {
        loadError.value = e?.response?.data?.message || 'Abonelik bilgileri yüklenemedi.';
    } finally {
        loading.value = false;
    }
}

onMounted(load);

// Ödeme penceresi kapanınca (ödeme yapılmış olabilir) bilgileri tazele
watch(showPremiumModal, (open, wasOpen) => {
    if (wasOpen && !open) {
        void load();
        void authStore.refreshUser();
    }
});

function openPackages() {
    authStore.premiumVehicle = null;
    authStore.showPremiumModal = true;
}

async function toggleAutoRenew() {
    if (!info.value || autoRenewSaving.value) return;
    const enabled = !info.value.auto_renew;
    autoRenewSaving.value = true;
    try {
        const res = await api.patch('/payment/subscription/auto-renew', { enabled });
        info.value.auto_renew = enabled;
        toast.success(res.data?.message || (enabled ? 'Otomatik yenileme açıldı.' : 'Otomatik yenileme kapatıldı.'));
    } catch (e) {
        toast.error(e?.response?.data?.message || 'Otomatik yenileme güncellenemedi.');
    } finally {
        autoRenewSaving.value = false;
    }
}

function formatTl(n) {
    if (n == null || Number.isNaN(Number(n))) return '—';
    return `${Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
}

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
        ? '—'
        : d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
}

function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
        ? '—'
        : d.toLocaleString('tr-TR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Europe/Istanbul',
          });
}
</script>
