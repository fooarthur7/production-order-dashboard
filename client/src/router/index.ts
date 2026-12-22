import { createRouter, createWebHistory } from 'vue-router'
import OrdersView from '@/views/OrdersView.vue'
import NotFoundView from '@/views/NotFoundView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/orders' },
    { path: '/orders', component: OrdersView, meta: { title: 'Production orders' } },
    { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'Page not found' } },
  ],
})

router.afterEach(to => {
  document.title = to.meta.title === 'Production orders'
    ? 'Production Orders'
    : `${to.meta.title} | Production Orders`
})

export default router
