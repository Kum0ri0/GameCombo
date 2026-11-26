import { createApp } from 'vue';
import { createPinia } from 'pinia';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource-variable/instrument-sans';
import './style.css';
import App from './App.vue';
import router from './router.js';

createApp(App).use(createPinia()).use(router).mount('#app');
