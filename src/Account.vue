<template>
    <Header />
    <div class="h-[calc(100vh-64px)]">
        <div class="flex flex-row w-full h-[calc(100vh-64px)] bg-gray-50">
            <AccountSidebar />
            <div class="flex-1 min-w-0 flex flex-col overflow-y-auto gap-6 p-4 sm:p-6">
                <div class="flex items-center justify-between gap-3 shrink-0">
                    <AccountBreadcrumb class="shrink-0" />
                    <!-- Araçlar arası sayfalama (daireler) -->
                    <div v-if="!loading && vehicles.length > 1" class="flex items-center gap-3">
                        <span class="hidden sm:block text-xs font-semibold text-gray-500 truncate max-w-[220px]">
                            {{ selected?.name || 'Araç' }}<template v-if="selected?.plate"> · {{ selected.plate }}</template>
                        </span>
                        <div class="flex items-center gap-2 rounded-full bg-white border border-gray-200 shadow-sm px-2.5 py-1.5">
                            <button
                                v-for="(v, i) in vehicles"
                                :key="v.id"
                                type="button"
                                class="relative h-3 w-3 rounded-full transition-all duration-300 cursor-pointer"
                                :class="i === selectedIndex
                                    ? 'bg-primary ring-4 ring-primary/20 scale-110'
                                    : 'bg-gray-300 hover:bg-gray-400'"
                                :aria-label="`${v.name || 'Araç'} ${v.plate || ''}`"
                                :aria-current="i === selectedIndex ? 'true' : undefined"
                                :title="`${v.name || 'Araç'}${v.plate ? ' · ' + v.plate : ''}`"
                                @click="select(i)"
                            />
                        </div>
                    </div>
                </div>

                <div v-if="loading" class="flex justify-center py-20">
                    <span class="w-8 h-8 border-2 border-gray-200 border-t-primary rounded-full animate-spin"></span>
                </div>

                <!-- Tüm alan sağa / sola sürüklenerek araç değiştirilir (harita hariç) -->
                <div
                    v-else
                    ref="swipeEl"
                    class="relative touch-pan-y"
                    :class="[vehicles.length > 1 ? (swiping ? 'cursor-grabbing select-none' : 'cursor-grab') : '']"
                    @pointerdown="onSwipeStart"
                    @pointermove="onSwipeMove"
                    @pointerup="onSwipeEnd"
                    @pointercancel="onSwipeCancel"
                    @click.capture="onSwipeClickCapture"
                >
                    <Transition :name="`vo-slide-${slideDir}`" mode="out-in">
                    <div :key="selected?.id ?? 'none'" class="vo-page flex flex-col gap-6" :class="swiping ? '' : 'is-settling'" :style="pageStyle">
                    <!-- Üst satır: seçili aracın şu anki rotası, hızı ve bilgileri -->
                    <div v-if="selected" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
                        <!-- Şu anki rota (küçük harita) -->
                        <section class="xl:col-span-4 rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                            <div class="relative h-64 xl:h-auto xl:flex-1 xl:min-h-64">
                                <!-- Başlık rozeti: haritanın üstünde -->
                                <div class="pointer-events-none absolute left-3 right-3 top-3 z-[500] flex items-start justify-between gap-2">
                                    <div class="min-w-0 max-w-full rounded-xl bg-white/90 backdrop-blur px-3 py-1.5 shadow-sm border border-white">
                                        <p class="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary">
                                            <span class="relative flex h-1.5 w-1.5">
                                                <span v-if="activeJob" class="absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 animate-ping"></span>
                                                <span class="relative inline-flex h-1.5 w-1.5 rounded-full" :class="activeJob ? 'bg-primary' : 'bg-gray-400'"></span>
                                            </span>
                                            Şu Anki Rota
                                        </p>
                                        <p v-if="activeJob" class="text-xs font-semibold text-gray-800 truncate">
                                            {{ activeJob.from || '—' }} → {{ activeJob.to || '—' }}
                                        </p>
                                    </div>
                                    <span
                                        v-if="activeJob?.progress != null"
                                        class="shrink-0 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-white shadow-sm"
                                    >%{{ Math.round(activeJob.progress) }}</span>
                                </div>
                                <VehicleRouteMiniMap
                                    v-if="activeJob"
                                    :from="activeJob.from_point"
                                    :to="activeJob.to_point"
                                    :live="activeJob.live_point"
                                />
                                <!-- Araç yolda değil: haritalı görsel + iki nokta arasında giden araç -->
                                <div v-else class="absolute inset-0 overflow-hidden bg-[#eef6f4]">
                                    <svg class="absolute inset-0 h-full w-full" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                                        <!-- Kara parçaları / su -->
                                        <rect width="400" height="240" fill="#eef6f4" />
                                        <path d="M0 175 C 60 160 90 200 150 192 S 250 150 300 170 S 380 210 400 200 V240 H0Z" fill="#cfe8f3" />
                                        <path d="M-10 60 C 40 30 90 70 130 45 S 210 10 240 40 L 230 90 C 180 110 120 95 60 110 Z" fill="#dcefe2" />
                                        <path d="M270 20 C 310 5 360 30 410 15 V 95 C 360 110 320 80 280 95 Z" fill="#dcefe2" />
                                        <!-- Park alanları -->
                                        <circle cx="330" cy="130" r="22" fill="#d3ecd9" />
                                        <circle cx="70" cy="150" r="16" fill="#d3ecd9" />
                                        <!-- Yan yollar -->
                                        <g stroke="#ffffff" stroke-width="7" stroke-linecap="round" fill="none">
                                            <path d="M0 120 H400" />
                                            <path d="M150 0 V240" />
                                            <path d="M290 0 C 285 80 300 160 280 240" />
                                            <path d="M0 30 C 120 50 250 20 400 60" />
                                        </g>
                                        <g stroke="#e2e8f0" stroke-width="2.5" stroke-linecap="round" fill="none">
                                            <path d="M40 0 V240" />
                                            <path d="M220 0 V240" />
                                            <path d="M0 205 H400" />
                                            <path d="M350 0 V240" />
                                        </g>
                                        <!-- Rota -->
                                        <path id="vo-empty-route" d="M70 185 C 120 185 120 120 175 120 S 230 70 270 75 S 320 60 335 50" fill="none" />
                                        <use href="#vo-empty-route" stroke="#00A0AE" stroke-opacity="0.18" stroke-width="12" stroke-linecap="round" />
                                        <use href="#vo-empty-route" stroke="#00A0AE" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="7 7" class="vo-route-dash" />
                                        <!-- Başlangıç -->
                                        <circle cx="70" cy="185" r="7" fill="#00A0AE" stroke="#fff" stroke-width="3" />
                                        <!-- Varış iğnesi -->
                                        <g class="vo-pin">
                                            <path d="M335 22 c-9 0 -15 7 -15 15 c0 10 15 24 15 24 s15 -14 15 -24 c0 -8 -6 -15 -15 -15z" fill="#FF4F6D" />
                                            <circle cx="335" cy="37" r="5" fill="#fff" />
                                        </g>
                                        <!-- Giden araç -->
                                        <g>
                                            <circle r="15" fill="#00A0AE" fill-opacity="0.22">
                                                <animate attributeName="r" values="11;18;11" dur="1.8s" repeatCount="indefinite" />
                                            </circle>
                                            <circle r="10" fill="#00A0AE" stroke="#fff" stroke-width="2.5" />
                                            <g transform="translate(-5.5 -4)" fill="#fff">
                                                <rect x="0" y="0" width="7" height="6" rx="1" />
                                                <path d="M7 2 h2.5 l1.5 2 v2 h-4z" />
                                                <circle cx="2" cy="7" r="1.3" />
                                                <circle cx="8.5" cy="7" r="1.3" />
                                            </g>
                                            <animateMotion dur="7s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.85;1" calcMode="linear">
                                                <mpath href="#vo-empty-route" />
                                            </animateMotion>
                                        </g>
                                    </svg>
                                    <div class="absolute inset-x-3 bottom-3 rounded-xl bg-white/90 backdrop-blur px-3 py-2 shadow-sm border border-white text-center">
                                        <p class="text-xs font-semibold text-gray-800">Araç şu an yolda değil</p>
                                        <p class="text-[11px] text-gray-500">İş başlattığında rota ve aracın konumu burada canlı görünür.</p>
                                    </div>
                                </div>
                            </div>
                            <RouterLink
                                v-if="activeJob?.slug"
                                :to="`/posts/${activeJob.slug}`"
                                class="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 text-xs font-semibold text-primary hover:bg-primary/5"
                            >
                                <span class="truncate"><i class="pi pi-map-marker text-[10px] mr-1"></i>{{ activeJob.current_city || 'Yolda' }}</span>
                                <span class="shrink-0">İlana git →</span>
                            </RouterLink>
                        </section>

                        <!-- Hız takibi -->
                        <section class="xl:col-span-3 rounded-2xl bg-white border border-gray-200 shadow-sm p-4 flex flex-col">
                            <div class="flex items-center justify-between gap-2">
                                <h2 class="text-sm font-bold text-gray-900">Hız Takibi</h2>
                                <span
                                    class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                                    :class="speedLive ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'"
                                >
                                    <span class="relative flex h-1.5 w-1.5">
                                        <span v-if="speedLive" class="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75 animate-ping"></span>
                                        <span class="relative inline-flex h-1.5 w-1.5 rounded-full" :class="speedLive ? 'bg-emerald-500' : 'bg-gray-400'"></span>
                                    </span>
                                    {{ speedLive ? 'Canlı' : 'Bekleniyor' }}
                                </span>
                            </div>
                            <div class="flex-1 flex items-center justify-center py-2">
                                <SpeedGauge class="max-w-[260px]" :speed="speedLive ? Number(activeJob.speed) : 0" :active="speedLive" />
                            </div>
                            <p class="text-center text-[11px] text-gray-500">
                                <template v-if="speedLive">Son güncelleme {{ speedAgo }}</template>
                                <template v-else-if="activeJob">Mobilden hız verisi bekleniyor</template>
                                <template v-else>Araç yolda değil</template>
                            </p>
                        </section>

                        <!-- Araç bilgileri -->
                        <section class="md:col-span-2 xl:col-span-5 rounded-2xl bg-white border border-gray-200 shadow-sm p-4 flex flex-col">
                            <div class="flex items-center justify-between gap-2 mb-3">
                                <h2 class="text-sm font-bold text-gray-900 truncate">{{ selected.name || 'Araç' }} · Özet</h2>
                                <span v-if="selected.plate" class="shrink-0 text-[11px] font-bold text-gray-500 tracking-wider">{{ selected.plate }}</span>
                            </div>
                            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 flex-1">
                                <div
                                    v-for="m in selectedTiles"
                                    :key="m.key"
                                    class="rounded-xl p-3 flex flex-col justify-center"
                                    :class="m.highlight ? 'bg-primary text-white' : 'bg-gray-50 border border-gray-100'"
                                >
                                    <div class="flex items-center gap-1.5 text-[11px] font-semibold" :class="m.highlight ? 'text-white/80' : 'text-gray-500'">
                                        <i :class="['pi', m.icon, 'text-xs', m.highlight ? '' : m.iconColor]"></i>{{ m.label }}
                                    </div>
                                    <p class="mt-1 text-lg font-extrabold leading-tight" :class="m.highlight ? 'text-white' : 'text-gray-900'">
                                        {{ m.value }}<span v-if="m.unit" class="text-xs font-bold ml-0.5" :class="m.highlight ? 'text-white/80' : 'text-gray-400'">{{ m.unit }}</span>
                                    </p>
                                </div>
                            </div>
                            <p v-if="selected.stats.km_missing_jobs" class="mt-2 text-[11px] text-gray-400">
                                <i class="pi pi-info-circle mr-1"></i>{{ selected.stats.km_missing_jobs }} eski işin mesafesi kayıtlı olmadığı için km toplamına eklenmedi.
                            </p>
                        </section>
                    </div>

                    <!-- Alt: aracımız (oklarla / sürükleyerek araç değiştirilir); birden fazla araçta yanında Şoför kutusu -->
                    <div :class="hasDriverBox ? 'grid grid-cols-1 lg:grid-cols-4 gap-4' : ''">
                    <section class="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden" :class="hasDriverBox ? 'lg:col-span-3' : ''">
                        <div v-if="!vehicles.length" class="flex flex-col items-center justify-center gap-3 py-16 text-center">
                            <span class="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                <i class="pi pi-car text-2xl"></i>
                            </span>
                            <p class="text-sm text-gray-600">Henüz araç eklemedin.</p>
                            <RouterLink to="/vehicle-owner/vehicles" class="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90">Araç ekle</RouterLink>
                        </div>

                        <template v-else-if="selected">
                            <!-- Büyük görsel -->
                            <div class="relative bg-gradient-to-b from-gray-50 to-white px-6 pt-6 pb-3">
                                <div class="h-56 sm:h-72 lg:h-80 sm:pl-44 lg:pl-52 sm:pr-14 flex items-center justify-center">
                                    <img
                                        v-if="selected.image"
                                        :key="selected.id"
                                        :src="selected.image"
                                        :alt="selected.name"
                                        draggable="false"
                                        class="max-h-full w-full max-w-3xl object-contain pointer-events-none"
                                    />
                                    <i v-else class="pi pi-truck text-7xl text-gray-300"></i>
                                </div>

                                <!-- Sol: sistemde yapılan toplam km (dikey) -->
                                <div
                                    class="pointer-events-none absolute left-16 lg:left-20 top-6 bottom-10 hidden sm:flex items-center gap-3"
                                    :title="`Sistem üzerinde yapılan toplam yol: ${formatKm(selected.stats.total_km)} km`"
                                >
                                    <div class="flex flex-col items-center gap-2 h-full max-h-56 py-1">
                                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            <i class="pi pi-map text-sm"></i>
                                        </span>
                                        <div class="relative w-3 flex-1 rounded-full bg-gray-200 overflow-hidden">
                                            <div
                                                class="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-primary to-primary/60 transition-[height] duration-700"
                                                :style="{ height: kmLevel + '%' }"
                                            ></div>
                                        </div>
                                    </div>
                                    <div class="flex flex-col">
                                        <span class="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Toplam yol</span>
                                        <span class="text-2xl font-black text-gray-900 leading-tight">{{ formatKm(selected.stats.total_km) }}</span>
                                        <span class="text-xs font-bold text-primary">km</span>
                                    </div>
                                </div>

                                <button
                                    v-if="vehicles.length > 1"
                                    type="button"
                                    class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 disabled:opacity-30 cursor-pointer"
                                    :disabled="selectedIndex === 0"
                                    aria-label="Önceki araç"
                                    @click="select(selectedIndex - 1)"
                                ><i class="pi pi-chevron-left text-sm"></i></button>
                                <button
                                    v-if="vehicles.length > 1"
                                    type="button"
                                    class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 disabled:opacity-30 cursor-pointer"
                                    :disabled="selectedIndex === vehicles.length - 1"
                                    aria-label="Sonraki araç"
                                    @click="select(selectedIndex + 1)"
                                ><i class="pi pi-chevron-right text-sm"></i></button>
                            </div>

                            <!-- Araç adı / plaka -->
                            <div class="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-gray-100">
                                <div class="min-w-0">
                                    <h2 class="text-xl font-bold text-gray-900 truncate">{{ selected.name || 'Araç' }}</h2>
                                    <p class="text-sm text-gray-500 truncate">{{ selected.detail || '—' }}</p>
                                </div>
                                <div class="flex items-center gap-3">
                                    <span v-if="selected.plate" class="inline-flex items-stretch h-[30px] border-2 border-slate-900 rounded overflow-hidden bg-white">
                                        <span class="flex items-center px-1.5 bg-[#003399] text-white text-[10px] font-extrabold">TR</span>
                                        <span class="flex items-center px-2 text-xs font-black text-slate-900 tracking-wider">{{ selected.plate }}</span>
                                    </span>
                                    <RouterLink to="/vehicle-owner/vehicles" class="text-sm font-semibold text-primary hover:underline">Araçları yönet</RouterLink>
                                </div>
                            </div>

                        </template>
                    </section>

                    <!-- Şoför: aracın güncel şoförü ya da "Şoför Ata" -->
                    <section v-if="hasDriverBox && selected" class="rounded-2xl bg-white border border-gray-200 shadow-sm p-5 flex flex-col">
                        <div class="flex items-center justify-between gap-2">
                            <h2 class="text-sm font-bold text-gray-900 flex items-center gap-2">
                                <i class="pi pi-id-card text-primary"></i> Şoför
                            </h2>
                            <span v-if="selected.plate" class="text-[11px] font-bold text-gray-400 tracking-wider">{{ selected.plate }}</span>
                        </div>

                        <template v-if="selected.driver">
                            <div class="flex-1 flex flex-col items-center justify-center text-center py-4">
                                <span class="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-extrabold">
                                    {{ initials(selected.driver.name) }}
                                </span>
                                <p class="mt-3 text-base font-bold text-gray-900 break-words">{{ selected.driver.name }}</p>
                                <a v-if="!selected.driver.self" :href="`tel:+90${selected.driver.phone}`" class="mt-0.5 text-sm font-semibold text-primary hover:underline">
                                    {{ formatPhone(selected.driver.phone) }}
                                </a>
                                <span v-if="selected.driver.self" class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary">
                                    <i class="pi pi-user text-[10px]"></i> Bu aracı siz sürüyorsunuz
                                </span>
                                <span
                                    v-else
                                    class="mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                                    :class="selected.driver.activated ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
                                >
                                    <i :class="['pi text-[10px]', selected.driver.activated ? 'pi-check-circle' : 'pi-clock']"></i>
                                    {{ selected.driver.activated ? 'Uygulamaya giriş yaptı' : 'İlk girişi bekleniyor' }}
                                </span>
                                <p v-if="selected.driver.assigned_at" class="mt-2 text-[11px] text-gray-400">
                                    {{ formatDate(selected.driver.assigned_at) }} tarihinde atandı
                                </p>
                                <p v-if="selected.pending_job" class="mt-3 w-full rounded-xl bg-gray-50 border border-gray-100 px-3 py-2 text-xs text-gray-600">
                                    <span class="font-semibold text-gray-800">Sıradaki iş:</span>
                                    {{ selected.pending_job.from }} → {{ selected.pending_job.to }}
                                </p>
                            </div>
                            <p v-if="selected.active_job" class="mb-2 text-[11px] text-gray-500 text-center">
                                <i class="pi pi-info-circle mr-1"></i>Araç yolda; şoför teslimden sonra değiştirilebilir.
                            </p>
                            <div class="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    class="h-10 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                                    :disabled="!!selected.active_job"
                                    @click="openDriverModal('form')"
                                >Değiştir</button>
                                <button
                                    type="button"
                                    class="h-10 rounded-xl border border-red-200 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                                    :disabled="!!selected.active_job"
                                    @click="openDriverModal('release')"
                                >Kaldır</button>
                            </div>
                        </template>

                        <button
                            v-else
                            type="button"
                            class="group flex-1 mt-4 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 py-8 text-center hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer"
                            @click="openDriverModal('form')"
                        >
                            <span class="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                                <i class="pi pi-user-plus text-2xl"></i>
                            </span>
                            <span class="text-sm font-bold text-gray-900">Şoför Ata</span>
                            <span class="px-4 text-xs text-gray-500">Bu aracın şoförü yok. Şoför atayın, işi telefonundan görüp başlatsın.</span>
                        </button>
                    </section>
                    </div>
                    </div>
                    </Transition>

                    <!-- Şoför ata / değiştir / kaldır penceresi -->
                    <Teleport to="body">
                        <div
                            v-if="driverModal.open"
                            class="fixed inset-0 z-[700] flex items-center justify-center bg-black/40 p-4"
                            @click.self="closeDriverModal"
                        >
                            <div class="w-full max-w-md rounded-2xl bg-white shadow-xl" role="dialog" aria-modal="true" aria-labelledby="driver-modal-title">
                                <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
                                    <h3 id="driver-modal-title" class="text-base font-bold text-gray-900">
                                        {{ driverModal.mode === 'release' ? 'Şoförü kaldır' : driverModal.mode === 'confirm' ? 'Şoför atamasını onayla' : selected?.driver ? 'Şoförü değiştir' : 'Şoför Ata' }}
                                    </h3>
                                    <button type="button" class="w-8 h-8 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer" aria-label="Kapat" @click="closeDriverModal">
                                        <i class="pi pi-times text-sm"></i>
                                    </button>
                                </div>

                                <!-- 1) Bilgiler -->
                                <form v-if="driverModal.mode === 'form'" class="space-y-4 px-5 py-5" @submit.prevent="goDriverConfirm">
                                    <!-- Kim sürecek: araç sahibi kendini yalnızca bir araca atayabilir -->
                                    <div class="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            class="rounded-xl border-2 p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                            :class="driverForm.self ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'"
                                            :disabled="!!selfElsewhere"
                                            @click="driverForm.self = true"
                                        >
                                            <i class="pi pi-user text-primary"></i>
                                            <p class="mt-1 text-sm font-bold text-gray-900">Kendim</p>
                                            <p class="text-[11px] text-gray-500">Bu aracı ben süreceğim</p>
                                        </button>
                                        <button
                                            type="button"
                                            class="rounded-xl border-2 p-3 text-left transition-colors cursor-pointer"
                                            :class="!driverForm.self ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'"
                                            @click="driverForm.self = false"
                                        >
                                            <i class="pi pi-users text-primary"></i>
                                            <p class="mt-1 text-sm font-bold text-gray-900">Başka biri</p>
                                            <p class="text-[11px] text-gray-500">Şoför bilgilerini gir</p>
                                        </button>
                                    </div>
                                    <p v-if="selfElsewhere" class="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                        <i class="pi pi-info-circle mr-1"></i>Zaten <span class="font-semibold">{{ selfElsewhere.plate || selfElsewhere.name }}</span> aracının şoförüsünüz.
                                        Kendinizi yalnızca bir araca atayabilirsiniz; önce o araçtan kendinizi kaldırın.
                                    </p>
                                    <span v-if="driverErrors.self" class="block text-xs text-red-600">{{ driverErrors.self }}</span>

                                    <p v-if="driverForm.self" class="text-sm text-gray-600">
                                        <span class="font-semibold text-gray-900">{{ selected?.plate || selected?.name }}</span> aracına kendinizi şoför olarak atayacaksınız.
                                        Aracın işlerini kendiniz başlatıp yürütürsünüz.
                                    </p>
                                    <p v-else class="text-sm text-gray-600">
                                        <span class="font-semibold text-gray-900">{{ selected?.plate || selected?.name }}</span> aracı için şoför bilgilerini girin.
                                        Şoför, TaşıBul uygulamasına bu telefonla girip ilk girişte kendi şifresini oluşturur.
                                    </p>
                                    <template v-if="!driverForm.self">
                                    <label class="block">
                                        <span class="text-xs font-semibold text-gray-700">Ad Soyad</span>
                                        <input
                                            v-model="driverForm.full_name"
                                            type="text"
                                            maxlength="120"
                                            autocomplete="name"
                                            class="mt-1 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                                            placeholder="Örn. Ahmet Yılmaz"
                                        />
                                        <span v-if="driverErrors.full_name" class="mt-1 block text-xs text-red-600">{{ driverErrors.full_name }}</span>
                                    </label>
                                    <label class="block">
                                        <span class="text-xs font-semibold text-gray-700">Telefon</span>
                                        <input
                                            :value="driverForm.phone"
                                            type="tel"
                                            inputmode="numeric"
                                            autocomplete="tel"
                                            class="mt-1 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                                            placeholder="5XX XXX XX XX"
                                            @input="driverForm.phone = formatTrPhoneInput($event.target.value)"
                                        />
                                        <span v-if="driverErrors.phone" class="mt-1 block text-xs text-red-600">{{ driverErrors.phone }}</span>
                                    </label>
                                    </template>
                                    <div class="flex justify-end gap-2 pt-1">
                                        <button type="button" class="h-10 rounded-xl px-4 text-sm font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer" @click="closeDriverModal">Vazgeç</button>
                                        <button type="submit" class="h-10 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 cursor-pointer">Devam</button>
                                    </div>
                                </form>

                                <!-- 2) Onay -->
                                <div v-else-if="driverModal.mode === 'confirm'" class="space-y-4 px-5 py-5">
                                    <div class="flex items-center gap-3 rounded-xl bg-gray-50 border border-gray-100 p-3">
                                        <span class="w-11 h-11 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-extrabold">
                                            {{ initials(confirmName) }}
                                        </span>
                                        <div class="min-w-0">
                                            <p class="text-sm font-bold text-gray-900 truncate">{{ confirmName }}<span v-if="driverForm.self" class="text-primary"> (Siz)</span></p>
                                            <p class="text-xs text-gray-500">{{ driverForm.self ? formatPhone(user?.phone) : driverForm.phone }} · {{ selected?.plate || selected?.name }}</p>
                                        </div>
                                    </div>
                                    <p class="text-sm text-gray-700">
                                        <template v-if="selected?.driver">
                                            <span class="font-semibold">{{ selected.driver.name }}</span> araçtan çıkarılacak ve
                                        </template>
                                        <template v-if="driverForm.self">Kendinizi bu araca şoför olarak atayacaksınız; aracın işleri sizde kalır.</template>
                                        <template v-else><span class="font-semibold">{{ driverForm.full_name.trim() }}</span> bu araca şoför olarak atanacak.</template>
                                        <template v-if="selected?.pending_job && !driverForm.self">
                                            Aracın <span class="font-semibold">{{ selected.pending_job.from }} → {{ selected.pending_job.to }}</span> işi şoföre verilecek.
                                        </template>
                                        Onaylıyor musunuz?
                                    </p>
                                    <div v-if="!driverForm.self" class="rounded-xl border border-primary/20 bg-primary/5 p-3">
                                        <p class="text-[11px] font-bold uppercase tracking-wide text-primary"><i class="pi pi-mobile mr-1"></i>Şoföre gidecek bildirim</p>
                                        <p class="mt-1 text-sm text-gray-700">{{ driverMessagePreview }}</p>
                                    </div>
                                    <div class="flex justify-end gap-2">
                                        <button type="button" class="h-10 rounded-xl px-4 text-sm font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer" :disabled="driverModal.saving" @click="driverModal.mode = 'form'">Geri</button>
                                        <button
                                            type="button"
                                            class="h-10 inline-flex items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
                                            :disabled="driverModal.saving"
                                            @click="submitDriver"
                                        >
                                            <i v-if="driverModal.saving" class="pi pi-spin pi-spinner text-xs"></i>
                                            Onayla ve Ata
                                        </button>
                                    </div>
                                </div>

                                <!-- Kaldır -->
                                <div v-else class="space-y-4 px-5 py-5">
                                    <p class="text-sm text-gray-700">
                                        <span class="font-semibold">{{ selected?.driver?.name }}</span>
                                        <span class="font-semibold"> {{ selected?.plate }}</span> aracından çıkarılsın mı?
                                        <template v-if="selected?.driver?.self">Böylece başka bir aracın şoförü olarak kendinizi atayabilirsiniz.</template>
                                        <template v-else>Aracın başlamamış işleri size geri döner; başka görevi yoksa şoförün oturumu kapatılır.</template>
                                    </p>
                                    <div class="flex justify-end gap-2">
                                        <button type="button" class="h-10 rounded-xl px-4 text-sm font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer" :disabled="driverModal.saving" @click="closeDriverModal">Vazgeç</button>
                                        <button
                                            type="button"
                                            class="h-10 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                                            :disabled="driverModal.saving"
                                            @click="releaseDriver"
                                        >
                                            <i v-if="driverModal.saving" class="pi pi-spin pi-spinner text-xs"></i>
                                            Şoförü Kaldır
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Teleport>

                    <!-- Silikon damla: kaydırılan yönün tersindeki kenardan taşar -->
                    <div v-if="bulge" class="pointer-events-none fixed z-[600] flex items-center" :style="bulge.style">
                        <svg :width="bulge.w" height="320" class="block overflow-visible" aria-hidden="true">
                            <path :d="bulge.path" :fill="bulge.ready ? '#00A0AE' : 'rgba(0,160,174,0.55)'" class="transition-[fill] duration-200" />
                        </svg>
                        <span
                            class="absolute top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary shadow transition-transform duration-200"
                            :style="bulge.iconStyle"
                        >
                            <i class="pi text-sm" :class="bulge.side === 'right' ? 'pi-chevron-left' : 'pi-chevron-right'"></i>
                        </span>
                        <span
                            v-if="bulge.label"
                            class="absolute top-1/2 mt-7 whitespace-nowrap rounded-full bg-gray-900/85 px-2.5 py-1 text-[11px] font-semibold text-white transition-opacity duration-200"
                            :style="bulge.labelStyle"
                        >{{ bulge.label }}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
