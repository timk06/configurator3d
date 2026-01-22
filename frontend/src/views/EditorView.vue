<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useModel } from '@/composables/useModel';
import { useConfiguration } from '@/composables/useConfiguration';
import { useSavedDesigns } from '@/composables/useSavedDesigns';
import { createSceneManager } from '@/lib/SceneManager';
import { createModelLoader } from '@/lib/ModelLoader';
import { productConfig } from '@/config/productConfig';
import LayerSelector from '@/components/ui/LayerSelector.vue';
import ColorPicker from '@/components/ui/ColorPicker.vue';
import DesignGallery from '@/components/ui/DesignGallery.vue';
import AuthPanel from '@/components/ui/AuthPanel.vue';

import { ChevronDown, Loader2, X, RotateCcw, Save } from 'lucide-vue-next';
const canvasRef = ref(null);
const colorPickerRef = ref(null);
const layerSelectorContainerRef = ref(null);

const isLoading = ref(false);
// Composables
const { setLayers, layers } = useModel();
const {
    selectedModelId,
    selectedSizeId,
    selectedFinishId,
    getCurrentConfiguration,
    loadConfiguration
} = useConfiguration();

const { registerCallbacks, openSaveModal } = useSavedDesigns();

// Managers
const sceneManager = createSceneManager();
const modelLoader = createModelLoader(sceneManager);

// Config
const availableModels = productConfig.models.filter(m => m.available);
const availableSizes = productConfig.sizes;
const availableFinishes = productConfig.finishes;

// State
const selectedLayer = ref(null);

// --- LOGIC (Deine bestehende Logik) ---
function resetSelection() {
    if (selectedLayer.value && selectedLayer.value.meshRef) {
        selectedLayer.value.meshRef.material.emissive.setHex(0x000000);
        selectedLayer.value.meshRef.material.emissiveIntensity = 0;
    }
    selectedLayer.value = null;
}

function highlightArea(layer, action) {
    if (!layer?.meshRef?.material) return;
    if (selectedLayer.value && selectedLayer.value.meshRef.uuid === layer.meshRef.uuid) return;

    if (action === "out") {
        layer.meshRef.material.emissive.setHex(0x000000);
        layer.meshRef.material.emissiveIntensity = 0;
    } else {
        layer.meshRef.material.emissive.setHex(0x3498db);
        layer.meshRef.material.emissiveIntensity = 0.3;
    }
}

function selectLayer(layer) {
    resetSelection();
    selectedLayer.value = layer;
    if (layer?.meshRef?.material) {
        layer.meshRef.material.emissive.setHex(0x3498db);
        layer.meshRef.material.emissiveIntensity = 0.6;
    }
    colorPickerRef.value?.loadLayerColor();
}

function applyColor(hexColor) {
    if (selectedLayer.value?.meshRef?.material) {
        const material = selectedLayer.value.meshRef.material;
        const meshName = selectedLayer.value.name || '';
        const displayName = selectedLayer.value.displayName || '';

        // Für Haare/Wimpern: Textur entfernen, damit die reine Farbe sichtbar wird
        const hairMeshes = ['Hair', 'Haare', 'Eyelashes', 'Wimpern', 'Beard', 'Bart'];
        const isHairMesh = hairMeshes.some(name => meshName.includes(name) || displayName.includes(name));

        if (isHairMesh) {
            material.map = null;
        }

        material.color.setStyle(hexColor);
        material.needsUpdate = true;
        resetSelection();
    }
}

async function resetToDefaults() {
    const defaults = productConfig.defaults;
    loadConfiguration({
        modelId: defaults.modelId,
        sizeId: defaults.sizeId,
        quantity: defaults.quantity,
        materialId: defaults.materialId,
        finishId: defaults.finishId,
        baseId: defaults.baseId,
        packagingId: defaults.packagingId,
        shippingId: defaults.shippingId,
        baseText: ''
    });

    const modelConfig = availableModels.find(m => m.id === defaults.modelId);
    if (modelConfig) {
        await loadModel(modelConfig);
        layers.value.forEach(layer => {
            if (layer?.meshRef?.material?.color) {
                layer.meshRef.material.color.setStyle('#FFFFFF');
            }
        });
    }
    resetSelection();
}

function handleGlobalClick(event) {
    if (!selectedLayer.value) return;

    const clickedElement = event.target;
    if (colorPickerRef.value?.$el.contains(clickedElement)) return;
    if (layerSelectorContainerRef.value?.contains(clickedElement)) return;
    if (sceneManager.getRenderer()?.domElement.contains(clickedElement)) return;

    resetSelection();
}

