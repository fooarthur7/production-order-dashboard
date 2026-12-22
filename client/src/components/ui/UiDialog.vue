<!-- Adapted from TailAdmin Vue ui/dialog -->
<script setup lang="ts">
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle, DialogTrigger } from 'reka-ui'

defineProps<{ title: string, drawer?: boolean, preventOutsideClose?: boolean }>()
defineEmits<{ closeAutoFocus: [event: Event] }>()
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 bg-overlay" @click.self="!preventOutsideClose && (open = false)" />
      <DialogContent
        :aria-describedby="undefined"
        @interact-outside="preventOutsideClose && $event.preventDefault()"
        @close-auto-focus="$emit('closeAutoFocus', $event)"
        class="fixed overflow-y-auto bg-white shadow-theme-lg"
        :class="drawer
          ? 'inset-y-0 left-0 w-sidebar max-w-full'
          : 'inset-4 m-auto h-fit max-h-[calc(100dvh-var(--spacing)*8)] max-w-dialog rounded-xl border border-gray-200 p-6'"
      >
        <DialogTitle :class="drawer ? 'sr-only' : 'text-title-sm font-semibold text-gray-800'">
          {{ title }}
        </DialogTitle>
        <slot />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