/**
 * Araç sahibi Genel Bakış: genel toplamlar, araçlar (karusel) ve seçili aracın istatistikleri.
 * Veri: GET /vehicle/stats (tamamlanan işler, ilan mesafelerinden toplam km, yoldaki / bekleyen işler).
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import Header from './components/Header.vue';
import AccountSidebar from './components/AccountSidebar.vue';
import AccountBreadcrumb from '@/components/AccountBreadcrumb.vue';
import { useAuthStore } from '@/stores/auth';
import api from './api';
import { vehicleImageUrl } from '@/lib/catalog-assets';
import { toast } from 'vue-sonner';
import { formatTrPhoneInput, phoneDigits } from '@/lib/auth-ui';
import SpeedGauge from '@/components/SpeedGauge.vue';
import VehicleRouteMiniMap from '@/components/VehicleRouteMiniMap.vue';
import { getEcho } from '@/echo';

const { user } = storeToRefs(useAuthStore());

const loading = ref(true);
const vehicles = ref([]);
const totals = ref(null);
const selectedIndex = ref(0);

const selected = computed(() => vehicles.value[selectedIndex.value] ?? null);

const formatKm = (n) => Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 0 });
const avgKm = (s) => {
    const counted = s.completed_jobs - (s.km_missing_jobs || 0);
    return counted > 0 ? s.total_km / counted : 0;
};

/** Dikey çubuklar: filodaki en yüksek araca göre doluluk (en az %6 görünür) */
const level = (val, max) => (val > 0 && max > 0 ? Math.max(6, Math.round((val / max) * 100)) : 0);
const kmLevel = computed(() =>
    level(Number(selected.value?.stats?.total_km) || 0, Math.max(0, ...vehicles.value.map((v) => Number(v.stats?.total_km) || 0)))
);

