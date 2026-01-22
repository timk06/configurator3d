<script setup>
defineProps({
    layers: Array,
    selectedLayer: Object
});

const emit = defineEmits(['select-layer', 'highlight-layer']);


function getLayerColor(layer) {
    // Prüfen, ob Mesh und Material existieren
    if (layer.meshRef?.material?.color) {
        // Three.js Color Objekt zu Hex-String konvertieren (z.B. "ffffff")
        return '#' + layer.meshRef.material.color.getHexString();
    }
    // Fallback Farbe, falls nichts gefunden wird
    return '#e2e8f0'; 
}
</script>

<template>
  <div class="flex flex-col gap-1 w-full">
    
    <div 
      v-for="layer in layers" 
      :key="layer.name"
      @click="$emit('select-layer', layer)"
      @mouseenter="$emit('highlight-layer', layer, 'in')"
      @mouseleave="$emit('highlight-layer', layer, 'out')"
      :class="[
        'group flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all border border-transparent',
        // Active State: Leicht bläulich und mit Border
        selectedLayer?.name === layer.name
          ? 'bg-blue-50/80 border-blue-200 shadow-sm' 
          : 'hover:bg-white/50 hover:border-white/50'
      ]"
    >
      <!-- 1. Farb-Indikator -->
      <div 
        class="w-5 h-5 rounded-full border border-black/10 shadow-sm shrink-0 transition-transform group-hover:scale-110"
        :style="{ backgroundColor: getLayerColor(layer) }"
      ></div>

      <!-- 2. Text -->
      <div class="flex-1 min-w-0">
        <p :class="[
            'text-sm font-medium truncate transition-colors',
            selectedLayer?.name === layer.name ? 'text-blue-600' : 'text-slate-600 group-hover:text-slate-900'
        ]">
          {{ layer.displayName }}
        </p>
      </div>

      <!-- 3. Auswahl-Indikator -->
      <div v-if="selectedLayer?.name === layer.name" class="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></div>

    </div>
  </div>
</template>