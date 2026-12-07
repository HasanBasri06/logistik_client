<script setup>
import Content from './Content.vue';

const features = [
    {
        icon: 'pi-truck',
        title: 'Çoklu araç yönetimi',
        description: 'Tüm araçlarını tek hesaptan ekle, takip et ve yönet.',
    },
    {
        icon: 'pi-user-plus',
        title: 'Aracına şoför ata',
        description: 'Her aracına şoför atayabilir, işleri doğrudan şoförlerine yönlendirebilirsin.',
    },
    {
        icon: 'pi-chart-bar',
        title: 'Tek panelden takip',
        description: 'Hangi aracın yolda, hangisinin müsait olduğunu anında gör.',
    },
];
</script>

<template>
    <Content class="mt-12 md:mt-24">
        <section
            class="relative overflow-hidden rounded-3xl border border-primary/15 bg-linear-to-br from-primary/[0.07] via-white to-secondary/[0.05] px-5 py-10 md:px-12 md:py-14"
        >
            <!-- dekor -->
            <div class="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"></div>
            <div class="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-secondary/10 blur-3xl"></div>

            <div class="relative grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
                <!-- Metin -->
                <div class="flex flex-col gap-6 text-center lg:text-left">
                    <div class="flex flex-col gap-4">
                        <span class="text-sm font-semibold uppercase tracking-wide text-primary">Filo Hizmeti</span>
                        <h2 class="text-2xl font-bold tracking-tight md:text-4xl">
                            Birden fazla aracın mı var?
                            <span class="text-primary">Filonu tek hesaptan yönet.</span>
                        </h2>
                        <p class="text-base leading-relaxed text-gray-500">
                            Birden fazla aracı olan taşıyıcılara özel filo hizmeti sunuyoruz. Hesabını, çoklu araçlarını
                            yönetebileceğin filo hesabına yükseltebilir, araçlarına şoför atayabilirsin.
                        </p>
                    </div>

                    <ul class="flex flex-col gap-3 text-left">
                        <li
                            v-for="f in features"
                            :key="f.title"
                            class="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white/80 p-3 shadow-sm"
                        >
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <i :class="['pi', f.icon]"></i>
                            </span>
                            <span class="flex flex-col gap-0.5">
                                <span class="text-sm font-semibold text-gray-900">{{ f.title }}</span>
                                <span class="text-sm leading-relaxed text-gray-500">{{ f.description }}</span>
                            </span>
                        </li>
                    </ul>

                    <div class="flex flex-col items-center gap-3 sm:flex-row lg:justify-start sm:justify-center">
                        <RouterLink
                            to="/fiyatlandirma"
                            class="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 font-semibold text-white shadow-lg shadow-primary/25 transition hover:bg-primary-dark"
                        >
                            <i class="pi pi-arrow-up-right text-sm"></i>
                            Filo Hesabına Yükselt
                        </RouterLink>
                        <span class="text-xs text-gray-500">Araç sayın arttıkça yönetim kolaylaşır.</span>
                    </div>
                </div>

                <!-- Görsel: hareketli filo paneli -->
                <div class="fleet-visual mx-auto w-full max-w-[540px]" aria-hidden="true">
                    <svg viewBox="0 0 520 430" class="h-auto w-full overflow-visible">
                        <defs>
                            <filter id="fs-shadow" x="-20%" y="-20%" width="140%" height="150%">
                                <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#0f172a" flood-opacity="0.12" />
                            </filter>
                            <g id="fs-truck">
                                <rect x="0" y="4" width="26" height="16" rx="2.5" fill="#ffffff" stroke="#cbd5e1" />
                                <rect x="0" y="4" width="26" height="4" rx="2" fill="#00A0AE" />
                                <path d="M27 20 V11 Q27 8 30 8 H35 Q38 8 39 11 L41 15 V20 Z" fill="#FF4F6D" />
                                <rect x="31" y="10" width="5" height="4" rx="1" fill="#CFF1F4" />
                                <circle cx="7" cy="21" r="3.6" fill="#1e293b" />
                                <circle cx="19" cy="21" r="3.6" fill="#1e293b" />
                                <circle cx="35" cy="21" r="3.6" fill="#1e293b" />
                            </g>
                        </defs>

                        <!-- Arka kart (derinlik) -->
                        <rect x="62" y="44" width="420" height="350" rx="22" fill="#00A0AE" fill-opacity="0.12" transform="rotate(3 272 219)" />

                        <!-- Panel -->
                        <g filter="url(#fs-shadow)">
                            <rect x="40" y="30" width="430" height="360" rx="22" fill="#ffffff" />
                        </g>

                        <!-- Başlık -->
                        <g transform="translate(66 58)">
                            <rect width="34" height="34" rx="10" fill="#00A0AE" fill-opacity="0.12" />
                            <use href="#fs-truck" transform="translate(5 6) scale(0.58)" />
                            <text x="46" y="15" font-size="15" font-weight="800" fill="#0f172a">Filom</text>
                            <text x="46" y="31" font-size="11" fill="#64748b">3 araç · Filo yönetimi</text>
                        </g>
                        <g transform="translate(352 62)">
                            <rect width="94" height="28" rx="14" fill="#00A0AE" />
                            <text x="47" y="18.5" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">+ Araç Ekle</text>
                        </g>

                        <line x1="66" y1="112" x2="446" y2="112" stroke="#f1f5f9" stroke-width="1.5" />

                        <!-- Satır 1: yolda -->
                        <g transform="translate(60 126)">
                            <rect width="390" height="70" rx="16" fill="#f8fafc" />
                            <g transform="translate(16 20)">
                                <use href="#fs-truck" />
                            </g>
                            <text x="70" y="30" font-size="13" font-weight="700" fill="#0f172a">34 FLT 101</text>
                            <text x="70" y="47" font-size="10.5" fill="#64748b">Tır · Tenteli</text>
                            <!-- ilerleme -->
                            <rect x="70" y="54" width="110" height="4" rx="2" fill="#e2e8f0" />
                            <rect class="fs-progress" x="70" y="54" width="110" height="4" rx="2" fill="#00A0AE" />
                            <!-- şoför -->
                            <circle cx="214" cy="35" r="15" fill="#FFE4E9" />
                            <text x="214" y="39.5" text-anchor="middle" font-size="11" font-weight="800" fill="#E63556">AY</text>
                            <text x="236" y="32" font-size="11.5" font-weight="700" fill="#0f172a">Ahmet Y.</text>
                            <text x="236" y="46" font-size="10" fill="#64748b">Şoför</text>
                            <!-- durum -->
                            <rect x="312" y="23" width="64" height="24" rx="12" fill="#00A0AE" fill-opacity="0.12" />
                            <circle class="fs-blink" cx="325" cy="35" r="3.5" fill="#00A0AE" />
                            <text x="350" y="39" text-anchor="middle" font-size="10.5" font-weight="700" fill="#00808C">Yolda</text>
                        </g>

                        <!-- Satır 2: yükleniyor -->
                        <g transform="translate(60 206)">
                            <rect width="390" height="70" rx="16" fill="#f8fafc" />
                            <g transform="translate(16 22)">
                                <use href="#fs-truck" />
                            </g>
                            <text x="70" y="32" font-size="13" font-weight="700" fill="#0f172a">06 FLT 202</text>
                            <text x="70" y="49" font-size="10.5" fill="#64748b">Kamyon · 10 teker</text>
                            <circle cx="214" cy="35" r="15" fill="#E0F5F7" />
                            <text x="214" y="39.5" text-anchor="middle" font-size="11" font-weight="800" fill="#00808C">MK</text>
                            <text x="236" y="32" font-size="11.5" font-weight="700" fill="#0f172a">Mehmet K.</text>
                            <text x="236" y="46" font-size="10" fill="#64748b">Şoför</text>
                            <rect x="304" y="23" width="80" height="24" rx="12" fill="#F59E0B" fill-opacity="0.14" />
                            <text x="344" y="39" text-anchor="middle" font-size="10.5" font-weight="700" fill="#B45309">Yükleniyor</text>
                        </g>

                        <!-- Satır 3: şoför atanıyor -->
                        <g transform="translate(60 286)">
                            <rect class="fs-row-hl" width="390" height="70" rx="16" fill="#f8fafc" stroke="#00A0AE" stroke-width="1.5" />
                            <g transform="translate(16 22)">
                                <use href="#fs-truck" />
                            </g>
                            <text x="70" y="32" font-size="13" font-weight="700" fill="#0f172a">35 FLT 303</text>
                            <text x="70" y="49" font-size="10.5" fill="#64748b">Panelvan</text>

                            <!-- boş şoför yuvası -->
                            <g class="fs-slot">
                                <circle cx="214" cy="35" r="15" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3 3" />
                                <path d="M214 29 v12 M208 35 h12" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" />
                                <text x="236" y="39" font-size="11.5" font-weight="700" fill="#00A0AE">Şoför ata</text>
                            </g>
                            <!-- atanan şoför -->
                            <g class="fs-assigned">
                                <circle cx="214" cy="35" r="15" fill="#EDE9FE" />
                                <text x="214" y="39.5" text-anchor="middle" font-size="11" font-weight="800" fill="#6D28D9">AD</text>
                                <text x="236" y="32" font-size="11.5" font-weight="700" fill="#0f172a">Ali D.</text>
                                <text x="236" y="46" font-size="10" fill="#64748b">Şoför</text>
                            </g>

                            <!-- durum: Müsait → Atandı -->
                            <g class="fs-chip-free">
                                <rect x="312" y="23" width="64" height="24" rx="12" fill="#e2e8f0" />
                                <text x="344" y="39" text-anchor="middle" font-size="10.5" font-weight="700" fill="#475569">Müsait</text>
                            </g>
                            <g class="fs-chip-done">
                                <rect x="312" y="23" width="64" height="24" rx="12" fill="#22C55E" fill-opacity="0.15" />
                                <text x="344" y="39" text-anchor="middle" font-size="10.5" font-weight="700" fill="#15803D">Atandı</text>
                            </g>
                        </g>

                        <!-- İmleç: şoför yuvasına gidip tıklar -->
                        <g class="fs-cursor">
                            <circle class="fs-click" cx="2" cy="2" r="12" fill="#00A0AE" fill-opacity="0.25" />
                            <path d="M0 0 L0 20 L5.5 15 L9.5 23.5 L13 22 L9 13.8 L16 13.5 Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" />
                        </g>

                        <!-- Bildirim -->
                        <g class="fs-toast">
                            <rect x="300" y="-6" width="196" height="46" rx="14" fill="#0f172a" />
                            <circle cx="324" cy="17" r="11" fill="#22C55E" />
                            <path d="M319 17 l3.5 3.5 l6 -7" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                            <text x="344" y="14" font-size="11.5" font-weight="700" fill="#ffffff">Şoför atandı</text>
                            <text x="344" y="29" font-size="10" fill="#94a3b8">35 FLT 303 · Ali D.</text>
                        </g>

                        <!-- Rozet -->
                        <g class="fs-badge" transform="translate(14 374)">
                            <rect width="112" height="40" rx="20" fill="#FF4F6D" />
                            <text x="56" y="25" text-anchor="middle" font-size="12.5" font-weight="800" fill="#ffffff">Filo Hesabı</text>
                        </g>
                    </svg>
                </div>
            </div>
        </section>
    </Content>
