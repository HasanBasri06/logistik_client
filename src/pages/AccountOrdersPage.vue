<template>
    <Header />
    <div class="h-[calc(100vh-64px)]">
        
            <div class="flex flex-row w-full h-[calc(100vh-64px)] bg-gray-50">
                <AccountSidebar />
                <div class="flex-1 min-w-0 min-h-0 flex flex-col overflow-y-auto px-4 pt-4 sm:px-6 sm:pt-6">
                    <!-- Sayfa yolu: içerik alanının en üstünde -->
                    <AccountBreadcrumb class="mb-4 shrink-0" />
                    <!-- Kart / kenarlık yok: içerik doğrudan sayfa zemininde -->
                    <div class="flex-1 min-h-0 flex flex-col">
                        <AccountOrders />
                    </div>
                </div>
            </div>
        
    </div>
</template>

<script setup>
import Header from '@/components/Header.vue';
import AccountSidebar from '@/components/AccountSidebar.vue';
import AccountBreadcrumb from '@/components/AccountBreadcrumb.vue';
import AccountOrders from '@/account/AccountOrders.vue';
</script>
