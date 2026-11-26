import { createRouter, createWebHistory } from 'vue-router';
import HomeView from './views/HomeView.vue';

const routes = [
  { path: '/', name: 'home', component: HomeView, meta: { title: 'Accueil' } },
  { path: '/catalogue/:slug', name: 'category', component: () => import('./views/CategoryView.vue'), meta: { title: 'Catalogue' } },
  { path: '/combo', name: 'combo', component: () => import('./views/ComboView.vue'), meta: { title: 'Combo IA' } },
  { path: '/collection', name: 'collection', component: () => import('./views/CollectionView.vue'), meta: { title: 'Ma collection' } },
  { path: '/compte', name: 'account', component: () => import('./views/AccountView.vue'), meta: { title: 'Compte' } },
  { path: '/recherche', name: 'search', component: () => import('./views/SearchView.vue'), meta: { title: 'Recherche' } },
  { path: '/mentions-legales', name: 'legal', component: () => import('./views/LegalView.vue'), meta: { title: 'Mentions légales' } },
  { path: '/confidentialite', name: 'privacy', component: () => import('./views/PrivacyView.vue'), meta: { title: 'Politique de confidentialité' } },
  { path: '/cookies', name: 'cookies', component: () => import('./views/CookiesView.vue'), meta: { title: 'Cookies' } },
  { path: '/:pathMatch(.*)*', name: 'notfound', component: () => import('./views/NotFoundView.vue'), meta: { title: 'Page introuvable' } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: (_to, _from, saved) => saved || { top: 0 },
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · GameCombo` : 'GameCombo';
});

export default router;
