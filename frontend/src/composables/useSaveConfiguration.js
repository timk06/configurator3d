// composables/useSaveConfiguration.js
import { ref } from 'vue';
import { configurationApi } from '@/lib/api';
import { useAuth } from './useAuth';
import { useConfiguration } from './useConfiguration';
import { useModel } from './useModel';

export function useSaveConfiguration() {
  const isSaving = ref(false);
  const saveError = ref(null);
  const lastSavedId = ref(null);

  const { user } = useAuth();
  const { getCurrentConfiguration, loadConfiguration, pricing } = useConfiguration();
  const { layers } = useModel();

  async function saveConfiguration(presetName = 'Mein Design', status = 'draft') {
    // VALIDIERUNG: currentCustomer aus localStorage holen
    let currentCustomer = null;
    try {
      const stored = localStorage.getItem('customer');
      if (stored) {
        currentCustomer = JSON.parse(stored);
      }
    } catch (err) {
    }

    if (!currentCustomer) {
      throw new Error('Bitte melden Sie sich zuerst an');
    }

    // VALIDIERUNG 2: Kunde hat gültige ID?
    if (!currentCustomer.id || isNaN(currentCustomer.id)) {
      throw new Error('Ihre Sitzung ist ungültig. Bitte melden Sie sich neu an.');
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
        customer_id: currentCustomer.id,
        preset_name: presetName,
        
        // Verfügbare Optionen
        model_id: config.modelId,
        size_id: config.sizeId,
        quantity: config.quantity,
        material_id: config.materialId,
        finish_id: config.finishId,
        base_id: config.baseId,
        packaging_id: config.packagingId,
        shipping_id: config.shippingId,
        
        // Standard-Werte für nicht konfigurierbare Felder
        print_quality_id: config.printQualityId || 'standard',
        infill_density_id: config.infillDensityId || 'standard',
        support_removal_id: config.supportRemovalId || 'standard',
        color_palette_id: config.colorPaletteId || 'default',
        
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
      
      return result;
    } catch (err) {
      saveError.value = err.message;
      
      if (err.message.includes('foreign key') || err.message.includes('customer_id')) {
        throw new Error('Ihre Sitzung ist abgelaufen. Bitte melden Sie sich neu an.');
      }
      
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

      if (!preset) {
        throw new Error('Preset ist leer oder undefined');
      }

      // 1. Modell-Lade-Signal zurücksetzen (wichtig!)
      const { resetModelLoaded } = useModel();
      resetModelLoaded();

      // 2. Konfiguration laden (triggert Modell-Wechsel)
      loadConfiguration({
        modelId: preset.model_id,
        sizeId: preset.size_id,
        quantity: preset.quantity,
        materialId: preset.material_id,
        finishId: preset.finish_id,
        baseId: preset.base_id,
        packagingId: preset.packaging_id,
        shippingId: preset.shipping_id,
        personalization: preset.personalization,
      });

      // 3. Warte bis Modell geladen ist (maximal 5 Sekunden)
      let waited = 0;
      const maxWait = 5000;
      const checkInterval = 100;
      
      while (!layers.value || layers.value.length === 0) {
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        waited += checkInterval;
        if (waited > maxWait) {
          break;
        }
      }


      // 4. Farben anwenden
      let layerColors = preset.layer_colors;
      if (typeof layerColors === 'string') {
        try {
          layerColors = JSON.parse(layerColors);
        } catch {
          layerColors = null;
        }
      }
      let normalized = [];
      if (Array.isArray(layerColors)) {
        normalized = layerColors;
      } else if (layerColors && typeof layerColors === 'object') {
        normalized = Object.entries(layerColors).map(([name, color]) => ({
          name,
          color: typeof color === 'string' ? color : color?.color || color?.hex || '#FFFFFF'
        }));
      }
      if (normalized.length > 0) {
        normalized.forEach(savedLayer => {
          const layer = layers.value.find(l => l.name === savedLayer.name);
          if (layer?.meshRef?.material?.color) {
            layer.meshRef.material.color.setStyle(savedLayer.color);
          }
        });
      }

      return preset;

    } catch (err) {
      saveError.value = err.message;
      throw err;
    } finally {
      isSaving.value = false;
    }
  }

  async function loadFromSnapshot(snapshot) {
    isSaving.value = true;
    saveError.value = null;

    try {
      if (!snapshot) {
        throw new Error('Snapshot ist leer oder undefined');
      }

      const { resetModelLoaded } = useModel();
      resetModelLoaded();

      loadConfiguration({
        modelId: snapshot.model_id || snapshot.modelId,
        sizeId: snapshot.size_id || snapshot.sizeId,
        quantity: snapshot.quantity,
        materialId: snapshot.material_id || snapshot.materialId,
        finishId: snapshot.finish_id || snapshot.finishId,
        baseId: snapshot.base_id || snapshot.baseId,
        packagingId: snapshot.packaging_id || snapshot.packagingId,
        shippingId: snapshot.shipping_id || snapshot.shippingId,
        personalization: snapshot.personalization,
        baseText: snapshot.base_text || snapshot.baseText || ''
      });

      let waited = 0;
      const maxWait = 5000;
      const checkInterval = 100;

      while (!layers.value || layers.value.length === 0) {
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        waited += checkInterval;
        if (waited > maxWait) {
          break;
        }
      }

      if (snapshot.layer_colors && Array.isArray(snapshot.layer_colors)) {
        snapshot.layer_colors.forEach(savedLayer => {
          const layer = layers.value.find(l => l.name === savedLayer.name);
          if (layer?.meshRef?.material?.color) {
            layer.meshRef.material.color.setStyle(savedLayer.color);
          }
        });
      }

      return snapshot;
    } catch (err) {
      saveError.value = err.message;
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
    loadFromSnapshot,
  };
}
