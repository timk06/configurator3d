// composables/useSavedDesigns.js
import { ref } from 'vue';
import { configurationApi } from '@/lib/api';
import { useCustomer } from './useCustomer';

// Shared state across components (mixed local + server)
const _rawLocal = JSON.parse(localStorage.getItem('savedConfigs') || '[]');
function normalize(item) {
    if (!item) return null;
    const id = item.id || item.config_id || item.ID || item._id || item.id_str || Date.now();
    const preset_name = item.preset_name || item.name || item.presetName || '';
    const model_id = item.model_id || item.modelId || item.model || null;
    const size_id = item.size_id || item.sizeId || item.size || null;
    const layer_colors = item.layer_colors || item.layerColors || item.layerColors || {};
    const created_at = item.created_at || item.createdAt || item.date || item.created || new Date().toISOString();
    const status = item.status || item.state || 'draft';
    const customer_id = item.customer_id || item.customerId || item.customer || null;
    const metadata = item.metadata || item.meta || {};
    return {
        id,
        preset_name,
        model_id,
        size_id,
        layer_colors,
        created_at,
        status,
        customer_id,
        metadata
    };
}
const savedConfigs = ref((_rawLocal || []).map(normalize));
console.debug('[useSavedDesigns] initial savedConfigs loaded:', savedConfigs.value);
const showSaveModal = ref(false);
const showLoadModal = ref(false);
const saveConfigName = ref('');
const activeConfigId = ref(null);
const activeConfigName = ref('');

// Callback für das Laden (wird von EditorView gesetzt)
let onLoadCallback = null;
let getConfigCallback = null;
let getLayerColorsCallback = null;

const { currentCustomer } = useCustomer();

