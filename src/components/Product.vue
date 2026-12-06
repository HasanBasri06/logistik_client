<template>
  <!-- LİSTE GÖRÜNÜMÜ: tek satır; araç görseli solda, bilgiler yan yana (variant="list") -->
  <div
    v-if="variant === 'list'"
    class="w-full shrink-0 min-h-[96px] flex items-stretch bg-white border border-gray-200 rounded-xl overflow-hidden cursor-pointer transition-colors hover:border-primary hover:bg-primary/[0.02]"
    @click="handleClick($event, shipment)"
  >
    <!-- Sol şerit: Fast / Parça Yük / normal rengi -->
    <span
      class="w-1 shrink-0"
      :class="isFast ? 'bg-blue-600' : isPartLoad ? 'bg-secondary' : 'bg-primary'"
      aria-hidden="true"
    />
    <!-- Araç görseli -->
    <div class="hidden sm:flex w-28 md:w-36 shrink-0 items-center justify-center bg-gray-50 border-r border-gray-100 p-3">
      <img
        v-if="vehicles[0]?.image"
        :src="vehicles[0].image"
        :alt="vehicles[0].label"
        class="w-full h-20 object-contain"
        loading="lazy"
      />
      <i v-else class="pi pi-truck text-2xl text-gray-300" />
    </div>

    <div class="flex-1 min-w-0 flex flex-col md:flex-row md:items-center gap-3 md:gap-5 px-4 sm:px-5 py-4 sm:py-5">
      <!-- Güzergah + tarih/saat -->
      <div class="md:w-[34%] min-w-0">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-sm font-bold text-gray-900 truncate">{{ fromPlaceText }}</span>
          <ArrowRight class="w-3.5 h-3.5 text-primary shrink-0" />
          <span class="text-sm font-bold text-gray-900 truncate">{{ toPlaceText }}</span>
        </div>
        <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
          <span><i class="pi pi-calendar text-[10px] mr-1" />{{ departureDateText }}</span>
          <span v-if="shipment?.departure_time">· {{ shipment.departure_time }}<template v-if="shipment?.time_arrival"> → {{ shipment.time_arrival }}</template></span>
          <span
            v-if="stripLabel"
            class="inline-flex items-center gap-1 px-1.5 rounded text-[10px] font-bold text-white"
            :class="isFast ? 'bg-blue-600' : 'bg-secondary'"
          ><i v-if="isFast" class="pi pi-bolt text-[9px]" />{{ stripLabel }}</span>
        </div>
      </div>

      <!-- Yük ve araç bilgisi -->
      <div class="md:w-[24%] min-w-0 text-xs text-gray-600">
        <p class="truncate"><span class="font-semibold text-gray-800">{{ formatWeight(shipment.weight) }}</span> · {{ shipment.post_type?.value || '—' }}</p>
        <p class="truncate mt-0.5 text-gray-500">{{ vehicles.map((v) => v.label).join(', ') || '—' }}</p>
      </div>

      <!-- Yayınlayan + teklif -->
      <div class="md:flex-1 min-w-0 flex items-center gap-2">
        <img :src="creatorAvatarUrl" :alt="shipment.creator?.full_name" class="w-7 h-7 rounded-full object-cover border border-gray-200 shrink-0" />
        <div class="min-w-0">
          <p class="text-xs font-semibold text-gray-800 truncate">
            {{ creatorDisplayName }}
            <i v-if="shipment.creator?.verified == 1" class="pi pi-verified text-blue-500 text-[11px]" />
          </p>
          <p class="text-[11px] text-gray-500 truncate">
            <Star size="10" class="inline w-3 h-3 text-primary fill-primary -mt-0.5" /> {{ creatorScoreText }} · {{ requestText }}
          </p>
        </div>
      </div>

      <!-- Fiyat + aksiyonlar -->
      <div class="flex items-center gap-2 shrink-0 md:justify-end">
        <span
          v-if="showOwnerNotLiveBadge"
          class="inline-flex items-center rounded-full bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 text-[11px] font-semibold"
        >Yayında değil</span>
        <button
          v-else-if="showOwnerCancelButton"
          type="button"
          class="bg-red-100 hover:bg-red-200 text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
          @click.stop="handleCanceledBtn($event, shipment)"
        >İptal Et</button>
        <span class="inline-flex items-center py-1.5 px-3 rounded-full bg-primary/10 text-xs font-bold text-primary whitespace-nowrap">
          {{ shipment?.price }}<template v-if="showKdvLabel"> +KDV</template>
        </span>
        <i class="hidden md:block pi pi-chevron-right text-xs text-gray-300" />
      </div>
    </div>
  </div>

  <!-- KART GÖRÜNÜMÜ (varsayılan) -->
  <div
    v-else
    class="w-full min-h-fit rounded-2xl bg-white border border-gray-200 overflow-hidden cursor-pointer transition-all duration-300 shadow-sm hover:border-primary hover:shadow-[0_4px_12px_rgba(0,160,174,0.15)] hover:-translate-y-0.5"
    @click="handleClick($event, shipment)"
  >
    <!-- Kalkış tarihi / parça yük — mobil ilan kartı ile aynı üst şerit -->
    <div
      class="w-full h-[25px] px-4 flex shrink-0 relative items-center"
      :class="[
        isFast ? 'bg-blue-600' : isPartLoad ? 'bg-secondary' : 'bg-primary',
        stripLabel ? 'grid grid-cols-[1fr_1.4fr_1fr]' : 'flex-row justify-between',
      ]"
    >
      <template v-if="stripLabel">
        <span class="text-white text-xs font-semibold text-left">Kalkış Tarihi</span>
        <span class="text-white text-xs font-semibold text-center truncate">
          <i v-if="isFast" class="pi pi-bolt text-[10px] mr-0.5"></i>{{ stripLabel }}
        </span>
        <span class="text-white text-xs font-semibold text-right">{{ shipment.departure_date_text }}</span>
      </template>
      <template v-else>
        <span class="text-white text-xs font-semibold">Kalkış Tarihi</span>
        <span class="text-white text-xs font-semibold">{{ shipment.departure_date_text }}</span>
      </template>
    </div>

    <!-- Üst Bölüm: Nereden-Nereye ve Gidiş Saati -->
    <div
      class="flex flex-row justify-between items-start gap-4 py-5 px-4 sm:py-6 sm:px-6 border-b border-gray-100"
    >
      <!-- Nereden-Nereye: mobilde [saatler] [ok] [yerler]; masaüstünde yatay -->
      <div class="flex flex-row items-stretch gap-0 sm:gap-4 flex-1 min-w-0">
        <!-- Mobil: saatler okun solunda -->
        <div class="flex flex-col justify-between gap-2 shrink-0 sm:hidden py-0.5 text-xs">
          <div class="inline-flex items-center h-5 px-2 rounded-full bg-primary/10" v-if="shipment?.departure_time">
            <span class=" font-semibold text-primary">{{ shipment?.departure_time ?? '' }}</span>
          </div>
          <div class="inline-flex items-center h-5 px-2 rounded-full bg-primary/10" v-if="shipment?.time_arrival">
            <span class=" font-semibold text-primary">{{ shipment?.time_arrival ?? '' }}</span>
          </div>
        </div>
        <!-- Mobil: dikey çizgi ve aşağı ok -->
        <div class="flex flex-col  items-center shrink-0 w-5 sm:hidden">
          <div class="flex-1 min-h-5 flex justify-center">
            <div class="w-0.5 h-full rounded-full bg-primary/60"></div>
          </div>
          <ArrowDown class="w-3.5 h-3.5 text-primary/60 shrink-0  -mt-2 relative" />
        </div>
        <!-- İçerik: mobilde dikey; sm+ yatay — üst hizalı + orta sütun dikey ortalı (panel ile aynı okunabilirlik) -->
        <div class="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5 flex-1 min-w-0 text-sm relative min-h-0">
          <div class="flex flex-col gap-2 sm:gap-2.5 items-start w-auto min-w-0">
            <div class="font-semibold text-gray-900 leading-snug truncate max-w-full">{{ fromPlaceText }}</div>
            <div class="hidden sm:inline-flex items-center py-1 px-2.5 sm:px-3 rounded-full bg-primary/10">
              <span class="text-xs font-semibold text-primary">{{ shipment?.departure_time ?? 'belirtilmemiş' }}</span>
            </div>
          </div>
          <!-- Masaüstü: yatay çizgi + süre + sağ ok (yüksek sütunlar arasında görsel olarak ortada) -->
          <div
            class="hidden sm:flex flex-col items-center justify-center gap-1 shrink-0 w-[100px] sm:w-[120px] self-center"
          >
            <div class="w-full h-0.5 rounded-full bg-linear-to-r from-primary to-primary/30"></div>
            <div class="text-[10px] sm:text-xs font-medium text-gray-500 whitespace-nowrap text-center px-0.5">
              {{ shipment?.hours ?? 'belirtilmemiş' }}
            </div>
            <ArrowRight class="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
          </div>
          <div class="flex flex-col gap-2 sm:gap-2.5 items-start min-w-0 sm:flex-1 relative">
            <div class="font-semibold text-gray-900 leading-snug truncate max-w-full">{{ toPlaceText }}</div>
            <div class="hidden sm:inline-flex items-center py-1 px-2.5 sm:px-3 rounded-full bg-primary/10">
              <span class="text-xs font-semibold text-primary">{{ shipment?.time_arrival ?? 'belirtilmemiş' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Ücret + masaüstünde İptal (solda); mobilde yalnızca fiyat — İptal altta grid’de -->
      <div class="flex flex-row items-center gap-2 sm:gap-3 shrink-0 self-start pt-0.5 sm:pt-1">
        <button
          v-if="showOwnerCancelButton"
          type="button"
          class="hidden sm:inline-flex bg-red-200 text-red-700 text-sm px-4 py-1 rounded-md cursor-pointer"
          @click.stop="handleCanceledBtn($event, shipment)"
        >
          İptal Et
        </button>
        <div class="flex flex-col items-end sm:flex-row sm:items-center gap-0.5 sm:gap-1.5">
          <div
            class="inline-flex items-center py-1.5 px-3 text-sm sm:px-3.5 rounded-full bg-primary/10 sm:text-xs font-semibold text-primary whitespace-nowrap"
          >
            {{ shipment?.price }}
          </div>
          <span
            v-if="showKdvLabel"
            class="text-[11px] font-semibold text-primary sm:text-xs"
          >
            +KDV
          </span>
        </div>
      </div>
    </div>

    <!-- Alt Bölüm: Masaüstünde eski yatay düzen, mobilde grid + profil (mobilde her zaman açık) -->
    <div
      class="border-t border-gray-100 py-3 px-4 sm:px-6 sm:py-0 sm:h-20 min-h-0 sm:min-h-[72px] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3"
    >
      <!-- Masaüstü: yatay satır (avatar, puan, ağırlık, tip, teklif, iptal) -->
      <div class="hidden sm:flex flex-wrap items-center gap-x-4 gap-y-0 flex-1 min-w-0">
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-8 h-8 rounded-full border-[1.5px] relative border-primary flex items-center justify-center bg-white shrink-0">
            <div v-if="shipment.creator?.verified == 1" class="w-5 h-5 bg-white absolute -top-2 -right-2 rounded-full flex items-center justify-center">
              <i class="pi pi-verified text-blue-500"></i>
            </div>
            <img :src="creatorAvatarUrl" :alt="shipment.creator?.full_name" class="w-full rounded-full h-full object-cover" />
          </div>

          <span class="text-sm font-medium text-gray-600 truncate">{{ creatorDisplayName }}</span>
        </div>
        <div class="w-px h-5 bg-gray-200 shrink-0"></div>
        <div class="flex items-center gap-1 shrink-0">
          <span class="text-sm font-medium text-gray-600">{{ creatorScoreText }}</span>
          <Star size="12" class="w-3.5 h-3.5 text-primary fill-primary shrink-0" />
        </div>
        <div class="w-px h-5 bg-gray-200 shrink-0"></div>
        <div class="text-sm font-medium text-gray-600 shrink-0">{{ formatWeight(shipment.weight) }}</div>
        <div class="w-px h-5 bg-gray-200 shrink-0"></div>
        <div class="text-sm font-medium text-gray-600 shrink-0">{{ shipment.post_type?.value }}</div>
        <div class="w-px h-5 bg-gray-200 shrink-0"></div>
        <span class="text-sm text-gray-500 shrink-0">{{ requestText }}</span>
        <div v-if="showOwnerNotLiveBadge" class="flex items-center shrink-0">
          <div class="w-px h-5 bg-gray-200 mr-4"></div>
          <span
            class="inline-flex items-center rounded-full bg-slate-100 text-slate-800 border border-slate-200 px-3 py-1 text-xs font-semibold"
          >
            İlanınız şu an yayında değildir
          </span>
        </div>
      </div>
      <div class="hidden sm:flex items-center min-w-0 shrink-0">
        <VehicleStack :vehicles="vehicles" />
      </div>

      <!-- Mobil: grid-cols-2 detay listesi (sağ sütun yazıları align-end) -->
      <div class="grid grid-cols-2 gap-x-3 gap-y-2 order-1 min-w-0 sm:hidden">
        <div class="text-sm text-gray-600">
          <span class="text-gray-400 font-medium">Ağırlık</span>
          <span class="ml-1 font-medium text-gray-800">{{ formatWeight(shipment.weight) }}</span>
        </div>
        <div class="inline-flex items-center justify-end w-full text-end">
          <span class="inline-flex px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-sm font-medium">{{ shipment.post_type?.value }}</span>
        </div>
        <p class="text-sm text-gray-500 min-w-0">{{ requestText }}</p>
        <div class="min-w-0 flex justify-end">
          <VehicleStack :vehicles="vehicles" />
        </div>
        <template v-if="showOwnerNotLiveBadge">
          <div class="col-span-2 flex justify-end">
            <span
              class="inline-flex items-center rounded-full bg-slate-100 text-slate-800 border border-slate-200 px-3 py-1.5 text-xs font-semibold"
            >
              İlanınız şu an yayında değildir
            </span>
          </div>
        </template>
        <template v-else-if="showOwnerCancelButton">
          <div class="flex md:justify-end text-end">
            <button class="bg-red-100 hover:bg-red-200 text-red-700 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors cursor-pointer" @click.stop="handleCanceledBtn($event, shipment)">İptal Et</button>
          </div>
        </template>
      </div>

      <!-- Mobil: Yayınlayan profil + puan (en altta) -->
      <div class="flex items-center gap-3 py-2.5 px-3 rounded-xl bg-gray-50/80 border border-gray-100 order-2 sm:hidden">
        <div class="w-9 h-9 rounded-full border-2 border-primary/20 overflow-hidden flex items-center justify-center bg-white shrink-0 shadow-sm">
          <img :src="creatorAvatarUrl" :alt="shipment.creator?.full_name" class="w-full h-full object-cover" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">Yayınlayan</p>
          <p class="text-sm font-semibold text-gray-900 truncate">{{ creatorDisplayName }}</p>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <Star size="14" class="w-3.5 h-3.5 text-primary fill-primary" />
          <span class="text-sm font-semibold text-gray-800">{{ creatorScoreText }}</span>
        </div>
      </div>
    </div>

    <!-- Tamamlanan ilan: gönderilen belgeler -->
    <div
      v-if="showAttachmentsList && attachmentItems.length"
      class="border-t border-gray-100 bg-slate-50 px-4 py-3 sm:px-6"
    >
      <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Gönderilen Belgeler</p>
      <ul class="divide-y divide-gray-200/80 rounded-lg border border-gray-200 bg-white overflow-hidden">
        <li
          v-for="item in visibleAttachmentItems"
          :key="item.id"
          class="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
        >
          <span class="font-medium text-gray-800 truncate min-w-0">{{ item.title }}</span>
          <span class="text-xs text-gray-500 shrink-0">{{ formatAttachmentDate(item.created_at) }}</span>
        </li>
      </ul>
      <p v-if="hasMoreAttachments" class="mt-2 text-sm font-medium text-blue-600">
        +{{ extraAttachmentCount }} daha fazla belge
      </p>
    </div>
  </div>

  <!-- İptal Onay Modali -->
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="cancelModalOpen"
        class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 px-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="w-full max-w-md bg-white rounded-2xl shadow-xl p-5 sm:p-6">
          <h2 class="text-lg font-semibold text-gray-900 mb-1">İlanı iptal et</h2>
          <p class="text-sm text-gray-600 mb-4">
            Lütfen iptal nedenini seçin. Bu bilgi hizmet kalitesini artırmak için kullanılacaktır.
          </p>

          <label class="block text-sm font-medium text-gray-700 mb-2">Nedeni</label>
          <select
            v-model="cancelReason"
            :class="[
              'w-full rounded-lg border px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 mb-3',
              cancelReason
                ? 'border-red-400 focus:ring-red-200 focus:border-red-500 text-red-700'
                : 'border-gray-300 focus:ring-red-200 focus:border-red-500'
            ]"
          >
            <option value="" disabled>Bir neden seçin</option>
            <option v-for="reason in cancelReasons" :key="reason" :value="reason">
              {{ reason }}
            </option>
          </select>

          <div v-if="cancelReason === 'Diğer'" class="mb-3">
            <label class="block text-sm font-medium text-gray-700 mb-1">Diğer neden</label>
            <textarea
              v-model="cancelOtherReason"
              rows="3"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500 resize-none"
              placeholder="Kısaca açıklayın..."
            />
          </div>

          <div class="flex justify-end gap-2 mt-4">
            <button
              type="button"
              class="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
              @click="cancelModalOpen = false"
              :disabled="cancelSubmitting"
            >
              Vazgeç
            </button>
            <button
              type="button"
              class="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              @click="submitCancel"
              :disabled="cancelSubmitting || !cancelReason || (cancelReason === 'Diğer' && !cancelOtherReason.trim())"
            >
              {{ cancelSubmitting ? 'İptal ediliyor...' : 'İptal et' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router';
import { ref, computed } from 'vue';
import { Star, ArrowRight, ArrowDown } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { storeToRefs } from 'pinia';
import api from '@/api';
import { shouldShowKdvLabel } from '@/lib/shipment-kdv';
import { isShipmentPartLoad } from '@/lib/shipment-part-load';
import { shipmentVehicles } from '@/lib/shipment-vehicles';
import VehicleStack from '@/components/VehicleStack.vue';

const authStore = useAuthStore();
const {user} = storeToRefs(authStore);

const emit = defineEmits(['canceled', 'card-click']);

const props = defineProps({
    slug: {
        type: String,
        default: () => `post-${Math.random().toString(36).substr(2, 9)}`
    },
    shipment: {
        type: Object,
        default: () => ({})
    },
    preventNavigation: {
        type: Boolean,
        default: false,
    },
    showAttachmentsList: {
        type: Boolean,
        default: false,
    },
    /** 'card' (varsayılan) ya da 'list': tek satır liste görünümü (araç görseli solda) */
    variant: {
        type: String,
        default: 'card',
    },
});

const router = useRouter();
const route = useRoute();

/** Kendi ilanı — `/product/:slug` sayfasında iptal yok; aktif değilse “yayında değildir” rozeti */
const isListingOwner = computed(
  () => user.value?.id != null && Number(user.value.id) === Number(props.shipment?.creater_id)
);
const isProductDetailRoute = computed(() => route.path.startsWith('/product/'));
const showOwnerNotLiveBadge = computed(
  () =>
    isListingOwner.value &&
    isProductDetailRoute.value &&
    props.shipment?.status != null &&
    props.shipment.status !== 'active'
);
const showOwnerCancelButton = computed(
  () => isListingOwner.value && props.shipment?.status === 'active' && !isProductDetailRoute.value
);
const showKdvLabel = computed(() => shouldShowKdvLabel(props.shipment));
const isPartLoad = computed(() => isShipmentPartLoad(props.shipment));
/** Fast İlan: bugün ve 5 saat içinde kalkacak şekilde açılan ilan (sunucuda hesaplanır) */
const isFast = computed(() => props.shipment?.is_fast === true || Number(props.shipment?.is_fast) === 1);
/** Şeridin ortasındaki etiket: Fast İlan ve/veya Parça Yük */
const stripLabel = computed(() =>
  [isFast.value ? 'Fast İlan' : null, isPartLoad.value ? 'Parça Yük' : null].filter(Boolean).join(' · ')
);

const attachmentItems = computed(() => {
    const list = props.shipment?.attachments;
    return Array.isArray(list) ? list : [];
});

const visibleAttachmentItems = computed(() => attachmentItems.value.slice(0, 3));

const hasMoreAttachments = computed(() => attachmentItems.value.length > 3);

const extraAttachmentCount = computed(() => Math.max(0, attachmentItems.value.length - 3));

function formatAttachmentDate(value) {
    if (!value) return '—';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

// UserSection.vue ile aynı: resim yoksa ui-avatars.com API'sinden avatar
const fromPlaceText = computed(() => {
  const s = props.shipment;
  if (!s) return '—';
  const city = s.f_where_city ?? '';
  const district = s.f_where_district ?? '';
  if (!city && !district) return '—';
  return district ? `${city} / ${district}` : city;
});

const toPlaceText = computed(() => {
  const s = props.shipment;
  if (!s) return '—';
  const city = s.t_where_city ?? '';
  const district = s.t_where_district ?? '';
  if (!city && !district) return '—';
  return district ? `${city} / ${district}` : city;
});

/** Mobil `ShipmentProductCard` — `departure_date` üst şerit */
const departureDateText = computed(() => {
  const raw = props.shipment?.departure_date ?? props.shipment?.shipment_date;
  if (raw == null || raw === '') return '—';
  const str = String(raw).trim();
  const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return `${iso[3]}.${iso[2]}.${iso[1]}`;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }
  return str;
});

const creatorAvatarUrl = computed(() => {
  const c = props.shipment?.creator;
  const profileImg = c?.profile_image;
  if (c && profileImg != null && profileImg !== '') {
    const s = String(profileImg).trim();
    if (/^https?:\/\//i.test(s)) return s;
    const base = (import.meta.env.VITE_APP_SERVER_URL || '').replace(/\/$/, '');
    if (s.startsWith('/')) return base + s;
    return `${base}/storage/${s}`;
  }
  if (c?.image) return c.image;
  if (c?.avatar) return c.avatar;
  const name = c?.full_name || '?';
  return 'https://ui-avatars.com/api/?name=' + encodeURIComponent(name) + '&background=00A0AE&color=fff';
});

const handleClick = (e, shipment) => {
    if (props.preventNavigation) {
        emit('card-click', shipment);
        return;
    }
    const isOwner = user.value?.id == shipment?.creater_id;
    if (isOwner) {
        router.push(`/product/${props.slug}`);
    } else {
        router.push(`/posts/${props.slug}`);
    }
};

const requestText = computed(() => {
  if (props.shipment?.requests?.length > 0) {
    return props.shipment?.requests?.length + ' kişi teklif verdi';
  } else {
    return 'İlk teklif veren ol';
  }
});

const creatorScoreText = computed(() => {
  const score = props.shipment?.creator?.comments_avg_score;
  if (score == null || score === '') return '0';
  const num = Number(score);
  if (Number.isNaN(num)) return '—';
  return num.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
});

const creatorDisplayName = computed(() => {
  const creator = props.shipment?.creator;
  if (!creator) return '—';
  return Number(creator.payment_confirm) === 1
    ? (creator.full_name || creator.fullNameOnlyFirstChars || '—')
    : (creator.fullNameOnlyFirstChars || creator.full_name || '—');
});

function formatWeight(weight) {
  if (weight == null || weight === '') return '—';
  const num = typeof weight === 'number' ? weight : Number(String(weight).replace(/\s/g, '').replace(',', '.'));
  if (Number.isNaN(num)) return String(weight).trim() || '—';
  if (num >= 1000) {
    const ton = num / 1000;
    return (ton % 1 === 0 ? ton : ton.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 1 })) + ' ton';
  }
  return num.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' kg';
}

/** İlanın tüm araçları (birden fazla seçilebilir) */
const vehicles = computed(() => shipmentVehicles(props.shipment));

const cancelModalOpen = ref(false);
const cancelReason = ref('');
const cancelOtherReason = ref('');
const cancelSubmitting = ref(false);

const cancelReasons = [
  'Yük artık taşınmayacak',
  'Yanlış bilgi ile ilan açtım',
  'Farklı bir firma ile anlaştım',
  'Fiyat / şartlar değişti',
  'Diğer'
];

const handleCanceledBtn = (e, shipment) => {
  e.stopPropagation();
  if (!shipment?.id) return;
  cancelReason.value = '';
  cancelOtherReason.value = '';
  cancelModalOpen.value = true;
};

const selectedReasonText = computed(() => {
  if (!cancelReason.value) return '';
  if (cancelReason.value === 'Diğer') {
    return cancelOtherReason.value?.trim() || 'Diğer';
  }
  return cancelReason.value;
});

const submitCancel = async () => {
  if (!props.shipment?.id || cancelSubmitting.value) return;
  if (!cancelReason.value) return;
  if (cancelReason.value === 'Diğer' && !cancelOtherReason.value.trim()) return;

  try {
    cancelSubmitting.value = true;
    await api.post(`/shipments/${props.shipment.id}/cancel`, {
      reason: selectedReasonText.value
    });
    cancelModalOpen.value = false;
    emit('canceled', props.shipment.id);
  } catch (err) {
    console.error(err);
  } finally {
    cancelSubmitting.value = false;
  }
};

</script>
