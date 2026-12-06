import { onBeforeUnmount, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getEcho } from '@/echo'
import newRequestSoundUrl from '@/assets/sounds/new_request_sound.mp3'
import { pushOfferNotification } from '@/composables/useOfferNotifications'

/**
 * Yük sahibine yeni teklif gelince (ya da bir teklif güncellenince) bildirim sesi çalar ve sağ üstte
 * "İstanbul → Antalya ilanınız için teklif geldi / güncellendi" bildirimi gösterir (OfferNotificationStack).
 * Sunucu `offer.sent` olayını yalnızca ilanın sahibinin `user.{id}` kanalına yayınlar; ek olarak
 * olaydaki alıcı (`receiver_id`) oturumdaki kullanıcı değilse ses çalınmaz. Sitenin her sayfasında
 * çalışır (App.vue'dan bir kez çağrılır).
 */
export function useOfferAlerts() {
    const authStore = useAuthStore()
    let audio = null
    let pusher = null
    let userId = null
    let lastPlayedAt = 0

    function play() {
        // Aynı anda gelen birden fazla teklifte ses üst üste binmesin
        const now = Date.now()
        if (now - lastPlayedAt < 1500) return
        lastPlayedAt = now
        try {
            if (!audio) {
                audio = new Audio(newRequestSoundUrl)
                audio.preload = 'auto'
            }
            audio.currentTime = 0
            // Tarayıcı, kullanıcı sayfayla hiç etkileşmediyse otomatik sesi engelleyebilir
            audio.play()?.catch(() => {})
        } catch (_) {
            /* ses desteklenmiyor */
        }
    }

    function onOfferSent(payload) {
        const receiver = Number(payload?.receiver_id)
        if (!userId || (receiver && receiver !== Number(userId))) return
        play()
        pushOfferNotification({
            requestId: payload?.id ?? null,
            slug: payload?.shipment_slug ?? null,
            from: payload?.from_city ?? '',
            to: payload?.to_city ?? '',
            isUpdate: !!payload?.is_update,
            bidder: payload?.bidder_name ?? '',
            price: formatPrice(payload?.price),
            car: payload?.car_name ?? '',
        })
    }

    /** "15.750,00 ₺" → "15.750 ₺"; fiyatsız teklifte boş */
    function formatPrice(p) {
        const str = String(p ?? '').trim()
        if (!str || /^0([.,]0+)?\s*₺?$/.test(str)) return ''
        return str.replace(/,00(?=\s*₺)/, '')
    }

    function stop() {
        pusher?.unbind('offer.sent', onOfferSent)
        pusher = null
        userId = null
    }

    function start(id) {
        stop()
        const echo = getEcho()
        if (!echo) return
        userId = id
        // Özel kanala abone ol; olay bağlantı düzeyinde yalnızca bu dinleyici için bağlanır
        echo.private(`user.${id}`)
        pusher = echo.connector?.pusher ?? null
        pusher?.bind('offer.sent', onOfferSent)
        // İlk teklifte gecikme olmasın
        if (!audio) {
            audio = new Audio(newRequestSoundUrl)
            audio.preload = 'auto'
        }
    }

    watch(
        () => [authStore.isAuthenticated, authStore.user?.id, authStore.user?.type],
        ([loggedIn, id, type]) => {
            if (loggedIn && id && type === 'cargo_owner') start(id)
            else stop()
        },
        { immediate: true }
    )

    onBeforeUnmount(stop)
}
