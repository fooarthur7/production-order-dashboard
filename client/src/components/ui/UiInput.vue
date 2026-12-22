<!-- Adapted from TailAdmin Vue ui/input -->
<script setup lang="ts">
const value = defineModel<string | number>()
</script>

<template>
  <input
    v-model="value"
    class="h-10 w-full min-w-0 rounded-lg border border-gray-500 bg-white px-4 text-base shadow-theme-xs
           disabled:bg-gray-100 disabled:text-gray-500 aria-invalid:border-error-700"
  >
</template>
