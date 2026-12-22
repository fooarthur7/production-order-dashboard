<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'
import { count } from '@/lib/order-format'
import type { OrderList } from '@/types/order'

defineProps<{ meta: OrderList['meta'], switchingFilter: boolean }>()
defineEmits<{ page: [page: number, event: MouseEvent] }>()
</script>

<template>
  <nav aria-label="Orders pages" class="flex flex-wrap items-center justify-between gap-3 p-4 text-theme-sm">
    <UiButton variant="outline" :aria-disabled="switchingFilter || meta.page <= 1"
      @click="!switchingFilter && meta.page > 1 && $emit('page', meta.page - 1, $event)">Previous</UiButton>
    <span class="max-md:order-first max-md:w-full max-md:text-center">
      Page {{ count(meta.page) }} of {{ count(meta.totalPages) }}, {{ count(meta.total) }} {{ meta.total === 1 ? 'order' : 'orders' }}
    </span>
    <UiButton variant="outline" :aria-disabled="switchingFilter || meta.page >= meta.totalPages"
      @click="!switchingFilter && meta.page < meta.totalPages && $emit('page', meta.page + 1, $event)">Next</UiButton>
  </nav>
</template>
