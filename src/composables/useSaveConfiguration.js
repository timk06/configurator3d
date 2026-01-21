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
      console.error('Fehler beim Laden aus LocalStorage:', err);
    }

    if (!currentCustomer) {
      throw new Error('Bitte melden Sie sich zuerst an');
    }

    // VALIDIERUNG 2: Kunde hat gültige ID?
    if (!currentCustomer.id || isNaN(currentCustomer.id)) {
      console.error('❌ Ungültige Customer ID:', currentCustomer);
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

      console.log('💾 Speichere mit Customer ID:', configData.customer_id);

      const result = await configurationApi.save(configData);
      lastSavedId.value = result.id;
      
      console.log('✅ Preset gespeichert:', presetName);
      return result;
    } catch (err) {
      saveError.value = err.message;
      console.error('❌ Fehler beim Speichern:', err);
      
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
      console.log(`🔄 Lade Preset ${presetId}...`);
      const preset = await configurationApi.getById(presetId);
      console.log('📦 Preset erhalten:', preset);

      if (!preset) {
        throw new Error('Preset ist leer oder undefined');
      }

      // 1. Modell-Lade-Signal zurücksetzen (wichtig!)
      const { resetModelLoaded } = useModel();
      resetModelLoaded();
      console.log('🔄 Modell-Lade-Signal zurückgesetzt');

      // 2. Konfiguration laden (triggert Modell-Wechsel)
      console.log('🔧 Lade Konfiguration:', {
        modelId: preset.model_id,
        sizeId: preset.size_id,
        quantity: preset.quantity,
      });
      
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
      console.log('⏳ Warte auf Modell-Laden...');
      let waited = 0;
      const maxWait = 5000;
      const checkInterval = 100;
      
      while (!layers.value || layers.value.length === 0) {
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        waited += checkInterval;
        if (waited % 500 === 0) {
          console.log(`  ⏳ Warte noch... (${waited}ms)`);
        }
        if (waited > maxWait) {
          console.warn(`⚠️ Timeout nach ${maxWait}ms beim Warten auf Modell-Laden`);
          break;
        }
      }

      console.log(`✅ Modell geladen! Layers: ${layers.value.length}`);

      // 4. Farben anwenden
      if (preset.layer_colors && Array.isArray(preset.layer_colors)) {
        console.log(`🎨 Wende ${preset.layer_colors.length} Farben an...`);
        preset.layer_colors.forEach(savedLayer => {
          const layer = layers.value.find(l => l.name === savedLayer.name);
          if (layer?.meshRef?.material?.color) {
            console.log(`  🎨 Wende Farbe an: ${savedLayer.name} = ${savedLayer.color}`);
            layer.meshRef.material.color.setStyle(savedLayer.color);
          }
        });
      }

      console.log('✅ Preset erfolgreich geladen:', preset.preset_name);
      return preset;

    } catch (err) {
      saveError.value = err.message;
      console.error('❌ FEHLER beim Laden:', err);
      console.error('Stack:', err.stack);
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