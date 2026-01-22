<script setup>
import { ref } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useCustomer } from '@/composables/useCustomer';
import { useAuthModal } from '@/composables/useAuthModal';
import { User, LogOut, Mail, Lock, X } from 'lucide-vue-next';

const { user, signIn, signUp, signOut, isLoading } = useAuth();
const { currentCustomer } = useCustomer();
const { isAuthModalOpen, closeAuthModal } = useAuthModal();

const isSignUp = ref(false);

const form = ref({
  email: '',
  password: '',
  name: ''
});

const errorMsg = ref('');

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function handleSignIn() {
  errorMsg.value = '';

  if (!isValidEmail(form.value.email)) {
    errorMsg.value = 'Bitte eine gueltige E-Mail angeben';
    return;
  }

  try {
    await signIn(form.value.email, form.value.password);
    closeAuthModal();
    form.value = { email: '', password: '', name: '' };

    // Customer Daten neu laden
    const { loadFromStorage } = useCustomer();
    loadFromStorage();

  } catch (err) {
    errorMsg.value = err.message || 'Login fehlgeschlagen. Bitte Zugangsdaten prüfen.';
  }
}   

async function handleSignUp() {
  errorMsg.value = '';

  if (!isValidEmail(form.value.email)) {
    errorMsg.value = 'Bitte eine gueltige E-Mail angeben';
    return;
  }
  
  if (!form.value.name || !form.value.email || !form.value.password) {
    errorMsg.value = 'Bitte alle Felder ausfüllen';
    return;
  }

  if (form.value.password.length < 6) {
    errorMsg.value = 'Passwort muss mindestens 6 Zeichen haben';
    return;
  }

  try {
    // 1. Registrieren
    await signUp(form.value.email, form.value.password, form.value.name);

    // 2. Automatisch anmelden
    await signIn(form.value.email, form.value.password);

    closeAuthModal();
    form.value = { email: '', password: '', name: '' };

  } catch (err) {
    errorMsg.value = err.message || 'Registrierung fehlgeschlagen. Email bereits vergeben?';
  }
}
async function handleLogout() {
  await signOut();
}
</script>

<template>
  <div>
    <!-- Auth Button (rechts oben) -->
    <div class="fixed top-6 right-6 z-50">
      <button v-if="!user" @click="isAuthModalOpen = true"
        class="bg-white/90 backdrop-blur-xl pl-3 pr-5 py-2.5 rounded-full shadow-lg border border-white/50 hover:bg-white hover:shadow-xl transition-all flex items-center gap-3 group">
        <div class="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center group-hover:scale-105 transition-transform">
          <User class="w-4 h-4 text-white" />
        </div>
        <span class="font-semibold text-sm text-slate-700">Anmelden / Registrieren</span>
      </button>

      <div v-else class="bg-white/90 backdrop-blur-xl px-5 py-2.5 rounded-full shadow-lg border border-white/50 flex items-center gap-3">
        <User class="w-4 h-4 text-green-600" />
        <span class="font-medium text-sm">{{ currentCustomer?.name || user.email }}</span>
        <button @click="handleLogout" class="p-1 hover:bg-red-100 rounded-full transition-colors" title="Abmelden">
          <LogOut class="w-4 h-4 text-red-600" />
        </button>
      </div>
    </div>

    <!-- Login/Signup Modal -->
    <transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0"
      enter-to-class="opacity-100" leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="isAuthModalOpen" class="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
        <div @click.stop class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative">

          <button @click="closeAuthModal" class="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X class="w-5 h-5" />
          </button>

          <h2 class="text-2xl font-bold mb-6">{{ isSignUp ? 'Registrieren' : 'Anmelden' }}</h2>

          <div class="space-y-4">
            <div v-if="isSignUp">
              <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input v-model="form.name" type="text" required
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                <Mail class="w-4 h-4 inline mr-1" />
                E-Mail
              </label>
              <input v-model="form.email" type="email" required
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                <Lock class="w-4 h-4 inline mr-1" />
                Passwort
              </label>
              <input v-model="form.password" type="password" required
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              <p v-if="isSignUp" class="text-xs text-gray-500 mt-1">Mindestens 6 Zeichen</p>
            </div>

            <div v-if="errorMsg" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {{ errorMsg }}
            </div>

            <button @click="isSignUp ? handleSignUp() : handleSignIn()" :disabled="isLoading"
              class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50">
              {{ isLoading ? 'Bitte warten...' : isSignUp ? 'Registrieren' : 'Anmelden' }}
            </button>

            <button @click="isSignUp = !isSignUp" class="w-full text-sm text-blue-600 hover:underline">
              {{ isSignUp ? 'Bereits registriert? Jetzt anmelden' : 'Noch kein Konto? Jetzt registrieren' }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>
