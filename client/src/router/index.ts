import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import { session } from '@/stores/auth'
import OrdersView from '@/views/OrdersView.vue'
import NotFoundView from '@/views/NotFoundView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { title: 'Sign in' } },
    { path: '/', redirect: '/orders' },
    { path: '/orders', component: OrdersView, meta: { title: 'Production orders' } },
    { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'Page not found' } },
  ],
})

router.beforeEach(to => {
  if (to.name === 'login') return session.value ? '/orders' : true
  return session.value ? true : '/login'
})

router.afterEach((to, _from, failure) => {
  if (failure) return
  document.title = to.meta.title === 'Production orders'
    ? 'Production Orders'
    : `${to.meta.title} | Production Orders`
})

export default router
