// composables/useSaveConfiguration.js
import { ref } from 'vue';
import { configurationApi } from '@/lib/api';
import { useCustomer } from './useCustomer';
import { useConfiguration } from './useConfiguration';
import { useModel } from './useModel';

export function useSaveConfiguration() {
  const isSaving = ref(false);
  const saveError = ref(null);
  const lastSavedId = ref(null);

  const { currentCustomer } = useCustomer();
  const { getCurrentConfiguration, loadConfiguration, pricing } = useConfiguration();
  const { layers } = useModel();

  async function saveConfiguration(presetName = 'Mein Design', status = 'draft') {
    if (!currentCustomer.value) {
      throw new Error('Bitte melden Sie sich zuerst an');
    }

    isSaving.value = true;
    saveError.value = null;

    try {
      // Layer-Farben sammeln
      const layerColors = layers.value.map(layer => ({
        name: layer.name,
        displayName: layer.displayName,
        color: layer.meshRef?.material?.color 
          ? '#' + layer.meshRef.material.color.getHexString()
          : '#FFFFFF'
      }));

      // Komplette Konfiguration holen
      const config = getCurrentConfiguration();

      const configData = {
        customer_id: currentCustomer.value.id,
        preset_name: presetName,
        
        // Alle Optionen
        model_id: config.modelId,
        size_id: config.sizeId,
        quantity: config.quantity,
        material_id: config.materialId,
        finish_id: config.finishId,
        base_id: config.baseId,
        print_quality_id: config.printQualityId,
        infill_density_id: config.infillDensityId,
        support_removal_id: config.supportRemovalId,
        color_palette_id: config.colorPaletteId,
        packaging_id: config.packagingId,
        shipping_id: config.shippingId,
        
        // JSON-Daten
        layer_colors: layerColors,
        personalization: config.personalization,
        pricing: {
          basePrice: pricing.value.basePrice,
          additionalCosts: pricing.value.additionalCosts,
          subtotal: pricing.value.subtotal,
          discount: pricing.value.discount,
          shipping: pricing.value.shipping,
          total: pricing.value.total,
        },
        
        status,
      };

      const result = await configurationApi.save(configData);
      lastSavedId.value = result.id;
      
      console.log('✅ Preset gespeichert:', presetName);
      return result;
    } catch (err) {
      saveError.value = err.message;
      console.error('❌ Fehler beim Speichern:', err);
      throw err;
    } finally {
      isSaving.value = false;
    }
  }

  async function loadPreset(presetId) {
    isSaving.value = true;
    saveError.value = null;

    try {
      const preset = await configurationApi.getById(presetId);

      // 1. Konfiguration laden (Modell, Größe, Material, etc.)
      loadConfiguration({
        modelId: preset.model_id,
        sizeId: preset.size_id,
        quantity: preset.quantity,
        materialId: preset.material_id,
        finishId: preset.finish_id,
        baseId: preset.base_id,
        printQualityId: preset.print_quality_id,
        infillDensityId: preset.infill_density_id,
        supportRemovalId: preset.support_removal_id,
        colorPaletteId: preset.color_palette_id,
        packagingId: preset.packaging_id,
        shippingId: preset.shipping_id,
        personalization: preset.personalization,
      });

      // 2. Warte bis Modell geladen ist
      await new Promise(resolve => setTimeout(resolve, 800));

      // 3. Farben anwenden
      if (preset.layer_colors && Array.isArray(preset.layer_colors)) {
        preset.layer_colors.forEach(savedLayer => {
          const layer = layers.value.find(l => l.name === savedLayer.name);
          if (layer?.meshRef?.material?.color) {
            layer.meshRef.material.color.setStyle(savedLayer.color);
          }
        });
      }

      console.log('✅ Preset geladen:', preset.preset_name);
      return preset;

    } catch (err) {
      saveError.value = err.message;
      console.error('❌ Fehler beim Laden:', err);
      throw err;
    } finally {
      isSaving.value = false;
    }
  }

  return {
    isSaving,
    saveError,
    lastSavedId,
    saveConfiguration,
    loadPreset,
  };
}