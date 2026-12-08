import { onBeforeUnmount, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';

/**
 * Kullanıcı bilgisi girişte localStorage'a yazılır; abonelik durumu (payment_confirm / end_payment_date)
 * sunucuda değişirse görebilmek için açılışta ve sekmeye geri dönülünce sunucudan tazelenir (en sık dakikada bir).
 */
const REFRESH_MIN_INTERVAL_MS = 60_000;

export function useSubscriptionRefresh() {
    const authStore = useAuthStore();
    let lastRefresh = 0;

    async function refresh() {
        if (!authStore.isAuthenticated) return;
        if (Date.now() - lastRefresh < REFRESH_MIN_INTERVAL_MS) return;
        lastRefresh = Date.now();
        try {
            await authStore.refreshUser();
        } catch {
            /* ağ hatası: mevcut bilgiyle devam */
        }
    }

    function onVisibilityChange() {
        if (document.visibilityState === 'visible') void refresh();
    }

    onMounted(() => {
        void refresh();
        document.addEventListener('visibilitychange', onVisibilityChange);
    });
    onBeforeUnmount(() => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
    });
}
