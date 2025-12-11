<script setup>
import { useModel } from '@/composables/useModel';

const { layers } = useModel();
</script>

<template>
    <div class="flex flex-col w-1/5 bg-primary">
        <div class="w-full color">
            Editor Toolbar
        </div>
        <div v-for="layer in layers" :key="layer.name">
            {{ layer.displayName }}
        </div>
    </div>


</template>

<style scoped></style>
