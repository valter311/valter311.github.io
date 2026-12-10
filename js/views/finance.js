/* Prumo — tela Finanças: resumo, lançamentos, orçamentos e metas */
window.P = window.P || {};
(function (P) {
  'use strict';
  const S = () => P.store.state;
  const { esc, icon } = P;
  const ui = P.ui;
  const fin = P.fin;
  P.views = P.views || {};
  P.actions = P.actions || {};

  const SERIES = {
    income: { color: 'var(--series-income)', name: 'Receitas' },
    expense: { color: 'var(--series-expense)', name: 'Despesas' },
  };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const signed = (t) => `${t.type === 'income' ? '+' : '−'} ${P.money(t.amount)}`;

  const avatar = (cat, size) => `<span class="avatar" style="--c:${esc(cat.color)}${size ? `;width:${size}px;height:${size}px;font-size:${Math.round(size * 0.48)}px;border-radius:${Math.round(size / 3.3)}px` : ''}">${esc(cat.emoji)}</span>`;

  const statusBadge = (st) => st ? `<span class="status ${st.key}">${icon(st.icon, 14, 2.4)}${st.label}</span>` : '<span class="status">Sem limite definido</span>';

  /* ---------------- Resumo ---------------- */
  const renderSummary = (mk) => {
    const t = fin.totals(mk);
    const prev = fin.totals(P.addMonths(mk, -1));
    const today = P.todayKey();
    const balUntil = fin.balanceUntil(mk === P.thisMonth() ? today : `${mk}-${P.pad(P.daysInMonth(mk))}`);

    let delta = '';
    if (prev.expense > 0 && t.expense > 0) {
      const d = (t.expense - prev.expense) / prev.expense;
      const up = d > 0;
      delta = `<div class="stat-sub ${up ? '' : 'up-good'}">${icon(up ? 'up' : 'down', 14)} ${Math.abs(Math.round(d * 100))}% ${up ? 'a mais' : 'a menos'} que ${P.MONTHS[Number(P.addMonths(mk, -1).slice(5)) - 1].toLowerCase()}</div>`;
    }

    const cats = fin.byCategory(mk, 'expense');
    const top = cats.slice(0, 7);
    if (cats.length > 7) top.push({ cat: { name: 'Demais categorias', emoji: '➕', color: '#8d8d8d' }, total: cats.slice(7).reduce((a, c) => a + c.total, 0) });
    const max = Math.max(1, ...top.map((c) => c.total));
    const catBars = top.length ? `<div class="hbars">${top.map((c) => `
        <div class="hbar-row" data-tip="${esc(`${c.cat.name}\n${P.money(c.total)} · ${P.pct(c.total / t.expense)} das despesas`)}" tabindex="0">
          <div class="hbar-name">${avatar(c.cat, 28)}<span>${esc(c.cat.name)}</span></div>
          <div class="hbar-track"><span style="width:${(c.total / max) * 100}%"></span></div>
          <div class="hbar-val">${P.money(c.total)}</div>
        </div>`).join('')}</div>
        ${ui.tableView(['Categoria', 'Valor', '% do total'], cats.map((c) => [c.cat.name, P.money(c.total), P.pct(c.total / t.expense)]))}`
      : ui.empty('🧾', 'Sem despesas neste mês', 'Os gastos lançados aparecem aqui por categoria.');

    const hist = fin.history(mk, 6);
    const groups = hist.map((h) => ({
      label: P.fmtMonthShort(h.mk),
      current: h.mk === mk,
      values: [h.income, h.expense],
      tip: `${P.fmtMonth(h.mk)}\nReceitas: ${P.money(h.income)}\nDespesas: ${P.money(h.expense)}\nSaldo: ${P.money(h.balance)}`,
    }));
    const hasHist = hist.some((h) => h.income || h.expense);
    const histChart = hasHist
      ? `${ui.legend([SERIES.income, SERIES.expense])}${ui.columns(groups, [SERIES.income, SERIES.expense], { fmtTick: P.moneyCompact })}
         ${ui.tableView(['Mês', 'Receitas', 'Despesas', 'Saldo'], hist.map((h) => [P.fmtMonth(h.mk), P.money(h.income), P.money(h.expense), P.money(h.balance)]))}`
      : ui.empty('📊', 'Ainda sem histórico', 'Lance receitas e despesas para ver a evolução.');

    const budgets = fin.budgetRows(mk).filter((r) => r.budget).sort((a, b) => b.status.pct - a.status.pct).slice(0, 4);
    const budgetCard = budgets.length
      ? budgets.map((r) => budgetMini(r)).join('')
      : `<p class="muted small" style="margin-bottom:12px">Defina limites mensais por categoria para acompanhar seus gastos.</p><button type="button" class="btn btn-sm" data-action="fin-tab" data-value="orcamentos">Definir orçamentos</button>`;

    return `
      <div class="grid grid-3">
        <div class="card"><div class="stat-label"><i class="swatch" style="background:${SERIES.income.color}"></i>Receitas</div><div class="stat-value">${P.money(t.income)}</div><div class="stat-sub">${plural(fin.txOf(mk).filter((x) => x.type === 'income').length, 'lançamento', 'lançamentos')}</div></div>
        <div class="card"><div class="stat-label"><i class="swatch" style="background:${SERIES.expense.color}"></i>Despesas</div><div class="stat-value">${P.money(t.expense)}</div>${delta || `<div class="stat-sub">${plural(fin.txOf(mk).filter((x) => x.type === 'expense').length, 'lançamento', 'lançamentos')}</div>`}</div>
        <div class="card"><div class="stat-label">${icon('wallet', 15)} Saldo do mês</div><div class="stat-value">${P.money(t.balance)}</div><div class="stat-sub">Saldo acumulado: ${P.money(balUntil)}</div></div>
      </div>
      <div class="grid grid-2 mt">
        <section class="card"><div class="card-head"><h3>Despesas por categoria</h3><button type="button" class="link" data-action="fin-tab" data-value="lancamentos">Ver lançamentos</button></div>${catBars}</section>
        <section class="card"><div class="card-head"><h3>Receitas e despesas — últimos 6 meses</h3></div>${histChart}</section>
      </div>
      <section class="card mt"><div class="card-head"><h3>Orçamentos do mês</h3><button type="button" class="link" data-action="fin-tab" data-value="orcamentos">Ajustar</button></div>${budgetCard}</section>`;
  };

  const budgetMini = (r) => `
    <div style="margin-bottom:14px">
      <div class="budget-top" style="margin-bottom:6px">${avatar(r.cat, 26)}<span class="name">${esc(r.cat.name)}</span><span class="vals">${P.money(r.spent)} de ${P.money(r.budget)}</span></div>
      <div class="meter ${r.status.key}"><span style="width:${Math.min(100, r.status.pct * 100)}%"></span></div>
      <div style="margin-top:5px">${statusBadge(r.status)}</div>
    </div>`;

  /* ---------------- Lançamentos ---------------- */
  const filteredTx = (mk) => {
    const vs = P.vs;
    const q = norm(vs.finQ);
    return fin.txOf(mk).filter((t) => {
      if (vs.finType !== 'all' && t.type !== vs.finType) return false;
      if (vs.finCat && t.category !== vs.finCat) return false;
      if (q && !norm(t.desc).includes(q) && !norm(fin.cat(t.category).name).includes(q)) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  };

  P.fin.txRow = (t) => {
    const c = fin.cat(t.category);
    const future = t.date > P.todayKey();
    return `<button type="button" class="tx${future ? ' future' : ''}" data-action="tx-edit" data-id="${t.id}">
      ${avatar(c)}
      <span class="tx-main"><span class="tx-desc">${esc(t.desc || c.name)}</span>
        <span class="tx-cat">${esc(c.name)}${t.recurringId ? ` · ${icon('repeat', 12)} mensal` : ''}${future ? ' · agendado' : ''}</span></span>
      <span class="tx-amt ${t.type}">${signed(t)}</span>
    </button>`;
  };

  const renderTxList = (mk) => {
    const list = filteredTx(mk);
    if (!list.length) {
      const any = fin.txOf(mk).length;
      return any
        ? ui.empty('🔎', 'Nada encontrado', 'Tente outro termo ou limpe os filtros.')
        : ui.empty('🧾', 'Nenhum lançamento neste mês', 'Registre sua primeira receita ou despesa.', `<button type="button" class="btn btn-primary" data-action="tx-new">${icon('plus', 18)} Novo lançamento</button>`);
    }
    const byDay = {};
    list.forEach((t) => { (byDay[t.date] = byDay[t.date] || []).push(t); });
    let inc = 0, exp = 0;
    list.forEach((t) => { if (t.type === 'income') inc += t.amount; else exp += t.amount; });
    return Object.keys(byDay).map((k) => {
      const net = byDay[k].reduce((a, t) => a + (t.type === 'income' ? t.amount : -t.amount), 0);
      return `<div class="tx-day"><div class="tx-day-head"><span>${P.relDay(k) ? P.relDay(k) + ' · ' : ''}${P.fmtDayShort(k)}</span><span class="nums">${net >= 0 ? '+' : '−'} ${P.money(Math.abs(net))}</span></div>
        ${byDay[k].map(P.fin.txRow).join('')}</div>`;
    }).join('') + `<p class="muted small" style="margin-top:16px;padding:0 10px">${list.length} ${list.length === 1 ? 'lançamento' : 'lançamentos'} · Receitas ${P.money(inc)} · Despesas ${P.money(exp)}</p>`;
  };

  const renderTransactions = (mk) => {
    const vs = P.vs;
    const catOpts = S().categories.filter((c) => vs.finType === 'all' || c.type === vs.finType)
      .map((c) => `<option value="${c.id}" ${vs.finCat === c.id ? 'selected' : ''}>${esc(c.emoji)} ${esc(c.name)}</option>`).join('');
    return `<section class="card">
      <div class="toolbar" style="margin-bottom:12px">
        <div class="search">${icon('search', 17)}<input class="input" type="search" placeholder="Buscar descrição ou categoria" value="${esc(vs.finQ)}" data-input="fin-q" aria-label="Buscar lançamentos"></div>
        ${ui.seg('fin-type', [['all', 'Todos'], ['income', 'Receitas'], ['expense', 'Despesas']], vs.finType)}
        <select class="input" style="width:auto;min-width:180px" data-change="fin-cat" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option>${catOpts}</select>
      </div>
      <div id="tx-list">${renderTxList(mk)}</div>
    </section>`;
  };

  /* ---------------- Orçamentos ---------------- */
  const renderBudgets = (mk) => {
    const rows = fin.budgetRows(mk);
    const withBudget = rows.filter((r) => r.budget);
    const totalBudget = withBudget.reduce((a, r) => a + r.budget, 0);
    const spentInBudget = withBudget.reduce((a, r) => a + r.spent, 0);
    const st = fin.budgetStatus(spentInBudget, totalBudget);
    const sym = esc(P.currencySymbol());
    const summary = totalBudget
      ? `<div class="grid grid-3">
          <div><div class="stat-label">Orçado</div><div class="stat-value">${P.money(totalBudget)}</div></div>
          <div><div class="stat-label">Gasto nas categorias orçadas</div><div class="stat-value">${P.money(spentInBudget)}</div></div>
          <div><div class="stat-label">${spentInBudget > totalBudget ? 'Excedido' : 'Disponível'}</div><div class="stat-value">${P.money(Math.abs(totalBudget - spentInBudget))}</div></div>
        </div>
        <div class="meter ${st.key} mt"><span style="width:${Math.min(100, st.pct * 100)}%"></span></div>
        <div style="margin-top:6px">${statusBadge(st)} <span class="muted small">· ${P.pct(st.pct)} do orçamento usado</span></div>`
      : '<p class="muted">Digite um limite mensal ao lado de cada categoria. Você verá um aviso quando chegar perto dele.</p>';

    const rowHTML = (r) => `
      <div class="budget-row">
        <div class="budget-info">
          <div class="budget-top">${avatar(r.cat, 32)}<span class="name">${esc(r.cat.name)}</span></div>
          ${r.budget ? `<div class="meter ${r.status.key}"><span style="width:${Math.min(100, r.status.pct * 100)}%"></span></div>` : ''}
          <div class="budget-foot">${r.budget ? statusBadge(r.status) : '<span class="hint">Sem limite definido</span>'}<span class="vals">${P.money(r.spent)}${r.budget ? ` de ${P.money(r.budget)}` : ' gastos'}</span></div>
        </div>
        <div class="budget-input"><span class="cur">${sym}</span><input class="input" inputmode="decimal" placeholder="Limite" value="${P.centsToInput(r.budget)}" data-change="budget-set" data-id="${r.cat.id}" aria-label="Limite mensal de ${esc(r.cat.name)}"></div>
        <button type="button" class="icon-btn" data-action="cat-edit" data-id="${r.cat.id}" aria-label="Editar categoria ${esc(r.cat.name)}">${icon('edit', 17)}</button>
      </div>`;

    const incomeCats = fin.cats('income').map((c) => `
      <div class="budget-row" style="grid-template-columns:minmax(0,1fr) 36px"><div class="budget-top" style="margin:0">${avatar(c, 32)}<span class="name">${esc(c.name)}</span><span class="vals">${P.money(fin.txOf(mk).filter((t) => t.category === c.id).reduce((a, t) => a + t.amount, 0))}</span></div>
      <button type="button" class="icon-btn" data-action="cat-edit" data-id="${c.id}" aria-label="Editar categoria ${esc(c.name)}">${icon('edit', 17)}</button></div>`).join('');

    return `
      <section class="card">${summary}</section>
      <div class="grid mt">
        <section class="card"><div class="card-head"><h3>Limites por categoria de despesa</h3><button type="button" class="btn btn-sm" data-action="cat-new" data-type="expense">${icon('plus', 15)} Categoria</button></div>
          ${rows.map(rowHTML).join('')}</section>
        <section class="card"><div class="card-head"><h3>Categorias de receita</h3><button type="button" class="btn btn-sm" data-action="cat-new" data-type="income">${icon('plus', 15)} Categoria</button></div>
          ${incomeCats}</section>
      </div>`;
  };

  /* ---------------- Metas ---------------- */
  const renderGoals = () => {
    const goals = S().goals;
    const today = P.todayKey();
    const cards = goals.map((g) => {
      const pct = g.target ? Math.min(1, g.saved / g.target) : 0;
      const left = Math.max(0, g.target - g.saved);
      let plan = '';
      if (left === 0) plan = '🎉 Meta atingida!';
      else if (g.deadline && g.deadline > today) {
        const months = Math.max(1, P.monthsBetween(today, g.deadline));
        plan = `Guardando ${P.money(Math.ceil(left / months))}/mês você chega lá até ${P.fmtDate(g.deadline)}.`;
      } else if (g.deadline) plan = `O prazo (${P.fmtDate(g.deadline)}) já passou — ajuste a meta.`;
      else plan = `Faltam ${P.money(left)}.`;
      return `<article class="card goal-card">
        <div class="goal-top"><div class="rc-emoji">${esc(g.emoji || '🎯')}</div>
          <div class="grow"><h4>${esc(g.name)}</h4><p class="muted small">${g.deadline ? 'Até ' + P.fmtDate(g.deadline) : 'Sem prazo'}</p></div>
          <button type="button" class="icon-btn" data-action="goal-edit" data-id="${g.id}" aria-label="Editar meta">${icon('edit', 17)}</button></div>
        <div class="goal-nums"><span><strong>${P.money(g.saved)}</strong> de ${P.money(g.target)}</span><span>${P.pct(pct)}</span></div>
        <div class="meter${left === 0 ? ' good' : ''}"><span style="width:${pct * 100}%"></span></div>
        <p class="small muted">${plan}</p>
        <div class="goal-actions"><button type="button" class="btn btn-sm btn-primary" data-action="goal-move" data-id="${g.id}" data-dir="in">${icon('plus', 15)} Guardar</button>
          <button type="button" class="btn btn-sm" data-action="goal-move" data-id="${g.id}" data-dir="out">${icon('minus', 15)} Retirar</button></div>
      </article>`;
    }).join('');
    const totalSaved = goals.reduce((a, g) => a + g.saved, 0);
    return `
      <div class="section-head"><div><h3>Metas de economia</h3><p class="muted small">${goals.length ? `Total guardado: ${P.money(totalSaved)}` : 'Defina objetivos e acompanhe quanto falta.'}</p></div>
        <button type="button" class="btn btn-primary" data-action="goal-new">${icon('plus', 18)} Nova meta</button></div>
      ${goals.length ? `<div class="grid grid-auto">${cards}</div>` : `<div class="card">${ui.empty('🎯', 'Nenhuma meta ainda', 'Reserva de emergência, viagem, um curso… comece por uma.', `<button type="button" class="btn btn-primary" data-action="goal-new">Criar meta</button>`)}</div>`}`;
  };

  /* ---------------- View ---------------- */
  P.views.finance = {
    render() {
      const vs = P.vs;
      const mk = vs.finMonth;
      const tab = vs.finTab;
      const stepper = tab !== 'metas' ? `
        <div class="stepper">
          <button type="button" class="icon-btn" data-action="fin-month" data-delta="-1" aria-label="Mês anterior">${icon('left')}</button>
          <button type="button" class="btn btn-ghost stepper-label" data-action="fin-month-now" title="Voltar para o mês atual">${P.fmtMonth(mk)}</button>
          <button type="button" class="icon-btn" data-action="fin-month" data-delta="1" aria-label="Próximo mês">${icon('right')}</button>
        </div>` : '';
      const body = tab === 'lancamentos' ? renderTransactions(mk) : tab === 'orcamentos' ? renderBudgets(mk) : tab === 'metas' ? renderGoals() : renderSummary(mk);
      return `<div class="page">
        <header class="page-head">
          <div><h1 class="page-title">Finanças</h1><p class="page-sub">Receitas, despesas, orçamentos e metas</p></div>
          <div class="head-actions">
            <button type="button" class="btn" data-action="tx-new" data-type="income">${icon('plus', 18)} Receita</button>
            <button type="button" class="btn btn-primary" data-action="tx-new" data-type="expense">${icon('minus', 18)} Despesa</button>
          </div>
        </header>
        <div class="toolbar">${ui.seg('fin-tab', [['resumo', 'Resumo'], ['lancamentos', 'Lançamentos'], ['orcamentos', 'Orçamentos'], ['metas', 'Metas']], tab)}${stepper}</div>
        ${body}
      </div>`;
    },
  };

  /* ---------------- Modal de lançamento ---------------- */
  const catChips = (type, selected) => {
    const cats = fin.cats(type);
    const sel = cats.some((c) => c.id === selected) ? selected : (cats[0] && cats[0].id) || '';
    return ui.chipPicker('category', cats.map((c) => ({ value: c.id, label: `${esc(c.emoji)} ${esc(c.name)}` })), sel);
  };

  P.fin.txModal = (tx, defaults = {}) => {
    const isNew = !tx;
    const vsMonth = P.vs.finMonth;
    const defDate = vsMonth === P.thisMonth() ? P.todayKey() : `${vsMonth}-01`;
    const t = tx || { type: defaults.type || 'expense', amount: 0, desc: '', category: '', date: defDate };
    const rule = t.recurringId ? S().recurring.find((r) => r.id === t.recurringId) : null;
    ui.modal({
      title: isNew ? 'Novo lançamento' : 'Editar lançamento',
      body: `
        <div class="field"><div class="seg type-seg" data-m="type">
          <button type="button" data-type="expense" class="${t.type === 'expense' ? 'active' : ''}">Despesa</button>
          <button type="button" data-type="income" class="${t.type === 'income' ? 'active' : ''}">Receita</button>
        </div><input type="hidden" name="type" value="${t.type}"></div>
        <div class="field"><label for="t-amount">Valor (${esc(P.currencySymbol())})</label>
          <input id="t-amount" class="input big" name="amount" inputmode="decimal" placeholder="0,00" value="${P.centsToInput(t.amount)}" autocomplete="off" autofocus></div>
        <div class="field"><label for="t-desc">Descrição</label>
          <input id="t-desc" class="input" name="desc" value="${esc(t.desc)}" placeholder="Ex.: Supermercado, Salário…" maxlength="80" autocomplete="off"></div>
        <div class="field"><span class="label">Categoria</span><div data-m="cats">${catChips(t.type, t.category)}</div></div>
        <div class="field-row">
          <div class="field"><label for="t-date">Data</label><input id="t-date" type="date" class="input" name="date" value="${t.date}"></div>
          <div class="field"><span class="label">Repetir todo mês</span>
            <label class="switch" style="margin-top:8px"><input type="checkbox" name="repeat" ${rule ? 'checked' : ''} aria-label="Repetir todo mês"><span></span></label></div>
        </div>
        <p class="hint">${rule ? 'Este lançamento se repete todo mês. Alterações valem para os próximos meses; desmarque para parar de repetir.' : 'Use "Repetir todo mês" para salário, aluguel, assinaturas…'}</p>`,
      foot: `${isNew ? '' : `<button type="button" class="btn btn-danger" data-m="delete">${icon('trash', 16)} Excluir</button>`}<span class="spacer"></span>
        <button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-primary">${isNew ? 'Adicionar' : 'Salvar'}</button>`,
      onMount(f, api) {
        const typeInput = f.elements.namedItem('type');
        f.querySelector('[data-m=type]').addEventListener('click', (e) => {
          const b = e.target.closest('[data-type]');
          if (!b) return;
          typeInput.value = b.dataset.type;
          P.$$('[data-type]', f.querySelector('[data-m=type]')).forEach((x) => x.classList.toggle('active', x === b));
          f.querySelector('[data-m=cats]').innerHTML = catChips(b.dataset.type, '');
        });
        const amt = f.elements.namedItem('amount');
        amt.addEventListener('blur', () => {
          const c = P.parseMoney(amt.value);
          if (!Number.isNaN(c)) amt.value = P.centsToInput(c);
        });
        const del = f.querySelector('[data-m=delete]');
        if (del) del.addEventListener('click', () => {
          api.close();
          ui.removeWithUndo('Lançamento excluído', (s) => { s.transactions = s.transactions.filter((x) => x.id !== t.id); });
        });
      },
      onSubmit(f, api) {
        const el = (n) => f.elements.namedItem(n);
        const amount = P.parseMoney(el('amount').value);
        if (!amount || Number.isNaN(amount)) { el('amount').classList.add('invalid'); el('amount').focus(); ui.toast('Informe um valor maior que zero.'); return; }
        const type = el('type').value;
        const category = el('category').value;
        const date = el('date').value || P.todayKey();
        const desc = el('desc').value.trim() || fin.cat(category).name;
        const repeat = el('repeat').checked;
        P.store.update((s) => {
          let target;
          if (isNew) {
            target = { id: P.uid(), createdAt: Date.now() };
            s.transactions.push(target);
          } else {
            target = s.transactions.find((x) => x.id === t.id);
          }
          Object.assign(target, { type, amount, desc, category, date });
          const existing = target.recurringId ? s.recurring.find((r) => r.id === target.recurringId) : null;
          if (repeat && existing) {
            Object.assign(existing, { type, amount, desc, category, day: Number(date.slice(8, 10)) });
          } else if (repeat && !existing) {
            const r = { id: P.uid(), type, amount, desc, category, day: Number(date.slice(8, 10)), start: P.monthOf(date), last: P.monthOf(date) };
            s.recurring.push(r);
            target.recurringId = r.id;
          } else if (!repeat && existing) {
            s.recurring = s.recurring.filter((r) => r.id !== existing.id);
            s.transactions.forEach((x) => { if (x.recurringId === existing.id) delete x.recurringId; });
          }
        });
        if (repeat) { fin.applyRecurring(); P.store.emit(); }
        api.close();
        if (isNew && P.monthOf(date) !== P.vs.finMonth && P.route() === 'financas') {
          P.vs.finMonth = P.monthOf(date);
          P.render();
        }
        ui.toast(isNew ? `${type === 'income' ? 'Receita' : 'Despesa'} de ${P.money(amount)} adicionada` : 'Lançamento atualizado');
      },
    });
  };

  /* ---------------- Modal de categoria ---------------- */
  P.fin.catModal = (cat, type) => {
    const isNew = !cat;
    const c = cat || { name: '', emoji: type === 'income' ? '💰' : '📦', color: '#257de0', type, budget: 0 };
    ui.modal({
      title: isNew ? `Nova categoria de ${c.type === 'income' ? 'receita' : 'despesa'}` : 'Editar categoria',
      body: `
        <div class="field"><label for="c-name">Nome</label><input id="c-name" class="input" name="name" value="${esc(c.name)}" maxlength="40" placeholder="Ex.: Pets" autocomplete="off"></div>
        <div class="field"><span class="label">Ícone</span>${ui.emojiPicker('emoji', c.emoji, ui.CAT_EMOJIS.includes(c.emoji) ? ui.CAT_EMOJIS : [c.emoji].concat(ui.CAT_EMOJIS))}</div>
        <div class="field"><span class="label">Cor</span>${ui.colorPicker('color', c.color)}</div>
        ${c.type === 'expense' ? `<div class="field"><label for="c-budget">Limite mensal (${esc(P.currencySymbol())}) <span class="hint">(opcional)</span></label><input id="c-budget" class="input" name="budget" inputmode="decimal" value="${P.centsToInput(c.budget)}" placeholder="Sem limite"></div>` : ''}`,
      foot: `${isNew ? '' : `<button type="button" class="btn btn-danger" data-m="delete">${icon('trash', 16)} Excluir</button>`}<span class="spacer"></span>
        <button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-primary">${isNew ? 'Criar' : 'Salvar'}</button>`,
      onMount(f, api) {
        const del = f.querySelector('[data-m=delete]');
        if (del) del.addEventListener('click', async () => {
          const same = fin.cats(c.type).filter((x) => x.id !== c.id);
          if (!same.length) { ui.toast('É preciso manter pelo menos uma categoria deste tipo.'); return; }
          const fallback = same.find((x) => /^outr/i.test(x.name)) || same[0];
          api.close();
          const ok = await ui.confirm({ title: 'Excluir categoria?', message: `Os lançamentos de "${c.name}" serão movidos para "${fallback.name}".`, ok: 'Excluir', danger: true });
          if (!ok) return;
          ui.removeWithUndo('Categoria excluída', (s) => {
            s.categories = s.categories.filter((x) => x.id !== c.id);
            s.transactions.forEach((t) => { if (t.category === c.id) t.category = fallback.id; });
            s.recurring.forEach((r) => { if (r.category === c.id) r.category = fallback.id; });
          });
        });
      },
      onSubmit(f, api) {
        const el = (n) => f.elements.namedItem(n);
        const name = el('name').value.trim();
        if (!name) { el('name').classList.add('invalid'); el('name').focus(); return; }
        const budgetEl = el('budget');
        const budget = budgetEl ? (P.parseMoney(budgetEl.value) || 0) : 0;
        const data = { name, emoji: el('emoji').value, color: el('color').value, budget };
        P.store.update((s) => {
          if (isNew) s.categories.push(Object.assign({ id: P.uid(), type: c.type }, data));
          else Object.assign(s.categories.find((x) => x.id === c.id) || {}, data);
        });
        api.close();
        ui.toast(isNew ? 'Categoria criada' : 'Categoria atualizada');
      },
    });
  };

  /* ---------------- Modais de metas ---------------- */
  P.fin.goalModal = (goal) => {
    const isNew = !goal;
    const g = goal || { name: '', emoji: '🛟', target: 0, saved: 0, deadline: '' };
    ui.modal({
      title: isNew ? 'Nova meta' : 'Editar meta',
      body: `
        <div class="field"><label for="g-name">Nome da meta</label><input id="g-name" class="input" name="name" value="${esc(g.name)}" maxlength="60" placeholder="Ex.: Reserva de emergência" autocomplete="off"></div>
        <div class="field"><span class="label">Ícone</span>${ui.emojiPicker('emoji', g.emoji || '🎯', ui.GOAL_EMOJIS.includes(g.emoji) ? ui.GOAL_EMOJIS : [g.emoji || '🎯'].concat(ui.GOAL_EMOJIS))}</div>
        <div class="field-row">
          <div class="field"><label for="g-target">Valor da meta</label><input id="g-target" class="input" name="target" inputmode="decimal" value="${P.centsToInput(g.target)}" placeholder="0,00"></div>
          <div class="field"><label for="g-saved">Já guardado</label><input id="g-saved" class="input" name="saved" inputmode="decimal" value="${P.centsToInput(g.saved)}" placeholder="0,00"></div>
        </div>
        <div class="field"><label for="g-deadline">Prazo <span class="hint">(opcional)</span></label><input id="g-deadline" type="date" class="input" name="deadline" value="${g.deadline || ''}"></div>`,
      foot: `${isNew ? '' : `<button type="button" class="btn btn-danger" data-m="delete">${icon('trash', 16)} Excluir</button>`}<span class="spacer"></span>
        <button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-primary">${isNew ? 'Criar meta' : 'Salvar'}</button>`,
      onMount(f, api) {
        const del = f.querySelector('[data-m=delete]');
        if (del) del.addEventListener('click', () => {
          api.close();
          ui.removeWithUndo('Meta excluída', (s) => { s.goals = s.goals.filter((x) => x.id !== g.id); });
        });
      },
      onSubmit(f, api) {
        const el = (n) => f.elements.namedItem(n);
        const name = el('name').value.trim();
        const target = P.parseMoney(el('target').value);
        if (!name) { el('name').classList.add('invalid'); el('name').focus(); return; }
        if (!target || Number.isNaN(target)) { el('target').classList.add('invalid'); el('target').focus(); return; }
        const data = { name, emoji: el('emoji').value, target, saved: P.parseMoney(el('saved').value) || 0, deadline: el('deadline').value };
        P.store.update((s) => {
          if (isNew) s.goals.push(Object.assign({ id: P.uid() }, data));
          else Object.assign(s.goals.find((x) => x.id === g.id) || {}, data);
        });
        api.close();
        ui.toast(isNew ? 'Meta criada' : 'Meta atualizada');
      },
    });
  };

  P.fin.goalMoveModal = (g, dir) => {
    const inDir = dir === 'in';
    ui.modal({
      title: inDir ? `Guardar em "${g.name}"` : `Retirar de "${g.name}"`,
      body: `<div class="field"><label for="m-amount">Valor (${esc(P.currencySymbol())})</label><input id="m-amount" class="input big" name="amount" inputmode="decimal" placeholder="0,00" autocomplete="off"></div>
        <p class="hint">Guardado até agora: ${P.money(g.saved)} de ${P.money(g.target)}.</p>`,
      foot: `<span class="spacer"></span><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-primary">${inDir ? 'Guardar' : 'Retirar'}</button>`,
      onSubmit(f, api) {
        const v = P.parseMoney(f.elements.namedItem('amount').value);
        if (!v || Number.isNaN(v)) { f.elements.namedItem('amount').classList.add('invalid'); return; }
        let reached = false;
        P.store.update((s) => {
          const goal = s.goals.find((x) => x.id === g.id);
          if (!goal) return;
          const before = goal.saved;
          goal.saved = Math.max(0, goal.saved + (inDir ? v : -v));
          reached = before < goal.target && goal.saved >= goal.target;
        });
        api.close();
        ui.toast(reached ? `🎉 Parabéns! Você atingiu a meta "${g.name}"!` : inDir ? `${P.money(v)} guardados` : `${P.money(v)} retirados`);
      },
    });
  };

  /* ---------------- Ações ---------------- */
  Object.assign(P.actions, {
    'fin-tab': (el) => { P.vs.finTab = el.dataset.value; P.go('financas'); P.render(); },
    'fin-month': (el) => { P.vs.finMonth = P.addMonths(P.vs.finMonth, Number(el.dataset.delta)); P.render(); },
    'fin-month-now': () => { P.vs.finMonth = P.thisMonth(); P.render(); },
    'fin-type': (el) => { P.vs.finType = el.dataset.value; P.vs.finCat = ''; P.render(); },
    'fin-cat': (el) => { P.vs.finCat = el.value; P.render(); },
    'fin-q': (el) => {
      P.vs.finQ = el.value;
      const list = document.getElementById('tx-list');
      if (list) list.innerHTML = renderTxList(P.vs.finMonth);
    },
    'tx-new': (el) => P.fin.txModal(null, { type: el.dataset.type || 'expense' }),
    'tx-edit': (el) => {
      const t = S().transactions.find((x) => x.id === el.dataset.id);
      if (t) P.fin.txModal(t);
    },
    'budget-set': (el) => {
      const v = el.value.trim() ? P.parseMoney(el.value) : 0;
      if (Number.isNaN(v)) { el.classList.add('invalid'); return; }
      P.store.update((s) => {
        const c = s.categories.find((x) => x.id === el.dataset.id);
        if (c) c.budget = v;
      });
    },
    'cat-new': (el) => P.fin.catModal(null, el.dataset.type),
    'cat-edit': (el) => {
      const c = S().categories.find((x) => x.id === el.dataset.id);
      if (c) P.fin.catModal(c);
    },
    'goal-new': () => P.fin.goalModal(null),
    'goal-edit': (el) => {
      const g = S().goals.find((x) => x.id === el.dataset.id);
      if (g) P.fin.goalModal(g);
    },
    'goal-move': (el) => {
      const g = S().goals.find((x) => x.id === el.dataset.id);
      if (g) P.fin.goalMoveModal(g, el.dataset.dir);
    },
  });
})(window.P);
