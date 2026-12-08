<template>
    <Header />
    <div class="h-[calc(100vh-64px)]">
        
            <div class="flex flex-row w-full h-[calc(100vh-64px)] bg-gray-50">
                <CargoOwner />
                <div class="flex-1 min-w-0 min-h-0 flex flex-col overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6">
                    <!-- Sayfa yolu içerik kartının içinde; kart sayfanın altına kadar iner (alt boşluk yok) -->
                    <div class="bg-white rounded-t-2xl border border-b-0 border-gray-200 shadow-sm flex-1 sm:p-5 flex flex-col overflow-hidden">
                        <AccountBreadcrumb class="mb-4 shrink-0 px-4 pt-4 sm:px-0 sm:pt-0" />
                        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                            <h2 class="text-2xl font-semibold text-gray-900">İlanlarım</h2>
                            <router-link
                                to="/cargo-owner/posts/create"
                                class="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 transition-colors shrink-0"
                            >
                                <i class="pi pi-plus" style="font-size: 14px;"></i>
                                İlan Oluştur
                            </router-link>
                        </div>

                        <!-- Sekmeler: Devam eden, Tamamlanan, İptal edilen -->
                        <div class="inline-flex p-1 rounded-xl bg-gray-100 border border-gray-200/80 mb-4">
                            <button
                                v-for="tab in postTabs"
                                :key="tab.value"
                                type="button"
                                @click="selectedStatus = tab.value"
                                :class="[
                                    'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-200',
                                    selectedStatus === tab.value
                                        ? 'bg-white text-primary shadow-sm border border-gray-200/60'
                                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50/80'
                                ]"
                            >
                                <i :class="['pi text-[13px]', tab.icon]"></i>
                                <span>{{ tab.label }} ({{ statusCounts[tab.value] ?? 0 }})</span>
                            </button>
                        </div>

                        <div v-if="loading" class="flex items-center justify-center flex-1 text-gray-500">
                            <i class="pi pi-spin pi-spinner text-2xl"></i>
                            <span class="ml-2">İlanlar yükleniyor...</span>
                        </div>
                        <div v-else-if="error" class="flex flex-col items-center justify-center flex-1 text-red-600">
                            <i class="pi pi-exclamation-triangle text-2xl mb-2"></i>
                            <p>{{ error }}</p>
                        </div>
                        <div v-else-if="!shipments.length" class="flex flex-col items-center justify-center flex-1 text-gray-500 py-12">
                            <i class="pi pi-inbox text-4xl mb-2 text-gray-300"></i>
                            <p>{{ emptyMessage }}</p>
                        </div>
                        <div
                            v-else
                            ref="listRef"
                            class="flex flex-col gap-2 overflow-y-auto flex-1 min-h-0 pb-4"
                        >
                            <Product
                                variant="list"
                                v-for="shipment in shipments"
                                :key="shipment.id"
                                :shipment="shipment"
                                :slug="String(shipment.slug)"
                                :prevent-navigation="selectedStatus === 'done'"
                                :show-attachments-list="selectedStatus === 'done'"
                                @canceled="onShipmentCanceled"
                                @card-click="openAttachmentsModal"
                            />
                        </div>

                        <!-- Sayfalama (sayfa başına 10 ilan) -->
                        <div
                            v-if="!loading && !error && lastPage > 1"
                            class="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 px-3 sm:px-0 pb-3 sm:pb-0"
                        >
                            <p class="text-xs text-gray-500">
                                {{ total }} ilandan {{ rangeFrom }}–{{ rangeTo }} arası
                            </p>
                            <nav class="flex items-center gap-1" aria-label="Sayfalama">
                                <button
                                    type="button"
                                    class="h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                    :disabled="currentPage <= 1"
                                    aria-label="Önceki sayfa"
                                    @click="goToPage(currentPage - 1)"
                                >
                                    <i class="pi pi-chevron-left text-xs"></i>
                                </button>
                                <template v-for="(pg, i) in pageItems" :key="`${pg}-${i}`">
                                    <span v-if="pg === '…'" class="px-1.5 text-sm text-gray-400">…</span>
                                    <button
                                        v-else
                                        type="button"
                                        class="h-9 min-w-9 px-2 rounded-lg text-sm font-semibold transition-colors"
                                        :class="pg === currentPage
                                            ? 'bg-primary text-white'
                                            : 'border border-gray-200 text-gray-700 hover:bg-gray-50'"
                                        :aria-current="pg === currentPage ? 'page' : undefined"
                                        @click="goToPage(pg)"
                                    >
                                        {{ pg }}
                                    </button>
                                </template>
                                <button
                                    type="button"
                                    class="h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                    :disabled="currentPage >= lastPage"
                                    aria-label="Sonraki sayfa"
                                    @click="goToPage(currentPage + 1)"
                                >
                                    <i class="pi pi-chevron-right text-xs"></i>
                                </button>
                            </nav>
                        </div>
                    </div>
                </div>
            </div>
        
    </div>

    <ShipmentAttachmentsModal
        v-model:open="attachmentsModalOpen"
        :shipment-id="selectedShipment?.id"
        :route-label="attachmentsRouteLabel"
        @uploaded="loadShipments"
    />
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { storeToRefs } from 'pinia';
import Header from '@/components/Header.vue';
import CargoOwner from '@/components/CargoOwner.vue';
import AccountBreadcrumb from '@/components/AccountBreadcrumb.vue';
import Product from '@/components/Product.vue';
import ShipmentAttachmentsModal from '@/components/ShipmentAttachmentsModal.vue';
import api from '@/api';
import { useAuthStore } from '@/stores/auth';

