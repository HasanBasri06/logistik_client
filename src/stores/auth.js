import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/api'
import { router } from '@/router'
import { disconnectEcho } from '@/echo'

export const useAuthStore = defineStore('auth', () => {
    const token = ref(localStorage.getItem('token') || null)
    const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

    const isAuthenticated = computed(() => !!token.value)

    const setToken = (newToken) => {
        token.value = newToken
        if (newToken) {
            localStorage.setItem('token', newToken)
        } else {
            localStorage.removeItem('token')
        }
        disconnectEcho()
    }

    const setUser = (userData) => {
        user.value = userData
        if (userData) {
            localStorage.setItem('user', JSON.stringify(userData))
        } else {
            localStorage.removeItem('user')
        }
    }

    const login = async (credentials) => {
        try {
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            delete api.defaults.headers.common['Authorization']

            const response = await api.post('/auth/login', credentials)
            if (response.data.content && response.data.content.token) {
                const authToken = response.data.content.token
                const userType = response.data.content.type
                
                setToken(authToken)
                setUser({ type: userType })
                
                // Token'ı axios header'ına ekle
                api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`
                
                return { success: true, data: response.data }
            }
            throw new Error('Token bulunamadı')
        } catch (error) {
            const content = error.response?.data?.content
            if (content?.account_inactive) {
                return {
                    success: false,
                    accountInactive: true,
                    error:
                        error.response?.data?.message ||
                        'Hesabınız kaldırılmış veya silinmiş olabilir. Lütfen destek ekibi ile iletişime geçiniz: destek@tasibul.com',
                    response: error.response
                }
            }
            if (error.response?.status === 403 && content?.need_otp && content?.email) {
                return {
                    success: false,
                    needOtp: true,
                    email: content.email,
                    error: error.response?.data?.message || error.message,
                    response: error.response
                }
            }
            if (error.response?.status === 403 && content?.account_inactive) {
                return {
                    success: false,
                    accountInactive: true,
                    error:
                        error.response?.data?.message ||
                        'Hesabınız kaldırılmış veya silinmiş olabilir. Lütfen destek ekibi ile iletişime geçiniz: destek@tasibul.com',
                    response: error.response
                }
            }
            const errorMessage = error.response?.data?.message || error.message
            const errorDetails = error.response?.data?.error || null
            return {
                success: false,
                error: errorMessage,
                errorDetails: errorDetails,
                response: error.response
            }
        }
    }

    const register = async (userData) => {
        try {
            const response = await api.post('/auth/register', userData)
            const content = response.data?.content ?? response.data
            if (content?.need_otp && content?.email) {
                return {
                    success: true,
                    needOtp: true,
                    email: content.email,
                    data: response.data
                }
            }
            if (content?.token) {
                const authToken = content.token
                setToken(authToken)
                setUser({ type: userData.type })
                api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`
                return { success: true, data: response.data }
            }
            throw new Error('Beklenmeyen yanıt')
        } catch (error) {
            const errorMessage = error.response?.data?.message || error.message
            const errorDetails = error.response?.data?.error || null
            return {
                success: false,
                error: errorMessage,
                errorDetails: errorDetails,
                response: error.response
            }
        }
    }

    const verifyOtp = async (email, code) => {
        try {
            const response = await api.post('/auth/verify-otp', { email, code })
            const content = response.data?.content ?? response.data
            if (content?.token) {
                const authToken = content.token
                setToken(authToken)
                setUser({ type: content.type ?? 'cargo_owner' })
                api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`
                return { success: true, data: response.data }
            }
            throw new Error('Token alınamadı')
        } catch (error) {
            const errorMessage = error.response?.data?.message || error.message
            return {
                success: false,
                error: errorMessage,
                response: error.response
            }
        }
    }

    const resendOtp = async (email) => {
        try {
            const response = await api.post('/auth/resend-otp', { email })
            const content = response.data?.content ?? {}
            return {
                success: true,
                message: content.message || response.data?.message || 'Kod gönderildi.'
            }
        } catch (error) {
            const errorMessage = error.response?.data?.message || error.message
            return { success: false, error: errorMessage }
        }
    }

    /**
     * Google ile giriş (`POST /auth/google`). Hesap varsa oturum açar; yoksa
     * `needRegistration` döner ve telefon + hesap tipi istenir (`googleRegister`).
     */
    const googleLogin = async (idToken) => {
        try {
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            delete api.defaults.headers.common['Authorization']

            const response = await api.post('/auth/google', { id_token: idToken })
            const content = response.data?.content ?? {}
            if (content.need_registration) {
                return {
                    success: false,
                    needRegistration: true,
                    profile: { firstName: content.first_name ?? '', lastName: content.last_name ?? '', email: content.email ?? '' },
                }
            }
            if (content.token) {
                setToken(content.token)
                setUser({ type: content.type })
                api.defaults.headers.common['Authorization'] = `Bearer ${content.token}`
                return { success: true }
            }
            throw new Error('Token bulunamadı')
        } catch (error) {
            const content = error.response?.data?.content
            const message = error.response?.data?.message || error.message
            if (content?.account_inactive) return { success: false, accountInactive: true, error: message }
            if (error.response?.status === 403 && content?.need_otp) {
                return { success: false, needOtp: true, email: content.email ?? content.phone, error: message }
            }
            return { success: false, error: message }
        }
    }

    /** Google ile yeni kayıt: telefon + hesap tipi → SMS doğrulama (`need_otp`) */
    const googleRegister = async (idToken, phone, type) => {
        try {
            const response = await api.post('/auth/google/register', { id_token: idToken, phone, type })
            const content = response.data?.content ?? {}
            if (content.need_otp) return { success: true, needOtp: true, email: content.email ?? content.phone ?? phone }
            throw new Error('Beklenmeyen yanıt')
        } catch (error) {
            const body = error.response?.data
            return {
                success: false,
                expired: error.response?.status === 401,
                error: body?.message || error.message,
                phoneError: body?.errors?.phone?.[0] ?? body?.error?.phone?.[0] ?? '',
            }
        }
    }

    /** Giriş/kayıt OTP ekranı: yanlış telefonu günceller, yeni SMS gönderir (token gerekmez). */
    const changePhonePending = async (currentPhone, newPhone) => {
        try {
            const response = await api.post('/auth/change-phone-pending', {
                current_phone: currentPhone,
                new_phone: newPhone,
            })
            const content = response.data?.content ?? response.data
            return {
                success: true,
                phone: content?.phone ?? content?.email,
                data: response.data,
            }
        } catch (error) {
            const body = error.response?.data
            const fieldErr = body?.error?.new_phone?.[0]
            const errorMessage = fieldErr || body?.message || error.message
            return { success: false, error: errorMessage }
        }
    }

    /** Giriş modalını açmak isteyen bileşenler bunu true yapar; Header izleyip modalı açar. */
    const requestShowLoginModal = ref(false)

    /** payment_confirm === 0 ise ilan yayınlama vb. işlemlere izin verilmez; Premium modalı gösterilir. */
    const showPremiumModal = ref(false)
    /**
     * Doluysa Premium modalı ek araç ödemesi modunda açılır (paket seçimi yok, doğrudan kart formu):
     * { id: user_car_id, plate, name, amount: { net, vat, total } }
     */
    const premiumVehicle = ref(null)
    const openVehiclePayment = (vehicle) => {
        premiumVehicle.value = vehicle
        showPremiumModal.value = true
    }
    const canPublishListing = computed(() => {
        const u = user.value
        if (!u) return false
        return u.payment_confirm !== 0 && u.payment_confirm !== false
    })

    /**
     * Abonelik süresi dolmuş ve ödeme onaylanmamış (end_payment_date < şimdi && payment_confirm 0):
     * her sayfada kırmızı uyarı gösterilir, ilan detayı / işler vb. açılmaz, abonelik modalı açılır.
     */
    const isSubscriptionExpired = computed(() => {
        const u = user.value
        if (!u || (u.type !== 'cargo_owner' && u.type !== 'vehicle_owner')) return false
        const confirmed = u.payment_confirm === 1 || u.payment_confirm === true || u.payment_confirm === '1'
        if (confirmed || !u.end_payment_date) return false
        // Sunucu "Y-m-d H:i:s" biçiminde, İstanbul saatiyle (UTC+3, yaz saati yok) saklar.
        // Saat dilimi belirtilmemişse +03:00 eklenir; böylece tarayıcının saat diliminden bağımsız karşılaştırılır.
        const raw = String(u.end_payment_date).trim().replace(' ', 'T')
        const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(raw)
        const end = new Date(hasZone ? raw : `${raw}+03:00`)
        return !Number.isNaN(end.getTime()) && end.getTime() < Date.now()
    })

    /** Eski adıyla korunuyor: giriş artık ayrı sayfa (`/giris`) */
    const openLoginModal = () => {
        router.push(isAuthenticated.value ? '/panel' : '/giris')
    }

    const logout = () => {
        setToken(null)
        setUser(null)
        delete api.defaults.headers.common['Authorization']
        router.push('/')
    }

    const checkToken = async () => {
        const storedToken = localStorage.getItem('token')
        token.value = storedToken

        if (!storedToken) {
            return false
        }

        try {
            const response = await api.get('/auth/check')
            if (response.data.content && response.data.content.user) {
                setUser(response.data.content.user)
                return true
            }
            return false
        } catch (error) {
            // Token geçersiz
            setToken(null)
            setUser(null)
            delete api.defaults.headers.common['Authorization']
            return false
        }
    }

    /**
     * Güncel kullanıcıyı sunucudan alır (profil foto vb.). Ağ/geçici hata durumunda oturumu silmez; yalnızca 401’de temizler.
     */
    const refreshUser = async () => {
        const storedToken = localStorage.getItem('token')
        token.value = storedToken

        if (!storedToken) {
            return false
        }
        try {
            const response = await api.get('/auth/check')
            if (response.data.content && response.data.content.user) {
                setUser(response.data.content.user)
                return true
            }
            return false
        } catch (error) {
            const status = error.response?.status
            if (status === 401) {
                setToken(null)
                setUser(null)
                delete api.defaults.headers.common['Authorization']
            }
            return false
        }
    }

    // Uygulama başladığında token varsa header'a ekle
    if (token.value) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
    }

    return {
        token,
        user,
        isAuthenticated,
        showPremiumModal,
        premiumVehicle,
        openVehiclePayment,
        canPublishListing,
        isSubscriptionExpired,
        requestShowLoginModal,
        openLoginModal,
        setToken,
        setUser,
        login,
        register,
        verifyOtp,
        resendOtp,
        changePhonePending,
        googleLogin,
        googleRegister,
        logout,
        checkToken,
        refreshUser
    }
})
