import { ref, computed } from "vue";
import { productConfig, calculatePrice } from "@/config/productConfig";

const selectedModelId = ref('footballer');
const selectedSizeId = ref("sm");
const quantity = ref(1);

export function useConfiguration() {
    const currentSize = computed(() => 
        productConfig.sizes.find(s => s.id === selectedSizeId.value)
    )
    const currentModel = computed(() => 
        productConfig.models.find(m => m.id === selectedModelId.value)
    )
    
    const pricing = computed(() => calculatePrice({
        modelId: selectedModelId.value,
        sizeId: selectedSizeId.value,
        materialId: productConfig.defaults.materialId,
        finishId: productConfig.defaults.finishId,
        baseId: productConfig.defaults.baseId,
        printQualityId: productConfig.defaults.printQualityId,
        infillDensityId: productConfig.defaults.infillDensityId,
        supportRemovalId: productConfig.defaults.supportRemovalId,
        packagingId: productConfig.defaults.packagingId,
        shippingId: productConfig.defaults.shippingId,
        quantity: quantity.value,
        colorPaletteId: productConfig.defaults.colorPaletteId
    }));
    return {
        selectedModelId,
        selectedSizeId,
        quantity,
        currentSize,
        currentModel,
        
        pricing,
         availableSizes: productConfig.sizes,
        availableModels: productConfig.models

    }
}

