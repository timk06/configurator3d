// composables/useCustomer.js
import { ref, computed } from 'vue';

const currentCustomer = ref(null);
const isLoading = ref(false);
const error = ref(null);

export function useCustomer() {
  // Customer aus LocalStorage laden (wird bei Login gesetzt)
  function loadFromStorage() {
    try {
      const stored = localStorage.getItem('customer');
      if (stored) {
        currentCustomer.value = JSON.parse(stored);
        return true;
      }
    } catch (err) {
      console.error('Fehler beim Laden aus LocalStorage:', err);
    }
    return false;
  }

  // Initial laden
  if (!currentCustomer.value) {
    loadFromStorage();
  }

  // isLoggedIn als computed (reactive!)
  const isLoggedIn = computed(() => !!currentCustomer.value);

  function clearCustomer() {
    currentCustomer.value = null;
    localStorage.removeItem('customer');
  }

  return {
    currentCustomer,
    isLoading,
    error,
    isLoggedIn,
    loadFromStorage,
    clearCustomer
  };
}