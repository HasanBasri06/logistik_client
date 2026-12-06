<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import api from '@/api';
import { vehicleImageUrl } from '@/lib/catalog-assets';
import StoreDownloadBars from '@/components/StoreDownloadBars.vue';
import HeroBackdrop from '@/components/HeroBackdrop.vue';

const router = useRouter();

const authStore = useAuthStore();

const fromQuery = ref('');
const toQuery = ref('');
const fromResults = ref([]);
const toResults = ref([]);
const showFromDropdown = ref(false);
const showToDropdown = ref(false);
const fromLoading = ref(false);
const toLoading = ref(false);
const fromPlaceholder = ref('Nereden');
const toPlaceholder = ref('Nereye');

const fromRef = ref(null);
const toRef = ref(null);
const carRef = ref(null);

const closeAllDropdowns = (e) => {
    if (fromRef.value && !fromRef.value.contains(e.target)) showFromDropdown.value = false;
    if (toRef.value && !toRef.value.contains(e.target)) showToDropdown.value = false;
    if (carRef.value && !carRef.value.contains(e.target)) showCarDropdown.value = false;
};

const onEscape = (e) => {
    if (e.key === 'Escape') {
        showFromDropdown.value = false;
        showToDropdown.value = false;
        showCarDropdown.value = false;
    }
};

onMounted(() => {
    document.addEventListener('click', closeAllDropdowns);
    document.addEventListener('keydown', onEscape);
    startHeroStatsAnimation();
});
onUnmounted(() => {
    stopHeroStatsAnimation();
    document.removeEventListener('click', closeAllDropdowns);
    document.removeEventListener('keydown', onEscape);
});

let fromTimer = null;
let toTimer = null;

const searchCities = async (query, results, loading) => {
    if (query.length < 1) {
        results.value = [];
        return;
    }
    loading.value = true;
    try {
        const res = await api.get('/locations/cities', { params: { search: query } });
        results.value = res.data?.content ?? [];
    } catch {
        results.value = [];
    } finally {
        loading.value = false;
    }
};

watch(fromQuery, (val) => {
    clearTimeout(fromTimer);
    if (val.length < 1) { fromResults.value = []; showFromDropdown.value = false; return; }
    fromTimer = setTimeout(() => {
        searchCities(val, fromResults, fromLoading);
        showFromDropdown.value = true;
    }, 300);
});

watch(toQuery, (val) => {
    clearTimeout(toTimer);
    if (val.length < 1) { toResults.value = []; showToDropdown.value = false; return; }
    toTimer = setTimeout(() => {
        searchCities(val, toResults, toLoading);
        showToDropdown.value = true;
    }, 300);
});

const selectFrom = (city) => {
    fromQuery.value = city.name;
    showFromDropdown.value = false;
};

const selectTo = (city) => {
    toQuery.value = city.name;
    showToDropdown.value = false;
};

const swap = () => {
    const temp = fromQuery.value;
    fromQuery.value = toQuery.value;
    toQuery.value = temp;
};

const cars = ref([]);
const carsLoading = ref(false);
const selectedCar = ref(null);
const showCarDropdown = ref(false);

const getCarImageUrl = (image) => vehicleImageUrl(image);

const toggleCarDropdown = async () => {
    showCarDropdown.value = !showCarDropdown.value;
    if (!showCarDropdown.value || cars.value.length) return;
    carsLoading.value = true;
    try {
        const res = await api.get('/cars');
        cars.value = res.data?.content?.cars ?? [];
    } catch {
        cars.value = [];
    } finally {
        carsLoading.value = false;
    }
};

const selectCar = (car) => {
    selectedCar.value = car;
    showCarDropdown.value = false;
};

const handleSearch = () => {
    const query = {};
    if (fromQuery.value) query.from = fromQuery.value;
    if (toQuery.value) query.to = toQuery.value;
    if (selectedCar.value) query.car = selectedCar.value.id;

    if (!authStore.isAuthenticated) {
        sessionStorage.setItem('pendingSearch', JSON.stringify(query));
        window.dispatchEvent(new Event('open-login'));
        return;
    }

    router.push({ path: '/panel', query });
};

/** Hero istatistikleri: sayfa açılışında 0'dan hedefe */
const statPercent = ref(0);
const statMultiplier = ref(0);
const statReviews = ref(0);

let statsAnimActive = false;
let statsRafId = 0;

function easeOutCubic(t) {
    return 1 - (1 - t) ** 3;
}

function startHeroStatsAnimation() {
    statsAnimActive = true;
    const durationMs = 2200;
    const targets = { percent: 30, multiplier: 2.5, reviews: 99 };
    const start = performance.now();

    function frame(now) {
        if (!statsAnimActive) return;
        const t = Math.min(1, (now - start) / durationMs);
        const e = easeOutCubic(t);
        statPercent.value = Math.round(targets.percent * e);
        statMultiplier.value = Math.round(targets.multiplier * e * 10) / 10;
        statReviews.value = Math.round(targets.reviews * e);
        if (t < 1) {
            statsRafId = requestAnimationFrame(frame);
        } else {
            statPercent.value = targets.percent;
            statMultiplier.value = targets.multiplier;
            statReviews.value = targets.reviews;
            statsAnimActive = false;
        }
    }
    statsRafId = requestAnimationFrame(frame);
}

