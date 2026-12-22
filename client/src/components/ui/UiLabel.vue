<!-- Adapted from TailAdmin Vue ui/label -->
<script setup lang="ts">
import { Label } from 'reka-ui'
</script>

<template>
  <Label class="flex items-center gap-2 text-theme-sm font-medium text-gray-700">
    <slot />
  </Label>
</template>
