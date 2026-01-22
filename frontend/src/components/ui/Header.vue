<script setup>
import { Box, Save, FolderOpen, X, User, LogOut } from 'lucide-vue-next';
import { useSavedDesigns } from '@/composables/useSavedDesigns';
import { useAuth } from '@/composables/useAuth';
import { useCustomer } from '@/composables/useCustomer';
import { productConfig } from '@/config/productConfig';
import { ref, onMounted, watch } from 'vue';

const {
    savedConfigs,
    showSaveModal,
    showLoadModal,
    saveConfigName,
    activeConfigId,
    activeConfigName,
    openSaveModal,
    saveCurrentConfig,
    loadSavedConfig,
    deleteSavedConfig
} = useSavedDesigns();

const { user, signIn, signUp, signOut, initAuth } = useAuth();
const { currentCustomer, loadFromStorage } = useCustomer();

const showLoginModal = ref(false);
const loginForm = ref({ name: '', email: '' });
const loginError = ref('');

// Watch savedConfigs to see changes
watch(savedConfigs, (newVal) => {
  console.log('[Header] savedConfigs changed:', newVal.length, 'items');
}, { deep: true });

function handleOpenLoadModal() {
  console.log('[Header] openLoadModal clicked, currentCustomer:', currentCustomer.value, 'savedConfigs:', savedConfigs.value.length, 'items');
  showLoadModal.value = true;
  console.log('[Header] showLoadModal after:', showLoadModal.value);
}

onMounted(() => {
  console.log('[Header] onMounted: currentCustomer=', currentCustomer.value);
  initAuth();
});

async function handleLogin() {
  loginError.value = '';
  
  if (!loginForm.value.email || !loginForm.value.name) {
    loginError.value = 'Bitte Name und E-Mail angeben';
    return;
  }

    try {
      try {
        await signIn(loginForm.value.email, 'quicklogin123');
      } catch {
        await signUp(loginForm.value.email, 'quicklogin123', loginForm.value.name);
        await signIn(loginForm.value.email, 'quicklogin123');
      }
      
      showLoginModal.value = false;
      loginForm.value = { name: '', email: '' };
      // Customer in composable neu laden, damit andere Komponenten reaktiv aktualisiert werden
      try {
        await loadFromStorage();
      } catch (err) {
        console.warn('Konnte Customer nicht neu laden:', err);
      }
  } catch (err) {
    console.error('Login Error:', err);
    loginError.value = 'Fehler beim Anmelden: ' + err.message;
  }
}

async function handleLogout() {
  await signOut();
}

const availableModels = productConfig.models;

</script>

