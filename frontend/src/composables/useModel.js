import { ref } from "vue";

const layers = ref([]);

export function useModel() {
    function setLayers(newLayers) {
        layers.value = newLayers;
    }

    return {
        layers,
        setLayers,
    };
}

