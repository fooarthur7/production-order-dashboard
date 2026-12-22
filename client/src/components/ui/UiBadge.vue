<!-- Adapted from TailAdmin Vue ui/badge -->
<script setup lang="ts">
const light = {
  primary: 'bg-brand-50 text-brand-600',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-800',
  error: 'bg-error-50 text-error-700',
}
defineProps<{ color: keyof typeof light }>()
</script>

<template>
  <span class="inline-flex items-center rounded-full px-2 py-1 text-theme-xs font-medium whitespace-nowrap" :class="light[color]">
    <slot />
  </span>
</template>
