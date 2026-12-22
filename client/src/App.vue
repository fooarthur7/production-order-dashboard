<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import { session } from '@/stores/auth'
import { reconcileSession } from '@/stores/session'

function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) reconcileSession(() => window.location.reload())
}

onMounted(() => window.addEventListener('pageshow', onPageShow))
onUnmounted(() => window.removeEventListener('pageshow', onPageShow))

const router = useRouter()
watch(session, value => {
  if (!value) void router.replace('/login')
})
</script>

<template>
  <RouterView v-if="$route.name === 'login'" />
  <AppLayout v-else-if="session && $route.matched.length">
    <RouterView />
  </AppLayout>
</template>
