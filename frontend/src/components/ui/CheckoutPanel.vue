<script setup>
import { computed, ref, onMounted } from 'vue';
import { useConfiguration } from '@/composables/useConfiguration';
import { useCustomer } from '@/composables/useCustomer';
import { useSaveConfiguration } from '@/composables/useSaveConfiguration';
import { useAuth } from '@/composables/useAuth';
import { productConfig } from '@/config/productConfig';
import { Settings, X, Minus, Plus, ShoppingBag, Check, Save, User, LogOut } from 'lucide-vue-next';

// Auth
const { signIn, signUp, signOut, user, initAuth } = useAuth();

// Initialisiere Auth beim Mount
onMounted(() => {
  initAuth();
});

// Configuration
const { 
  selectedSizeId,
  selectedBaseId,
  quantity,
  currentModel,
  currentSize,
  currentMaterial,
  currentFinish,
  currentBase,
  currentPackaging,
  currentShipping,
  pricing,
} = useConfiguration();

// Customer & Save
const { currentCustomer, isLoggedIn, loadFromStorage } = useCustomer();
const { saveConfiguration, isSaving } = useSaveConfiguration();

// UI State
const isOpen = ref(false);
const showLoginForm = ref(false);
const showSuccessMessage = ref(false);
const showPresetNameInput = ref(false);
const presetName = ref('');
const loginForm = ref({
  name: '',
  email: '',
});
const loginError = ref('');

// Detaillierte Preisberechnung (aus Dokument 8)
const basePrice = computed(() => currentSize.value?.basePrice || 0);
const materialMultiplier = computed(() => currentMaterial.value?.priceModifier || 1);
const baseWithMaterial = computed(() => basePrice.value * materialMultiplier.value);
const finishPrice = computed(() => currentFinish.value?.price || 0);
const baseAddonPrice = computed(() => currentBase.value?.price || 0);
const packagingPrice = computed(() => currentPackaging.value?.price || 0);
const shippingPrice = computed(() => currentShipping.value?.price || 0);
const perItemPrice = computed(() => (
  baseWithMaterial.value + finishPrice.value + baseAddonPrice.value + packagingPrice.value
));
const discountRate = computed(() => {
  const quantityValue = quantity.value || 1;
  const discount = productConfig.quantityDiscounts
    .filter(d => d.quantity <= quantityValue)
    .sort((a, b) => b.quantity - a.quantity)[0];
  return discount?.discount || 0;
});
const discountAmount = computed(() => perItemPrice.value * discountRate.value);
const subtotal = computed(() => (perItemPrice.value - discountAmount.value) * quantity.value);
const total = computed(() => subtotal.value + shippingPrice.value);

function togglePanel() {
  isOpen.value = !isOpen.value;
  if (!isOpen.value) {
    showLoginForm.value = false;
    showSuccessMessage.value = false;
    showPresetNameInput.value = false;
  }
}

// Login mit Supabase Auth (aus Dokument 7, verbessert)
async function handleLogin() {
  loginError.value = '';
  
  if (!loginForm.value.email || !loginForm.value.name) {
    loginError.value = 'Bitte Name und E-Mail angeben';
    return;
  }

  try {
    // Versuche Login mit temporärem Passwort
    try {
      await signIn(loginForm.value.email, 'quicklogin123');
    } catch {
      // Falls Login fehlschlägt, registriere neuen User
      await signUp(loginForm.value.email, 'quicklogin123', loginForm.value.name);
      await signIn(loginForm.value.email, 'quicklogin123');
    }
    
    showLoginForm.value = false;
    
    // Customer-Daten laden
    await loadFromStorage();
    
  } catch (err) {
    console.error('Login Error:', err);
    loginError.value = 'Fehler beim Anmelden: ' + err.message;
  }
}

async function handleLogout() {
  await signOut();
}

async function handleSaveAndOrder() {
  if (!isLoggedIn.value) {
    showLoginForm.value = true;
    return;
  }

  try {
    const name = presetName.value.trim() || 'Mein Design';
    await saveConfiguration(name, 'ordered');
    showSuccessMessage.value = true;
    presetName.value = '';
    showPresetNameInput.value = false;
    
    setTimeout(() => {
      showSuccessMessage.value = false;
      togglePanel();
    }, 3000);
  } catch (err) {
    console.error('Bestellfehler:', err);
    alert('Fehler beim Speichern: ' + err.message);
  }
}

async function handleSaveDraft() {
  if (!isLoggedIn.value) {
    showLoginForm.value = true;
    return;
  }

  showPresetNameInput.value = true;
}

