// composables/useCustomer.js
import { ref } from 'vue';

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

  return {
    currentCustomer,
    isLoading,
    error,
    isLoggedIn: () => !!currentCustomer.value,
    loadFromStorage
  };
}