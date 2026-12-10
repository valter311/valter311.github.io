/* Prumo — tela Foco (Pomodoro) */
window.P = window.P || {};
(function (P) {
  'use strict';
  const S = () => P.store.state;
  const { esc, icon } = P;
  const ui = P.ui;
  P.views = P.views || {};
  P.actions = P.actions || {};

  const RING = 260;

  P.views.focus = {
    render() {
      const s = S();
      const f = s.focus;
      const k = P.todayKey();
      const rem = P.focus.remaining();
      const total = P.focus.duration(f.mode);
      const fl = s.focusLog[k] || { sessions: 0, minutes: 0 };
      const pending = P.plan.itemsFor(k).filter((i) => !i.done);
      const cyclePos = (f.cycle || 0) % 4;
      const dots = [0, 1, 2, 3].map((i) => `<i class="${i < cyclePos || (f.mode === 'long' && cyclePos === 0) ? 'on' : ''}"></i>`).join('');

      return `<div class="page">
        <header class="page-head">
          <div><h1 class="page-title">Foco</h1><p class="page-sub">Técnica Pomodoro: ${s.settings.focusMin} min de foco, ${s.settings.shortMin} min de pausa e uma pausa longa a cada 4 sessões.</p></div>
        </header>
        <div class="grid grid-main">
          <section class="card focus-card">
            ${ui.seg('focus-mode', [['focus', 'Foco'], ['short', 'Pausa curta'], ['long', 'Pausa longa']], f.mode)}
            ${ui.ring(1 - rem / total, { size: RING, stroke: 14, id: 'focus-ring', label: P.focus.fmt(rem), sub: f.running ? (f.mode === 'focus' ? 'focando…' : 'descansando…') : 'pronto' })}
            <div class="focus-controls">
              <button type="button" class="round-btn" data-action="focus-reset" aria-label="Reiniciar" title="Reiniciar">${icon('reset', 20)}</button>
              <button type="button" class="play-btn" data-action="focus-toggle" aria-label="${f.running ? 'Pausar' : 'Iniciar'}">${icon(f.running ? 'pause' : 'play', 30, f.running ? 3 : 2)}</button>
              <button type="button" class="round-btn" data-action="focus-skip" aria-label="Pular para a próxima etapa" title="Pular">${icon('skip', 20)}</button>
            </div>
            <div class="cycle-dots" title="Sessões no ciclo atual">${dots}</div>
            <div class="field focus-task" style="margin:0">
              <label for="focus-label">No que você vai focar?</label>
              <select id="focus-label" class="input" data-change="focus-label">
                <option value="">Escolha uma atividade de hoje (opcional)</option>
                ${pending.map((i) => `<option ${f.label === i.title ? 'selected' : ''}>${esc(i.title)}</option>`).join('')}
                ${f.label && !pending.some((i) => i.title === f.label) ? `<option selected>${esc(f.label)}</option>` : ''}
              </select>
            </div>
          </section>
          <aside class="grid">
            <div class="card"><div class="stat-label">Sessões hoje</div><div class="stat-value">${fl.sessions}</div><div class="stat-sub">${P.durLabel(fl.minutes) || '0 min'} de foco</div></div>
            <div class="card"><div class="stat-label">Últimos 7 dias</div><div class="stat-value">${P.durLabel(P.focus.weekMinutes()) || '0 min'}</div><div class="stat-sub">de foco concentrado</div></div>
            <div class="card">
              <div class="card-head" style="margin-bottom:6px"><h3>Tempos</h3></div>
              <div class="settings-row"><span class="grow">Foco (min)</span><input type="number" class="input" min="1" max="180" value="${s.settings.focusMin}" data-change="focus-setting" data-key="focusMin" aria-label="Minutos de foco"></div>
              <div class="settings-row"><span class="grow">Pausa curta (min)</span><input type="number" class="input" min="1" max="60" value="${s.settings.shortMin}" data-change="focus-setting" data-key="shortMin" aria-label="Minutos de pausa curta"></div>
              <div class="settings-row"><span class="grow">Pausa longa (min)</span><input type="number" class="input" min="1" max="90" value="${s.settings.longMin}" data-change="focus-setting" data-key="longMin" aria-label="Minutos de pausa longa"></div>
            </div>
          </aside>
        </div>
      </div>`;
    },
  };

  /** Atualiza só os números do timer (chamado a cada segundo) */
  P.focus.paint = () => {
    const f = S().focus;
    const rem = P.focus.remaining();
    const txt = P.focus.fmt(rem);
    const label = document.getElementById('focus-ring-label');
    if (label) label.textContent = txt;
    const ring = document.getElementById('focus-ring');
    if (ring) {
      const c = parseFloat(ring.getAttribute('stroke-dasharray'));
      const p = 1 - rem / P.focus.duration(f.mode);
      ring.setAttribute('stroke-dashoffset', (c * (1 - p)).toFixed(2));
      ring.setAttribute('stroke-linecap', p > 0 ? 'round' : 'butt');
    }
    P.$$('[data-focus-live]').forEach((el) => { el.textContent = txt; });
    const badge = document.getElementById('nav-focus-badge');
    if (badge) {
      badge.textContent = txt;
      badge.classList.toggle('hidden', !f.running);
    }
    document.title = f.running ? `${txt} · ${P.focus.MODES[f.mode]} — Prumo` : 'Prumo';
  };

  Object.assign(P.actions, {
    'focus-toggle': () => (S().focus.running ? P.focus.pause() : P.focus.start()),
    'focus-reset': () => P.focus.reset(),
    'focus-skip': () => P.focus.complete(false),
    'focus-mode': (el) => P.focus.setMode(el.dataset.value),
    'focus-label': (el) => P.store.update((s) => { s.focus.label = el.value; }),
    'focus-setting': (el) => {
      const v = Math.round(Number(el.value));
      const max = Number(el.max) || 180;
      if (!v || v < 1) { el.value = S().settings[el.dataset.key]; return; }
      P.store.update((s) => {
        s.settings[el.dataset.key] = Math.min(max, v);
        if (!s.focus.running) s.focus.remaining = null;
      });
    },
  });
})(window.P);
