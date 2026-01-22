// composables/useConfiguration.js
import { ref, computed } from "vue";
import { productConfig, calculatePrice } from "@/config/productConfig";

// Modell & Größe
const selectedModelId = ref(productConfig.defaults.modelId);
const selectedSizeId = ref(productConfig.defaults.sizeId);
const quantity = ref(productConfig.defaults.quantity);

// Material & Finish
const selectedMaterialId = ref(productConfig.defaults.materialId);
const selectedFinishId = ref(productConfig.defaults.finishId);

// Sockel
const selectedBaseId = ref(productConfig.defaults.baseId);

// Verpackung & Versand
const selectedPackagingId = ref(productConfig.defaults.packagingId);
const selectedShippingId = ref(productConfig.defaults.shippingId);

// Sockel-Text (für Gravur)
const baseText = ref('');

export function useConfiguration() {
  // Computed: Aktuelle Objekte
  const currentModel = computed(() =>
    productConfig.models.find(m => m.id === selectedModelId.value)
  );

  const currentSize = computed(() =>
    productConfig.sizes.find(s => s.id === selectedSizeId.value)
  );

  const currentMaterial = computed(() =>
    productConfig.materials.find(m => m.id === selectedMaterialId.value)
  );

  const currentFinish = computed(() =>
    productConfig.finishes.find(f => f.id === selectedFinishId.value)
  );

  const currentBase = computed(() =>
    productConfig.bases.find(b => b.id === selectedBaseId.value)
  );

  const currentPackaging = computed(() =>
    productConfig.packaging.find(p => p.id === selectedPackagingId.value)
  );

  const currentShipping = computed(() =>
    productConfig.shipping.find(s => s.id === selectedShippingId.value)
  );

  // Preisberechnung
  const pricing = computed(() => calculatePrice({
    modelId: selectedModelId.value,
    sizeId: selectedSizeId.value,
    materialId: selectedMaterialId.value,
    finishId: selectedFinishId.value,
    baseId: selectedBaseId.value,
    packagingId: selectedPackagingId.value,
    shippingId: selectedShippingId.value,
    quantity: quantity.value,
  }));

  // Funktion: Komplette Konfiguration als Objekt
  function getCurrentConfiguration() {
    return {
      modelId: selectedModelId.value,
      sizeId: selectedSizeId.value,
      quantity: quantity.value,
      materialId: selectedMaterialId.value,
      finishId: selectedFinishId.value,
      baseId: selectedBaseId.value,
      packagingId: selectedPackagingId.value,
      shippingId: selectedShippingId.value,
      baseText: baseText.value,
    };
  }

  // Funktion: Konfiguration laden
  function loadConfiguration(config) {
    selectedModelId.value = config.modelId || productConfig.defaults.modelId;
    selectedSizeId.value = config.sizeId || productConfig.defaults.sizeId;
    quantity.value = config.quantity || 1;
    selectedMaterialId.value = config.materialId || productConfig.defaults.materialId;
    selectedFinishId.value = config.finishId || productConfig.defaults.finishId;
    selectedBaseId.value = config.baseId || productConfig.defaults.baseId;
    selectedPackagingId.value = config.packagingId || productConfig.defaults.packagingId;
    selectedShippingId.value = config.shippingId || productConfig.defaults.shippingId;
    baseText.value = config.baseText || '';
  }

  return {
    // IDs (reaktiv)
    selectedModelId,
    selectedSizeId,
    quantity,
    selectedMaterialId,
    selectedFinishId,
    selectedBaseId,
    selectedPackagingId,
    selectedShippingId,
    baseText,

    // Objekte (computed)
    currentModel,
    currentSize,
    currentMaterial,
    currentFinish,
    currentBase,
    currentPackaging,
    currentShipping,

    // Preisberechnung
    pricing,

    // Funktionen
    getCurrentConfiguration,
    loadConfiguration,

    // Config-Zugriff
    availableSizes: productConfig.sizes,
    availableModels: productConfig.models.filter(m => m.available),
    availableMaterials: productConfig.materials,
    availableFinishes: productConfig.finishes,
    availableBases: productConfig.bases,
    availablePackaging: productConfig.packaging,
    availableShipping: productConfig.shipping,
  };
}