function stopHeroStatsAnimation() {
    statsAnimActive = false;
    if (statsRafId) cancelAnimationFrame(statsRafId);
    statsRafId = 0;
}
</script>

<template>
    <div class="w-full min-h-[500px] md:h-auto relative -mt-16 pt-16 px-4 lg:px-0 flex justify-center items-center overflow-hidden">
        <!-- Arka plan: desenler + başlığın etrafından geçen kuş bakışı tırlar -->
        <HeroBackdrop />
        <div class="relative z-10 flex h-full min-h-[500px] w-full max-w-[900px] flex-col items-center justify-center gap-8 py-10 md:min-h-0 md:gap-14 md:py-16">
            <div class="flex flex-col w-full max-w-[700px] mx-auto items-center gap-6 md:gap-8">
                <div class="flex flex-col w-full text-center gap-4">
                    <h1 class="text-3xl md:text-5xl lg:text-6xl font-black leading-tight md:leading-normal">Yüklerinizi <span class="text-primary">kolayca yönetin ve takip edin</span></h1>
                    <p class="text-sm md:text-lg">Yüklerinizi tek platform üzerinden oluşturun, taşıyıcılarla eşleşin ve sevkiyat sürecini kolayca yönetin.</p>
                </div>

                <StoreDownloadBars
                    layout="row"
                    variant="brand"
                />

                <form @submit.prevent="handleSearch" class="flex flex-col md:flex-row md:justify-center items-stretch md:items-center relative bg-transparent md:bg-white rounded-xl w-full">

                <div ref="fromRef" class="relative">
                    <input
                        v-model="fromQuery"
                        type="text"
                        :placeholder="fromPlaceholder"
                        autocomplete="off"
                        @focus="fromPlaceholder = 'Lütfen seçmek istediğiniz ili yazınız'; fromQuery.length >= 1 && (showFromDropdown = true)"
                        @blur="fromPlaceholder = 'Nereden'"
                        class=" w-full md:w-auto border border-gray-300 md:border-l md:border-t md:border-b md:border-r-0 rounded-lg md:rounded-none md:rounded-t-none md:rounded-l-xl px-4 py-4 outline-none bg-white"
                    />
                    <div v-if="showFromDropdown" class="absolute top-full left-0 mt-2 w-full md:w-72 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden">
                        <div v-if="fromLoading" class="flex items-center justify-center py-4">
                            <i class="pi pi-spin pi-spinner text-primary"></i>
                        </div>
                        <div v-else-if="fromResults.length" class="max-h-56 overflow-y-auto">
                            <div class="px-3 py-2">
                                <span class="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Bunu mu arattınız?</span>
                            </div>
                            <button
                                v-for="city in fromResults"
                                :key="city.id"
                                type="button"
                                @mousedown.prevent="selectFrom(city)"
                                class="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                                <i class="pi pi-map-marker text-xs text-gray-400"></i>
                                {{ city.name }}
                            </button>
                        </div>
                        <div v-else class="px-4 py-4 text-sm text-gray-400 text-center">Sonuç bulunamadı</div>
                    </div>
                </div>

                <div class="hidden md:block h-px w-60 bg-gray-300 absolute top-0 left-2/4 -translate-x-3/4"></div>
                <div class="hidden md:block h-px w-72 bg-gray-300 absolute bottom-0 left-6"></div>

                <div @click="swap" class="w-10 h-10 rounded-full cursor-pointer bg-primary/30 text-primary flex items-center justify-center mx-auto md:mx-0 -my-3 md:my-0 z-10 md:z-auto shrink-0">
                    <i class="pi pi-arrow-right-arrow-left md:pi-arrow-right-arrow-left rotate-90 md:rotate-0"></i>
                </div>

                <div ref="toRef" class="relative">
                    <input
                        v-model="toQuery"
                        type="text"
                        :placeholder="toPlaceholder"
                        autocomplete="off"
                        @focus="toPlaceholder = 'Lütfen seçmek istediğiniz ili yazınız'; toQuery.length >= 1 && (showToDropdown = true)"
                        @blur="toPlaceholder = 'Nereye'"
                        class="rounded-lg md:rounded-none w-full md:w-auto border border-gray-300 md:border-r md:border-t md:border-b md:border-l-0 px-4 py-4 outline-none bg-white"
                    />
                    <div v-if="showToDropdown" class="absolute top-full left-0 mt-2 w-full md:w-72 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden">
                        <div v-if="toLoading" class="flex items-center justify-center py-4">
                            <i class="pi pi-spin pi-spinner text-primary"></i>
                        </div>
                        <div v-else-if="toResults.length" class="max-h-56 overflow-y-auto">
                            <div class="px-3 py-2">
                                <span class="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Bunu mu arattınız?</span>
                            </div>
                            <button
                                v-for="city in toResults"
                                :key="city.id"
                                type="button"
                                @mousedown.prevent="selectTo(city)"
                                class="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                                <i class="pi pi-map-marker text-xs text-gray-400"></i>
                                {{ city.name }}
                            </button>
                        </div>
                        <div v-else class="px-4 py-4 text-sm text-gray-400 text-center">Sonuç bulunamadı</div>
                    </div>
                </div>

                <div class="flex-col md:flex-row md:contents ">
                    <div ref="carRef" class="relative flex-1 md:flex-none mt-4 md:mt-0">
                        <div
                            @click="toggleCarDropdown"
                            class="border border-gray-300 md:border-r md:border-t md:border-b md:border-l-0 w-full md:w-28 px-4 py-[19px] bg-white cursor-pointer flex items-center gap-2 select-none rounded-lg md:rounded-none"
                        >
                            <span :class="selectedCar ? 'text-gray-900' : 'text-gray-400'" class="text-sm truncate">
                                {{ selectedCar ? selectedCar.name : 'Taşıt' }}
                            </span>
                            <i class="pi pi-chevron-down text-xs text-gray-400 ml-auto transition-transform" :class="showCarDropdown && 'rotate-180'"></i>
                        </div>
                        <div v-if="showCarDropdown" class="absolute top-full right-0 mt-2 w-full md:w-80 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden">
                            <div v-if="carsLoading" class="flex items-center justify-center py-6">
                                <i class="pi pi-spin pi-spinner text-primary"></i>
                            </div>
                            <div v-else-if="cars.length" class="flex flex-col">
                                <div class="px-3 py-2 shrink-0">
                                    <span class="text-[11px] font-medium text-gray-400 uppercase tracking-wide">Araç seçin</span>
                                </div>
                                <!-- Mobil: yatay kaydırma, snap ile tek araç; md+: klasik dikey liste -->
                                <div
                                    class="flex flex-row md:flex-col overflow-x-auto md:overflow-y-auto md:overflow-x-hidden overflow-y-hidden max-h-none md:max-h-72 max-md:snap-x max-md:snap-mandatory scroll-smooth touch-pan-x [-webkit-overflow-scrolling:touch] pb-1 md:pb-0 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 md:[&::-webkit-scrollbar]:h-auto md:[&::-webkit-scrollbar]:w-1.5"
                                >
                                    <button
                                        v-for="car in cars"
                                        :key="car.id"
                                        type="button"
                                        @mousedown.prevent="selectCar(car)"
                                        class="flex-none w-full min-w-full md:min-w-0 shrink-0 max-md:snap-start text-left px-4 py-3 md:py-2.5 text-sm text-gray-700 hover:bg-primary/5 hover:text-primary flex items-center gap-3 transition-colors cursor-pointer select-none border-b border-gray-50 md:border-b-0 last:border-b-0"
                                        :class="selectedCar?.id === car.id && 'bg-primary/5 text-primary font-semibold'"
                                    >
                                        <img :src="getCarImageUrl(car.image)" :alt="car.name" class="w-12 h-8 md:w-10 md:h-7 object-contain shrink-0" />
                                        <span class="truncate flex-1">{{ car.name }}</span>
                                        <i v-if="selectedCar?.id === car.id" class="pi pi-check text-xs text-primary shrink-0"></i>
                                    </button>
                                </div>
                            </div>
                            <div v-else class="px-4 py-4 text-sm text-gray-400 text-center">Araç bulunamadı</div>
                        </div>
                    </div>
                    <button type="submit" class="bg-primary w-full md:w-auto mt-4 md:mt-0 text-white cursor-pointer px-4 py-4 rounded-none md:rounded-bl-none md:rounded-r-xl border border-primary shrink-0">Taşıt Ara</button>
                </div>
            </form>
            </div>

            <div class="flex flex-wrap justify-center gap-6 md:gap-10">
                <div class="flex flex-col gap-2 text-center">
                    <h3 class="text-2xl md:text-4xl font-bold tabular-nums text-secondary">{{ statPercent }}%</h3>
                    <p class="text-xs md:text-sm text-gray-600">Daha ucuz</p>
                </div>
                <div class="flex flex-col gap-2 text-center">
                    <h3 class="text-2xl md:text-4xl font-bold tabular-nums text-secondary">{{ statMultiplier.toFixed(1) }}X</h3>
                    <p class="text-xs md:text-sm text-gray-600">Fazla sonuç alma</p>
                </div>
                <div class="flex flex-col gap-2 text-center">
                    <h3 class="text-2xl md:text-4xl font-bold tabular-nums text-secondary">{{ statReviews }}+</h3>
                    <p class="text-xs md:text-sm text-gray-600">Pozitif yorum</p>
                </div>
            </div>
        </div>
    </div>
</template>