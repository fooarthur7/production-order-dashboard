<!-- Adapted from TailAdmin Vue layout/app-layout -->
<script setup lang="ts">
import AppSidebar from './AppSidebar.vue'
import AppHeader from './AppHeader.vue'
</script>

<template>
  <a href="#content" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:bg-white focus:p-3 focus:text-brand-500">
    Skip to content
  </a>
  <aside class="fixed inset-y-0 left-0 hidden w-sidebar overflow-y-auto border-r border-gray-200 bg-white lg:block">
    <AppSidebar />
  </aside>
  <div class="lg:pl-sidebar">
    <AppHeader />
    <main id="content" tabindex="-1" class="mx-auto max-w-workspace space-y-6 p-4 focus:outline-none md:p-6">
      <slot />
    </main>
  </div>
</template>
