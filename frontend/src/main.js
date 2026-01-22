import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import { useAuth } from './composables/useAuth'

const app = createApp(App)

// Auth initialisieren
const { initAuth } = useAuth()
initAuth()

app.mount('#app')
