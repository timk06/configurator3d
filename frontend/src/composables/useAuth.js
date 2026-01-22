// composables/useAuth.js
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import { customerApi } from '@/lib/api'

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
        console.warn('⚠️ Fehler beim initialen Laden des Customers:', err)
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

    console.log('✅ Auth User erstellt:', authData.user.email)
    
    // 2. Customer wird AUTOMATISCH durch Trigger erstellt!
    // Warte kurz damit Trigger durchläuft
    await new Promise(resolve => setTimeout(resolve, 500))

    return authData

  } catch (err) {
    error.value = err.message
    console.error('❌ Registrierungsfehler:', err)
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

    console.log('✅ Angemeldet:', user.value.email)
    
    // Customer-Daten laden und in LocalStorage speichern
    await loadAndStoreCustomer(user.value.email)
    
    return data

  } catch (err) {
    error.value = err.message
    console.error('❌ Login-Fehler:', err)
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
      console.log('✅ Customer geladen:', customer)
      
      // Aktualisiere reactive customer in useCustomer
      try {
        const mod = await import('@/composables/useCustomer')
        const { loadFromStorage } = mod.useCustomer()
        loadFromStorage()
      } catch (err) {
        console.warn('⚠️ Konnte useCustomer nicht aktualisieren:', err)
      }

      // DIREKT nach Login: Merge Server-Presets mit Local und speichere zu localStorage
      console.log('[Login] Starting syncWithServer DOWNLOAD for customer:', customer.id)
      try {
        const savedMod = await import('@/composables/useSavedDesigns')
        const { syncWithServer } = savedMod.useSavedDesigns()
        await syncWithServer(customer.id, 'download')
        console.log('[Login] syncWithServer DOWNLOAD complete')
      } catch (err) {
        console.warn('⚠️ Fehler beim Sync nach Login:', err)
      }
    }
  } catch (err) {
    console.error('⚠️ Fehler beim Laden des Customers:', err)
  }
}
  // Logout
  async function signOut() {
    isLoading.value = true
    error.value = null

    try {
      // VOR dem Abmelden: Synchronisiere alle localStorage-Änderungen zum Server (UPLOAD)
      try {
        if (user.value?.email) {
          const { customerApi } = await import('@/lib/api')
          const customer = await customerApi.getByEmail(user.value.email).catch(() => null)
          
          if (customer?.id) {
            const { useSavedDesigns } = await import('@/composables/useSavedDesigns')
            const { syncWithServer } = useSavedDesigns()
            await syncWithServer(customer.id, 'upload')
          }
        }
      } catch (err) {
        console.warn('⚠️ Konnte Presets vor Logout nicht synchronisieren:', err)
      }

      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) throw signOutError

      session.value = null
      user.value = null
      
      // LocalStorage customer clearing
      localStorage.removeItem('customer')
      
      // Reload page to clear all states
      window.location.reload()

      console.log('✅ Abgemeldet')

    } catch (err) {
      error.value = err.message
      console.error('❌ Logout-Fehler:', err)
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

      console.log('✅ Reset-Email gesendet an:', email)

    } catch (err) {
      error.value = err.message
      console.error('❌ Reset-Fehler:', err)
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