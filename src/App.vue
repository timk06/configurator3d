<script setup>
import Header from './components/ui/Header.vue';
import SideBar from './components/ui/SideBar.vue';
import Editor from './components/ui/Editor.vue';


</script>

<template>
  <Header />
  <main>
    <div class="flex flex-row h-screen">
      <SideBar/>
      <Editor/>
    </div>
  </main>
</template>

<style scoped>

</style>
