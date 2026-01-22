<script setup>
import { Box, Save, X, User, LogOut, ShoppingBag, Loader2 } from 'lucide-vue-next';
import { useSavedDesigns } from '@/composables/useSavedDesigns';
import { useAuth } from '@/composables/useAuth';
import { useCustomer } from '@/composables/useCustomer';
import { useSaveConfiguration } from '@/composables/useSaveConfiguration';
import { useOrderReorder } from '@/composables/useOrderReorder';
import { useAuthModal } from '@/composables/useAuthModal';
import { orderApi } from '@/lib/api';
import { reactive, toRefs, onMounted } from 'vue';

const {
    showSaveModal,
    saveConfigName,
    activeConfigId,
    activeConfigName,
    openSaveModal,
    saveCurrentConfig
} = useSavedDesigns();

const { user, signIn, signUp, signOut, initAuth } = useAuth();
const { currentCustomer, loadFromStorage } = useCustomer();
const { loadFromSnapshot } = useSaveConfiguration();
const { setReorder } = useOrderReorder();
const { isAuthModalOpen, closeAuthModal } = useAuthModal();

const state = reactive({
  loginForm: { name: '', email: '' },
  loginError: '',
  loginLoading: false,
  logoutLoading: false,
  showOrdersModal: false,
  orders: [],
  ordersLoading: false,
  ordersError: ''
});
const {
  loginForm,
  loginError,
  loginLoading,
  logoutLoading,
  showOrdersModal,
  orders,
  ordersLoading,
  ordersError
} = toRefs(state);

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

onMounted(() => {
  initAuth();
});

async function handleLogin() {
  loginError.value = '';

  if (!isValidEmail(loginForm.value.email)) {
    loginError.value = 'Bitte eine gueltige E-Mail angeben';
    return;
  }

  if (!loginForm.value.email || !loginForm.value.name) {
    loginError.value = 'Bitte Name und E-Mail angeben';
    return;
  }

  loginLoading.value = true;
  try {
    try {
      await signIn(loginForm.value.email, 'quicklogin123');
    } catch {
      await signUp(loginForm.value.email, 'quicklogin123', loginForm.value.name);
      await signIn(loginForm.value.email, 'quicklogin123');
    }

    closeAuthModal();
    loginForm.value = { name: '', email: '' };
    // Customer in composable neu laden
    try {
      await loadFromStorage();
    } catch (err) {
      console.warn('Konnte Customer nicht neu laden:', err);
    }
  } catch (err) {
    console.error('Login Error:', err);
    loginError.value = 'Fehler beim Anmelden: ' + err.message;
  } finally {
    loginLoading.value = false;
  }
}

async function handleLogout() {
  logoutLoading.value = true;
  try {
    await signOut();
  } finally {
    logoutLoading.value = false;
  }
}
function formatOrderDate(value) {
  try {
    return new Date(value).toLocaleDateString('de-DE');
  } catch {
    return value || '';
  }
}

function formatMoney(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0.00€';
  return `${num.toFixed(2)}€`;
}

function getOrderSummary(order) {
  const item = order?.items?.[0];
  let snapshot = item?.configuration_snapshot || item?.configurationSnapshot;
  if (typeof snapshot === 'string') {
    try {
      snapshot = JSON.parse(snapshot);
    } catch {
      snapshot = null;
    }
  }

  const modelId = snapshot?.model_id || snapshot?.modelId || '';
  const sizeId = snapshot?.size_id || snapshot?.sizeId || '';
  const qty = item?.quantity || snapshot?.quantity || 1;
  const label = [modelId, sizeId].filter(Boolean).join(' · ');

  return { qty, label };
}

async function openOrders() {
  showOrdersModal.value = true;
  await loadOrders();
}

async function loadOrders() {
  ordersLoading.value = true;
  ordersError.value = '';
  try {
    const customerId = currentCustomer.value?.id;
    if (!customerId) {
      throw new Error('Customer nicht gefunden.');
    }
    const data = await orderApi.getByCustomer(customerId);
    orders.value = Array.isArray(data) ? data : [];
  } catch (err) {
    ordersError.value = err.message || 'Fehler beim Laden der Bestellungen.';
  } finally {
    ordersLoading.value = false;
  }
}