/* ---------- Şoför (birden fazla araçta) ---------- */
const hasDriverBox = computed(() => vehicles.value.length > 1);
const driverModal = ref({ open: false, mode: 'form', saving: false });
const driverForm = ref({ self: false, full_name: '', phone: '' });
/** Araç sahibinin kendini şoför atadığı başka bir araç (yalnızca bir araca atanabilir) */
const selfElsewhere = computed(() => vehicles.value.find((v) => v.driver?.self && v.id !== selected.value?.id) ?? null);
const ownerName = computed(() => [user.value?.first_name, user.value?.last_name].filter(Boolean).join(' ') || 'Siz');
const confirmName = computed(() => (driverForm.value.self ? ownerName.value : driverForm.value.full_name.trim()));
const driverErrors = ref({});

const initials = (name) =>
    String(name || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toLocaleUpperCase('tr-TR'))
        .join('') || '?';
const formatPhone = (p) => formatTrPhoneInput(String(p || ''));
const formatDate = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
};

/** Sunucunun şoföre gönderdiği SMS / bildirim metniyle aynı */
const driverMessagePreview = computed(() => {
    const j = selected.value?.pending_job;
    return j
        ? `${j.from || '-'} -> ${j.to || '-'} işine şoför olarak atandınız. TaşıBul uygulamasını indirerek işi görüntüleyip işi başlatabilirsiniz.`
        : `${selected.value?.plate || ''} plakalı araca şoför olarak atandınız. TaşıBul uygulamasını indirerek size verilen işleri görüntüleyip başlatabilirsiniz.`;
});

