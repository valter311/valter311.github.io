/* Prumo — componentes de interface: modal, toast, seletores, gráficos */
window.P = window.P || {};
(function (P) {
  'use strict';
  const ui = (P.ui = {});
  P.$ = (sel, root = document) => root.querySelector(sel);
  P.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const coarse = () => window.matchMedia && matchMedia('(pointer: coarse)').matches;

  /* ---------- Modal (vira "sheet" no iPhone) ---------- */
  const stack = [];
  ui.modal = ({ title, body, foot = '', wide = false, onMount, onSubmit, onClose }) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <form class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${P.esc(title)}" novalidate>
        <div class="modal-head"><h2>${P.esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Fechar">${P.icon('x')}</button></div>
        <div class="modal-body">${body}</div>
        ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
      </form>`;
    const form = wrap.querySelector('form');
    const prevFocus = document.activeElement;
    let closed = false;
    const api = {
      el: form,
      close() {
        if (closed) return;
        closed = true;
        wrap.remove();
        const i = stack.indexOf(api);
        if (i > -1) stack.splice(i, 1);
        if (onClose) onClose();
        if (prevFocus && prevFocus.focus && document.body.contains(prevFocus)) prevFocus.focus();
      },
    };
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) api.close(); });
    form.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) { e.preventDefault(); api.close(); return; }
      const opt = e.target.closest('[data-pick]');
      if (opt) {
        e.preventDefault();
        const group = opt.closest('[data-picker]');
        const input = group.querySelector('input[type=hidden]');
        if (group.hasAttribute('data-multi')) {
          opt.classList.toggle('active');
          input.value = P.$$('[data-pick].active', group).map((b) => b.dataset.pick).join(',');
        } else {
          P.$$('[data-pick]', group).forEach((b) => b.classList.toggle('active', b === opt));
          input.value = opt.dataset.pick;
        }
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (onSubmit) onSubmit(form, api);
    });
    document.getElementById('modal-root').appendChild(wrap);
    stack.push(api);
    if (onMount) onMount(form, api);
    if (!coarse()) {
      const first = form.querySelector('[autofocus]') || form.querySelector('.modal-body input:not([type=hidden]):not([type=checkbox]):not([type=date]):not([type=time]), .modal-body textarea');
      if (first) setTimeout(() => first.focus(), 40);
    }
    return api;
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && stack.length) stack[stack.length - 1].close();
  });
  ui.closeAll = () => stack.slice().forEach((m) => m.close());

  ui.confirm = ({ title, message, ok = 'Confirmar', danger = false }) =>
    new Promise((resolve) => {
      let result = false;
      ui.modal({
        title,
        body: `<p class="muted" style="margin-bottom:8px">${P.esc(message)}</p>`,
        foot: `<span class="spacer"></span><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn ${danger ? 'btn-danger-solid' : 'btn-primary'}" autofocus>${P.esc(ok)}</button>`,
        onSubmit: (f, api) => { result = true; api.close(); },
        onClose: () => resolve(result),
      });
    });

  /* ---------- Toast com "Desfazer" ---------- */
  ui.toast = (msg, { undo, ms = 4500 } = {}) => {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span>${P.esc(msg)}</span>${undo ? '<button type="button">Desfazer</button>' : ''}`;
    root.appendChild(el);
    while (root.children.length > 3) root.firstChild.remove();
    const t = setTimeout(() => el.remove(), ms);
    if (undo) el.querySelector('button').addEventListener('click', () => { clearTimeout(t); el.remove(); undo(); });
  };
  /** Executa uma exclusão e oferece desfazer */
  ui.removeWithUndo = (msg, fn) => {
    const snap = P.store.snapshot();
    P.store.update(fn);
    ui.toast(msg, { undo: () => P.store.restore(snap) });
  };

  /* ---------- Seletores (emoji, cor, dias, chips) ---------- */
  ui.EMOJIS = ['☀️', '🌙', '🎯', '📚', '💪', '🧘', '🏃', '💼', '🧠', '✍️', '🍎', '💧', '🛏️', '🧹', '💰', '📈', '🎨', '🎵', '🌱', '⭐', '🔥', '⏰', '📝', '🙏'];
  ui.GOAL_EMOJIS = ['🛟', '✈️', '🏠', '🚗', '🎓', '💍', '💻', '📱', '🏖️', '👶', '🐶', '🎸', '💰', '📈', '🎁', '🏥'];
  ui.CAT_EMOJIS = ['🏠', '🛒', '🚗', '💡', '💊', '📚', '🎉', '🛍️', '📦', '🍽️', '☕', '🐾', '👕', '✈️', '🎮', '💳', '🧾', '🎁', '💼', '💻', '📈', '💰', '🏦', '🪙'];
  ui.COLORS = ['#6a4ce2', '#257de0', '#00b894', '#008a17', '#f2a600', '#f47230', '#ec4647', '#ee7fac', '#8d8d8d'];

  ui.emojiPicker = (name, selected, list = ui.EMOJIS) => `
    <div class="picker" data-picker="${name}" role="radiogroup">
      <input type="hidden" name="${name}" value="${P.esc(selected)}">
      ${list.map((e) => `<button type="button" class="pick-emoji${e === selected ? ' active' : ''}" data-pick="${e}" aria-label="${e}">${e}</button>`).join('')}
    </div>`;

  ui.colorPicker = (name, selected) => `
    <div class="picker" data-picker="${name}" role="radiogroup">
      <input type="hidden" name="${name}" value="${P.esc(selected)}">
      ${ui.COLORS.map((c) => `<button type="button" class="pick-color${c === selected ? ' active' : ''}" data-pick="${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}
    </div>`;

  ui.dayPicker = (name, days) => `
    <div class="picker days" data-picker="${name}" data-multi>
      <input type="hidden" name="${name}" value="${days.join(',')}">
      ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="day-chip${days.includes(d) ? ' active' : ''}" data-pick="${d}" title="${P.WEEK[d]}" aria-label="${P.WEEK[d]}">${P.WEEK_LETTER[d]}</button>`).join('')}
    </div>`;

  ui.chipPicker = (name, options, selected) => `
    <div class="picker" data-picker="${name}" role="radiogroup">
      <input type="hidden" name="${name}" value="${P.esc(selected)}">
      ${options.map((o) => `<button type="button" class="pick-chip${o.value === selected ? ' active' : ''}" data-pick="${P.esc(o.value)}">${o.label}</button>`).join('')}
    </div>`;

  ui.seg = (action, options, active, extra = '') => `
    <div class="seg" role="tablist">
      ${options.map(([v, label]) => `<button type="button" role="tab" aria-selected="${v === active}" class="${v === active ? 'active' : ''}" data-action="${action}" data-value="${v}" ${extra}>${label}</button>`).join('')}
    </div>`;

  ui.empty = (emoji, title, text, btn = '') => `
    <div class="empty"><div class="big-emoji">${emoji}</div><h4>${P.esc(title)}</h4><p>${P.esc(text)}</p>${btn}</div>`;

  /* ---------- Anel de progresso ---------- */
  ui.ring = (pct, { size = 120, stroke = 11, color = 'var(--accent)', label = '', sub = '', id = '' } = {}) => {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const p = P.clamp(pct || 0, 0, 1);
    const half = size / 2;
    return `<div class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${Math.round(p * 100)}% concluído">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${half}" cy="${half}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${stroke}"/>
        <circle ${id ? `id="${id}"` : ''} cx="${half}" cy="${half}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="${p > 0 ? 'round' : 'butt'}"
          stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - p)).toFixed(2)}" transform="rotate(-90 ${half} ${half})" style="transition:stroke-dashoffset .5s"/>
      </svg>
      <div class="ring-label"><strong ${id ? `id="${id}-label"` : ''}>${label}</strong>${sub ? `<span>${sub}</span>` : ''}</div>
    </div>`;
  };

  /* ---------- Colunas (1 ou 2 séries, um único eixo) ---------- */
  const niceMax = (v) => {
    if (v <= 0) return 1;
    const exp = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / exp;
    const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return step * exp;
  };
  /**
   * groups: [{label, tip, current, values:[n,...]}]; series: [{color, name}]
   * fmtTick: formata os rótulos do eixo
   */
  ui.columns = (groups, series, { fmtTick = (v) => v, max, height = 180 } = {}) => {
    const top = max || niceMax(Math.max(0, ...groups.flatMap((g) => g.values)));
    const ticks = [0, 0.5, 1].map((f) => top * f);
    const plotH = height - 24;
    const grid = ticks.map((t) => `<div class="${t === 0 ? 'base' : ''}" style="top:${(plotH - (t / top) * plotH).toFixed(1)}px"><small>${fmtTick(t)}</small></div>`).join('');
    const cols = groups.map((g) => `
      <div class="col-group${g.current ? ' current' : ''}" tabindex="0" data-tip="${P.esc(g.tip)}" aria-label="${P.esc(g.tip.replace(/\n/g, ', '))}">
        <div class="col-bars">${g.values.map((v, i) => `<span style="height:${((v / top) * 100).toFixed(2)}%;background:${series[i].color}"></span>`).join('')}</div>
        <small>${P.esc(g.label)}</small>
      </div>`).join('');
    return `<div class="cols${series.length === 1 ? ' single' : ''}" style="height:${height}px"><div class="cols-grid">${grid}</div>${cols}</div>`;
  };

  ui.legend = (series) => `<div class="legend">${series.map((s) => `<span><i class="swatch" style="background:${s.color}"></i>${P.esc(s.name)}</span>`).join('')}</div>`;

  ui.tableView = (head, rows, summary = 'Ver como tabela') => `
    <details class="table-view"><summary>${summary}</summary>
      <table class="data-table"><thead><tr>${head.map((h) => `<th>${P.esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${P.esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </details>`;

  /* ---------- Tooltip (passar o mouse / tocar) ---------- */
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.setAttribute('role', 'tooltip');
  let tipTarget = null;
  const showTip = (el) => {
    if (!tip.isConnected) document.body.appendChild(tip);
    tipTarget = el;
    tip.textContent = el.dataset.tip;
    const r = el.getBoundingClientRect();
    tip.classList.add('show');
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left + r.width / 2 - tw / 2;
    x = P.clamp(x, 8, window.innerWidth - tw - 8);
    let y = r.top - th - 8;
    if (y < 8) y = r.bottom + 8;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  };
  const hideTip = () => { tipTarget = null; tip.classList.remove('show'); };
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (el && el !== tipTarget) showTip(el);
    else if (!el && tipTarget) hideTip();
  });
  document.addEventListener('focusin', (e) => { if (e.target.dataset && e.target.dataset.tip) showTip(e.target); });
  document.addEventListener('focusout', hideTip);
  window.addEventListener('scroll', hideTip, { passive: true });
  ui.hideTip = hideTip;

  /* ---------- Som e notificação ---------- */
  ui.beep = () => {
    if (!P.store.state.settings.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      [0, 0.22, 0.44].forEach((t, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = i === 2 ? 880 : 660;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.2);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + t);
        o.stop(ctx.currentTime + t + 0.22);
      });
      setTimeout(() => ctx.close(), 1200);
    } catch (e) { /* sem áudio */ }
  };
  ui.notify = (title, body) => {
    if (P.isNative()) return; // no iOS a notificação local já foi agendada
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const viaWorker = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (viaWorker) {
      navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body, icon: 'icons/icon-192.png' })).catch(() => {});
    } else {
      try { new Notification(title, { body, silent: true }); } catch (e) { /* ignora */ }
    }
  };
})(window.P);