export function useSavedDesigns() {
    // Synchronisiert zwischen Server und localStorage
    // Mode 'download': Lade Server-Presets → schreibe zu localStorage
    // Mode 'upload': Synchronisiere alle localStorage-Änderungen zum Server (add neue, lösche gelöschte)
    async function syncWithServer(customerId, mode = 'download') {
        if (!customerId) return;

        try {
            const localRaw = JSON.parse(localStorage.getItem('savedConfigs') || '[]');
            const localAll = (localRaw || []).map(normalize);

            if (mode === 'download') {
                // LOGIN: Lade Server-Presets und speichere sie zu localStorage
                console.log('[syncWithServer] DOWNLOAD mode: Lade Server-Presets...');
                const serverConfigs = await configurationApi.getByCustomer(customerId).catch(() => []);
                const serverNorm = (serverConfigs || []).map(normalize);
                
                // Aktualisiere customer_id für alle lokalen Presets
                const updatedLocal = localAll.map(item => ({
                    ...item,
                    customer_id: customerId
                }));

                // Merge: Server ist authoritative, ergänze mit lokalen Items
                const merged = [...serverNorm];
                const serverSignatures = new Set(serverNorm.map(s => 
                    `${s.preset_name}::${s.model_id}::${s.size_id}::${JSON.stringify(s.layer_colors)}`
                ));

                // Füge lokale Items hinzu die nicht auf dem Server sind
                for (const local of updatedLocal) {
                    const localSig = `${local.preset_name}::${local.model_id}::${local.size_id}::${JSON.stringify(local.layer_colors)}`;
                    if (!serverSignatures.has(localSig)) {
                        merged.push(local);
                    }
                }

                const mergedNorm = merged.map(normalize);
                savedConfigs.value = mergedNorm;
                localStorage.setItem('savedConfigs', JSON.stringify(mergedNorm));
                console.log('[syncWithServer] DOWNLOAD complete:', mergedNorm.length, 'items in savedConfigs');

            } else if (mode === 'upload') {
                // LOGOUT: Synchronisiere alle Änderungen von localStorage zum Server
                console.log('[syncWithServer] UPLOAD mode: Synchronisiere Änderungen zum Server...');
                const serverConfigs = await configurationApi.getByCustomer(customerId).catch(() => []);
                const serverNorm = (serverConfigs || []).map(normalize);
                
                // Signature helper
                function makeSignature(item) {
                    return `${item.preset_name}::${item.model_id}::${item.size_id}::${JSON.stringify(item.layer_colors)}`;
                }

                const serverSignatures = new Map();
                serverNorm.forEach(s => {
                    serverSignatures.set(makeSignature(s), s);
                });

                // Finde neue lokale Items (nicht auf Server)
                const localToUpload = localAll.filter(local => {
                    const sig = makeSignature(local);
                    return !serverSignatures.has(sig);
                });

                // Finde gelöschte Items (auf Server aber nicht lokal)
                const localSignatures = new Set(localAll.map(l => makeSignature(l)));
                const serverToDelete = serverNorm.filter(server => {
                    const sig = makeSignature(server);
                    return !localSignatures.has(sig);
                });

                // Upload neue Items
                for (const local of localToUpload) {
                    try {
                        const payload = {
                            preset_name: local.preset_name || 'Mein Design',
                            model_id: local.model_id,
                            size_id: local.size_id,
                            layer_colors: local.layer_colors || {},
                            customer_id: customerId,
                            status: local.status || 'draft',
                            metadata: local.metadata || {}
                        };
                        const created = await configurationApi.save(payload);
                        console.log('[syncWithServer] Uploaded new:', created.id);
                    } catch (err) {
                        console.warn('[syncWithServer] Fehler beim Upload:', err);
                    }
                }

                // Lösche Items die lokal nicht mehr existieren
                for (const server of serverToDelete) {
                    try {
                        await configurationApi.delete(server.id);
                        console.log('[syncWithServer] Deleted from server:', server.id);
                    } catch (err) {
                        console.warn('[syncWithServer] Fehler beim Löschen:', err);
                    }
                }

                console.log('[syncWithServer] UPLOAD complete. Uploaded:', localToUpload.length, 'Deleted:', serverToDelete.length);
            }
        } catch (err) {
            console.error('[syncWithServer] Fehler:', err);
        }
    }
    function openSaveModal() {
        if (activeConfigId.value) {
            const existing = savedConfigs.value.find(c => c.id === activeConfigId.value);
            saveConfigName.value = existing?.preset_name || existing?.name || activeConfigName.value || '';
        } else {
            saveConfigName.value = '';
        }
        showSaveModal.value = true;
    }

    async function saveCurrentConfig(options = {}) {
        // Hole aktuelle Konfiguration und Layer-Farben
        const config = getConfigCallback ? getConfigCallback() : {};
        const layerColors = getLayerColorsCallback ? getLayerColorsCallback() : {};

        const forceNew = options.forceNew === true;
        const existingIndex = savedConfigs.value.findIndex(c => c.id === activeConfigId.value);
        const existing = existingIndex >= 0 ? savedConfigs.value[existingIndex] : null;
        const resolvedName = saveConfigName.value.trim() || existing?.preset_name || activeConfigName.value || `Design ${savedConfigs.value.length + 1}`;

        // IMMER nur zu localStorage speichern (schneller, offline-ready)
        const shouldCreateNew = forceNew || !activeConfigId.value || !existing;
        const newItem = {
            id: Date.now(),
            preset_name: resolvedName,
            model_id: config.model_id || config.modelId || config.model || null,
            size_id: config.size_id || config.sizeId || config.size || null,
            layer_colors: layerColors || {},
            created_at: new Date().toISOString(),
            status: 'draft',
            customer_id: null, // Wird beim Login aktualisiert
            metadata: config.metadata || {}
        };

        if (shouldCreateNew) {
            savedConfigs.value.unshift(newItem);
            activeConfigId.value = newItem.id;
            activeConfigName.value = newItem.preset_name;
        } else {
            const updatedConfig = {
                ...existing,
                preset_name: resolvedName,
                model_id: newItem.model_id,
                size_id: newItem.size_id,
                layer_colors: newItem.layer_colors,
                created_at: newItem.created_at,
                metadata: newItem.metadata
            };
            savedConfigs.value.splice(existingIndex, 1, updatedConfig);
            activeConfigId.value = updatedConfig.id;
            activeConfigName.value = updatedConfig.preset_name;
        }

        localStorage.setItem('savedConfigs', JSON.stringify(savedConfigs.value));
        console.log('[saveCurrentConfig] saved to localStorage. Current items:', savedConfigs.value.length);
        showSaveModal.value = false;
        saveConfigName.value = '';
    }

    function loadSavedConfig(config) {
        if (onLoadCallback) {
            onLoadCallback(config);
        }
        activeConfigId.value = config?.id ?? null;
        activeConfigName.value = config?.preset_name || config?.name || '';
        showLoadModal.value = false;
    }

    async function deleteSavedConfig(configId) {
        const idx = savedConfigs.value.findIndex(c => c.id === configId);
        const cfg = idx >= 0 ? savedConfigs.value[idx] : null;

        console.log('[deleteSavedConfig] deleting config:', configId, 'item:', cfg);
        console.log('[deleteSavedConfig] currentCustomer:', currentCustomer.value);

        // helper to compute signature (same as in syncWithServer)
        function makeSignature(item) {
            const name = item.preset_name || item.name || item.presetName || '';
            const model = item.model_id || item.modelId || item.model || '';
            const size = item.size_id || item.sizeId || item.size || '';
            const colors = item.layer_colors || item.layerColors || {};
            const colorsStr = typeof colors === 'string' ? colors : JSON.stringify(colors);
            return `${name}::${model}::${size}::${colorsStr}`;
        }

        const isServerOwned = !!((cfg && (cfg.customer_id || cfg.customerId)) && currentCustomer.value?.id && ((cfg.customer_id && cfg.customer_id === currentCustomer.value.id) || (cfg.customerId && cfg.customerId === currentCustomer.value.id)));

        console.log('[deleteSavedConfig] isServerOwned:', isServerOwned, 'cfg.customer_id:', cfg?.customer_id, 'cfg.customerId:', cfg?.customerId);

        if (isServerOwned) {
            try {
                console.log('[deleteSavedConfig] calling configurationApi.delete...');
                const result = await configurationApi.delete(configId);
                console.log('[deleteSavedConfig] delete response:', result);
            } catch (err) {
                console.warn('❌ Fehler beim Löschen auf Server:', err);
            }
        } else {
            console.log('[deleteSavedConfig] skipping server delete (not server-owned or not logged in)');
        }

        // Remove from in-memory list
        savedConfigs.value = savedConfigs.value.filter(c => c.id !== configId);
        if (activeConfigId.value === configId) {
            activeConfigId.value = null;
            activeConfigName.value = '';
        }

        // Also ensure localStorage no longer contains the deleted item (by id or by signature)
        try {
            const raw = JSON.parse(localStorage.getItem('savedConfigs') || '[]');
            const sigToRemove = cfg ? makeSignature(cfg) : null;
            const filtered = (raw || []).filter(r => {
                const n = normalize(r);
                if (!n) return true;
                if (n.id === configId) return false;
                if (sigToRemove && makeSignature(n) === sigToRemove) return false;
                return true;
            });
            localStorage.setItem('savedConfigs', JSON.stringify(filtered));
            console.log('[deleteSavedConfig] localStorage updated. remaining items:', filtered.length);
        } catch (e) {
            console.warn('Fehler beim Bereinigen von localStorage nach Löschen:', e);
            localStorage.setItem('savedConfigs', JSON.stringify(savedConfigs.value));
        }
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
        registerCallbacks,
        syncWithServer
    };
}
