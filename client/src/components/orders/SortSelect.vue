<script setup lang="ts">
import UiSelect from '@/components/ui/UiSelect.vue'
import type { OrderSort } from '@/types/order'

const sort = defineModel<OrderSort>({ required: true })
</script>

<template>
  <label class="flex items-center gap-2 text-theme-sm font-medium">
    Sort by
    <UiSelect v-model="sort">
      <option value="priority">Priority</option>
      <option value="dueDate">Due date</option>
    </UiSelect>
  </label>
</template>
