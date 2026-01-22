<!-- components/ui/ColorPicker.vue -->
<script setup>
import { ref, watch, nextTick } from 'vue';
import { useColorPicker } from '@/composables/useColorPicker';

const props = defineProps({
    layer: Object
});

const emit = defineEmits(['apply-color']);

const colorSquareRef = ref(null);
const hueSliderRef = ref(null);

const {
    hue,
    saturation,
    value,
    hexColor,
    setFromHex,
    handleColorSquareDrag,
    handleHueDrag
} = useColorPicker();

// Wenn Layer sich ändert, Farbe laden
function loadLayerColor() {
    if (props.layer?.meshRef?.material?.color) {
        const currentHex = '#' + props.layer.meshRef.material.color.getHexString().toUpperCase();
        setFromHex(currentHex);
    }
}

function onColorSquareMouseDown(e) {
    handleColorSquareDrag(e, colorSquareRef.value);
}

function onHueSliderMouseDown(e) {
    handleHueDrag(e, hueSliderRef.value);
}

function applyColor() {
    emit('apply-color', hexColor.value);
}

watch(
    () => props.layer,
    async () => {
        await nextTick();
        loadLayerColor();
    },
    { immediate: true }
);

defineExpose({ loadLayerColor });
</script>

<template>
    <div class="bg-white/95 backdrop-blur-sm rounded-xl shadow-xl p-4 border-2 border-white/50" style="width: 280px;">
        <div class="mb-3">
            <p class="text-sm font-semibold text-text-primary mb-1">Farbe für:</p>
            <p class="text-xs text-text-secondary">{{ layer?.displayName }}</p>
        </div>

        <!-- Color Square (Optimiert) -->
        <!-- Hintergrundfarbe = Hue, darüber Gradienten für Weiß und Schwarz -->
        <div 
            ref="colorSquareRef"
            class="relative w-full h-48 mb-3 rounded-lg overflow-hidden cursor-crosshair border border-border"
            @mousedown="onColorSquareMouseDown"
            :style="{
                backgroundColor: `hsl(${hue}, 100%, 50%)`,
                backgroundImage: `
                    linear-gradient(to top, #000, transparent), 
                    linear-gradient(to right, #fff, transparent)
                `
            }"
        >
            <div 
                class="absolute w-4 h-4 border-2 border-white rounded-full shadow-lg pointer-events-none"
                :style="{ left: `${saturation}%`, top: `${100 - value}%`, transform: 'translate(-50%, -50%)' }"
            />
        </div>

        <!-- Hue Slider -->
        <div class="mb-4">
            <div 
                ref="hueSliderRef"
                class="relative w-full h-3 rounded-full cursor-pointer border border-border"
                @mousedown="onHueSliderMouseDown"
                style="background: linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);"
            >
                <div 
                    class="absolute w-5 h-5 bg-white border-2 border-border rounded-full shadow-lg pointer-events-none"
                    :style="{ left: `${(hue / 360) * 100}%`, top: '50%', transform: 'translate(-50%, -50%)' }"
                />
            </div>
        </div>

        <!-- Hex Input -->
        <div class="mb-3">
            <label class="block text-xs font-medium text-text-secondary mb-1">Hex-Code</label>
            <input
                v-model="hexColor"
                @input="setFromHex(hexColor)"
                type="text"
                class="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm uppercase"
                placeholder="#FFFFFF"
                maxlength="7"
            >
        </div>

        <!-- Preview + Apply -->
        <div class="flex items-center gap-2">
            <div 
                class="w-12 h-12 rounded-lg border-2 border-border shadow-inner"
                :style="{ backgroundColor: hexColor }"
            />
            <button
                @click="applyColor"
                class="flex-1 bg-primary hover:bg-primary-dark text-white font-semibold py-2 rounded-lg transition-colors"
            >
                Farbe anwenden
            </button>
        </div>
    </div>
</template>
