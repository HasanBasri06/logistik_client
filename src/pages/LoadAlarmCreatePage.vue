<template>
    <Header />
    <div class="h-[calc(100vh-64px)]">
        
            <div class="flex flex-row w-full h-[calc(100vh-64px)] bg-gray-50">
                <AccountSidebar />
                <div class="flex-1 min-w-0 min-h-0 flex flex-col overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6">
                    <!-- Sayfa yolu içerik kartının içinde; kart sayfanın altına kadar iner (alt boşluk yok) -->
                    <div class="bg-white rounded-t-2xl border border-b-0 border-gray-200 shadow-sm flex-1 flex flex-col overflow-hidden p-4 sm:p-5">
                        <AccountBreadcrumb class="mb-4 shrink-0" />
                        <AccountLoadAlarmCreate />
                    </div>
                </div>
            </div>
        
    </div>
</template>

<script setup>
import Header from '@/components/Header.vue';
import AccountSidebar from '@/components/AccountSidebar.vue';
import AccountBreadcrumb from '@/components/AccountBreadcrumb.vue';
import AccountLoadAlarmCreate from '@/account/AccountLoadAlarmCreate.vue';
</script>
