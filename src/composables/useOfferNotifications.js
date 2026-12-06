import { ref } from 'vue'

/**
 * Sağ üstteki özel bildirim kartları (yük sahibine yeni / güncellenen teklif).
 * Liste modül düzeyinde: uyarıları dinleyen kod ekler, OfferNotificationStack gösterir.
 */
const MAX_VISIBLE = 4
export const AUTO_DISMISS_MS = 8000

const notifications = ref([])
let seq = 0

export function pushOfferNotification(n) {
    const item = { id: ++seq, createdAt: Date.now(), ...n }
    // Aynı ilan + aynı teklif tekrar gelirse eskisinin yerine geçsin
    notifications.value = [
        item,
        ...notifications.value.filter((x) => !(x.requestId && x.requestId === item.requestId)),
    ].slice(0, MAX_VISIBLE)
    return item.id
}

export function dismissOfferNotification(id) {
    notifications.value = notifications.value.filter((x) => x.id !== id)
}

export function useOfferNotifications() {
    return { notifications, pushOfferNotification, dismissOfferNotification }
}
