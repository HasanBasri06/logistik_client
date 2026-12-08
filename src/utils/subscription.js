/** Ayarlar > Aboneliğim (hesap türüne göre yol) */
export function subscriptionPath(userType) {
    return userType === 'cargo_owner' ? '/cargo-owner/settings/abonelik' : '/vehicle-owner/settings/abonelik';
}

/** Abonelik süresi dolmuşken kilitlenmeyen hesap sayfaları: Ayarlar sekmeleri (Hesap, Aboneliğim, Şifre İşlemleri) */
export function isSubscriptionPage(path) {
    return /^\/(vehicle-owner|cargo-owner)\/settings(\/(abonelik|sifre))?\/?$/.test(path);
}