async function handleOrderSelect(order) {
  try {
    console.log(order)
    const item = order?.items?.[0];
  
    let snapshot = item.configuration_snapshot;
    if (typeof snapshot === 'string') {
      snapshot = JSON.parse(snapshot);
    }
    if (!snapshot) {
      throw new Error('Snapshot fehlt.');
    }
    console.log(snapshot)
    await loadFromSnapshot(snapshot);
    setReorder(order?.id || null);
    showOrdersModal.value = false;
  } catch (err) {
    console.error('Fehler beim Laden der Bestellung:', err);
    alert('Fehler beim Laden der Bestellung: ' + err.message);
  }
}

</script>

<template>
  <header class="glass-panel z-30 px-6 py-4 flex items-center justify-between sticky top-0">

    <div class="flex items-center gap-4">
      <div class="bg-primary/10 p-2 rounded-lg text-primary">
        <Box class="w-6 h-6" />
      </div>
      <h1 class="text-xl font-bold tracking-tight text-text-main">
        3D Studio <span class="text-text-muted font-normal">Konfigurator</span>
      </h1>
    </div>

    <!-- Aktionen + Auth -->
    <div class="flex items-center gap-3">
      <!-- Meine Bestellungen - nur wenn eingeloggt -->
      <button v-if="user" @click="openOrders"
          class="flex items-center gap-2 bg-white/80 backdrop-blur-xl hover:bg-white text-slate-700 px-4 py-2.5 rounded-full text-sm font-bold shadow-sm border border-slate-200/50 transition-all"
          type="button">
          <ShoppingBag class="w-4 h-4" />
          <span class="hidden sm:inline">Meine Bestellungen</span>
      </button>

      <!-- Auth Button -->
      <div class="border-l border-slate-200/50 pl-3 ml-1">
        <button v-if="!user" @click="isAuthModalOpen = true"
            class="flex items-center gap-3 bg-white/80 backdrop-blur-xl hover:bg-white pl-5 pr-3 py-2.5 rounded-full shadow-sm border border-slate-200/50 transition-all group">
            <span class="font-semibold text-sm text-slate-700">Anmelden / Registrieren</span>
            <div class="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform">
              <User class="w-4 h-4 text-white" />
            </div>
        </button>
        <div v-else class="flex items-center gap-2 bg-white/80 backdrop-blur-xl px-3 py-2.5 rounded-full text-sm font-bold shadow-sm border border-slate-200/50">
          <Loader2 v-if="logoutLoading" class="w-4 h-4 text-blue-600 animate-spin" />
          <User v-else class="w-4 h-4 text-blue-600" />
          <span class="text-slate-700">{{ logoutLoading ? 'Abmelden...' : (currentCustomer?.name || user?.email) }}</span>
          <button @click="handleLogout" :disabled="logoutLoading" class="p-1 hover:bg-red-100 disabled:opacity-50 rounded-full transition-colors ml-1" title="Abmelden">
            <Loader2 v-if="logoutLoading" class="w-4 h-4 text-red-600 animate-spin" />
            <LogOut v-else class="w-4 h-4 text-red-600" />
          </button>
        </div>
      </div>
    </div>
</header>

  <!-- Speichern Modal -->
  <Teleport to="body">
    <transition
        enter-active-class="transition-all duration-200"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-all duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
    >
        <div v-if="showSaveModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" @click.self="showSaveModal = false">
            <div class="bg-white rounded-2xl shadow-2xl p-8 w-[520px] max-w-[92vw]">
                <div class="space-y-2 mb-6">
                    <h3 class="text-xl font-bold text-slate-800">Design speichern</h3>
                    <p class="text-sm text-slate-500">Geben Sie Ihrem Preset einen Namen.</p>
                </div>
                <p v-if="activeConfigId" class="text-sm text-slate-500 mb-4">
                  Aktuelles Design: {{ activeConfigName || 'Unbenannt' }}
                </p>
                <input
                    v-model="saveConfigName"
                    type="text"
                    placeholder="Name für dein Design..."
                    class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none mb-6"
                    @keyup.enter="saveCurrentConfig"
                />
                <div class="flex flex-wrap gap-3">
                    <button @click="showSaveModal = false" class="flex-1 min-w-[140px] px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-all">
                        Abbrechen
                    </button>
                    <template v-if="activeConfigId">
                      <button @click="saveCurrentConfig" class="flex-1 min-w-[140px] px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-medium transition-all">
                          Ueberschreiben
                      </button>
                      <button @click="saveCurrentConfig({ forceNew: true })" class="flex-1 min-w-[160px] px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium transition-all">
                          Als neu speichern
                      </button>
                    </template>
                    <button v-else @click="saveCurrentConfig" class="flex-1 min-w-[140px] px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-medium transition-all">
                        Speichern
                    </button>
                </div>
            </div>
        </div>