async function confirmSaveDraft() {
  try {
    const name = presetName.value.trim() || 'Mein Design';
    await saveConfiguration(name, 'draft');
    alert(`✅ Preset "${name}" gespeichert!`);
    presetName.value = '';
    showPresetNameInput.value = false;
  } catch (err) {
    console.error('Speicherfehler:', err);
    alert('Fehler beim Speichern: ' + err.message);
  }
}
</script>

<template>
  <div>
    <!-- Floating Button -->
    <transition enter-active-class="transition duration-200" enter-from-class="opacity-0 scale-90" enter-to-class="opacity-100 scale-100" leave-active-class="transition duration-200" leave-from-class="opacity-100" leave-to-class="opacity-0">
        <button v-if="!isOpen" @click="togglePanel"
          class="fixed right-6 bottom-6 z-40 bg-text-main hover:bg-black text-white px-6 py-4 rounded-full shadow-2xl hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex items-center gap-3 group">
          
          <div class="flex flex-col items-start mr-2">
            <span class="text-[10px] uppercase tracking-wider text-gray-400 font-bold leading-none">Gesamt</span>
            <span class="text-lg font-bold leading-none">{{ total.toFixed(2) }}€</span>
          </div>

          <div class="w-px h-8 bg-white/20"></div>

          <div class="flex items-center gap-2 font-medium">
            Bestellen
            <ShoppingBag class="w-5 h-5 group-hover:scale-110 transition-transform" />
          </div>
        </button>
    </transition>

    <!-- Overlay -->
    <transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0" enter-to-class="opacity-100" leave-active-class="transition duration-200 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0">
        <div v-if="isOpen" @click="togglePanel" class="fixed inset-0 bg-black/20 backdrop-blur-xs z-40"></div>
    </transition>

    <!-- Side Panel -->
    <transition 
      enter-active-class="transition-transform duration-300 cubic-bezier(0.16, 1, 0.3, 1)" 
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0" 
      leave-active-class="transition-transform duration-300 ease-in"
      leave-from-class="translate-x-0" 
      leave-to-class="translate-x-full"
    >
      <div v-if="isOpen" class="fixed right-0 top-0 h-screen w-full md:w-[420px] bg-white shadow-2xl z-50 flex flex-col border-l border-border">
        
        <!-- Header -->
        <div class="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <h2 class="text-2xl font-bold text-text-main">Zusammenfassung</h2>
            <p class="text-sm text-text-muted">Überprüfen Sie Ihre Konfiguration</p>
          </div>
          
          <div class="flex items-center gap-3">
            <!-- Auth Button im Header -->
            <div v-if="!user" class="bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-full transition-colors cursor-pointer border border-blue-200" @click="showLoginForm = true" title="Anmelden">
              <User class="w-5 h-5 text-blue-600" />
            </div>
            <div v-else class="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-full border border-green-200">
              <User class="w-4 h-4 text-green-600" />
              <span class="text-xs font-medium text-green-700">{{ currentCustomer?.name || user.email }}</span>
              <button @click="handleLogout" class="p-1 hover:bg-red-100 rounded-full transition-colors" title="Abmelden">
                <LogOut class="w-4 h-4 text-red-600" />
              </button>
            </div>
            
            <button @click="togglePanel" class="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors text-text-main">
              <X class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- Success Message -->
        <transition enter-active-class="transition duration-300" enter-from-class="opacity-0 -translate-y-4" enter-to-class="opacity-100 translate-y-0">
          <div v-if="showSuccessMessage" class="bg-green-50 border-l-4 border-green-500 p-4 m-6">
            <div class="flex items-center gap-2 text-green-800">
              <Check class="w-5 h-5" />
              <span class="font-bold">Bestellung erfolgreich gespeichert!</span>
            </div>
          </div>
        </transition>

        <!-- Login Hinweis (wenn nicht eingeloggt) -->
        <div v-if="!isLoggedIn" class="p-6 bg-blue-50 border-b border-blue-100">
          <div class="text-center">
            <p class="text-blue-900 font-medium mb-3">
              Bitte melden Sie sich an, um fortzufahren
            </p>
            <button @click="showLoginForm = true" class="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition-colors">
              Jetzt anmelden
            </button>
          </div>
        </div>

        <!-- Customer Info (wenn eingeloggt) -->
        <div v-if="isLoggedIn" class="p-4 bg-green-50 border-b border-green-100">
          <div class="flex items-center gap-2 text-green-800">
            <Check class="w-4 h-4" />
            <span class="text-sm font-medium">Angemeldet als {{ currentCustomer?.name }}</span>
          </div>
        </div>

        <!-- Scroll Content -->
        <div class="flex-1 overflow-y-auto p-6 space-y-8">
          
          <!-- Modell Info -->
          <div class="flex items-start gap-4">
            <div class="w-20 h-20 bg-surface rounded-xl flex items-center justify-center text-text-muted">
                <Settings class="w-8 h-8 opacity-20" />
            </div>
            <div>
                <h3 class="text-lg font-bold text-text-main">{{ currentModel?.name }}</h3>
                <p class="text-sm text-text-muted leading-relaxed mt-1">{{ currentModel?.description }}</p>
            </div>
          </div>

          <div class="h-px bg-gray-100 w-full"></div>

          <!-- Größenwahl -->
          <div>
            <label class="block text-xs font-bold text-text-muted uppercase tracking-wider mb-4">Größe Wählen</label>
            <div class="grid gap-3">
              <div v-for="size in productConfig.sizes" :key="size.id" @click="selectedSizeId = size.id" 
                :class="[
                    'relative p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between group',
                    selectedSizeId === size.id ? 'border-primary bg-primary/5' : 'border-surface hover:border-gray-200 bg-white'
                ]">
                
                <div class="flex items-center gap-3">
                    <div :class="[
                        'w-5 h-5 rounded-full border flex items-center justify-center transition-colors',
                        selectedSizeId === size.id ? 'border-primary bg-primary text-white' : 'border-gray-300'
                    ]">
                        <div v-if="selectedSizeId === size.id" class="w-2 h-2 bg-white rounded-full"></div>
                    </div>
                    <div>
                        <p class="font-bold text-text-main">{{ size.label }}</p>
                        <p class="text-xs text-text-muted">Höhe: {{ size.heightCm }}cm</p>
                    </div>
                </div>
                
                <span class="font-bold text-text-main">{{ size.basePrice.toFixed(2) }}€</span>
              </div>
            </div>
          </div>

          <!-- Sockel-Auswahl -->
          <div>
            <label class="block text-xs font-bold text-text-muted uppercase tracking-wider mb-4">Sockel</label>
            <div class="grid gap-3">
              <div v-for="base in productConfig.bases" :key="base.id" @click="selectedBaseId = base.id"
                :class="[
                    'relative p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between group',
                    selectedBaseId === base.id ? 'border-primary bg-primary/5' : 'border-surface hover:border-gray-200 bg-white'
                ]">
                <div class="flex items-center gap-3">
                    <div :class="[
                        'w-5 h-5 rounded-full border flex items-center justify-center transition-colors',
                        selectedBaseId === base.id ? 'border-primary bg-primary text-white' : 'border-gray-300'
                    ]">
                        <div v-if="selectedBaseId === base.id" class="w-2 h-2 bg-white rounded-full"></div>
                    </div>
                    <div>
                        <p class="font-bold text-text-main">{{ base.name }}</p>
                        <p class="text-xs text-text-muted">{{ base.description }}</p>
                    </div>
                </div>
                <span class="font-bold text-text-main">{{ base.price.toFixed(2) }}€</span>
              </div>
            </div>
          </div>

          <!-- Menge -->
          <div>
            <label class="block text-xs font-bold text-text-muted uppercase tracking-wider mb-4">Menge</label>
            <div class="flex items-center justify-between bg-surface p-2 rounded-xl border border-transparent hover:border-gray-200 transition-colors">
                <button @click="quantity = Math.max(1, quantity - 1)" class="w-10 h-10 flex items-center justify-center bg-white rounded-lg shadow-sm hover:text-primary transition-colors disabled:opacity-50">
                    <Minus class="w-4 h-4" />
                </button>
                <span class="text-lg font-bold tabular-nums">{{ quantity }}</span>
                <button @click="quantity++" class="w-10 h-10 flex items-center justify-center bg-white rounded-lg shadow-sm hover:text-primary transition-colors">
                    <Plus class="w-4 h-4" />
                </button>
            </div>
            
            <transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0 -translate-y-2" enter-to-class="opacity-100 translate-y-0" leave-active-class="transition duration-200" leave-from-class="opacity-100" leave-to-class="opacity-0">
                <div v-if="quantity >= 2" class="mt-3 flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg">
                    <Check class="w-4 h-4" />
                    <span v-if="quantity >= 10">25% Mengenrabatt aktiviert!</span>
                    <span v-else-if="quantity >= 5">20% Mengenrabatt aktiviert!</span>
                    <span v-else-if="quantity >= 3">15% Mengenrabatt aktiviert!</span>
                    <span v-else>10% Mengenrabatt aktiviert!</span>
                </div>
            </transition>
          </div>
        </div>

        <!-- Footer / Preisübersicht -->
        <div class="p-6 bg-surface border-t border-gray-100">
            <div class="space-y-2 mb-6 text-sm">
                <div class="flex justify-between text-text-muted">
                    <span>Basis ({{ currentSize?.label }})</span>
                    <span>{{ baseWithMaterial.toFixed(2) }}€</span>
                </div>
                <div class="flex justify-between text-text-muted">
                    <span>Finish ({{ currentFinish?.name }})</span>
                    <span>{{ finishPrice.toFixed(2) }}€</span>
                </div>
                <div class="flex justify-between text-text-muted">
                    <span>Sockel ({{ currentBase?.name }})</span>
                    <span>{{ baseAddonPrice.toFixed(2) }}€</span>
                </div>
                <div class="flex justify-between text-text-muted">
                    <span>Verpackung</span>
                    <span>{{ packagingPrice.toFixed(2) }}€</span>
                </div>
                <div v-if="discountAmount > 0" class="flex justify-between text-green-600 font-medium">
                    <span>Rabatt ({{ Math.round(discountRate * 100) }}%)</span>
                    <span>-{{ (discountAmount * quantity).toFixed(2) }}€</span>
                </div>
                <div class="flex justify-between text-text-muted">
                    <span>Versand</span>
                    <span>{{ shippingPrice.toFixed(2) }}€</span>
                </div>
                <div class="flex justify-between items-end pt-3 border-t-2 border-gray-300">
                    <span class="font-bold text-text-main text-base">Gesamtsumme</span>
                    <span class="text-2xl font-bold text-primary">{{ total.toFixed(2) }}€</span>
                </div>
            </div>

           <!-- Save Draft Section -->
            <div v-if="isLoggedIn" class="mb-3">
              <transition enter-active-class="transition duration-200" enter-from-class="opacity-0 -translate-y-2">
                <div v-if="showPresetNameInput" class="bg-blue-50 p-3 rounded-xl mb-3">
                  <label class="block text-xs font-bold text-blue-800 mb-2">Preset-Name:</label>
                  <input 
                    v-model="presetName" 
                    type="text" 
                    placeholder="z.B. Roter Fußballer"
                    maxlength="50"
                    class="w-full px-3 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none mb-2"
                  >
                  <div class="flex gap-2">
                    <button @click="confirmSaveDraft" :disabled="isSaving"
                      class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-bold text-sm transition-colors disabled:opacity-50">
                      <Check class="w-4 h-4 inline mr-1" />
                      Speichern
                    </button>
                    <button @click="showPresetNameInput = false"
                      class="px-4 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded-lg transition-colors">
                      Abbrechen
                    </button>
                  </div>
                </div>
              </transition>

              <button v-if="!showPresetNameInput" @click="handleSaveDraft" :disabled="isSaving"
                class="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-bold text-sm shadow hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                  <Save class="w-4 h-4" />
                  Als Preset speichern
              </button>
            </div>

            <!-- Order Button -->
            <button @click="handleSaveAndOrder" :disabled="isSaving || !isLoggedIn"
              class="w-full bg-primary hover:bg-primary-hover text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-400">
                <ShoppingBag class="w-5 h-5" />
                {{ isLoggedIn ? 'Jetzt bestellen' : 'Bitte zuerst anmelden' }}
            </button>
        </div>

      </div>
    </transition>

    <!-- Login Modal -->
    <transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0" 
      enter-to-class="opacity-100" leave-active-class="transition duration-200 ease-in" 
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="showLoginForm" class="fixed inset-0 bg-black/40 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
        <div @click.stop class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative">
          <button @click="showLoginForm = false" class="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X class="w-5 h-5" />
          </button>

          <h2 class="text-2xl font-bold mb-2 text-text-main">Anmelden / Registrieren</h2>
          <p class="text-text-muted text-sm mb-6">Melden Sie sich an, um Designs zu speichern und zu bestellen</p>

          <form @submit.prevent="handleLogin" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-text-main mb-2">Name</label>
              <input 
                v-model="loginForm.name"
                type="text"
                placeholder="Ihr Name"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-text-main mb-2">E-Mail</label>
              <input 
                v-model="loginForm.email"
                type="email"
                placeholder="Ihre E-Mail"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div v-if="loginError" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {{ loginError }}
            </div>

            <button 
              type="submit"
              class="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-lg font-bold transition-colors"
            >
              Anmelden
            </button>
          </form>

          <p class="text-xs text-center text-text-muted mt-6">
            Sie werden automatisch registriert, wenn Sie sich zum ersten Mal anmelden.
          </p>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.overflow-y-auto::-webkit-scrollbar {
  width: 6px;
}
.overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}
.overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: rgba(0,0,0,0.1);
  border-radius: 20px;
}
.overflow-y-auto::-webkit-scrollbar-thumb:hover {
  background-color: rgba(0,0,0,0.2);
}
</style>