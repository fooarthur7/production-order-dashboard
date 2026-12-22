<script setup lang="ts" generic="T extends string">
const value = defineModel<T>({ required: true })
</script>

<template>
  <select
    v-model="value"
    class="h-10 min-w-0 rounded-lg border border-gray-500 bg-white px-4 text-base shadow-theme-xs
           disabled:bg-gray-100 disabled:text-gray-500 aria-invalid:border-error-700"
  >
    <slot />
  </select>
</template>
