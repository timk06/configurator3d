// composables/useSavedDesigns.js
import { ref } from 'vue';

// Shared state across components
const savedConfigs = ref(JSON.parse(localStorage.getItem('savedConfigs') || '[]'));
const showSaveModal = ref(false);
const showLoadModal = ref(false);
const saveConfigName = ref('');
const activeConfigId = ref(null);
const activeConfigName = ref('');

// Callback für das Laden (wird von EditorView gesetzt)
let onLoadCallback = null;
let getConfigCallback = null;
let getLayerColorsCallback = null;

export function useSavedDesigns() {
    function openSaveModal() {
        if (activeConfigId.value) {
            const existing = savedConfigs.value.find(c => c.id === activeConfigId.value);
            saveConfigName.value = existing?.name || activeConfigName.value || '';
        } else {
            saveConfigName.value = '';
        }
        showSaveModal.value = true;
    }

    function saveCurrentConfig(options = {}) {
        const forceNew = options.forceNew === true;
        const existingIndex = savedConfigs.value.findIndex(c => c.id === activeConfigId.value);
        const existing = existingIndex >= 0 ? savedConfigs.value[existingIndex] : null;
        const resolvedName = saveConfigName.value.trim() || existing?.name || activeConfigName.value || `Design ${savedConfigs.value.length + 1}`;

        // Hole aktuelle Konfiguration und Layer-Farben
        const config = getConfigCallback ? getConfigCallback() : {};
        const layerColors = getLayerColorsCallback ? getLayerColorsCallback() : {};

        const shouldCreateNew = forceNew || !activeConfigId.value || !existing;
        const dateLabel = new Date().toLocaleDateString('de-DE');

        if (shouldCreateNew) {
            const savedConfig = {
                id: Date.now(),
                name: resolvedName,
                date: dateLabel,
                ...config,
                layerColors
            };

            savedConfigs.value.unshift(savedConfig);
            activeConfigId.value = savedConfig.id;
            activeConfigName.value = savedConfig.name;
        } else {
            const updatedConfig = {
                ...existing,
                name: resolvedName,
                date: dateLabel,
                ...config,
                layerColors
            };
            savedConfigs.value.splice(existingIndex, 1, updatedConfig);
            activeConfigId.value = updatedConfig.id;
            activeConfigName.value = updatedConfig.name;
        }

        localStorage.setItem('savedConfigs', JSON.stringify(savedConfigs.value));
        showSaveModal.value = false;
        saveConfigName.value = '';
    }

    function loadSavedConfig(config) {
        if (onLoadCallback) {
            onLoadCallback(config);
        }
        activeConfigId.value = config?.id ?? null;
        activeConfigName.value = config?.name ?? '';
        showLoadModal.value = false;
    }

    function deleteSavedConfig(configId) {
        savedConfigs.value = savedConfigs.value.filter(c => c.id !== configId);
        if (activeConfigId.value === configId) {
            activeConfigId.value = null;
            activeConfigName.value = '';
        }
        localStorage.setItem('savedConfigs', JSON.stringify(savedConfigs.value));
    }

    // Registriere Callbacks vom Editor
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
        openSaveModal,
        saveCurrentConfig,
        loadSavedConfig,
        deleteSavedConfig,
        registerCallbacks
    };
}
