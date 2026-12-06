import { computed, ref, watchEffect } from 'vue'

/**
 * Karanlık mod: yalnızca giriş yapılmış kullanıcının giriş gerektiren sayfalarında (route meta
 * `requiresAuth: true`) uygulanır. Giriş gerektirmeyen sayfalar (anasayfa, yardım, blog, sözleşmeler,
 * giriş / kayıt...) tercih ne olursa olsun hep açık temadır. Tercih tarayıcıda saklanır; navbar'daki
 * güneş / ay düğmesiyle değişir. Renkler `html.dark` altında global.css'te çevrilir.
 */
const STORAGE_KEY = 'theme'

const preference = ref(readPreference())
/** Bulunulan sayfada karanlık mod kullanılabilir mi (giriş yapılmış + giriş gerektiren sayfa) */
const darkAllowed = ref(false)

const isDark = computed(() => darkAllowed.value && preference.value === 'dark')

function readPreference() {
    try {
        return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
    } catch (_) {
        return 'light'
    }
}

watchEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.classList.toggle('dark', isDark.value)
    root.style.colorScheme = isDark.value ? 'dark' : 'light'
})

export function setDarkAllowed(allowed) {
    darkAllowed.value = !!allowed
}

export function toggleTheme() {
    preference.value = preference.value === 'dark' ? 'light' : 'dark'
    try {
        localStorage.setItem(STORAGE_KEY, preference.value)
    } catch (_) {
        /* gizli mod vb.: yalnızca bu oturumda geçerli */
    }
}

export function useTheme() {
    return { isDark, darkAllowed, preference, toggleTheme }
}
