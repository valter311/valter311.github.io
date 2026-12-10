/* Prumo — inicialização, navegação e eventos globais */
window.P = window.P || {};
(function (P) {
  'use strict';
  const { esc, icon } = P;
  const ui = P.ui;
  P.actions = P.actions || {};

  /* estado de tela (não é salvo) */
  P.vs = {
    plannerTab: 'dia',
    plannerDate: P.todayKey(),
    finTab: 'resumo',
    finMonth: P.thisMonth(),
    finType: 'all',
    finCat: '',
    finQ: '',
  };

  const NAV = [
    ['inicio', 'Início', 'home', () => P.views.home],
    ['planner', 'Planner', 'calendar', () => P.views.planner],
    ['financas', 'Finanças', 'wallet', () => P.views.finance],
    ['foco', 'Foco', 'timer', () => P.views.focus],
    ['ajustes', 'Ajustes', 'sliders', () => P.views.settings],
  ];

  P.route = () => {
    const r = location.hash.replace(/^#\/?/, '').split('?')[0];
    return NAV.some((n) => n[0] === r) ? r : 'inicio';
  };
  P.go = (r) => {
    if (P.route() !== r) location.hash = '#/' + r;
  };

  const renderNav = () => {
    const cur = P.route();
    const f = P.store.state.focus;
    document.getElementById('nav').innerHTML = `
      <div class="brand"><img src="icons/icon-192.png" alt="">Prumo</div>
      ${NAV.map(([id, label, ic]) => `
        <a class="nav-item${id === cur ? ' active' : ''}" href="#/${id}" ${id === cur ? 'aria-current="page"' : ''}>
          ${icon(ic, 22)}<span>${label}</span>
          ${id === 'foco' ? `<span id="nav-focus-badge" class="nav-badge${f.running ? '' : ' hidden'}">${P.focus.fmt(P.focus.remaining())}</span>` : ''}
        </a>`).join('')}
      <div class="sidebar-foot">Seus dados ficam neste dispositivo.</div>`;
  };

  P.render = () => {
    ui.hideTip();
    const main = document.getElementById('main');
    const view = NAV.find((n) => n[0] === P.route())[3]();
    const y = window.scrollY;
    renderNav();
    main.innerHTML = view.render();
    window.scrollTo(0, y);
  };

  /* ---------- Eventos delegados ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = P.actions[el.dataset.action];
    if (fn) {
      e.preventDefault();
      fn(el, e);
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (el && P.actions[el.dataset.change]) P.actions[el.dataset.change](el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]');
    if (el && P.actions[el.dataset.input]) P.actions[el.dataset.input](el, e);
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-submit]');
    if (f && P.actions[f.dataset.submit]) {
      e.preventDefault();
      P.actions[f.dataset.submit](f, e);
    }
  });

  P.actions.go = (el) => {
    if (el.dataset.tab && el.dataset.to === 'planner') P.vs.plannerTab = el.dataset.tab;
    if (el.dataset.tab && el.dataset.to === 'financas') P.vs.finTab = el.dataset.tab;
    if (P.route() === el.dataset.to) P.render();
    else P.go(el.dataset.to);
  };

  /* Atalhos de teclado (computador) */
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.closest('input, textarea, select, [contenteditable]') || document.querySelector('.modal-backdrop')) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '5') { P.go(NAV[Number(k) - 1][0]); e.preventDefault(); }
    else if (k === 'n') { P.plan.taskModal(null, { date: P.route() === 'planner' ? P.vs.plannerDate : P.todayKey() }); e.preventDefault(); }
    else if (k === 'd') { P.fin.txModal(null, { type: 'expense' }); e.preventDefault(); }
    else if (k === 'r') { P.fin.txModal(null, { type: 'income' }); e.preventDefault(); }
  });

  window.addEventListener('hashchange', () => {
    ui.closeAll();
    P.render();
    window.scrollTo(0, 0);
  });

  /* ---------- Aviso "Adicionar à Tela de Início" (Safari no iPhone/iPad) ---------- */
  const HINT_KEY = 'prumo:hint-install';
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  P.installHintHTML = () => {
    let dismissed = false;
    try { dismissed = localStorage.getItem(HINT_KEY) === '1'; } catch (e) { /* ignora */ }
    if (P.isNative() || !isIOS() || navigator.standalone || dismissed) return '';
    return `<div class="card install-hint" role="note">
      <span class="install-emoji">📲</span>
      <div class="grow"><strong>Instale o Prumo no seu ${/iPad/.test(navigator.userAgent) ? 'iPad' : 'iPhone'}</strong>
        <p class="muted small">No Safari, toque em <b>Compartilhar</b> ${icon('share', 15)} e depois em <b>Adicionar à Tela de Início</b>. Ele abre em tela cheia e funciona sem internet.</p></div>
      <button type="button" class="icon-btn" data-action="hint-dismiss" aria-label="Dispensar aviso">${icon('x', 16)}</button>
    </div>`;
  };
  P.actions['hint-dismiss'] = () => {
    try { localStorage.setItem(HINT_KEY, '1'); } catch (e) { /* ignora */ }
    P.render();
  };

  /* ---------- Boas-vindas (primeiro uso) ---------- */
  const welcome = () => {
    const picks = [0, 1, 3];
    ui.modal({
      title: 'Bem-vindo(a)!',
      body: `
        <div class="welcome-hero"><img src="icons/icon-192.png" alt=""><h3>Prumo</h3>
          <p class="muted">Organize sua rotina e suas finanças em um só lugar.</p></div>
        <div class="field"><label for="w-name">Como podemos te chamar?</label>
          <input id="w-name" class="input" name="name" maxlength="40" placeholder="Seu nome (opcional)" autocomplete="given-name"></div>
        <div class="field"><span class="label">Comece com algumas rotinas prontas (você pode editar depois)</span>
          <div class="check-list">
            ${P.plan.TEMPLATES.map((t, i) => `<label class="check-opt"><input type="checkbox" name="tpl" value="${i}" ${picks.includes(i) ? 'checked' : ''}>
              <span style="font-size:22px">${t.emoji}</span><span class="grow"><strong>${esc(t.name)}</strong><small>${esc(t.desc)}</small></span></label>`).join('')}
          </div></div>`,
      foot: `<button type="button" class="btn btn-ghost" data-m="demo">Explorar com dados de exemplo</button><span class="spacer"></span><button type="submit" class="btn btn-primary">Começar</button>`,
      onMount(f, api) {
        f.querySelector('[data-m=demo]').addEventListener('click', () => {
          const name = f.elements.namedItem('name').value.trim();
          P.store.state.settings.name = name;
          P.store.restore(P.demoData());
          P.fin.applyRecurring();
          api.close();
          P.store.emit();
          ui.toast('Dados de exemplo carregados. Apague quando quiser em Ajustes.');
        });
      },
      onSubmit(f, api) {
        const name = f.elements.namedItem('name').value.trim();
        const chosen = P.$$('input[name=tpl]:checked', f).map((i) => P.plan.TEMPLATES[Number(i.value)]);
        P.store.update((s) => {
          s.settings.name = name;
          s.onboarded = true;
          chosen.forEach((t) => s.routines.push(P.plan.fromTemplate(t)));
        });
        api.close();
        ui.toast(chosen.length ? 'Tudo pronto! Suas rotinas já estão em "Meu dia".' : 'Tudo pronto!');
      },
      onClose() {
        if (!P.store.state.onboarded) P.store.update((s) => { s.onboarded = true; });
      },
    });
  };

  /* ---------- Relógio global (timer de foco, virada do dia) ---------- */
  let lastDay = P.todayKey();
  let lastMinute = P.nowMinutes();
  const tick = () => {
    const f = P.store.state.focus;
    if (f.running && P.focus.remaining() <= 0) P.focus.complete(true);
    P.focus.paint();
    const today = P.todayKey();
    if (today !== lastDay) {
      if (P.vs.plannerDate === lastDay) P.vs.plannerDate = today;
      if (P.vs.finMonth === P.monthOf(lastDay)) P.vs.finMonth = P.monthOf(today);
      lastDay = today;
      P.fin.applyRecurring();
      P.render();
    } else if (P.nowMinutes() !== lastMinute) {
      lastMinute = P.nowMinutes();
      // atualiza o destaque "Agora" sem atrapalhar quem está digitando
      const busy = document.activeElement && document.activeElement.closest('#main input, #main textarea, #main select');
      if (!busy && (P.route() === 'inicio' || (P.route() === 'planner' && P.vs.plannerTab === 'dia'))) P.render();
    }
  };

  /* ---------- Início ---------- */
  const boot = async () => {
    await P.store.init();
    P.applyTheme();
    P.fin.applyRecurring();
    P.store.subscribe(() => P.render());
    P.render();
    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
    if (!P.store.state.onboarded) welcome();
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !P.isNative()) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    // pede ao navegador para não apagar os dados por falta de espaço
    if (!P.isNative() && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    document.documentElement.classList.add('ready');
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.P);
