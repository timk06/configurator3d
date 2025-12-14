<script setup>
import { Box } from 'lucide-vue-next';
</script>

<template>
  <!-- Z-Index hoch, damit er über dem 3D Canvas schwebt -->
  <header class="glass-panel z-40 px-6 py-4 flex items-center justify-between sticky top-0">
    
    <div class="flex items-center gap-2">
      <div class="bg-primary/10 p-2 rounded-lg text-primary">
        <Box class="w-6 h-6" />
      </div>
      <h1 class="text-xl font-bold tracking-tight text-text-main">
        3D Studio <span class="text-text-muted font-normal">Konfigurator</span>
      </h1>
    </div>

    <!-- Optional: Platzhalter für User Account oder Schritte (1. Wählen -> 2. Färben -> 3. Bestellen) -->
    <div class="text-sm font-medium text-text-muted hidden md:block">
      Design your unique style
    </div>

  </header>
</template>