<!-- Adapted from TailAdmin Vue layout/app-layout -->
<script setup lang="ts">
defineEmits<{ navigate: [] }>()
</script>

<template>
  <div class="p-4">
    <p class="flex h-10 items-center text-theme-xl font-semibold text-gray-800">Production Orders</p>
    <nav aria-label="Main" class="mt-6">
      <RouterLink
        to="/orders"
        class="flex h-10 items-center rounded-lg px-3 text-theme-sm font-medium
               hover:bg-gray-100 aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-600"
        @click="$emit('navigate')"
      >
        Production orders
      </RouterLink>
    </nav>
  </div>
</template>
