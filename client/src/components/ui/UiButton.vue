<!-- Adapted from TailAdmin Vue ui/button -->
<script setup lang="ts">
import { cn } from '@/lib/cn'

const variants = {
  default: 'border-transparent bg-brand-500 text-white shadow-theme-xs enabled:not-aria-disabled:hover:bg-brand-600',
  outline: 'border-gray-500 bg-white shadow-theme-xs enabled:not-aria-disabled:hover:bg-gray-100',
  ghost: 'border-transparent enabled:not-aria-disabled:hover:bg-gray-100',
}

const props = withDefaults(defineProps<{
  variant?: keyof typeof variants
  type?: 'button' | 'submit' | 'reset'
  class?: string
}>(), { variant: 'default', type: 'button' })
</script>

<template>
  <button
    :type="type"
    :class="cn(
      'inline-flex h-10 items-center justify-center rounded-lg border px-4 text-theme-sm font-medium',
      'enabled:not-aria-disabled:cursor-pointer disabled:bg-gray-100 disabled:text-gray-500',
      'aria-disabled:bg-gray-100 aria-disabled:text-gray-500',
      variants[variant], props.class,
    )"
  >
    <slot />
  </button>
</template>
