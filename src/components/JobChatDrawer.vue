<template>
  <Teleport to="body">
    <Transition name="chat-fade">
      <div v-if="open" class="fixed inset-0 z-[95] bg-black/40" @click="close" />
    </Transition>
    <Transition name="chat-slide">
      <aside
        v-if="open"
        class="fixed z-[96] top-0 right-0 bottom-0 w-full sm:w-[400px] bg-white shadow-2xl flex flex-col"
        role="dialog"
        aria-modal="true"
        :aria-label="`${peer?.name || 'Yük sahibi'} ile mesajlaşma`"
      >
        <!-- Başlık -->
        <header class="shrink-0 flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          <img v-if="peer?.image" :src="peer.image" alt="" class="h-10 w-10 shrink-0 rounded-full object-cover" />
          <span v-else class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {{ initials(peer?.name) }}
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold text-gray-900">{{ peer?.name || 'Yük sahibi' }}</p>
            <p class="truncate text-xs text-gray-500">
              <span
                class="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle"
                :class="liveConnected ? 'bg-emerald-500' : 'bg-gray-300'"
              ></span>{{ subtitle || 'Yük sahibi' }}
            </p>
          </div>
          <button
            type="button"
            class="shrink-0 w-9 h-9 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center cursor-pointer"
            aria-label="Kapat"
            @click="close"
          >
            <i class="pi pi-times text-sm"></i>
          </button>
        </header>

        <!-- Mesajlar -->
        <div ref="listEl" class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-4 flex flex-col gap-2 bg-gray-50">
          <div v-if="loading && !messages.length" class="m-auto text-sm text-gray-500">
            <i class="pi pi-spin pi-spinner mr-1"></i> Mesajlar yükleniyor…
          </div>
          <div v-else-if="loadError && !messages.length" class="m-auto text-center text-sm text-gray-500">
            {{ loadError }}
            <button type="button" class="mt-2 block mx-auto text-primary font-semibold cursor-pointer" @click="load()">Tekrar dene</button>
          </div>
          <div v-else-if="!messages.length" class="m-auto text-center text-sm text-gray-500 px-6">
            Henüz mesaj yok. Yük sahibine ilk mesajı sen yaz.
          </div>
          <template v-for="m in messages" :key="m.id">
            <p
              v-if="m.type === 'system' || m.type === 'request'"
              class="self-center max-w-[90%] rounded-xl bg-gray-100 px-3 py-1.5 text-center text-xs text-gray-600"
            >
              {{ m.text }}
            </p>
            <div v-else class="flex flex-col max-w-[80%]" :class="m.isMe ? 'self-end items-end' : 'self-start items-start'">
              <p
                class="rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words"
                :class="m.isMe ? 'bg-primary text-white rounded-br-md' : 'bg-white text-gray-900 border border-gray-100 rounded-bl-md'"
                :style="m.pending ? 'opacity:.6' : null"
              >
                {{ m.text }}
              </p>
              <span class="mt-0.5 px-1 text-[10px] text-gray-400">
                <template v-if="m.failed">Gönderilemedi</template>
                <template v-else-if="m.pending">Gönderiliyor…</template>
                <template v-else>{{ m.time }}</template>
              </span>
            </div>
          </template>
        </div>

        <!-- Yazma alanı -->
        <form class="shrink-0 border-t border-gray-100 p-3 flex items-end gap-2" @submit.prevent="send">
          <div class="flex-1 min-w-0">
            <textarea
              ref="inputEl"
              v-model="draft"
              rows="1"
              :maxlength="MESSAGE_MAX_LENGTH"
              placeholder="Mesaj yaz…"
              class="block w-full max-h-32 resize-none rounded-2xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-primary"
              @keydown.enter.exact.prevent="send"
              @input="autoGrow"
            ></textarea>
            <p v-if="draft.length > MESSAGE_MAX_LENGTH - 30" class="mt-1 px-1 text-[10px] text-gray-400">
              {{ draft.length }} / {{ MESSAGE_MAX_LENGTH }}
            </p>
          </div>
          <button
            type="submit"
            class="shrink-0 w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-dark disabled:opacity-50 cursor-pointer"
            :disabled="!draft.trim() || sending"
            aria-label="Gönder"
          >
            <i class="pi pi-send text-sm"></i>
          </button>
        </form>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup>
/**
 * Aktif işte yük sahibiyle sağdan açılan sohbet çekmecesi.
 * Gelen mesajlar socket'ten (user.{id} kanalı, `message.sent`) anında eklenir; gönderilen mesaj hemen
 * listede görünür, sonra sunucudaki sohbetle sessizce eşitlenir. Mesajlar ilan (shipment) bazında.
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useMessageStore, formatMessageTime } from '@/stores/message';
import { pickMessageTextFromEvent } from '@/lib/message-helpers';
import { MESSAGE_MAX_LENGTH } from '@/lib/message-limits';
import { getEcho } from '@/echo';

const props = defineProps({
  open: { type: Boolean, default: false },
  /** { id, name, image } */
  peer: { type: Object, default: null },
  shipmentId: { type: [Number, String], default: null },
  /** Başlık altı (ör. "Ankara → İzmir") */
  subtitle: { type: String, default: '' },
});
const emit = defineEmits(['close']);

const authStore = useAuthStore();
const messageStore = useMessageStore();

const messages = ref([]);
const loading = ref(false);
const loadError = ref('');
const draft = ref('');
const sending = ref(false);
const listEl = ref(null);
const inputEl = ref(null);
const liveConnected = ref(false);

