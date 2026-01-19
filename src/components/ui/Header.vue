<script setup>
import { Box, Save, FolderOpen, X } from 'lucide-vue-next';
import { useSavedDesigns } from '@/composables/useSavedDesigns';
import { productConfig } from '@/config/productConfig';

const {
    savedConfigs,
    showSaveModal,
    showLoadModal,
    saveConfigName,
    activeConfigId,
    activeConfigName,
    openSaveModal,
    saveCurrentConfig,
    loadSavedConfig,
    deleteSavedConfig
} = useSavedDesigns();

const availableModels = productConfig.models;
</script>

<template>
  <header class="glass-panel z-40 px-6 py-4 flex items-center justify-between sticky top-0">

    <div class="flex items-center gap-2">
      <div class="bg-primary/10 p-2 rounded-lg text-primary">
        <Box class="w-6 h-6" />
      </div>
      <h1 class="text-xl font-bold tracking-tight text-text-main">
        3D Studio <span class="text-text-muted font-normal">Konfigurator</span>
      </h1>
    </div>

    <!-- Speichern/Laden Buttons -->
    <div class="flex items-center gap-3">
      <button @click="openSaveModal"
          class="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-full text-sm font-bold shadow-sm transition-all">
          <Save class="w-4 h-4" />
          <span class="hidden sm:inline">Speichern</span>
      </button>
      <button @click="showLoadModal = true"
          class="flex items-center gap-2 bg-white/80 backdrop-blur-xl hover:bg-white text-slate-700 px-4 py-2.5 rounded-full text-sm font-bold shadow-sm border border-slate-200/50 transition-all">
          <FolderOpen class="w-4 h-4" />
          <span class="hidden sm:inline">Laden</span>
          <span v-if="savedConfigs.length > 0" class="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full ml-1">
            {{ savedConfigs.length }}
          </span>
      </button>
    </div>
  </header>

  <!-- Speichern Modal -->
  <Teleport to="body">
    <transition
        enter-active-class="transition-all duration-200"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-all duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
    >
        <div v-if="showSaveModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" @click.self="showSaveModal = false">
            <div class="bg-white rounded-2xl shadow-2xl p-6 w-96">
                <h3 class="text-lg font-bold text-slate-800 mb-4">Design speichern</h3>
                <p v-if="activeConfigId" class="text-xs text-slate-400 mb-3">
                  Aktuelles Design: {{ activeConfigName || 'Unbenannt' }}
                </p>
                <input
                    v-model="saveConfigName"
                    type="text"
                    placeholder="Name für dein Design..."
                    class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none mb-4"
                    @keyup.enter="saveCurrentConfig"
                />
                <div class="flex flex-col sm:flex-row gap-2">
                    <button @click="showSaveModal = false" class="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-all">
                        Abbrechen
                    </button>
                    <template v-if="activeConfigId">
                      <button @click="saveCurrentConfig" class="flex-1 px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-medium transition-all">
                          Überschreiben
                      </button>
                      <button @click="saveCurrentConfig({ forceNew: true })" class="flex-1 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium transition-all">
                          Als neu speichern
                      </button>
                    </template>
                    <button v-else @click="saveCurrentConfig" class="flex-1 px-4 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-medium transition-all">
                        Speichern
                    </button>
                </div>
            </div>
        </div>
    </transition>
  </Teleport>

  <!-- Laden Modal -->
  <Teleport to="body">
    <transition
        enter-active-class="transition-all duration-200"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-all duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
    >
        <div v-if="showLoadModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm" @click.self="showLoadModal = false">
            <div class="bg-white rounded-2xl shadow-2xl p-6 w-[480px] max-h-[80vh] flex flex-col">
                <h3 class="text-lg font-bold text-slate-800 mb-4">Gespeicherte Designs</h3>

                <div v-if="savedConfigs.length === 0" class="py-8 text-center text-slate-400">
                    Keine gespeicherten Designs vorhanden.
                </div>

                <div v-else class="flex-1 overflow-y-auto space-y-3 custom-scrollbar">
                    <div v-for="config in savedConfigs" :key="config.id"
                        class="p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all cursor-pointer group"
                        @click="loadSavedConfig(config)">
                        <div class="flex justify-between items-start">
                            <div>
                                <h4 class="font-bold text-slate-800">{{ config.name }}</h4>
                                <p class="text-xs text-slate-400 mt-1">
                                    {{ config.date }} · {{ availableModels.find(m => m.id === config.modelId)?.name || config.modelId }}
                                </p>
                            </div>
                            <button @click.stop="deleteSavedConfig(config.id)"
                                class="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all">
                                <X class="w-4 h-4" />
                            </button>
                        </div>
                        <!-- Farb-Preview -->
                        <div v-if="config.layerColors" class="flex gap-1 mt-3">
                            <div v-for="(color, name) in Object.entries(config.layerColors).slice(0, 6)" :key="name"
                                class="w-5 h-5 rounded-full border border-white shadow-sm"
                                :style="{ backgroundColor: color[1] }"
                                :title="color[0]">
                            </div>
                            <span v-if="Object.keys(config.layerColors).length > 6" class="text-xs text-slate-400 ml-1">
                                +{{ Object.keys(config.layerColors).length - 6 }}
                            </span>
                        </div>
                    </div>
                </div>

                <button @click="showLoadModal = false" class="mt-4 w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium transition-all">
                    Schließen
                </button>
            </div>
        </div>
    </transition>
  </Teleport>
</template>
