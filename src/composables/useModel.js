import { ref } from "vue";

const layers = ref([]);
const modelLoaded = ref(false);

export function useModel() {
    function setLayers(newLayers) {
        layers.value = newLayers;
        modelLoaded.value = true; // Markiere als geladen
    }

    function resetModelLoaded() {
        modelLoaded.value = false;
    }

    return {
        layers,
        modelLoaded,
        setLayers,
        resetModelLoaded,
    };
}