function openDriverModal(mode) {
    driverErrors.value = {};
    driverForm.value = { self: false, full_name: '', phone: '' };
    driverModal.value = { open: true, mode, saving: false };
}
function closeDriverModal() {
    if (driverModal.value.saving) return;
    driverModal.value.open = false;
}

function goDriverConfirm() {
    const errs = {};
    if (driverForm.value.self) {
        driverErrors.value = selfElsewhere.value ? { self: 'Kendinizi yalnızca bir araca atayabilirsiniz.' } : {};
        if (!selfElsewhere.value) driverModal.value.mode = 'confirm';
        return;
    }
    const name = driverForm.value.full_name.trim();
    if (name.length < 3) errs.full_name = 'Ad soyad en az 3 karakter olmalıdır.';
    if (phoneDigits(driverForm.value.phone).length !== 10) errs.phone = 'Telefon numarası 10 haneli olmalıdır.';
    driverErrors.value = errs;
    if (!Object.keys(errs).length) driverModal.value.mode = 'confirm';
}

async function submitDriver() {
    const car = selected.value;
    if (!car || driverModal.value.saving) return;
    driverModal.value.saving = true;
    try {
        const res = await api.post(
            `/vehicle/cars/${car.id}/driver`,
            driverForm.value.self
                ? { self: true }
                : { full_name: driverForm.value.full_name.trim(), phone: phoneDigits(driverForm.value.phone) }
        );
        toast.success(res.data?.message || 'Şoför atandı.');
        driverModal.value.saving = false;
        driverModal.value.open = false;
        await loadStats({ silent: true });
    } catch (e) {
        const data = e?.response?.data;
        const fieldErrs = data?.errors ?? data?.content?.errors ?? {};
        driverErrors.value = {
            self: fieldErrs.self?.[0],
            full_name: fieldErrs.full_name?.[0],
            phone: fieldErrs.phone?.[0],
        };
        driverModal.value.saving = false;
        driverModal.value.mode = 'form';
        toast.error(data?.message || 'Şoför atanamadı.');
    }
}

