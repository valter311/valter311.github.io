/* Prumo — armazenamento local (localStorage + espelho nativo no iOS) */
window.P = window.P || {};
(function (P) {
  'use strict';
  const KEY = 'prumo:data:v1';

  const EXPENSE_CATS = [
    ['Moradia', '🏠', '#6a4ce2'], ['Alimentação', '🛒', '#f2a600'], ['Transporte', '🚗', '#257de0'],
    ['Contas', '💡', '#f47230'], ['Saúde', '💊', '#ec4647'], ['Educação', '📚', '#00b894'],
    ['Lazer', '🎉', '#ee7fac'], ['Compras', '🛍️', '#e76624'], ['Outros', '📦', '#8d8d8d'],
  ];
  const INCOME_CATS = [
    ['Salário', '💼', '#008a17'], ['Freelance', '💻', '#00b894'], ['Investimentos', '📈', '#257de0'], ['Outras receitas', '💰', '#f2a600'],
  ];

  P.defaultCategories = () => [
    ...EXPENSE_CATS.map(([name, emoji, color], i) => ({ id: 'e' + i, name, emoji, color, type: 'expense', budget: 0 })),
    ...INCOME_CATS.map(([name, emoji, color], i) => ({ id: 'i' + i, name, emoji, color, type: 'income', budget: 0 })),
  ];

  P.defaults = () => ({
    version: 1,
    onboarded: false,
    settings: { name: '', theme: 'auto', currency: 'BRL', focusMin: 25, shortMin: 5, longMin: 15, sound: true },
    routines: [],
    tasks: [],
    routineLog: {},
    focusLog: {},
    transactions: [],
    categories: P.defaultCategories(),
    recurring: [],
    goals: [],
    focus: { mode: 'focus', running: false, endAt: null, remaining: null, cycle: 0, label: '' },
  });

  P.migrate = (data) => {
    const base = P.defaults();
    if (!data || typeof data !== 'object') return base;
    const out = Object.assign({}, base, data);
    out.settings = Object.assign({}, base.settings, data.settings || {});
    out.focus = Object.assign({}, base.focus, data.focus || {});
    ['routines', 'tasks', 'transactions', 'categories', 'recurring', 'goals'].forEach((k) => {
      if (!Array.isArray(out[k])) out[k] = base[k];
    });
    ['routineLog', 'focusLog'].forEach((k) => {
      if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
    });
    if (!out.categories.length) out.categories = base.categories;
    out.version = 1;
    return out;
  };

  const mirror = P.debounce((json) => {
    const pref = P.plugin('Preferences');
    if (pref) pref.set({ key: KEY, value: json }).catch(() => {});
  }, 400);

  P.store = {
    state: P.defaults(),
    subs: [],

    async init() {
      let raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) { /* sem acesso */ }
      if (!raw) {
        const pref = P.plugin('Preferences');
        if (pref) {
          try { const r = await pref.get({ key: KEY }); raw = r && r.value; } catch (e) { /* ignora */ }
        }
      }
      try {
        this.state = P.migrate(raw ? JSON.parse(raw) : null);
      } catch (e) {
        console.error('Dados corrompidos, iniciando do zero', e);
        this.state = P.defaults();
      }
    },

    save() {
      const json = JSON.stringify(this.state);
      try { localStorage.setItem(KEY, json); } catch (e) { console.error('Falha ao salvar', e); }
      mirror(json);
    },

    /** Altera o estado, salva e redesenha a tela */
    update(fn) {
      fn(this.state);
      this.save();
      this.emit();
    },
    subscribe(fn) { this.subs.push(fn); },
    emit() { this.subs.forEach((fn) => fn(this.state)); },
    snapshot() { return JSON.stringify(this.state); },
    restore(json) {
      this.state = P.migrate(typeof json === 'string' ? JSON.parse(json) : json);
      this.save();
      this.emit();
    },
    reset() {
      this.state = P.defaults();
      this.save();
      this.emit();
    },
  };
})(window.P);
