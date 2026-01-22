<script setup>
import { onMounted, ref, watch } from 'vue';
import { configurationApi } from '@/lib/api';
import { useCustomer } from '@/composables/useCustomer';
import { useSaveConfiguration } from '@/composables/useSaveConfiguration';
import { useSavedDesigns } from '@/composables/useSavedDesigns';
import { productConfig } from '@/config/productConfig';
import { Loader2, Trash2, Check, X, FolderOpen } from 'lucide-vue-next';

const { currentCustomer, isLoggedIn } = useCustomer();
const { loadPreset } = useSaveConfiguration();
const { deleteSavedConfig, savedConfigs } = useSavedDesigns();

const savedDesigns = ref([]);
const isLoading = ref(false);
const isOpen = ref(false);
const deleteConfirm = ref(null);
const debugPreset = true;

function makeSignature(item) {
  return `${item.preset_name || item.name || ''}::${item.model_id || item.modelId || ''}::${item.size_id || item.sizeId || ''}::${JSON.stringify(item.layer_colors || item.layerColors || {})}`;
}

function makeKey(item) {
  const id = item?.id ?? item?.ID ?? item?.config_id;
  if (id !== null && id !== undefined) return `id:${id}`;
  return `sig:${makeSignature(item)}`;
}

function toggleGallery() {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    loadAllDesigns();
  }
}

async function loadAllDesigns() {
  isLoading.value = true;
  try {
    const localRaw = JSON.parse(localStorage.getItem('savedConfigs') || '[]');
    const localDesigns = Array.isArray(localRaw) ? localRaw : [];

    if (debugPreset) {
    }

    if (!currentCustomer.value?.id) {
      savedDesigns.value = localDesigns;
      return;
    }

    const designs = await configurationApi.getByCustomer(currentCustomer.value.id);
    const serverDesigns = Array.isArray(designs) ? designs : [];

    const merged = [];
    const seen = new Set();
    for (const item of serverDesigns) {
      const key = makeKey(item);
      if (!seen.has(key)) {
        merged.push(item);
        seen.add(key);
      }
    }
    for (const local of localDesigns) {
      const key = makeKey(local);
      if (!seen.has(key)) {
        merged.push(local);
        seen.add(key);
      }
    }

    savedDesigns.value = merged;
    if (debugPreset) {
    }
  } catch (err) {
  } finally {
    isLoading.value = false;
  }
}

function getPresetName(design) {
  return design.preset_name || design.name || design.presetName || 'Mein Design';
}

function getModelId(design) {
  return design.model_id || design.modelId || design.model || null;
}

function getSizeId(design) {
  return design.size_id || design.sizeId || design.size || null;
}

function getLayerColors(design) {
  let colors = design.layer_colors || design.layerColors || design.layerColors || {};
  if (typeof colors === 'string') {
    try {
      colors = JSON.parse(colors);
    } catch {
      colors = {};
    }
  }
  return colors;
}

function getCreatedAt(design) {
  return design.created_at || design.createdAt || design.date || null;
}

function getStatus(design) {
  return design.status || design.state || 'draft';
}

async function handleLoadDesign(design) {
  try {
    await loadPreset(design.id || design.ID || design.config_id);
    isOpen.value = false;
  } catch (err) {
    alert('Fehler beim Laden des Presets');
  }
}

