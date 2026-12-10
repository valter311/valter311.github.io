/* Prumo — tela Início: visão geral do dia e do mês */
window.P = window.P || {};
(function (P) {
  'use strict';
  const S = () => P.store.state;
  const { esc, icon } = P;
  const ui = P.ui;
  P.views = P.views || {};

  P.views.home = {
    render() {
      const s = S();
      const k = P.todayKey();
      const mk = P.thisMonth();
      const st = P.plan.stats(k);
      const items = P.plan.itemsFor(k);
      const pending = items.filter((i) => !i.done);
      const nowMin = P.nowMinutes();
      // próximas: as que ainda vão acontecer (ou sem horário), depois as atrasadas
      const upcoming = pending.filter((i) => !i.time || P.timeToMin(i.time) + Math.max(i.duration, 15) > nowMin);
      const next = (upcoming.length ? upcoming : pending).slice(0, 6);
      const tot = P.fin.totals(mk);
      const fl = s.focusLog[k] || { sessions: 0, minutes: 0 };
      const streak = P.plan.streak();
      const recent = s.transactions.filter((t) => t.date <= k)
        .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);
      const alerts = P.fin.budgetRows(mk).filter((r) => r.status && r.status.key !== 'good');
      const focusRunning = s.focus.running;

      const nextList = next.length
        ? next.map((e) => P.plan.rowHTML(e, k, { compact: true })).join('')
        : st.total
          ? ui.empty('🎉', 'Tudo concluído por hoje!', 'Excelente trabalho. Que tal planejar o amanhã?')
          : ui.empty('🌱', 'Seu dia está livre', 'Crie uma rotina ou adicione tarefas para começar.', `<button type="button" class="btn btn-primary" data-action="go" data-to="planner" data-tab="rotinas">Criar minha rotina</button>`);

      const alertHTML = alerts.length ? `
        <div style="margin-bottom:14px">${alerts.slice(0, 3).map((r) => `
          <div class="budget-top" style="margin-bottom:6px"><span class="status ${r.status.key}">${icon(r.status.icon, 15, 2.4)}</span>
            <span class="name">${esc(r.cat.emoji)} ${esc(r.cat.name)} — ${r.status.label.toLowerCase()}</span><span class="vals">${P.pct(r.status.pct)}</span></div>`).join('')}
        </div>` : '';

      return `<div class="page">
        <header class="page-head">
          <div><h1 class="page-title">${P.greeting()}${s.settings.name ? ', ' + esc(s.settings.name) : ''}!</h1><p class="page-sub">${P.fmtDayLong(k)}</p></div>
          <div class="head-actions">
            <button type="button" class="btn" data-action="task-new" data-date="${k}">${icon('plus', 18)} Tarefa</button>
            <button type="button" class="btn" data-action="tx-new" data-type="income">${icon('plus', 18)} Receita</button>
            <button type="button" class="btn btn-primary" data-action="tx-new" data-type="expense">${icon('minus', 18)} Despesa</button>
          </div>
        </header>
        ${P.installHintHTML ? P.installHintHTML() : ''}

        <section class="grid grid-3">
          <a class="card" href="#/planner">
            <div class="stat">
              ${ui.ring(st.pct, { size: 92, stroke: 10, label: P.pct(st.pct) })}
              <div><div class="stat-label">${icon('calendar', 15)} Rotina de hoje</div>
                <div class="stat-value">${st.done} de ${st.total}</div>
                <div class="stat-sub">🔥 ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}</div></div>
            </div>
          </a>
          <a class="card" href="#/financas">
            <div class="stat-label">${icon('wallet', 15)} Saldo de ${P.MONTHS[new Date().getMonth()].toLowerCase()}</div>
            <div class="stat-value">${P.money(tot.balance)}</div>
            <div class="stat-sub"><i class="swatch" style="background:var(--series-income)"></i> Receitas ${P.money(tot.income)}</div>
            <div class="stat-sub"><i class="swatch" style="background:var(--series-expense)"></i> Despesas ${P.money(tot.expense)}</div>
          </a>
          <a class="card" href="#/foco">
            <div class="stat-label">${icon('timer', 15)} Foco hoje</div>
            <div class="stat-value">${focusRunning ? `<span data-focus-live>${P.focus.fmt(P.focus.remaining())}</span>` : (P.durLabel(fl.minutes) || '0 min')}</div>
            <div class="stat-sub">${focusRunning ? `${P.focus.MODES[s.focus.mode]} em andamento` : `${fl.sessions} ${fl.sessions === 1 ? 'sessão' : 'sessões'} · toque para focar`}</div>
          </a>
        </section>

        <section class="grid grid-2 mt">
          <div class="card">
            <div class="card-head"><h3>Próximas atividades</h3><a class="link" href="#/planner">Ver o dia</a></div>
            ${nextList}
          </div>
          <div class="card">
            <div class="card-head"><h3>Finanças recentes</h3><a class="link" href="#/financas">Ver tudo</a></div>
            ${alertHTML}
            ${recent.length ? recent.map(P.fin.txRow).join('') : ui.empty('💸', 'Nenhum lançamento ainda', 'Registre receitas e despesas para acompanhar seu mês.')}
          </div>
        </section>
      </div>`;
    },
  };
})(window.P);
