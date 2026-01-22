// composables/useAuth.js
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'

const user = ref(null)
const session = ref(null)
const isLoading = ref(false)
const error = ref(null)

export function useAuth() {
  const isAuthenticated = computed(() => !!session.value)

  // Session beim Start laden
  async function initAuth() {
    const { data } = await supabase.auth.getSession()
    session.value = data.session
    user.value = data.session?.user ?? null
    // Wenn bereits eine Session besteht, lade Customer und sync Presets
    if (user.value?.email) {
      try {
        await loadAndStoreCustomer(user.value.email)
      } catch (err) {
      }
    }
    
    // Auth State Änderungen beobachten
    supabase.auth.onAuthStateChange((_event, newSession) => {
      session.value = newSession
      user.value = newSession?.user ?? null
    })
  }

// Registrierung
async function signUp(email, password, name) {
  isLoading.value = true
  error.value = null

  try {
    // 1. Supabase Auth User erstellen
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name // Wird in raw_user_meta_data gespeichert
        }
      }
    })

    if (authError) throw authError

    
    // 2. Customer wird AUTOMATISCH durch Trigger erstellt!
    // Warte kurz damit Trigger durchläuft
    await new Promise(resolve => setTimeout(resolve, 500))

    return authData

  } catch (err) {
    error.value = err.message
    throw err
  } finally {
    isLoading.value = false
  }
}

// Login
async function signIn(email, password) {
  isLoading.value = true
  error.value = null

  try {
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (authError) throw authError

    session.value = data.session
    user.value = data.user

    
    // Customer-Daten laden und in LocalStorage speichern
    await loadAndStoreCustomer(user.value.email)
    
    return data

  } catch (err) {
    error.value = err.message
    throw err
  } finally {
    isLoading.value = false
  }
}

// Hilfsfunktion: Customer laden und speichern
async function loadAndStoreCustomer(email) {
  try {
    const { customerApi } = await import('@/lib/api')
    const customer = await customerApi.getByEmail(email)

    if (customer) {
      localStorage.setItem('customer', JSON.stringify(customer))

      // Aktualisiere reactive customer in useCustomer
      try {
        const mod = await import('@/composables/useCustomer')
        const { loadFromStorage } = mod.useCustomer()
        loadFromStorage()
      } catch (err) {
        console.error('Fehler beim Laden des Customers:', err)
      }

      // Lade gespeicherte Designs vom Server
      try {
        const savedMod = await import('@/composables/useSavedDesigns')
        const { loadFromServer } = savedMod.useSavedDesigns()
        await loadFromServer()
      } catch (err) {
        console.error('Fehler beim Laden der Designs:', err)
      }
    }
  } catch (err) {
    console.error('Fehler beim Laden des Customers:', err)
  }
}
  // Logout
  async function signOut() {
    isLoading.value = true
    error.value = null

    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) throw signOutError

      session.value = null
      user.value = null

      // LocalStorage customer clearing
      localStorage.removeItem('customer')

      // Reload page to clear all states
      window.location.reload()

    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // Passwort zurücksetzen
  async function resetPassword(email) {
    isLoading.value = true
    error.value = null

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email)
      if (resetError) throw resetError


    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      isLoading.value = false
    }
  }

return {
  user,
  session,
  isAuthenticated,
  isLoading,
  error,
  initAuth,
  signUp,
  signIn,
  signOut,
  resetPassword
}
}
