import { defineStore } from 'pinia';

let next = 1;
export const useToast = defineStore('toast', {
  state: () => ({ items: [] }),
  actions: {
    show(text, kind = 'info') {
      const id = next++;
      this.items.push({ id, text, kind });
      setTimeout(() => (this.items = this.items.filter((t) => t.id !== id)), 3200);
    },
  },
});
