<script setup>
import Header from './components/ui/Header.vue';
import Editor from './views/EditorView.vue';
import Configurator from './components/ui/Configurator.vue';
import CheckoutPanel from './components/ui/CheckoutPanel.vue';

</script>

<template>
  <div class="h-screen w-full flex flex-col bg-surface overflow-hidden font-sans text-text-main">
    <!-- 1. Header (Fest oben) -->
    <Header />

    <!-- 2. Main Area (Füllt den Rest) -->
    <main class="relative flex-1 w-full h-full isolate">
      <!-- Der Editor ist der Hintergrund und die Arbeitsfläche -->
      <Editor />
      
      <!-- Der Configurator liegt als Overlay "darüber" (z-50), aber der Button ist unten rechts -->
      <Configurator />
      <CheckoutPanel/>
    </main>
  </div>
</template>

<style scoped>

</style>
