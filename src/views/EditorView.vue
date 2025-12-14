<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useModel } from '@/composables/useModel';
import { useConfiguration } from '@/composables/useConfiguration';
import { createSceneManager } from '@/lib/SceneManager';
import { createModelLoader } from '@/lib/ModelLoader';
import { productConfig } from '@/config/productConfig';
import LayerSelector from '@/components/ui/LayerSelector.vue';
import ColorPicker from '@/components/ui/ColorPicker.vue';
import { ChevronDown } from 'lucide-vue-next'; 

const canvasRef = ref(null);
const colorPickerRef = ref(null);
const layerSelectorContainerRef = ref(null); 

// Composables
const { setLayers, layers } = useModel();
const { selectedModelId, selectedSizeId } = useConfiguration();

// Managers
const sceneManager = createSceneManager();
const modelLoader = createModelLoader(sceneManager);

// Config
const availableModels = productConfig.models;
const availableSizes = productConfig.sizes;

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
        selectedLayer.value.meshRef.material.color.setStyle(hexColor);
        resetSelection();
    }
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
    resetSelection();
    const extractedLayers = await modelLoader.loadModel(modelConfig);
    setLayers(extractedLayers);
    const size = availableSizes.find(s => s.id === selectedSizeId.value);
    if (size) modelLoader.applySize(size.scaleFactor);
}

watch(selectedModelId, (newId) => {
    const modelConfig = availableModels.find(m => m.id === newId);
    if (modelConfig) loadModel(modelConfig);
});

watch(selectedSizeId, (newSizeId) => {
    const size = availableSizes.find(s => s.id === newSizeId);
    if (size) modelLoader.applySize(size.scaleFactor);
});

onMounted(() => {
    sceneManager.init(canvasRef.value);
    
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
    <div class="relative w-full h-full bg-gradient-to-br from-slate-50 to-slate-200">
        
        <!-- 1. Top Controls (Schwebend oben Mitte) -->
        <div class="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex gap-4 pointer-events-auto">
            <!-- Model Select -->
            <div class="relative group">
                <select v-model="selectedModelId" 
                    class="appearance-none glass-panel pl-5 pr-10 py-2.5 rounded-full text-sm font-semibold text-text-main cursor-pointer hover:bg-white transition-all focus:ring-2 focus:ring-primary/50 outline-none">
                    <option v-for="model in availableModels" :key="model.id" :value="model.id">{{ model.name }}</option>
                </select>
                <ChevronDown class="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-primary transition-colors"/>
            </div>

            <!-- Size Select -->
            <div class="relative group">
                <select v-model="selectedSizeId" 
                    class="appearance-none glass-panel pl-5 pr-10 py-2.5 rounded-full text-sm font-semibold text-text-main cursor-pointer hover:bg-white transition-all focus:ring-2 focus:ring-primary/50 outline-none">
                    <option v-for="size in availableSizes" :key="size.id" :value="size.id">
                        {{ size.label }} {{ size.popular ? '★' : '' }}
                    </option>
                </select>
                <ChevronDown class="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-primary transition-colors"/>
            </div>
        </div>

        <!-- 2. Layer Selector (Links Schwebend) -->
        <div ref="layerSelectorContainerRef" class="absolute left-6 top-6 bottom-24 z-30 pointer-events-none flex flex-col justify-center">
            <div class="glass-panel p-4 rounded-2xl pointer-events-auto max-h-full overflow-y-auto min-w-[200px]">
                <h3 class="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-4 px-1">Komponenten</h3>
                <LayerSelector 
                    :layers="layers" 
                    :selected-layer="selectedLayer" 
                    @select-layer="selectLayer"
                    @highlight-layer="highlightArea" 
                />
            </div>
        </div>

        <!-- 3. Color Picker (Rechts Schwebend) -->
        <!-- Positioniert auf Höhe der Mitte, aber lässt Platz unten für den Configurator Button -->
        <transition 
            enter-active-class="transition-all duration-300 cubic-bezier(0.34, 1.56, 0.64, 1)" 
            enter-from-class="opacity-0 translate-x-10 scale-95"
            enter-to-class="opacity-100 translate-x-0 scale-100" 
            leave-active-class="transition-all duration-200 ease-in"
            leave-from-class="opacity-100 translate-x-0 scale-100" 
            leave-to-class="opacity-0 translate-x-10 scale-95"
        >
            <div v-if="selectedLayer" class="absolute right-6 top-1/2 -translate-y-1/2 z-30 pointer-events-auto">
                <div class="glass-panel p-5 rounded-3xl min-w-[280px]">
                    <div class="flex justify-between items-center mb-4 border-b border-black/5 pb-3">
                        <div>
                            <span class="text-[10px] font-bold text-text-muted uppercase tracking-wider block">Bearbeiten</span>
                            <h2 class="text-lg font-bold text-text-main">{{ selectedLayer.displayName }}</h2>
                        </div>
                        <button @click="resetSelection" class="w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 text-text-muted hover:text-red-500 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                    </div>

                    <ColorPicker ref="colorPickerRef" :layer="selectedLayer" @apply-color="applyColor" />
                </div>
            </div>
        </transition>

        <!-- 4. 3D Canvas -->
        <div ref="canvasRef" class="w-full h-full cursor-grab active:cursor-grabbing touch-none"></div>
    </div>
</template>