async function handleDeleteDesign(designId) {
  try {
    await deleteSavedConfig(designId, { forceServer: !!isLoggedIn.value });
    // refresh list
    await loadAllDesigns();
    deleteConfirm.value = null;
  } catch (err) {
    alert('Fehler beim Löschen');
  }
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('de-DE', { 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getColorPreview(design) {
  const colors = design.layer_colors;
  if (Array.isArray(colors)) {
    return colors.slice(0, 4);
  }
  if (colors && typeof colors === 'object') {
    return Object.values(colors).slice(0, 4);
  }
  return [];
}

function getColorCount(design) {
  const colors = design.layer_colors;
  if (Array.isArray(colors)) {
    return colors.length;
  }
  if (colors && typeof colors === 'object') {
    return Object.values(colors).length;
  }
  return 0;
}

function getMaterialName(id) {
  return productConfig.materials.find(m => m.id === id)?.name || id;
}

function getQualityName(id) {
  // printQuality existiert nicht im productConfig, daher Fallback
  return id || 'Standard';
}

function getFinishName(id) {
  return productConfig.finishes.find(f => f.id === id)?.name || id;
}

function getModelIcon(modelId) {
  const icons = {
    footballer: '⚽',
    soldier: '🎖️',
    archer: '🏹',
    ganfaul: '🧙',
    car: '🚗'
  };
  return icons[modelId] || '🎨';
}

function getModelName(modelId) {
  return productConfig.models.find(m => m.id === modelId)?.name || modelId;
}

function getSizeName(sizeId) {
  const sizes = {
    xs: '10cm',
    sm: '15cm',
    md: '20cm',
    lg: '30cm',
    xl: '40cm'
  };
  return sizes[sizeId] || sizeId;
}

onMounted(() => {
  savedDesigns.value = Array.isArray(savedConfigs.value) ? [...savedConfigs.value] : [];
  if (isLoggedIn.value) {
    loadAllDesigns();
  }
});

watch(savedConfigs, (newVal) => {
  const local = Array.isArray(newVal) ? [...newVal] : [];
  if (!currentCustomer.value?.id) {
    savedDesigns.value = local;
    return;
  }
  if (!isOpen.value) {
    return;
  }
  const merged = [];
  const seen = new Set();
  for (const item of savedDesigns.value) {
    const key = makeKey(item);
    if (!seen.has(key)) {
      merged.push(item);
      seen.add(key);
    }
  }
  for (const item of local) {
    const key = makeKey(item);
    if (!seen.has(key)) {
      merged.push(item);
      seen.add(key);
    }
  }
  savedDesigns.value = merged;
}, { deep: true });
</script>

<template>
  <div>
    <!-- Trigger Button -->
    <transition enter-active-class="transition duration-200" enter-from-class="opacity-0 scale-90" 
      enter-to-class="opacity-100 scale-100" leave-active-class="transition duration-200" 
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <button v-if="!isOpen" @click="toggleGallery"
        class="fixed left-6 bottom-6 z-40 bg-blue-600 hover:bg-blue-700 text-white px-6 py-4 rounded-full shadow-2xl hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex items-center gap-3 group">
        <FolderOpen class="w-5 h-5 group-hover:scale-110 transition-transform" />
        <span class="font-medium">Meine Presets</span>
        <span v-if="savedConfigs.length > 0" 
          class="bg-white text-blue-600 text-xs font-bold px-2 py-1 rounded-full">
          {{ savedConfigs.length }}
        </span>
      </button>
    </transition>

    <!-- Overlay -->
    <transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0" 
      enter-to-class="opacity-100" leave-active-class="transition duration-200 ease-in" 
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="isOpen" @click="toggleGallery" class="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"></div>
    </transition>

    <!-- Side Panel -->
    <transition enter-active-class="transition-transform duration-300 cubic-bezier(0.16, 1, 0.3, 1)" 
      enter-from-class="-translate-x-full" enter-to-class="translate-x-0" 
      leave-active-class="transition-transform duration-300 ease-in" 
      leave-from-class="translate-x-0" leave-to-class="-translate-x-full">
      <div v-if="isOpen" class="fixed left-0 top-0 h-screen w-full md:w-[480px] bg-white shadow-2xl z-50 flex flex-col border-r border-gray-200">
        
        <!-- Header -->
        <div class="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <h2 class="text-2xl font-bold text-gray-900">Meine Presets</h2>
            <p class="text-sm text-gray-500">{{ savedDesigns.length }} gespeicherte Konfigurationen</p>
          </div>
          <button @click="toggleGallery" class="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors">
            <X class="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <!-- Loading -->
        <div v-if="isLoading" class="flex-1 flex items-center justify-center">
          <div class="text-center">
            <Loader2 class="w-10 h-10 text-blue-500 animate-spin mx-auto mb-3" />
            <p class="text-sm text-gray-500">Lade Presets...</p>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else-if="savedDesigns.length === 0" class="flex-1 flex items-center justify-center p-6">
          <div class="text-center">
            <FolderOpen class="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 class="text-lg font-bold text-gray-900 mb-2">Noch keine Presets</h3>
            <p class="text-sm text-gray-500">Erstellen Sie Ihre erste Konfiguration<br>und speichern Sie sie als Preset!</p>
          </div>
        </div>

        <!-- Design List -->
        <div v-else class="flex-1 overflow-y-auto p-6 space-y-4">
          <div v-for="design in savedDesigns" :key="design.id"
            class="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-5 border-2 border-gray-200 hover:border-blue-300 hover:shadow-lg transition-all group">
            
            <!-- Header -->
            <div class="flex items-start justify-between mb-4">
              <div class="flex-1">
                <div class="flex items-center gap-2 mb-1">
                  <span class="text-2xl">{{ getModelIcon(getModelId(design)) }}</span>
                  <h3 class="font-bold text-gray-900 text-lg">
                    {{ getPresetName(design) }}
                  </h3>
                </div>
                <p class="text-xs text-gray-500">
                  {{ getModelName(getModelId(design)) }} · {{ getSizeName(getSizeId(design)) }}
                </p>
                <p class="text-xs text-gray-400 mt-1">
                  {{ formatDate(getCreatedAt(design)) }}
                </p>
              </div>
              
              <!-- Status Badge -->
              <span :class="[
                'px-3 py-1 text-xs font-bold rounded-full',
                getStatus(design) === 'ordered' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'
              ]">
                {{ getStatus(design) === 'ordered' ? '✓ Bestellt' : 'Entwurf' }}
              </span>
            </div>

            <!-- Color Preview -->
            <div class="mb-4">
              <p class="text-xs font-semibold text-gray-500 mb-2">Farben:</p>
              <div class="flex gap-2 flex-wrap">
                <div v-for="(layer, idx) in getColorPreview({ layer_colors: getLayerColors(design) })" :key="idx"
                  :style="{ backgroundColor: layer.color || layer[1] || layer.color_hex }"
                  class="w-8 h-8 rounded-lg border-2 border-gray-300 shadow-sm group-hover:scale-110 transition-transform"
                  :title="layer.displayName">
                </div>
                <span v-if="getColorCount({ layer_colors: getLayerColors(design) }) > 4" 
                  class="flex items-center text-xs text-gray-500 px-2">
                  +{{ getColorCount({ layer_colors: getLayerColors(design) }) - 4 }} weitere
                </span>
              </div>
            </div>

            <!-- Technical Details -->
            <div class="bg-white/80 rounded-xl p-3 mb-4 space-y-2 text-xs">
              <div class="flex justify-between">
                <span class="text-gray-600">Material:</span>
                <span class="font-semibold text-gray-900">{{ getMaterialName(design.material_id) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Qualität:</span>
                <span class="font-semibold text-gray-900">{{ getQualityName(design.print_quality_id) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Finish:</span>
                <span class="font-semibold text-gray-900">{{ getFinishName(design.finish_id) }}</span>
              </div>
              <div class="flex justify-between border-t border-gray-200 pt-2 mt-2">
                <span class="text-gray-600">Menge:</span>
                <span class="font-bold text-gray-900">{{ design.quantity }}x</span>
              </div>
            </div>

            <!-- Pricing -->
            <div class="flex items-center justify-between mb-4 bg-blue-50 rounded-lg p-3">
              <span class="text-sm font-semibold text-blue-900">Gesamtpreis:</span>
              <span class="text-xl font-bold text-blue-600">
                {{ typeof design.pricing?.total === 'number' ? design.pricing.total.toFixed(2) + '€' : '—' }}
              </span>
            </div>

            <!-- Actions -->
            <div class="flex gap-2">
              <button @click="handleLoadDesign(design)"
                class="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-3 rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2">
                <FolderOpen class="w-4 h-4" />
                Preset laden
              </button>
              
              <button v-if="deleteConfirm === design.id"
                @click="handleDeleteDesign(design.id)"
                class="px-5 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-bold text-sm transition-all shadow-md">
                <Check class="w-4 h-4" />
              </button>
              <button v-else
                @click="deleteConfirm = design.id"
                class="px-5 bg-gray-200 hover:bg-red-100 text-gray-700 hover:text-red-600 py-3 rounded-xl transition-all">
                <Trash2 class="w-4 h-4" />
              </button>
            </div>

            <!-- Delete Confirm -->
            <transition enter-active-class="transition duration-200" enter-from-class="opacity-0 -translate-y-2">
              <p v-if="deleteConfirm === design.id" class="text-xs text-red-600 mt-2 text-center font-medium">
                ⚠️ Nochmal klicken zum Bestätigen
              </p>
            </transition>
          </div>
        </div>

      </div>
    </transition>
  </div>
</template>

<style scoped>
.overflow-y-auto::-webkit-scrollbar {
  width: 6px;
}
.overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}
.overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: rgba(0,0,0,0.1);
  border-radius: 20px;
}
</style>
