// composables/useSavedDesigns.js
import { ref } from 'vue';
import { configurationApi } from '@/lib/api';
import { useCustomer } from './useCustomer';

// Shared state across components (mixed local + server)
const _rawLocal = JSON.parse(localStorage.getItem('savedConfigs') || '[]');

// Stabile Signatur-Funktion: Sortiert Keys für konsistente Vergleiche
function stableStringify(obj) {
    if (obj === null || obj === undefined) return '';
    if (typeof obj !== 'object') return String(obj);
    if (Array.isArray(obj)) return JSON.stringify(obj.map(stableStringify));
    const sortedKeys = Object.keys(obj).sort();
    const pairs = sortedKeys.map(k => `"${k}":${stableStringify(obj[k])}`);
    return `{${pairs.join(',')}}`;
}

function makeSignature(item) {
    const name = item.preset_name || item.name || item.presetName || '';
    const model = item.model_id || item.modelId || item.model || '';
    const size = item.size_id || item.sizeId || item.size || '';
    const colors = item.layer_colors || item.layerColors || {};
    return `${name}::${model}::${size}::${stableStringify(colors)}`;
}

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
                const serverConfigs = await configurationApi.getByCustomer(customerId).catch(() => []);
                const serverNorm = (serverConfigs || []).map(normalize);

                // Aktualisiere customer_id für alle lokalen Presets
                const updatedLocal = localAll.map(item => ({
                    ...item,
                    customer_id: customerId
                }));

                // Merge: Server ist authoritative, ergänze mit lokalen Items
                const merged = [...serverNorm];
                const serverSignatures = new Set(serverNorm.map(s => makeSignature(s)));

                // Füge lokale Items hinzu die nicht auf dem Server sind
                for (const local of updatedLocal) {
                    if (!serverSignatures.has(makeSignature(local))) {
                        merged.push(local);
                    }
                }

                const mergedNorm = merged.map(normalize);
                savedConfigs.value = mergedNorm;
                localStorage.setItem('savedConfigs', JSON.stringify(mergedNorm));

            } else if (mode === 'login') {
                // LOGIN: Upload fehlende lokale Presets, danach nur Server anzeigen
                const serverConfigs = await configurationApi.getByCustomer(customerId).catch(() => []);
                const serverNorm = (serverConfigs || []).map(normalize);

                const serverSignatures = new Set(serverNorm.map(s => makeSignature(s)));
                const localToUpload = localAll.filter(local => !serverSignatures.has(makeSignature(local)));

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
                    } catch (err) {
                    }
                }

                // Fresh server load and replace localStorage
                const freshServer = await configurationApi.getByCustomer(customerId).catch(() => []);
                const freshNorm = (freshServer || []).map(normalize);
                savedConfigs.value = freshNorm;
                localStorage.setItem('savedConfigs', JSON.stringify(freshNorm));

            } else if (mode === 'upload') {
                // LOGOUT: Synchronisiere alle Änderungen von localStorage zum Server
                const serverConfigs = await configurationApi.getByCustomer(customerId).catch(() => []);
                const serverNorm = (serverConfigs || []).map(normalize);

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
                    } catch (err) {
                    }
                }

                // Lösche Items die lokal nicht mehr existieren
                for (const server of serverToDelete) {
                    try {
                        await configurationApi.delete(server.id);
                    } catch (err) {
                    }
                }

            }
        } catch (err) {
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

        let target = null;
        if (shouldCreateNew) {
            savedConfigs.value.unshift(newItem);
            activeConfigId.value = newItem.id;
            activeConfigName.value = newItem.preset_name;
            target = newItem;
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
            target = updatedConfig;
        }

        localStorage.setItem('savedConfigs', JSON.stringify(savedConfigs.value));
        showSaveModal.value = false;
        saveConfigName.value = '';

        const customerId = currentCustomer.value?.id;
        if (!customerId || !target) return;

        const payload = {
            preset_name: target.preset_name || 'Mein Design',
            model_id: target.model_id,
            size_id: target.size_id,
            quantity: config.quantity,
            layer_colors: target.layer_colors || {},
            customer_id: customerId,
            status: target.status || 'draft',
            metadata: target.metadata || {}
        };

        try {
            if (!shouldCreateNew && target.metadata?.__synced === true && target.id) {
                await configurationApi.update(target.id, {
                    layer_colors: payload.layer_colors,
                    quantity: payload.quantity,
                    status: payload.status
                });
                target.customer_id = customerId;
            } else {
                const created = await configurationApi.save(payload);
                if (created?.id) {
                    target.id = created.id;
                    target.customer_id = created.customer_id || customerId;
                    target.created_at = created.created_at || target.created_at;
                }
                target.metadata = { ...(target.metadata || {}), __synced: true };
                activeConfigId.value = target.id;
            }
            localStorage.setItem('savedConfigs', JSON.stringify(savedConfigs.value));
        } catch (err) {
        }
    }

    function loadSavedConfig(config) {
        if (onLoadCallback) {
            onLoadCallback(config);
        }
        activeConfigId.value = config?.id ?? null;
        activeConfigName.value = config?.preset_name || config?.name || '';
        showLoadModal.value = false;
    }

    async function deleteSavedConfig(configId, options = {}) {
        const idx = savedConfigs.value.findIndex(c => c.id === configId);
        const cfg = idx >= 0 ? savedConfigs.value[idx] : null;

        const isServerOwned = !!((cfg && (cfg.customer_id || cfg.customerId)) && currentCustomer.value?.id && ((cfg.customer_id && cfg.customer_id === currentCustomer.value.id) || (cfg.customerId && cfg.customerId === currentCustomer.value.id)));
        const forceServer = options?.forceServer === true;


        if (isServerOwned || forceServer) {
            try {
                const result = await configurationApi.delete(configId);
            } catch (err) {
            }
        } else {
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
        } catch (e) {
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
