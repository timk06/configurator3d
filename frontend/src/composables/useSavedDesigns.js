// composables/useSavedDesigns.js
import { ref } from 'vue';
import { configurationApi } from '@/lib/api';
import { useCustomer } from './useCustomer';
import { useAuthModal } from './useAuthModal';

// Shared state
const savedConfigs = ref([]);
const showSaveModal = ref(false);
const showLoadModal = ref(false);
const saveConfigName = ref('');
const activeConfigId = ref(null);
const activeConfigName = ref('');
const isLoadingConfigs = ref(false);

// Callbacks vom Editor
let onLoadCallback = null;
let getConfigCallback = null;
let getLayerColorsCallback = null;

const { currentCustomer } = useCustomer();
const { openAuthModal } = useAuthModal();

export function useSavedDesigns() {
    // Lade Configs vom Server
    async function loadFromServer() {
        const customerId = currentCustomer.value?.id;
        if (!customerId) {
            savedConfigs.value = [];
            return;
        }

        isLoadingConfigs.value = true;
        try {
            const serverConfigs = await configurationApi.getByCustomer(customerId);
            savedConfigs.value = serverConfigs || [];
        } catch (err) {
            console.error('Fehler beim Laden der Konfigurationen:', err);
            savedConfigs.value = [];
        } finally {
            isLoadingConfigs.value = false;
        }
    }

    function openSaveModal() {
        // Prüfe ob eingeloggt
        if (!currentCustomer.value?.id) {
            openAuthModal();
            return;
        }

        if (activeConfigId.value) {
            const existing = savedConfigs.value.find(c => c.id === activeConfigId.value);
            saveConfigName.value = existing?.preset_name || activeConfigName.value || '';
        } else {
            saveConfigName.value = '';
        }
        showSaveModal.value = true;
    }

    async function saveCurrentConfig(options = {}) {
        const customerId = currentCustomer.value?.id;
        if (!customerId) {
            openAuthModal();
            return;
        }

        const config = getConfigCallback ? getConfigCallback() : {};
        const layerColors = getLayerColorsCallback ? getLayerColorsCallback() : {};

        const forceNew = options.forceNew === true;
        const existingIndex = savedConfigs.value.findIndex(c => c.id === activeConfigId.value);
        const existing = existingIndex >= 0 ? savedConfigs.value[existingIndex] : null;
        const resolvedName = saveConfigName.value.trim() || existing?.preset_name || activeConfigName.value || `Design ${savedConfigs.value.length + 1}`;

        const payload = {
            preset_name: resolvedName,
            model_id: config.modelId || config.model_id,
            size_id: config.sizeId || config.size_id,
            quantity: config.quantity || 1,
            material_id: config.materialId || config.material_id,
            finish_id: config.finishId || config.finish_id,
            base_id: config.baseId || config.base_id,
            packaging_id: config.packagingId || config.packaging_id,
            shipping_id: config.shippingId || config.shipping_id,
            layer_colors: layerColors,
            customer_id: customerId,
            status: 'draft'
        };

        try {
            const shouldCreateNew = forceNew || !activeConfigId.value || !existing;

            if (shouldCreateNew) {
                // Neues Design erstellen
                const created = await configurationApi.save(payload);
                savedConfigs.value.unshift(created);
                activeConfigId.value = created.id;
                activeConfigName.value = created.preset_name;
            } else {
                // Bestehendes Design aktualisieren
                await configurationApi.update(activeConfigId.value, {
                    layer_colors: payload.layer_colors,
                    quantity: payload.quantity,
                    status: payload.status
                });
                // Lokale Liste aktualisieren
                if (existingIndex >= 0) {
                    savedConfigs.value[existingIndex] = {
                        ...existing,
                        preset_name: resolvedName,
                        layer_colors: payload.layer_colors
                    };
                }
            }

            showSaveModal.value = false;
            saveConfigName.value = '';
        } catch (err) {
            console.error('Fehler beim Speichern:', err);
        }
    }

    function loadSavedConfig(config) {
        if (onLoadCallback) {
            onLoadCallback(config);
        }
        activeConfigId.value = config?.id ?? null;
        activeConfigName.value = config?.preset_name || '';
        showLoadModal.value = false;
    }

    async function deleteSavedConfig(configId) {
        const customerId = currentCustomer.value?.id;
        if (!customerId) return;

        try {
            await configurationApi.delete(configId);
            savedConfigs.value = savedConfigs.value.filter(c => c.id !== configId);

            if (activeConfigId.value === configId) {
                activeConfigId.value = null;
                activeConfigName.value = '';
            }
        } catch (err) {
            console.error('Fehler beim Löschen:', err);
        }
    }

    function registerCallbacks(onLoad, getConfig, getLayerColors) {
        onLoadCallback = onLoad;
        getConfigCallback = getConfig;
        getLayerColorsCallback = getLayerColors;
    }

    return {
        savedConfigs,
        showSaveModal,
        showLoadModal,
        saveConfigName,
        activeConfigId,
        activeConfigName,
        isLoadingConfigs,
        openSaveModal,
        saveCurrentConfig,
        loadSavedConfig,
        deleteSavedConfig,
        registerCallbacks,
        loadFromServer
    };
}
