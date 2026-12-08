<template>
    <!-- Ayarlar > Hesap: kullanıcı bilgileri, en altta hesabı sil -->
    <div class="flex flex-col gap-6">
        <section class="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm">
            <div class="flex items-center gap-4">
                <img
                    v-if="avatarUrl"
                    :src="avatarUrl"
                    alt=""
                    class="h-16 w-16 shrink-0 rounded-2xl object-cover"
                />
                <span
                    v-else
                    class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-xl font-bold text-primary"
                >{{ initials }}</span>
                <div class="min-w-0">
                    <h2 class="truncate text-xl font-bold text-gray-900">{{ fullName }}</h2>
                    <div class="mt-1 flex flex-wrap items-center gap-2">
                        <span class="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">{{ roleLabel }}</span>
                        <span
                            class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                            :class="isVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
                        >
                            <i :class="['pi text-[10px]', isVerified ? 'pi-verified' : 'pi-exclamation-circle']"></i>
                            {{ isVerified ? 'Doğrulanmış hesap' : 'Doğrulanmamış hesap' }}
                        </span>
                    </div>
                </div>
            </div>

            <h3 class="mt-8 text-sm font-semibold text-gray-900">Kullanıcı bilgileri</h3>
            <dl class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div
                    v-for="row in infoRows"
                    :key="row.label"
                    class="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-4"
                >
                    <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-gray-500 shadow-sm">
                        <i :class="['pi', row.icon, 'text-sm']"></i>
                    </span>
                    <div class="min-w-0">
                        <dt class="text-xs text-gray-500">{{ row.label }}</dt>
                        <dd class="mt-0.5 break-words text-sm font-semibold text-gray-900">{{ row.value || '—' }}</dd>
                    </div>
                </div>
            </dl>
            <p v-if="!isVerified" class="mt-4 text-xs text-gray-500">
                Hesabını doğrulamak için
                <RouterLink :to="verifyPath" class="font-semibold text-primary hover:underline">Hesap Doğrula</RouterLink>
                sayfasına git.
            </p>
        </section>

        <!-- Hesabı sil: en altta -->
        <section class="rounded-2xl border border-red-200 bg-white p-6 md:p-8 shadow-sm">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex items-start gap-4">
                    <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50">
                        <i class="pi pi-trash text-red-600" style="font-size: 20px;"></i>
                    </span>
                    <div>
                        <h3 class="text-sm font-semibold text-red-700">Hesabı sil</h3>
                        <p class="mt-0.5 text-xs leading-relaxed text-red-600/80">
                            Hesabın pasife alınır ve oturumun kapatılır. Bu işlem geri alınamaz.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    class="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                    @click="deleteModalOpen = true"
                >
                    Hesabımı sil
                </button>
            </div>
        </section>

        <Teleport to="body">
            <Transition name="fade">
                <div
                    v-if="deleteModalOpen"
                    class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/45"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-account-title"
                    @click.self="closeDeleteModal"
                >
                    <div class="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-gray-200">
                        <h2 id="delete-account-title" class="text-lg font-semibold text-gray-900">
                            Hesabı silmek istediğine emin misin?
                        </h2>
                        <p class="text-sm text-gray-600 mt-2">
                            Hesabın pasife alınır; tekrar giriş için destek gerekebilir. Bu işlem geri alınamaz.
                        </p>
                        <div class="mt-4">
                            <label class="block text-sm font-medium text-gray-700 mb-1">Şifre</label>
                            <input
                                v-model="deletePassword"
                                type="password"
                                autocomplete="current-password"
                                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                                placeholder="Hesap şifreniz"
                                :disabled="deleteLoading"
                            />
                            <p v-if="deletePasswordError" class="text-xs text-red-600 mt-1">{{ deletePasswordError }}</p>
                        </div>
                        <div class="flex flex-col-reverse sm:flex-row gap-3 mt-6 justify-end">
                            <button
                                type="button"
                                class="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                                :disabled="deleteLoading"
                                @click="closeDeleteModal"
                            >
                                Vazgeç
                            </button>
                            <button
                                type="button"
                                class="px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
                                :disabled="deleteLoading"
                                @click="confirmDeleteAccount"
                            >
                                {{ deleteLoading ? 'İşleniyor…' : 'Evet, hesabımı sil' }}
                            </button>
                        </div>
                    </div>
                </div>
            </Transition>
        </Teleport>
    </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { toast } from 'vue-sonner';
import api from '@/api';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();
const user = computed(() => authStore.user || {});

const fullName = computed(
    () => user.value.full_name || [user.value.first_name, user.value.last_name].filter(Boolean).join(' ') || 'Hesabım'
);
const initials = computed(
    () =>
        fullName.value
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0]?.toLocaleUpperCase('tr-TR'))
            .join('') || '?'
);
const avatarUrl = computed(() => user.value.image || null);
const isCargoOwner = computed(() => user.value.type === 'cargo_owner');
const roleLabel = computed(() => (isCargoOwner.value ? 'Yük Sahibi' : 'Araç Sahibi'));
const isVerified = computed(() => user.value.verified === true || user.value.verified === 1 || user.value.verified === '1');
const verifyPath = computed(() => (isCargoOwner.value ? '/cargo-owner/verify' : '/vehicle-owner/verify'));

function formatDate(value) {
    if (!value) return '';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
}

const infoRows = computed(() => {
    const u = user.value;
    const location = [u.user_city, u.user_district].filter(Boolean).join(' / ');
    return [
        { label: 'Ad', value: u.first_name, icon: 'pi-user' },
        { label: 'Soyad', value: u.last_name, icon: 'pi-user' },
        { label: 'Telefon', value: u.phoneFormatted || u.phone, icon: 'pi-phone' },
        { label: 'E-posta', value: u.email, icon: 'pi-envelope' },
        { label: 'Hesap türü', value: roleLabel.value, icon: 'pi-id-card' },
        ...(location ? [{ label: 'Konum', value: location, icon: 'pi-map-marker' }] : []),
        { label: 'Üyelik tarihi', value: formatDate(u.created_at), icon: 'pi-calendar' },
    ];
});

const deleteModalOpen = ref(false);
const deleteLoading = ref(false);
const deletePassword = ref('');
const deletePasswordError = ref('');

function closeDeleteModal() {
    if (deleteLoading.value) return;
    deleteModalOpen.value = false;
    deletePassword.value = '';
    deletePasswordError.value = '';
}

async function confirmDeleteAccount() {
    deletePasswordError.value = '';
    const pwd = String(deletePassword.value ?? '').trim();
    if (!pwd) {
        deletePasswordError.value = 'Şifrenizi girin.';
        return;
    }
    deleteLoading.value = true;
    try {
        const res = await api.post('/auth/delete', { password: pwd });
        const msg = res.data?.message || 'Hesabın pasife alındı.';
        toast.success(msg);
        deleteModalOpen.value = false;
        deletePassword.value = '';
        authStore.logout();
    } catch (err) {
        const data = err.response?.data;
        const errs = data?.error;
        const pw = errs?.password;
        const fieldMsg = Array.isArray(pw) ? pw[0] : pw;
        deletePasswordError.value = typeof fieldMsg === 'string' ? fieldMsg : '';
        const m = deletePasswordError.value || data?.message || 'İşlem tamamlanamadı.';
        toast.error(m);
    } finally {
        deleteLoading.value = false;
    }
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>
