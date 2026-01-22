// composables/useSavedDesigns.js
import { reactive, toRefs } from 'vue';
import { configurationApi } from '@/lib/api';
import { useCustomer } from './useCustomer';
import { useAuthModal } from './useAuthModal';

// Shared state
const state = reactive({
    savedConfigs: [],
    showSaveModal: false,
    showLoadModal: false,
    saveConfigName: '',
    activeConfigId: null,
    activeConfigName: '',
    isLoadingConfigs: false
});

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
            state.savedConfigs = [];
            return;
        }

        state.isLoadingConfigs = true;
        try {
            const serverConfigs = await configurationApi.getByCustomer(customerId);
            state.savedConfigs = serverConfigs || [];
        } catch (err) {
            console.error('Fehler beim Laden der Konfigurationen:', err);
            state.savedConfigs = [];
        } finally {
            state.isLoadingConfigs = false;
        }
    }

    function openSaveModal() {
        // Prüfe ob eingeloggt
        if (!currentCustomer.value?.id) {
            openAuthModal();
            return;
        }

        if (state.activeConfigId) {
            const existing = state.savedConfigs.find(c => c.id === state.activeConfigId);
            state.saveConfigName = existing?.preset_name || state.activeConfigName || '';
        } else {
            state.saveConfigName = '';
        }
        state.showSaveModal = true;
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
        const existingIndex = state.savedConfigs.findIndex(c => c.id === state.activeConfigId);
        const existing = existingIndex >= 0 ? state.savedConfigs[existingIndex] : null;
        const resolvedName = state.saveConfigName.trim() || existing?.preset_name || state.activeConfigName || `Design ${state.savedConfigs.length + 1}`;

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
            const shouldCreateNew = forceNew || !state.activeConfigId || !existing;

            if (shouldCreateNew) {
                // Neues Design erstellen
                const created = await configurationApi.save(payload);
                state.savedConfigs.unshift(created);
                state.activeConfigId = created.id;
                state.activeConfigName = created.preset_name;
            } else {
                // Bestehendes Design aktualisieren
                await configurationApi.update(state.activeConfigId, {
                    layer_colors: payload.layer_colors,
                    quantity: payload.quantity,
                    status: payload.status
                });
                // Lokale Liste aktualisieren
                if (existingIndex >= 0) {
                    state.savedConfigs[existingIndex] = {
                        ...existing,
                        preset_name: resolvedName,
                        layer_colors: payload.layer_colors
                    };
                }
            }

            state.showSaveModal = false;
            state.saveConfigName = '';
        } catch (err) {
            console.error('Fehler beim Speichern:', err);
        }
    }

    function loadSavedConfig(config) {
        if (onLoadCallback) {
            onLoadCallback(config);
        }
        state.activeConfigId = config?.id ?? null;
        state.activeConfigName = config?.preset_name || '';
        state.showLoadModal = false;
    }

    async function deleteSavedConfig(configId) {
        const customerId = currentCustomer.value?.id;
        if (!customerId) return;

        try {
            await configurationApi.delete(configId);
            state.savedConfigs = state.savedConfigs.filter(c => c.id !== configId);

            if (state.activeConfigId === configId) {
                state.activeConfigId = null;
                state.activeConfigName = '';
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
        ...toRefs(state),
        openSaveModal,
        saveCurrentConfig,
        loadSavedConfig,
        deleteSavedConfig,
        registerCallbacks,
        loadFromServer
    };
}