async function loadModel(modelConfig) {
    // 1. Start Loading
    isLoading.value = true;
    resetSelection();


    const minLoadTime = new Promise(resolve => setTimeout(resolve, 600));

    try {
        // Parallel: Modell laden UND Mindestwartezeit abwarten
        const [extractedLayers] = await Promise.all([
            modelLoader.loadModel(modelConfig),
            minLoadTime
        ]);

        setLayers(extractedLayers);

        const size = availableSizes.find(s => s.id === selectedSizeId.value);
        if (size) modelLoader.applySize(size.scaleFactor);

        // Finish anwenden (mit modelId für intelligente Kategorisierung)
        const finish = availableFinishes.find(f => f.id === selectedFinishId.value);
        if (finish) modelLoader.applyFinish(finish, selectedModelId.value);

        // Hover Check erzwingen (wie besprochen)
        setTimeout(() => {
            sceneManager.triggerHoverCheck();
        }, 50);

    } catch (error) {
        console.error("Fehler beim Laden:", error);
    } finally {
        // 2. Stop Loading (löst die Fade-Out Transition aus)
        isLoading.value = false;
    }
}

// Callback für das Laden einer gespeicherten Konfiguration
function handleLoadConfig(config) {
    loadConfiguration(config);

    // Lade das Modell neu und wende Farben an
    const modelConfig = availableModels.find(m => m.id === config.modelId);
    if (modelConfig) {
        loadModel(modelConfig).then(() => {
            // Wende gespeicherte Farben an
            if (config.layerColors) {
                layers.value.forEach(layer => {
                    const savedColor = config.layerColors[layer.name];
                    if (savedColor && layer.meshRef?.material) {
                        layer.meshRef.material.color.setStyle(savedColor);
                    }
                });
            }
        });
    }
}

// Callback um Layer-Farben zu sammeln
function getLayerColors() {
    const layerColors = {};
    layers.value.forEach(layer => {
        if (layer.meshRef?.material?.color) {
            layerColors[layer.name] = '#' + layer.meshRef.material.color.getHexString();
        }
    });
    return layerColors;
}

watch(selectedModelId, (newId) => {
    const modelConfig = availableModels.find(m => m.id === newId);
    if (modelConfig) loadModel(modelConfig);
});

watch(selectedSizeId, (newSizeId) => {
    const size = availableSizes.find(s => s.id === newSizeId);
    if (size) modelLoader.applySize(size.scaleFactor);
});

watch(selectedFinishId, (newFinishId) => {
    const finish = availableFinishes.find(f => f.id === newFinishId);
    if (finish) modelLoader.applyFinish(finish, selectedModelId.value);
});

onMounted(() => {
    sceneManager.init(canvasRef.value);

    // Registriere Callbacks für Save/Load im Header
    registerCallbacks(handleLoadConfig, getCurrentConfiguration, getLayerColors);

    // Setup Handlers
    sceneManager.setupClickHandler((mesh) => {
        if (!mesh) return; // Leerer Klick handled by globalClick
        const layer = layers.value.find(l => l.meshRef.uuid === mesh.uuid);
        if (layer) selectLayer(layer);
    });

    sceneManager.setupHoverHandler(
        (mesh) => {
            const layer = layers.value.find(l => l.meshRef.uuid === mesh.uuid);
            if (layer) highlightArea(layer, 'in');
        },
        (mesh) => {
            const layer = layers.value.find(l => l.meshRef.uuid === mesh.uuid);
            if (layer) highlightArea(layer, 'out');
        }
    );

    document.addEventListener('click', handleGlobalClick);
    const initialModel = availableModels.find(m => m.id === selectedModelId.value);
    if (initialModel) loadModel(initialModel);
});

onUnmounted(() => {
    sceneManager.dispose();
    document.removeEventListener('click', handleGlobalClick);
});
</script>


