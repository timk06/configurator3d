// composables/useCustomer.js
import { ref } from 'vue';
import { customerApi } from '@/lib/api';

const currentCustomer = ref(null);
const isLoading = ref(false);
const error = ref(null);

export function useCustomer() {
  async function login(email, name, phone = null) {
    isLoading.value = true;
    error.value = null;

    try {
      const customer = await customerApi.getOrCreate(email, name, phone);
      currentCustomer.value = customer;
      
      localStorage.setItem('customer', JSON.stringify(customer));
      
      return customer;
    } catch (err) {
      error.value = err.message;
      console.error('Fehler beim Login:', err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  function logout() {
    currentCustomer.value = null;
    localStorage.removeItem('customer');
  }

  function loadFromStorage() {
    try {
      const stored = localStorage.getItem('customer');
      if (stored) {
        currentCustomer.value = JSON.parse(stored);
        return true;
      }
    } catch (err) {
      console.error('Fehler beim Laden des Kunden:', err);
    }
    return false;
  }

  if (!currentCustomer.value) {
    loadFromStorage();
  }

  return {
    currentCustomer,
    isLoading,
    error,
    login,
    logout,
    loadFromStorage,
    isLoggedIn: () => !!currentCustomer.value,
  };
}