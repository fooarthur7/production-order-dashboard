<script setup lang="ts">
import UiButton from './UiButton.vue'

defineProps<{ notice?: { variant: 'success' | 'error', message: string } }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <div :class="notice
    ? ['fixed inset-x-4 max-md:bottom-4 md:top-4 md:right-48 md:left-28 ml-auto flex max-w-dialog text-theme-sm items-center justify-between gap-3 rounded-xl p-4 shadow-theme-lg',
       notice.variant === 'success' ? 'bg-success-50 text-success-700' : 'bg-error-50 text-error-700']
    : 'sr-only'">
    <div class="min-w-0 wrap-anywhere">
      <p class="line-clamp-2" aria-live="polite" aria-atomic="true">{{ notice?.variant === 'success' ? notice.message : '' }}</p>
      <p class="whitespace-pre-line" aria-live="assertive" aria-atomic="true">{{ notice?.variant === 'error' ? notice.message : '' }}</p>
    </div>
    <UiButton v-if="notice" variant="ghost" @click="$emit('close')">Close</UiButton>
  </div>
</template>