<template>
    <div class="relative w-full h-full bg-gradient-to-br from-slate-50 to-slate-200 overflow-hidden antialiased">
            <!-- Auth Panel -->
    <AuthPanel />
         <!-- Design Gallery -->
        <DesignGallery />

        <!-- Editor Toolbar - nur Modell/Größe/Finish -->
        <div class="absolute top-6 left-0 w-full z-30 flex justify-center pointer-events-none">
            <div class="flex gap-4 pointer-events-auto">
                <div class="relative group">
                    <select v-model="selectedModelId"
                        class="appearance-none bg-white/80 backdrop-blur-xl pl-6 pr-12 py-3 rounded-full text-sm font-bold text-slate-700 shadow-sm border border-white/50 cursor-pointer hover:bg-white transition-all focus:ring-2 focus:ring-blue-500/30 outline-none">
                        <option v-for="model in availableModels" :key="model.id" :value="model.id">
                            {{ model.name }}
                        </option>
                    </select>
                    <ChevronDown class="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-blue-500 transition-colors"/>
                </div>

                <div class="relative group">
                    <select v-model="selectedSizeId"
                        class="appearance-none bg-white/80 backdrop-blur-xl pl-6 pr-12 py-3 rounded-full text-sm font-bold text-slate-700 shadow-sm border border-white/50 cursor-pointer hover:bg-white transition-all focus:ring-2 focus:ring-blue-500/30 outline-none">
                        <option v-for="size in availableSizes" :key="size.id" :value="size.id">
                            {{ size.label }} {{ size.popular ? '★' : '' }}
                        </option>
                    </select>
                    <ChevronDown class="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-blue-500 transition-colors"/>
                </div>

                <div class="relative group">
                    <select v-model="selectedFinishId"
                        class="appearance-none bg-white/80 backdrop-blur-xl pl-6 pr-12 py-3 rounded-full text-sm font-bold text-slate-700 shadow-sm border border-white/50 cursor-pointer hover:bg-white transition-all focus:ring-2 focus:ring-blue-500/30 outline-none">
                        <option v-for="finish in availableFinishes" :key="finish.id" :value="finish.id">
                            {{ finish.name }}
                        </option>
                    </select>
                    <ChevronDown class="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-blue-500 transition-colors"/>
                </div>

                <button @click="resetToDefaults"
                    class="flex items-center gap-2 bg-white/80 backdrop-blur-xl px-4 py-3 rounded-full text-sm font-bold text-slate-700 shadow-sm border border-white/50 hover:bg-white transition-all">
                    <RotateCcw class="w-4 h-4" />
                    Reset
                </button>

                <button @click="openSaveModal"
                    class="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-3 rounded-full text-sm font-bold shadow-sm transition-all">
                    <Save class="w-4 h-4" />
                    Speichern
                </button>
            </div>
        </div>

       <div ref="layerSelectorContainerRef" class="absolute left-6 top-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col justify-center">

            <!--
               w-64: Feste Breite von ca. 250px
               max-h-[70vh]: Damit es auf kleinen Screens nicht überläuft
            -->
            <div class="w-64 bg-white/70 backdrop-blur-xl p-3 rounded-2xl shadow-xl border border-white/60 pointer-events-auto max-h-[70vh] flex flex-col">

                <!-- Kleiner Header -->
                <div class="px-2 pb-2 mb-2 border-b border-slate-200/50 flex justify-between items-center">
                    <h3 class="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                        Komponenten
                    </h3>
                    <span class="text-[10px] font-bold text-slate-300 bg-slate-100 px-1.5 py-0.5 rounded text-xs">
                        {{ layers.length }}
                    </span>
                </div>

                <!-- Scrollbare Liste -->
                <div class="overflow-y-auto custom-scrollbar pr-1">
                    <LayerSelector
                        :layers="layers"
                        :selected-layer="selectedLayer"
                        @select-layer="selectLayer"
                        @highlight-layer="highlightArea"
                    />
                </div>
            </div>
        </div>
        <transition
            enter-active-class="transition-all duration-400 cubic-bezier(0.34, 1.56, 0.64, 1)"
            enter-from-class="opacity-0 translate-x-12 scale-95"
            enter-to-class="opacity-100 translate-x-0 scale-100"
            leave-active-class="transition-all duration-300 ease-in"
            leave-from-class="opacity-100 translate-x-0 scale-100"
            leave-to-class="opacity-0 translate-x-12 scale-95"
        >
            <div v-if="selectedLayer" class="absolute right-6 top-1/2 -translate-y-1/2 z-30 pointer-events-auto">
                <div class="bg-white/80 backdrop-blur-xl p-6 rounded-3xl shadow-2xl border border-white/60 min-w-[300px]">
                    <div class="flex justify-between items-start mb-6 border-b border-slate-200/60 pb-4">
                        <div>
                            <span class="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-1">
                                Bearbeiten
                            </span>
                            <h2 class="text-xl font-bold text-slate-800 leading-none">
                                {{ selectedLayer.displayName }}
                            </h2>
                        </div>
                        <button @click="resetSelection" class="p-1.5 rounded-full hover:bg-slate-200/50 text-slate-400 hover:text-red-500 transition-colors">
                            <X class="w-5 h-5" />
                        </button>
                    </div>

                    <ColorPicker
                        ref="colorPickerRef"
                        :layer="selectedLayer"
                        @apply-color="applyColor"
                    />
                </div>
            </div>
        </transition>

        <transition
            enter-active-class="transition-opacity duration-300"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-active-class="transition-opacity duration-700 ease-in-out"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
        >
            <div v-if="isLoading" class="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-50/80 backdrop-blur-md">
                <div class="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center gap-4 border border-white/50">
                    <Loader2 class="w-10 h-10 text-blue-500 animate-spin" />
                    <span class="text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">
                        Lade Modell...
                    </span>
                </div>
            </div>
        </transition>

        <div ref="canvasRef" class="w-full h-full cursor-grab active:cursor-grabbing touch-none outline-none"></div>
    </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
    width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 2px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
}

.backdrop-blur-xl, .backdrop-blur-md {
    transform: translateZ(0);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}
</style>