async function releaseDriver() {
    const car = selected.value;
    if (!car || driverModal.value.saving) return;
    driverModal.value.saving = true;
    try {
        const res = await api.delete(`/vehicle/cars/${car.id}/driver`);
        toast.success(res.data?.message || 'Şoför kaldırıldı.');
        driverModal.value.saving = false;
        driverModal.value.open = false;
        await loadStats({ silent: true });
    } catch (e) {
        driverModal.value.saving = false;
        toast.error(e?.response?.data?.message || 'Şoför kaldırılamadı.');
    }
}

/** Seçili aracın mini analiz kartları */
const selectedTiles = computed(() => {
    const v = selected.value;
    if (!v) return [];
    const st = v.stats;
    return [
        { key: 'km', label: 'Toplam yol', value: formatKm(st.total_km), unit: 'km', icon: 'pi-map', highlight: true },
        { key: 'cap', label: 'Kapasite', value: v.capacity_kg ? formatKm(v.capacity_kg) : '—', unit: v.capacity_kg ? 'kg' : '', icon: 'pi-box', iconColor: 'text-primary' },
        { key: 'pending', label: 'Bekleyen iş', value: st.pending_jobs, icon: 'pi-hourglass', iconColor: 'text-amber-500' },
        { key: 'avg', label: 'Ort. iş mesafesi', value: formatKm(avgKm(st)), unit: 'km', icon: 'pi-arrows-h', iconColor: 'text-sky-500' },
        { key: 'done', label: 'Tamamlanan iş', value: st.completed_jobs, icon: 'pi-check-circle', iconColor: 'text-emerald-500' },
        { key: 'active', label: 'Şu an yolda', value: st.active_jobs, icon: 'pi-send', iconColor: 'text-secondary' },
    ];
});