</transition>
  </Teleport>

  <!-- Orders Modal -->
  <Teleport to="body">
    <transition
        enter-active-class="transition-all duration-200"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-all duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
    >
        <div v-if="showOrdersModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" @click.self="showOrdersModal = false">
            <div class="bg-white rounded-2xl shadow-2xl p-6 w-[520px] max-h-[80vh] flex flex-col">
                <div class="flex items-center justify-between mb-4">
                  <h3 class="text-lg font-bold text-slate-800">Meine Bestellungen</h3>
                  <button @click="showOrdersModal = false" class="p-2 hover:bg-gray-100 rounded-full transition-colors">
                    <X class="w-5 h-5" />
                  </button>
                </div>
                <p class="text-slate-600 text-sm mb-4">Waehlen Sie eine Bestellung zum erneuten Laden.</p>

                <div v-if="ordersLoading" class="py-8 text-center text-slate-400">
                    Lade Bestellungen...
                </div>
                <div v-else-if="ordersError" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {{ ordersError }}
                </div>
                <div v-else-if="orders.length === 0" class="py-8 text-center text-slate-400">
                    Keine Bestellungen gefunden.
                </div>
                <div v-else class="flex-1 overflow-y-auto space-y-3 custom-scrollbar">
                    <button v-for="order in orders" :key="order.id"
                        class="w-full text-left p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all"
                        @click="handleOrderSelect(order)">
                        <div class="flex justify-between items-start">
                            <div>
                                <h4 class="font-bold text-slate-800">{{ order.order_number || 'Bestellung' }}</h4>
                                <p class="text-xs text-slate-400 mt-1">{{ formatOrderDate(order.created_at) }}</p>
                                <p class="text-xs text-slate-400 mt-1">
                                  {{ getOrderSummary(order).qty }}x
                                  <span v-if="getOrderSummary(order).label">- {{ getOrderSummary(order).label }}</span>
                                </p>
                            </div>
                            <div class="text-right">
                                <p class="font-bold text-slate-800">{{ formatMoney(order.total_amount) }}</p>
                                <p class="text-xs text-slate-400">{{ order.status || 'pending' }}</p>
                            </div>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    </transition>
  </Teleport>

  <!-- Login Modal -->
  <Teleport to="body">
    <transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0"
      enter-to-class="opacity-100" leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="isAuthModalOpen" class="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div @click.stop class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative">
          <button @click="closeAuthModal" :disabled="loginLoading" class="absolute top-4 right-4 p-2 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-colors">
            <X class="w-5 h-5" />
          </button>

          <h2 class="text-2xl font-bold mb-2 text-slate-800">Anmelden / Registrieren</h2>
          <p class="text-slate-600 text-sm mb-6">Melden Sie sich an, um Designs zu speichern und zu bestellen</p>

          <form @submit.prevent="handleLogin" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-2">Name</label>
              <input
                v-model="loginForm.name"
                type="text"
                placeholder="Ihr Name"
                :disabled="loginLoading"
                class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-2">E-Mail</label>
              <input
                v-model="loginForm.email"
                type="email"
                placeholder="Ihre E-Mail"
                :disabled="loginLoading"
                class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
            </div>

            <div v-if="loginError" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {{ loginError }}
            </div>

            <button
              type="submit"
              :disabled="loginLoading"
              class="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-blue-400 text-white py-3 rounded-lg font-bold transition-colors flex items-center justify-center gap-2"
            >
              <Loader2 v-if="loginLoading" class="w-5 h-5 animate-spin" />
              {{ loginLoading ? 'Wird angemeldet...' : 'Anmelden' }}
            </button>
          </form>

          <p class="text-xs text-center text-slate-500 mt-6">
            Sie werden automatisch registriert, wenn Sie sich zum ersten Mal anmelden.
          </p>
        </div>
      </div>
    </transition>
  </Teleport>
</template>
