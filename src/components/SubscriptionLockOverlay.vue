<template>
    <!--
        Abonelik süresi dolmuş + ödeme onaysız: hesap sayfalarının içerik alanı (header ve sol menü hariç)
        kilitlenir; altındaki hiçbir öğe tıklanamaz. Abonelik sayfası açık kalır.
    -->
    <div
        v-if="visible"
        class="fixed inset-x-0 bottom-0 top-16 z-30 flex items-center justify-center bg-white/40 p-4 backdrop-blur-[3px] md:left-[260px]"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="sub-lock-title"
        aria-describedby="sub-lock-desc"
    >
        <div class="w-full max-w-md rounded-3xl border border-white/70 bg-white/60 p-7 text-center shadow-xl backdrop-blur-md">
            <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-600">
                <i class="pi pi-lock text-3xl" aria-hidden="true"></i>
            </span>
            <h2 id="sub-lock-title" class="mt-4 text-lg font-extrabold text-gray-900">Abonelik süreniz bitmiştir</h2>
            <p id="sub-lock-desc" class="mt-2 text-sm leading-relaxed text-gray-600">
                İşlerinize devam etmek için lütfen
                <RouterLink :to="target" class="font-semibold text-primary underline underline-offset-2 hover:text-primary/80">
                    Abonelik sayfasından
                </RouterLink>
                aboneliğinizi yenileyiniz.
            </p>
            <RouterLink
                :to="target"
                class="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary/90"
            >
                <i class="pi pi-credit-card" aria-hidden="true"></i>
                Aboneliği Yenile
            </RouterLink>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { isSubscriptionPage, subscriptionPath } from '@/utils/subscription';

const authStore = useAuthStore();
const route = useRoute();

const isAccountPage = computed(() => /^\/(vehicle-owner|cargo-owner)(\/|$)/.test(route.path));

const visible = computed(
    () => authStore.isAuthenticated && authStore.isSubscriptionExpired && isAccountPage.value && !isSubscriptionPage(route.path)
);

const target = computed(() => subscriptionPath(authStore.user?.type));
</script>
