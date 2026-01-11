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

// Druck-Optionen
const selectedPrintQualityId = ref(productConfig.defaults.printQualityId);
const selectedInfillDensityId = ref(productConfig.defaults.infillDensityId);
const selectedSupportRemovalId = ref(productConfig.defaults.supportRemovalId);

// Farb-Palette
const selectedColorPaletteId = ref(productConfig.defaults.colorPaletteId);

// Verpackung & Versand
const selectedPackagingId = ref(productConfig.defaults.packagingId);
const selectedShippingId = ref(productConfig.defaults.shippingId);

// Personalisierung
const personalization = ref([]);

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

  const currentPrintQuality = computed(() =>
    productConfig.printQuality.find(q => q.id === selectedPrintQualityId.value)
  );

  const currentInfillDensity = computed(() =>
    productConfig.infillDensity.find(i => i.id === selectedInfillDensityId.value)
  );

  const currentSupportRemoval = computed(() =>
    productConfig.supportRemoval.find(s => s.id === selectedSupportRemovalId.value)
  );

  const currentColorPalette = computed(() =>
    productConfig.colorPalettes[selectedColorPaletteId.value]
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
    printQualityId: selectedPrintQualityId.value,
    infillDensityId: selectedInfillDensityId.value,
    supportRemovalId: selectedSupportRemovalId.value,
    packagingId: selectedPackagingId.value,
    shippingId: selectedShippingId.value,
    colorPaletteId: selectedColorPaletteId.value,
    quantity: quantity.value,
    personalization: personalization.value,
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
      printQualityId: selectedPrintQualityId.value,
      infillDensityId: selectedInfillDensityId.value,
      supportRemovalId: selectedSupportRemovalId.value,
      colorPaletteId: selectedColorPaletteId.value,
      packagingId: selectedPackagingId.value,
      shippingId: selectedShippingId.value,
      personalization: personalization.value,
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
    selectedPrintQualityId.value = config.printQualityId || productConfig.defaults.printQualityId;
    selectedInfillDensityId.value = config.infillDensityId || productConfig.defaults.infillDensityId;
    selectedSupportRemovalId.value = config.supportRemovalId || productConfig.defaults.supportRemovalId;
    selectedColorPaletteId.value = config.colorPaletteId || productConfig.defaults.colorPaletteId;
    selectedPackagingId.value = config.packagingId || productConfig.defaults.packagingId;
    selectedShippingId.value = config.shippingId || productConfig.defaults.shippingId;
    personalization.value = config.personalization || [];
  }

  return {
    // IDs (reaktiv)
    selectedModelId,
    selectedSizeId,
    quantity,
    selectedMaterialId,
    selectedFinishId,
    selectedBaseId,
    selectedPrintQualityId,
    selectedInfillDensityId,
    selectedSupportRemovalId,
    selectedColorPaletteId,
    selectedPackagingId,
    selectedShippingId,
    personalization,

    // Objekte (computed)
    currentModel,
    currentSize,
    currentMaterial,
    currentFinish,
    currentBase,
    currentPrintQuality,
    currentInfillDensity,
    currentSupportRemoval,
    currentColorPalette,
    currentPackaging,
    currentShipping,

    // Preisberechnung
    pricing,

    // Funktionen
    getCurrentConfiguration,
    loadConfiguration,

    // Config-Zugriff
    availableSizes: productConfig.sizes,
    availableModels: productConfig.models,
    availableMaterials: productConfig.materials,
    availableFinishes: productConfig.finishes,
    availableBases: productConfig.bases,
    availablePrintQualities: productConfig.printQuality,
    availableInfillDensities: productConfig.infillDensity,
    availableSupportRemovals: productConfig.supportRemoval,
    availableColorPalettes: productConfig.colorPalettes,
    availablePackaging: productConfig.packaging,
    availableShipping: productConfig.shipping,
  };
}