const myId = computed(() => Number(authStore.user?.id) || null);
const peerId = computed(() => Number(props.peer?.id) || null);

const initials = (name) =>
  String(name ?? '?')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase('tr-TR');

function close() {
  emit('close');
}

async function scrollToBottom(smooth = false) {
  await nextTick();
  const el = listEl.value;
  if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
}

function autoGrow(e) {
  const el = e?.target ?? inputEl.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
}

/** Karşıdan gelen (okunmamış olabilecek) mesajları okundu işaretle */
function markIncomingRead(list) {
  const ids = list.filter((m) => !m.isMe && typeof m.id === 'number').map((m) => m.id);
  if (ids.length) void messageStore.markAsRead(ids);
}

let loadToken = 0;
async function load({ silent = false } = {}) {
  if (!peerId.value) return;
  const token = ++loadToken;
  if (!silent) loading.value = true;
  const res = await messageStore.getBySenderAndReceiver(peerId.value, props.shipmentId);
  if (token !== loadToken) return;
  loading.value = false;
  if (!res.success) {
    if (!silent) loadError.value = res.error || 'Mesajlar yüklenemedi.';
    return;
  }
  loadError.value = '';
  // Henüz sunucuya ulaşmamış (gönderiliyor / hatalı) mesajlar listede kalsın
  const local = messages.value.filter((m) => m.pending || m.failed);
  messages.value = [...res.data, ...local];
  markIncomingRead(res.data);
  void scrollToBottom();
}

async function send() {
  const text = draft.value.trim().slice(0, MESSAGE_MAX_LENGTH);
  if (!text || sending.value || !peerId.value) return;
  sending.value = true;
  const temp = {
    id: `tmp-${Date.now()}`,
    text,
    time: formatMessageTime(new Date().toISOString()),
    isMe: true,
    type: 'message',
    pending: true,
  };
  messages.value.push(temp);
  draft.value = '';
  await nextTick();
  autoGrow();
  void scrollToBottom(true);
  const res = await messageStore.createMessage({
    shipment_id: props.shipmentId,
    receiver_id: peerId.value,
    message: text,
  });
  sending.value = false;
  const idx = messages.value.findIndex((m) => m.id === temp.id);
  if (!res.success) {
    if (idx >= 0) messages.value[idx] = { ...temp, pending: false, failed: true };
    draft.value = draft.value || text;
    return;
  }
  if (idx >= 0) messages.value.splice(idx, 1, { ...temp, pending: false });
  // Gönderilen mesajın gerçek kaydıyla eşitle (gönderene socket olayı gelmez)
  void load({ silent: true });
}

/** Socket: bu sohbete ait gelen mesaj */
function onMessageSent(e) {
  if (!props.open || !myId.value || !peerId.value) return;
  const from = Number(e?.sender_id);
  const to = Number(e?.receiver_id);
  const isThisPair = (from === peerId.value && to === myId.value) || (from === myId.value && to === peerId.value);
  if (!isThisPair) return;
  if (props.shipmentId != null && e?.shipment_id != null && Number(e.shipment_id) !== Number(props.shipmentId)) return;
  if (messages.value.some((m) => m.id === e.id)) return;
  const type = e?.type === 'system' ? 'system' : e?.type === 'request' ? 'request' : 'message';
  const msg = {
    id: e.id,
    text: pickMessageTextFromEvent(e, myId.value),
    time: formatMessageTime(e.created_at || new Date().toISOString()),
    isMe: type === 'message' && from === myId.value,
    type,
    shipment_id: e.shipment_id ?? null,
    created_at: e.created_at,
  };
  messages.value.push(msg);
  if (!msg.isMe) markIncomingRead([msg]);
  void scrollToBottom(true);
}

let pusher = null;
function onConnState(s) {
  liveConnected.value = s?.current === 'connected';
}
function startLive() {
  stopLive();
  const echo = myId.value ? getEcho() : null;
  if (!echo) return;
  // Kanala abone ol; olay bağlantı düzeyinde ve yalnızca bu dinleyici için bağlanır
  // (stopListening ile diğer bileşenlerin dinleyicileri silinmesin)
  echo.private(`user.${myId.value}`);
  pusher = echo.connector?.pusher ?? null;
  pusher?.bind('message.sent', onMessageSent);
  pusher?.connection?.bind('state_change', onConnState);
  liveConnected.value = pusher?.connection?.state === 'connected';
}
function stopLive() {
  pusher?.unbind('message.sent', onMessageSent);
  pusher?.connection?.unbind('state_change', onConnState);
  pusher = null;
  liveConnected.value = false;
}

function onKeydown(e) {
  if (e.key === 'Escape' && props.open) close();
}

watch(
  () => [props.open, peerId.value, props.shipmentId],
  ([open]) => {
    if (open) {
      messages.value = [];
      loadError.value = '';
      draft.value = '';
      startLive();
      void load();
      window.addEventListener('keydown', onKeydown);
      nextTick(() => inputEl.value?.focus());
    } else {
      stopLive();
      window.removeEventListener('keydown', onKeydown);
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  stopLive();
  window.removeEventListener('keydown', onKeydown);
});
</script>

<style scoped>
.chat-fade-enter-active,
.chat-fade-leave-active {
  transition: opacity 0.2s ease;
}
.chat-fade-enter-from,
.chat-fade-leave-to {
  opacity: 0;
}
.chat-slide-enter-active,
.chat-slide-leave-active {
  transition: transform 0.25s ease;
}
.chat-slide-enter-from,
.chat-slide-leave-to {
  transform: translateX(100%);
}
</style>
