<template>
    <Header />
    <div class="min-h-[calc(100vh-64px)] bg-gray-50/50">
        <div class="flex flex-row w-full min-h-[calc(100vh-64px)] bg-gray-50">
            <CargoOwner v-if="isCargoOwner" />
            <AccountSidebar v-else />
            <div class="flex-1 min-w-0 p-4 sm:p-6">
                <!-- Sayfa yolu: içerik alanının en üstünde -->
                <AccountBreadcrumb class="mb-4 shrink-0" />

                <!-- Ayarlar sekmeleri: Hesap | Aboneliğim | Şifre İşlemleri -->
                <nav class="mb-5 overflow-x-auto" aria-label="Ayarlar">
                    <div class="inline-flex min-w-max gap-1 rounded-xl border border-gray-200/80 bg-white p-1 shadow-sm" role="tablist">
                        <RouterLink
                            v-for="tab in tabs"
                            :key="tab.key"
                            :to="tab.to"
                            role="tab"
                            :aria-selected="activeTab === tab.key"
                            :class="[
                                'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm transition-all',
                                activeTab === tab.key
                                    ? 'bg-primary text-white font-semibold shadow-sm'
                                    : 'font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                            ]"
                        >
                            <i :class="['pi', tab.icon, 'text-[13px]']" aria-hidden="true"></i>
                            {{ tab.label }}
                            <span
                                v-if="tab.alert"
                                class="h-2 w-2 rounded-full"
                                :class="activeTab === tab.key ? 'bg-white' : 'bg-red-500'"
                                aria-label="Dikkat gerekiyor"
                            ></span>
                        </RouterLink>
                    </div>
                </nav>

                <AccountSettings v-if="activeTab === 'account'" />
                <AccountSubscription v-else-if="activeTab === 'subscription'" />
                <div v-else class="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm">
                    <AccountChangePassword />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
/**
 * Ayarlar (araç sahibi ve yük sahibi ortak): Hesap, Aboneliğim, Şifre İşlemleri.
 * Sekme rotadan gelir (meta.settingsTab): /settings, /settings/abonelik, /settings/sifre
 */
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import Header from '@/components/Header.vue';
import AccountSidebar from '@/components/AccountSidebar.vue';
import CargoOwner from '@/components/CargoOwner.vue';
import AccountBreadcrumb from '@/components/AccountBreadcrumb.vue';
import AccountSettings from '@/account/AccountSettings.vue';
import AccountSubscription from '@/account/AccountSubscription.vue';
import AccountChangePassword from '@/account/AccountChangePassword.vue';
import { useAuthStore } from '@/stores/auth';

const route = useRoute();
const authStore = useAuthStore();

const isCargoOwner = computed(() => route.path.startsWith('/cargo-owner'));
const base = computed(() => (isCargoOwner.value ? '/cargo-owner/settings' : '/vehicle-owner/settings'));
const activeTab = computed(() => route.meta?.settingsTab || 'account');

const tabs = computed(() => [
    { key: 'account', label: 'Hesap', icon: 'pi-user', to: base.value },
    {
        key: 'subscription',
        label: 'Aboneliğim',
        icon: 'pi-credit-card',
        to: `${base.value}/abonelik`,
        alert: authStore.isSubscriptionExpired,
    },
    { key: 'password', label: 'Şifre İşlemleri', icon: 'pi-key', to: `${base.value}/sifre` },
]);
</script>
