<!-- components/ui/LayerSelector.vue -->
<script setup>
defineProps({
    layers: Array,
    selectedLayer: Object
});

const emit = defineEmits(['select-layer', 'highlight-layer']);


</script>

<template>
    <div class="bg-white/90 backdrop-blur-sm rounded-xl shadow-lg p-3 border-2 border-white/50">
        <div 
            v-for="layer in layers" 
            :key="layer.name"
            @click="emit('select-layer', layer)"
            @mouseover="emit('highlight-layer', layer, 'in')"
            @mouseout="emit('highlight-layer', layer, 'out')"
            :class="[
                'px-4 py-3 rounded-lg cursor-pointer transition-all font-medium mb-2 last:mb-0',
                selectedLayer?.name === layer.name
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-white hover:bg-primary/10 text-text-primary'
            ]"
        >
            {{ layer.displayName }}
        </div>
    </div>
</template>