</template>

<style scoped>
.fleet-visual svg * {
    transform-box: fill-box;
}

/* Döngü: 7 sn — imleç gelir (0–30%), tıklar (~34%), şoför atanır, bildirim çıkar, sonra sıfırlanır */
.fs-cursor {
    animation: fs-cursor 7s ease-in-out infinite;
}
.fs-click {
    transform-origin: center;
    animation: fs-click 7s ease-out infinite;
}
.fs-slot {
    animation: fs-slot 7s ease-in-out infinite;
}
.fs-assigned {
    transform-origin: 0% 50%;
    animation: fs-assigned 7s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
}
.fs-chip-free {
    animation: fs-slot 7s ease-in-out infinite;
}
.fs-chip-done {
    transform-origin: center;
    animation: fs-assigned 7s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
}
.fs-row-hl {
    animation: fs-row-hl 7s ease-in-out infinite;
}
.fs-toast {
    transform-origin: 50% 0%;
    animation: fs-toast 7s ease-out infinite;
}
.fs-progress {
    transform-origin: 0% 50%;
    animation: fs-progress 6s ease-in-out infinite;
}
.fs-blink {
    animation: fs-blink 1.4s ease-in-out infinite;
}
.fs-badge {
    animation: fs-float 4s ease-in-out infinite;
}

