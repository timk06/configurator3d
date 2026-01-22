import { ref } from 'vue';

const isReorderMode = ref(false);
const lastOrderId = ref(null);

export function useOrderReorder() {
  function setReorder(orderId = null) {
    isReorderMode.value = true;
    lastOrderId.value = orderId;
  }

  function clearReorder() {
    isReorderMode.value = false;
    lastOrderId.value = null;
  }

  return {
    isReorderMode,
    lastOrderId,
    setReorder,
    clearReorder
  };
}