/* ---------- Şu anki rota + hız (socket: job.progress) ---------- */
const activeJob = computed(() => selected.value?.active_job ?? null);

/** Hız verisi bu kadar eskiyse sinyal yok sayılır */
const SPEED_STALE_MS = 2 * 60 * 1000;
const now = ref(Date.now());
let nowTimer = null;

const speedLive = computed(() => {
    const j = activeJob.value;
    if (!j || j.speed == null || !j.speed_at) return false;
    return now.value - new Date(j.speed_at).getTime() < SPEED_STALE_MS;
});

const speedAgo = computed(() => {
    const at = activeJob.value?.speed_at;
    if (!at) return '';
    const sec = Math.max(0, Math.round((now.value - new Date(at).getTime()) / 1000));
    return sec < 10 ? 'şimdi' : sec < 60 ? `${sec} sn önce` : `${Math.round(sec / 60)} dk önce`;
});

let livePusher = null;
let reloadTimer = null;

function onJobProgress(e) {
    const sid = Number(e?.shipment_id);
    if (!sid) return;
    const v = vehicles.value.find((x) => Number(x.active_job?.shipment_id) === sid);
    if (!v) {
        // Yeni başlatılan iş: araç eşleşmesi için istatistikler yeniden alınır
        if (e?.started_at && (!e.status || e.status === 'accepted')) scheduleReload();
        return;
    }
    if (e.status && e.status !== 'accepted') {
        // İş bitti / iptal: sayılar da değişir
        v.active_job = null;
        scheduleReload();
        return;
    }
    const j = v.active_job;
    if (e.lat != null && e.lng != null) j.live_point = { lat: Number(e.lat), lng: Number(e.lng) };
    if (e.progress != null) j.progress = Number(e.progress);
    if (e.current_city) j.current_city = e.current_city;
    if ('speed' in e) j.speed = e.speed != null ? Number(e.speed) : null;
    if (e.speed_at) j.speed_at = e.speed_at;
    now.value = Date.now();
}