@keyframes fs-cursor {
    0% { transform: translate(470px, 420px); opacity: 0; }
    8% { opacity: 1; }
    30% { transform: translate(282px, 330px); }
    34% { transform: translate(282px, 330px) scale(0.9); }
    38% { transform: translate(282px, 330px) scale(1); }
    60% { transform: translate(282px, 330px); opacity: 1; }
    75%, 100% { transform: translate(480px, 430px); opacity: 0; }
}
@keyframes fs-click {
    0%, 32% { transform: scale(0); opacity: 0; }
    34% { transform: scale(0.4); opacity: 1; }
    46%, 100% { transform: scale(2.2); opacity: 0; }
}
@keyframes fs-slot {
    0%, 34% { opacity: 1; }
    38%, 92% { opacity: 0; }
    100% { opacity: 1; }
}
@keyframes fs-assigned {
    0%, 35% { opacity: 0; transform: scale(0.6); }
    42% { opacity: 1; transform: scale(1); }
    92% { opacity: 1; transform: scale(1); }
    100% { opacity: 0; transform: scale(0.6); }
}
@keyframes fs-row-hl {
    0%, 20% { stroke-opacity: 0; }
    30%, 60% { stroke-opacity: 1; }
    72%, 100% { stroke-opacity: 0; }
}
@keyframes fs-toast {
    0%, 40% { opacity: 0; transform: translateY(-10px) scale(0.95); }
    46% { opacity: 1; transform: translateY(0) scale(1); }
    82% { opacity: 1; transform: translateY(0) scale(1); }
    90%, 100% { opacity: 0; transform: translateY(-10px) scale(0.95); }
}
@keyframes fs-progress {
    0% { transform: scaleX(0.15); }
    85%, 100% { transform: scaleX(1); }
}
@keyframes fs-blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
}
@keyframes fs-float {
    0%, 100% { transform: translate(14px, 374px); }
    50% { transform: translate(14px, 367px); }
}

/* Hareket azaltma: atanmış son durumu sabit göster */
@media (prefers-reduced-motion: reduce) {
    .fleet-visual * {
        animation: none !important;
    }
    .fs-slot,
    .fs-chip-free,
    .fs-cursor,
    .fs-toast {
        display: none;
    }
}
</style>
