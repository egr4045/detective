import { createRouter, createWebHashHistory } from 'vue-router'
import GameView from '../components/GameView.vue'
import AdminEditor from '../components/AdminEditor.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'game',
      component: GameView
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminEditor
    }
  ]
})

export default router