function scheduleReload() {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => loadStats({ silent: true }), 800);
}

function startLive() {
    stopLive();
    const uid = user.value?.id;
    const echo = uid ? getEcho() : null;
    if (!echo) return;
    // Bağlantı düzeyinde bağlanır: diğer bileşenlerin dinleyicileri silinmez
    echo.private(`user.${uid}`);
    livePusher = echo.connector?.pusher ?? null;
    livePusher?.bind('job.progress', onJobProgress);
}

function stopLive() {
    livePusher?.unbind('job.progress', onJobProgress);
    livePusher = null;
}

watch(() => user.value?.id, () => startLive());

onBeforeUnmount(() => {
    stopLive();
    clearInterval(nowTimer);
    clearTimeout(reloadTimer);
});

/* ---------- Tüm alan kaydırma: araçlar arası geçiş + silikon damla ---------- */
/** Bu kadar sürüklenince bırakıldığında diğer araca geçilir */
const SWIPE_THRESHOLD = 140;
const swipeEl = ref(null);
const swiping = ref(false);
const swipeDx = ref(0);
const slideDir = ref('next');
let swipe = null;
let swipeMoved = false;

const hasNext = computed(() => selectedIndex.value < vehicles.value.length - 1);
const hasPrev = computed(() => selectedIndex.value > 0);

/** Sürüklenen sayfa: lastik gibi direnç + hafif esneme (silikon) */
const pageStyle = computed(() => {
    const dx = swipeDx.value;
    if (!dx) return {};
    const k = Math.min(1, Math.abs(dx) / 400);
    return {
        transform: `translateX(${dx * 0.45}px) scaleX(${1 - k * 0.035}) skewX(${(dx < 0 ? 1 : -1) * k * 1.2}deg)`,
        transformOrigin: dx < 0 ? 'left center' : 'right center',
        opacity: 1 - k * 0.25,
    };
});

/** Kaydırılan yönün tersindeki kenarda büyüyen damla (sola kaydır → sağ kenar) */
const bulge = computed(() => {
    const dx = swipeDx.value;
    if (!swiping.value || !swipe?.rect || Math.abs(dx) < 12) return null;
    const side = dx < 0 ? 'right' : 'left';
    const target = side === 'right' ? vehicles.value[selectedIndex.value + 1] : vehicles.value[selectedIndex.value - 1];
    if (!target) return null;
    const w = Math.min(120, Math.abs(dx) * 0.5);
    const h = 320;
    const ready = Math.abs(dx) >= SWIPE_THRESHOLD;
    // Damla kenarda geniş tabanlı, ortası sivri değil yuvarlak (sıvı görünümü)
    const path = side === 'right'
        ? `M ${w} 0 C ${w} ${h * 0.28}, 0 ${h * 0.3}, 0 ${h / 2} C 0 ${h * 0.7}, ${w} ${h * 0.72}, ${w} ${h} Z`
        : `M 0 0 C 0 ${h * 0.28}, ${w} ${h * 0.3}, ${w} ${h / 2} C ${w} ${h * 0.7}, 0 ${h * 0.72}, 0 ${h} Z`;
    const top = Math.max(80, swipe.rect.top + Math.min(swipe.rect.height, window.innerHeight - swipe.rect.top) / 2 - h / 2);
    const iconShift = Math.max(0, w * 0.42 - 18);
    const show = Math.min(1, w / 60);
    return {
        side,
        w,
        path,
        ready,
        label: ready ? `${target.name || 'Araç'}${target.plate ? ' · ' + target.plate : ''}` : '',
        style: side === 'right'
            ? { top: `${top}px`, right: `${Math.max(0, window.innerWidth - swipe.rect.right - 16)}px`, height: `${h}px` }
            : { top: `${top}px`, left: `${Math.max(0, swipe.rect.left - 16)}px`, height: `${h}px` },
        iconStyle: {
            [side === 'right' ? 'right' : 'left']: `${iconShift}px`,
            opacity: show,
            transform: `translateY(-50%) scale(${ready ? 1.15 : 0.7 + show * 0.3})`,
        },
        labelStyle: {
            [side === 'right' ? 'right' : 'left']: `${w + 6}px`,
            opacity: ready ? 1 : 0,
        },
    };
});

/** Harita ve form alanlarında sürükleme kendi işini yapar */
const NO_SWIPE = '.leaflet-container, input, textarea, select, [data-no-swipe]';

function onSwipeStart(e) {
    if (vehicles.value.length < 2) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target?.closest?.(NO_SWIPE)) return;
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId, decided: false, rect: null };
    swipeMoved = false;
}

function onSwipeMove(e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (!swipe.decided) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
            swipe = null; // dikey kaydırma: sayfa kayar
            return;
        }
        if (Math.abs(dx) < 10) return;
        swipe.decided = true;
        swipeMoved = true;
        swiping.value = true;
        swipe.rect = swipeEl.value?.getBoundingClientRect() ?? null;
        swipeEl.value?.setPointerCapture?.(e.pointerId);
    }
    // İlk / son araçta gidecek yer yok: güçlü direnç
    const blocked = (dx < 0 && !hasNext.value) || (dx > 0 && !hasPrev.value);
    swipeDx.value = blocked ? dx / 5 : dx;
}

