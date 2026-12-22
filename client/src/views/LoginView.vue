<script setup lang="ts">
import { nextTick, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiLabel from '@/components/ui/UiLabel.vue'
import { expired, signIn } from '@/stores/auth'
import { ApiError } from '@/api/http'

const router = useRouter()
const form = useTemplateRef('form')
const fields = [
  { name: 'username', label: 'Username', type: 'text', autocomplete: 'username' },
  { name: 'password', label: 'Password', type: 'password', autocomplete: 'current-password' },
] as const
const input = reactive({ username: '', password: '' })
const errors = reactive({ username: '', password: '' })
const busy = ref(false)
const message = ref('')

onMounted(() => form.value?.querySelector('input')?.focus())

function description(name: keyof typeof errors) {
  const ids = []
  if (name === 'username' && expired.value) ids.push('session-ended')
  if (errors[name]) ids.push(name + '-error')
  return ids.join(' ') || undefined
}

async function submit() {
  if (busy.value) return
  message.value = ''
  errors.username = input.username.trim() ? '' : 'Enter your username.'
  errors.password = input.password ? '' : 'Enter your password.'
  if (errors.username || errors.password) {
    input.password = ''
    await nextTick()
    form.value?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
    return
  }
  busy.value = true
  try {
    if (!await signIn(input.username.trim(), input.password)) {
      busy.value = false
      return
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      errors.username = error.fields?.username ?? ''
      errors.password = error.fields?.password ?? ''
    }
    if (!errors.username && !errors.password) {
      message.value = error instanceof ApiError ? error.message : 'Could not sign in. Please try again.'
    }
    input.password = ''
    busy.value = false
    await nextTick()
    form.value?.querySelector<HTMLInputElement>(errors.username ? '#username' : '#password')?.focus()
    return
  }
  await router.replace('/orders')
  await nextTick()
  document.querySelector<HTMLElement>('main#content')?.focus({ preventScroll: true })
}
</script>

<template>
  <main class="flex min-h-dvh items-center justify-center bg-gray-50 p-4">
    <form ref="form" class="w-full max-w-dialog space-y-4 rounded-xl border border-gray-200 bg-white p-6"
      novalidate @submit.prevent="submit">
      <p class="text-theme-xl font-semibold text-gray-800">Production Orders</p>
      <h1 class="text-heading-six font-semibold text-gray-800">Sign in</h1>
      <p v-if="expired" id="session-ended">Your session has ended. Sign in again.</p>
      <p v-if="message" role="alert" class="rounded-xl bg-error-50 p-4 text-error-700">{{ message }}</p>
      <div v-for="{ name, label, type, autocomplete } in fields" :key="name" class="space-y-1">
        <UiLabel :for="name">{{ label }}</UiLabel>
        <UiInput :id="name" v-model="input[name]" :type :autocomplete required :readonly="busy"
          autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors[name])"
          :aria-describedby="description(name)" />
        <p v-if="errors[name]" :id="name + '-error'" class="text-theme-xs text-error-700">{{ errors[name] }}</p>
      </div>
      <UiButton type="submit" class="h-11 w-full" :aria-disabled="busy">{{ busy ? 'Signing in...' : 'Sign in' }}</UiButton>
    </form>
  </main>
</template>
