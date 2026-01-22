// composables/useAuthModal.js
import { ref } from 'vue';

// Globaler State für das Auth-Modal
const isAuthModalOpen = ref(false);

export function useAuthModal() {
    function openAuthModal() {
        isAuthModalOpen.value = true;
    }

    function closeAuthModal() {
        isAuthModalOpen.value = false;
    }

    return {
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal
    };
}