const { user } = storeToRefs(useAuthStore());

const loading = ref(true);
const error = ref(null);
const shipments = ref([]);
const selectedStatus = ref('active');

/** Sayfalama: sayfa başına 10 ilan */
const PAGE_SIZE = 10;
const currentPage = ref(1);
const lastPage = ref(1);
const total = ref(0);
const listRef = ref(null);

const rangeFrom = computed(() => (total.value ? (currentPage.value - 1) * PAGE_SIZE + 1 : 0));
const rangeTo = computed(() => Math.min(currentPage.value * PAGE_SIZE, total.value));

/** 1 … 4 5 6 … 12 */
const pageItems = computed(() => {
    const last = lastPage.value;
    const cur = currentPage.value;
    if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
    const items = [1];
    const start = Math.max(2, cur - 1);
    const end = Math.min(last - 1, cur + 1);
    if (start > 2) items.push('…');
    for (let i = start; i <= end; i++) items.push(i);
    if (end < last - 1) items.push('…');
    items.push(last);
    return items;
});

function goToPage(pg) {
    const target = Math.min(Math.max(1, pg), lastPage.value);
    if (target === currentPage.value) return;
    currentPage.value = target;
    loadShipments();
}
/** Sekme başlıklarındaki sayılar — API `status_counts` ile güncellenir */
const statusCounts = ref({
    active: 0,
    accepted: 0,
    done: 0,
    canceled: 0,
});

const attachmentsModalOpen = ref(false);
const selectedShipment = ref(null);

const attachmentsRouteLabel = computed(() => {
    const s = selectedShipment.value;
    if (!s) return '';
    const from = [s.f_where_city, s.f_where_district].filter(Boolean).join(' / ');
    const to = [s.t_where_city, s.t_where_district].filter(Boolean).join(' / ');
    if (from && to) return `${from} → ${to}`;
    return from || to || '';
});

function openAttachmentsModal(shipment) {
    if (selectedStatus.value !== 'done') return;
    selectedShipment.value = shipment;
    attachmentsModalOpen.value = true;
}

const postTabs = [
    { value: 'active', label: 'İlanda Olanlar', icon: 'pi-sync' },
    { value: 'accepted', label: 'Devam Eden', icon: 'pi-sync' },
    { value: 'done', label: 'Tamamlanan', icon: 'pi-check-circle' },
    { value: 'canceled', label: 'İptal Edilen', icon: 'pi-times-circle' },
];

const emptyMessage = computed(() => {
    if (selectedStatus.value === 'active') return 'Henüz yayında (teklif bekleyen) ilanınız yok.';
    if (selectedStatus.value === 'accepted') return 'Henüz devam eden (anlaşılmış) ilanınız yok.';
    if (selectedStatus.value === 'done') return 'Henüz tamamlanan ilanınız yok.';
    if (selectedStatus.value === 'canceled') return 'İptal edilen ilanınız yok.';
    return 'Henüz ilanınız bulunmuyor.';
});

async function loadShipments() {
    const id = user.value?.id;
    if (!id) {
        error.value = 'Kullanıcı bilgisi bulunamadı. Lütfen tekrar giriş yapın.';
        loading.value = false;
        return;
    }
    try {
        loading.value = true;
        error.value = null;
        const res = await api.get(`/shipments/creator/${id}`, {
            params: { status: selectedStatus.value, page: currentPage.value, limit: PAGE_SIZE },
        });
        const content = res.data?.content ?? res.data;
        // Laravel sayfalama: { data: [...], current_page, status_counts, ... } veya düz dizi
        const list = content?.data ?? (Array.isArray(content) ? content : []);
        shipments.value = Array.isArray(list) ? list : [];
        lastPage.value = Number(content?.last_page) || 1;
        total.value = Number(content?.total) || shipments.value.length;
        currentPage.value = Number(content?.current_page) || currentPage.value;
        // Silme / iptal sonrası boş kalan sayfadan bir öncekine dön
        if (!shipments.value.length && currentPage.value > 1 && currentPage.value > lastPage.value) {
            currentPage.value = lastPage.value;
            return loadShipments();
        }
        listRef.value?.scrollTo?.({ top: 0 });
        const sc = content?.status_counts;
        if (sc && typeof sc === 'object') {
            statusCounts.value = {
                active: Number(sc.active) || 0,
                accepted: Number(sc.accepted) || 0,
                done: Number(sc.done) || 0,
                canceled: Number(sc.canceled) || 0,
            };
        }
    } catch (err) {
        error.value = err.response?.data?.message || err.message || 'İlanlar yüklenirken bir hata oluştu';
        shipments.value = [];
    } finally {
        loading.value = false;
    }
}

function onShipmentCanceled() {
    loadShipments();
}

watch(selectedStatus, () => {
    currentPage.value = 1;
    loadShipments();
});

onMounted(() => {
    loadShipments();
});
</script>
