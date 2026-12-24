<script setup lang="ts">
import { nextTick, reactive, ref, useTemplateRef } from 'vue'
import { ApiError } from '@/api/http'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiLabel from '@/components/ui/UiLabel.vue'
import { today, validateOrder, type FieldErrors } from '@/lib/order-validation'
import { unknownResult, useOrdersStore } from '@/stores/orders'
import type { Order } from '@/types/order'

const emit = defineEmits<{ start: [], created: [order: Order] }>()
const store = useOrdersStore()
const open = ref(false)
const saving = ref(false)
const form = useTemplateRef<HTMLFormElement>('form')
const blank = { productName: '', quantity: '', dueDate: '' }
const draft = reactive({ ...blank })
const errors = ref<FieldErrors>({})
const message = ref('')
let keepDraft = false
const fields = [
  { name: 'productName', label: 'Product name', type: 'text' },
  { name: 'quantity', label: 'Quantity', type: 'number' },
  { name: 'dueDate', label: 'Due date', type: 'date' },
] as const

function setOpen(value: boolean) {
  if (saving.value) return
  if (value) emit('start')
  else if (keepDraft) keepDraft = false
  else {
    Object.assign(draft, blank)
    errors.value = {}
    message.value = ''
  }
  open.value = value
}

defineExpose({ show: () => setOpen(true) })

async function submit() {
  if (saving.value) return
  const input = { ...draft, productName: draft.productName.trim(), quantity: Number(draft.quantity) }
  message.value = ''
  keepDraft = false
  errors.value = validateOrder(input)
  if (!Object.keys(errors.value).length) {
    saving.value = true
    const focus = document.activeElement
    try {
      const order = await store.create(input)
      Object.assign(draft, blank)
      open.value = false
      emit('created', order)
      return
    } catch (cause) {
      if (unknownResult(cause)) {
        keepDraft = true
        message.value = 'The order may already have been saved. Check the list before trying again.'
      } else if (cause instanceof ApiError) {
        errors.value = cause.fields ?? {}
        if (!fields.some(field => errors.value[field.name])) message.value = cause.message
      }
      if (document.activeElement !== focus) return
    } finally {
      saving.value = false
    }
  }
  await nextTick()
  form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}
</script>

<template>
  <UiDialog :open="open" title="New order" prevent-outside-close @update:open="setOpen">
    <template #trigger>
      <UiButton class="h-11">New order</UiButton>
    </template>
    <form ref="form" novalidate class="mt-4 space-y-4" @submit.prevent="submit">
      <p role="alert" class="text-theme-sm text-error-700 empty:hidden">{{ message }}</p>
      <div v-for="{ name, label, type } in fields" :key="name" class="space-y-1">
        <UiLabel :for="name">{{ label }}</UiLabel>
        <UiInput
          :id="name" v-model="draft[name]" :name="name" :type="type" :readonly="saving"
          :min="type === 'date' ? today() : undefined"
          :max="type === 'date' ? '9999-12-31' : undefined"
          :aria-invalid="Boolean(errors[name])" :aria-describedby="errors[name] ? name + '-error' : undefined"
        />
        <p v-if="errors[name]" :id="name + '-error'" class="text-theme-xs text-error-700">{{ errors[name] }}</p>
      </div>
      <div class="flex flex-wrap justify-end gap-3">
        <UiButton variant="outline" :aria-disabled="saving" @click="setOpen(false)">Cancel</UiButton>
        <UiButton type="submit" :aria-disabled="saving">{{ saving ? 'Creating...' : 'Create order' }}</UiButton>
      </div>
    </form>
  </UiDialog>
</template>
