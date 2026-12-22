<!-- Adapted from TailAdmin Vue layout/app-layout -->
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { DialogClose } from 'reka-ui'
import { session, signOut } from '@/stores/auth'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import AppSidebar from './AppSidebar.vue'

const open = ref(false)
const desktop = window.matchMedia('(min-width: 1024px)')

function closeOnDesktop() {
  if (desktop.matches) open.value = false
}

function restoreFocus(event: Event) {
  if (!desktop.matches) return
  event.preventDefault()
  document.querySelector<HTMLElement>('main#content')?.focus()
}

onMounted(() => desktop.addEventListener('change', closeOnDesktop))
onUnmounted(() => desktop.removeEventListener('change', closeOnDesktop))
</script>

<template>
  <header class="flex items-center gap-2 md:gap-4 border-b border-gray-200 bg-white p-4 md:px-6">
    <UiDialog v-model:open="open" drawer title="Main navigation" @close-auto-focus="restoreFocus">
      <template #trigger>
        <UiButton variant="outline" class="shrink-0 px-3 lg:hidden">Menu</UiButton>
      </template>
      <AppSidebar @navigate="open = false" />
      <DialogClose as-child>
        <UiButton variant="ghost" class="mx-4 px-3">Close menu</UiButton>
      </DialogClose>
    </UiDialog>
    <span class="flex h-10 items-center text-theme-sm font-medium">{{ $route.meta.title }}</span>
    <div class="ml-auto flex min-w-0 items-center gap-4 max-md:shrink-0">
      <span class="hidden truncate text-theme-sm md:block">{{ session?.username }}</span>
      <UiButton variant="outline" class="shrink-0 px-3" @click="signOut">Sign out</UiButton>
    </div>
  </header>
</template>