function onSwipeEnd(e) {
    if (!swipe || (e && e.pointerId !== swipe.id)) return;
    const dx = swipeDx.value;
    swipe = null;
    swiping.value = false;
    if (dx <= -SWIPE_THRESHOLD && hasNext.value) select(selectedIndex.value + 1);
    else if (dx >= SWIPE_THRESHOLD && hasPrev.value) select(selectedIndex.value - 1);
    swipeDx.value = 0;
}

function onSwipeCancel() {
    swipe = null;
    swiping.value = false;
    swipeDx.value = 0;
}

/** Sürükleme sonrası bırakılan yerdeki buton / bağlantıya tıklanmış sayılmasın */
function onSwipeClickCapture(e) {
    if (!swipeMoved) return;
    swipeMoved = false;
    e.stopPropagation();
    e.preventDefault();
}

/** Klavye: ← / → ile araç değiştir */
function onKeydown(e) {
    if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    if (e.key === 'ArrowRight') select(selectedIndex.value + 1);
    else if (e.key === 'ArrowLeft') select(selectedIndex.value - 1);
}
onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

/** Seçili aracı değiştirir (geçiş yönü otomatik) */
function select(i) {
    if (i < 0 || i >= vehicles.value.length || i === selectedIndex.value) return;
    slideDir.value = i > selectedIndex.value ? 'next' : 'prev';
    selectedIndex.value = i;
}

const emptyStats = () => ({ completed_jobs: 0, total_km: 0, active_jobs: 0, pending_jobs: 0, km_missing_jobs: 0 });
/** İstatistikler alınamadı (ör. sunucu henüz güncellenmedi): araçlar yine gösterilir */
const statsUnavailable = ref(false);

/** Yedek: istatistik ucu yoksa araçları /cars/my'dan al (istatistikler sıfır) */
async function loadVehiclesOnly() {
    const res = await api.get('/cars/my');
    const cars = res.data?.content?.cars ?? [];
    return cars.map((uc) => ({
        id: uc.id,
        name: uc.car?.name,
        detail: uc.car_detail?.value ?? uc.carDetail?.value ?? null,
        plate: uc.plate ?? uc.plaka ?? null,
        capacity_kg: uc.capacity_kg ?? null,
        image: vehicleImageUrl(uc.car_detail?.image || uc.carDetail?.image || uc.car?.image || ''),
        stats: emptyStats(),
    }));
}

/** Sessiz yenileme (socket sonrası): seçili araç korunur */
async function loadStats({ silent = false } = {}) {
    if (!silent) return;
    try {
        const keepId = selected.value?.id;
        const res = await api.get('/vehicle/stats');
        const content = res.data?.content ?? {};
        vehicles.value = Array.isArray(content.vehicles) ? content.vehicles : vehicles.value;
        totals.value = content.totals ?? totals.value;
        const idx = vehicles.value.findIndex((v) => v.id === keepId);
        if (idx >= 0) selectedIndex.value = idx;
    } catch (_) {
        /* mevcut veri kalır */
    }
}

onMounted(async () => {
    startLive();
    nowTimer = setInterval(() => {
        now.value = Date.now();
    }, 5000);
    try {
        const res = await api.get('/vehicle/stats');
        const content = res.data?.content ?? {};
        vehicles.value = Array.isArray(content.vehicles) ? content.vehicles : [];
        totals.value = content.totals ?? null;
    } catch (_) {
        statsUnavailable.value = true;
        try {
            vehicles.value = await loadVehiclesOnly();
        } catch (__) {
            vehicles.value = [];
        }
    } finally {
        // Yoldaki araç; yoksa en çok iş yapan araç seçili başlasın
        const onRoad = vehicles.value.findIndex((v) => v.active_job);
        const best = onRoad >= 0
            ? onRoad
            : vehicles.value.reduce((bi, v, i, arr) => (v.stats.completed_jobs > arr[bi].stats.completed_jobs ? i : bi), 0);
        selectedIndex.value = vehicles.value.length ? best : 0;
        loading.value = false;
    }
});
</script>

<style scoped>
/* Bırakınca sayfa esneyerek yerine oturur */
.vo-page.is-settling {
    transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
}
/* Araç değişimi: eski sayfa sürüklenen yöne çıkar, yenisi karşı taraftan esneyerek gelir */
.vo-page.vo-slide-next-leave-active,
.vo-page.vo-slide-prev-leave-active {
    transition: translate 0.2s ease-in, opacity 0.2s ease-in;
}
.vo-page.vo-slide-next-enter-active,
.vo-page.vo-slide-prev-enter-active {
    transition: translate 0.55s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease-out, scale 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.vo-page.vo-slide-next-leave-to {
    translate: -80px 0;
    opacity: 0;
}
.vo-page.vo-slide-next-enter-from {
    translate: 90px 0;
    scale: 0.97 1;
    opacity: 0;
}
.vo-page.vo-slide-prev-leave-to {
    translate: 80px 0;
    opacity: 0;
}
.vo-page.vo-slide-prev-enter-from {
    translate: -90px 0;
    scale: 0.97 1;
    opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
    .vo-page.is-settling,
    .vo-page.vo-slide-next-enter-active,
    .vo-page.vo-slide-prev-enter-active,
    .vo-page.vo-slide-next-leave-active,
    .vo-page.vo-slide-prev-leave-active {
        transition: none;
    }
}
/* Boş rota görseli: kesik çizgi akar, varış iğnesi zıplar */
.vo-route-dash {
    animation: vo-dash 1.2s linear infinite;
}
@keyframes vo-dash {
    to {
        stroke-dashoffset: -14;
    }
}
.vo-pin {
    animation: vo-pin 1.6s ease-in-out infinite;
}
@keyframes vo-pin {
    0%,
    100% {
        transform: translateY(0);
    }
    50% {
        transform: translateY(-4px);
    }
}
@media (prefers-reduced-motion: reduce) {
    .vo-route-dash,
    .vo-pin {
        animation: none;
    }
}
</style>