<template>
  <header class="glass-panel z-30 px-6 py-4 flex items-center justify-between sticky top-0">

    <div class="flex items-center gap-2">
      <div class="bg-primary/10 p-2 rounded-lg text-primary">
        <Box class="w-6 h-6" />
      </div>
      <h1 class="text-xl font-bold tracking-tight text-text-main">
        3D Studio <span class="text-text-muted font-normal">Konfigurator</span>
      </h1>
    </div>

    <!-- Speichern/Laden Buttons + Auth -->
    <div class="flex items-center gap-3">
      <!-- DEBUG: Show currentCustomer status -->
      <span class="text-xs text-gray-400">{{ currentCustomer ? '✓ login' : '✗ guest' }}</span>
      
      <button v-if="!currentCustomer?.id" @click="openSaveModal"
          class="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-full text-sm font-bold shadow-sm transition-all">
          <Save class="w-4 h-4" />
          <span class="hidden sm:inline">Speichern</span>
      </button>
      
      <!-- LOAD Button: IMMER sichtbar -->
      <button @click.prevent.stop="handleOpenLoadModal"
          class="flex items-center gap-2 bg-white/80 backdrop-blur-xl hover:bg-white text-slate-700 px-4 py-2.5 rounded-full text-sm font-bold shadow-sm border border-slate-200/50 transition-all"
          type="button">
          <FolderOpen class="w-4 h-4" />
          <span class="hidden sm:inline">Laden</span>
          <span v-if="savedConfigs.length > 0" class="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full ml-1">
            {{ savedConfigs.length }}
          </span>
      </button>

      <!-- Auth Button -->
      <div class="border-l border-slate-200/50 pl-3 ml-1">
        <button v-if="!user" @click="showLoginModal = true"
            class="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-full text-sm font-bold shadow-sm transition-all">
            <User class="w-4 h-4" />
            <span class="hidden sm:inline">Anmelden</span>
        </button>
        <div v-else class="flex items-center gap-2 bg-white/80 backdrop-blur-xl px-4 py-2.5 rounded-full text-sm font-bold shadow-sm border border-slate-200/50">
          <User class="w-4 h-4 text-green-600" />
          <span class="hidden sm:inline">{{ currentCustomer?.name || user.email }}</span>
          <button @click="handleLogout" class="p-1 hover:bg-red-100 rounded-full transition-colors ml-1" title="Abmelden">
            <LogOut class="w-4 h-4 text-red-600" />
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
            <div class="bg-white rounded-2xl shadow-2xl p-6 w-96">
                <h3 class="text-lg font-bold text-slate-800 mb-4">Design speichern</h3>
                <p v-if="activeConfigId" class="text-xs text-slate-400 mb-3">
                  Aktuelles Design: {{ activeConfigName || 'Unbenannt' }}
                </p>
                <input
                    v-model="saveConfigName"
                    type="text"
                    placeholder="Name für dein Design..."
                    class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none mb-4"
                    @keyup.enter="saveCurrentConfig"
                />
                <div class="flex flex-col sm:flex-row gap-2">
                    <button @click="showSaveModal = false" class="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-all">
                        Abbrechen
                    </button>
                    <template v-if="activeConfigId">
                      <button @click="saveCurrentConfig" class="flex-1 px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-medium transition-all">
                          Überschreiben
                      </button>
                      <button @click="saveCurrentConfig({ forceNew: true })" class="flex-1 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium transition-all">
                          Als neu speichern
                      </button>
                    </template>
                    <button v-else @click="saveCurrentConfig" class="flex-1 px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-medium transition-all">
                        Speichern
                    </button>
                </div>
            </div>
        </div>
    </transition>
  </Teleport>

  <!-- Laden Modal -->
  <Teleport to="body">
    <transition
        enter-active-class="transition-all duration-200"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-all duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
    >
        <div v-if="showLoadModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" @click.self="showLoadModal = false">
            <div class="bg-white rounded-2xl shadow-2xl p-6 w-[480px] max-h-[80vh] flex flex-col">
                <h3 class="text-lg font-bold text-slate-800 mb-4">Gespeicherte Designs</h3>

                <div v-if="savedConfigs.length === 0" class="py-8 text-center text-slate-400">
                    Keine gespeicherten Designs vorhanden.
                </div>

                <div v-else class="flex-1 overflow-y-auto space-y-3 custom-scrollbar">
                    <div v-for="config in savedConfigs" :key="config.id"
                        class="p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all cursor-pointer group"
                        @click="loadSavedConfig(config)">
                        <div class="flex justify-between items-start">
                            <div>
                                <h4 class="font-bold text-slate-800">{{ config.preset_name || config.name }}</h4>
                                <p class="text-xs text-slate-400 mt-1">
                                    {{ config.created_at ? new Date(config.created_at).toLocaleDateString('de-DE') : config.date }} · {{ availableModels.find(m => m.id === (config.model_id || config.modelId))?.name || (config.model_id || config.modelId) }}
                                </p>
                            </div>
                            <button @click.stop="deleteSavedConfig(config.id)"
                                class="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all">
                                <X class="w-4 h-4" />
                            </button>
                        </div>
                        <!-- Farb-Preview -->
                        <div v-if="config.layer_colors || config.layerColors" class="flex gap-1 mt-3">
                            <div v-for="(color, name) in Object.entries(config.layer_colors || config.layerColors || {}).slice(0, 6)" :key="name"
                                class="w-5 h-5 rounded-full border border-white shadow-sm"
                                :style="{ backgroundColor: typeof color === 'object' ? (color[1] || color.hex || color.color) : color }"
                                :title="typeof color === 'object' ? color[0] : name">
                            </div>
                            <span v-if="Object.keys(config.layer_colors || config.layerColors || {}).length > 6" class="text-xs text-slate-400 ml-1">
                                +{{ Object.keys(config.layerColors).length - 6 }}
                            </span>
                        </div>
                    </div>
                </div>

                <button @click="showLoadModal = false" class="mt-4 w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-all">
                    Schließen
                </button>
            </div>
        </div>
    </transition>
  </Teleport>

  <!-- Login Modal -->
  <Teleport to="body">
    <transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0" 
      enter-to-class="opacity-100" leave-active-class="transition duration-200 ease-in" 
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="showLoginModal" class="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div @click.stop class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative">
          <button @click="showLoginModal = false" class="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors">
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
                class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-2">E-Mail</label>
              <input 
                v-model="loginForm.email"
                type="email"
                placeholder="Ihre E-Mail"
                class="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              />
            </div>

            <div v-if="loginError" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {{ loginError }}
            </div>

            <button 
              type="submit"
              class="w-full bg-green-500 hover:bg-green-600 text-white py-3 rounded-lg font-bold transition-colors"
            >
              Anmelden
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
