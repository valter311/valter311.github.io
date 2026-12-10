/* Prumo — tela Planner: meu dia, rotinas e progresso */
window.P = window.P || {};
(function (P) {
  'use strict';
  const S = () => P.store.state;
  const { esc, icon } = P;
  const ui = P.ui;
  P.views = P.views || {};
  P.actions = P.actions || {};

  const byTime = (a, b) => (a.time || '99:99').localeCompare(b.time || '99:99');

  P.plan.daysLabel = (days) => {
    const d = days.slice().sort();
    const key = d.join(',');
    if (key === '0,1,2,3,4,5,6') return 'Todos os dias';
    if (key === '1,2,3,4,5') return 'Dias úteis';
    if (key === '0,6') return 'Fim de semana';
    return [1, 2, 3, 4, 5, 6, 0].filter((x) => days.includes(x)).map((x) => P.WEEK_SHORT[x]).join(', ');
  };

  /** Linha de atividade (usada no Planner e no Início) */
  P.plan.rowHTML = (e, k, { compact = false } = {}) => {
    const now = P.plan.isNow(e, k);
    let meta = '';
    if (e.kind === 'routine') {
      meta += `<span class="tag"><i class="dot" style="background:${esc(e.routine.color)}"></i>${esc(e.routine.emoji)} ${esc(e.routine.name)}</span>`;
    } else {
      const label = e.priority === 'alta' ? 'Prioridade alta' : e.priority === 'baixa' ? 'Tarefa · baixa' : 'Tarefa';
      meta += `<span class="tag${e.priority === 'alta' ? ' prio-alta' : ''}">${label}</span>`;
    }
    if (e.duration) meta += `<span>${P.durLabel(e.duration)}</span>`;
    if (e.kind === 'task' && e.task.notes) meta += `<span title="${esc(e.task.notes)}">📝 nota</span>`;
    if (now) meta += '<span class="now-pill">• Agora</span>';
    const editBtn = compact ? '' : e.kind === 'task'
      ? `<button type="button" class="icon-btn" data-action="task-edit" data-id="${e.task.id}" aria-label="Editar tarefa">${icon('edit', 17)}</button>`
      : `<button type="button" class="icon-btn" data-action="routine-edit" data-id="${e.routine.id}" aria-label="Editar rotina">${icon('edit', 17)}</button>`;
    return `<div class="item${e.done ? ' done' : ''}${now ? ' now' : ''}">
      <button type="button" class="check${e.done ? ' on' : ''}" data-action="plan-toggle" data-date="${k}" data-key="${esc(e.key)}" aria-pressed="${e.done}" aria-label="${e.done ? 'Desmarcar' : 'Concluir'}: ${esc(e.title)}">${icon('check', 14, 3)}</button>
      <div class="time">${e.time || '—'}</div>
      <div class="item-main"><div class="item-title">${esc(e.title)}</div><div class="item-meta">${meta}</div></div>
      ${editBtn}
    </div>`;
  };

  /* ---------------- Meu dia ---------------- */
  const renderDay = () => {
    const k = P.vs.plannerDate;
    const rel = P.relDay(k);
    const items = P.plan.itemsFor(k);
    const st = P.plan.stats(k);
    const groups = [
      ['Manhã', (i) => i.time && i.time < '12:00'],
      ['Tarde', (i) => i.time && i.time >= '12:00' && i.time < '18:00'],
      ['Noite', (i) => i.time && i.time >= '18:00'],
      ['Sem horário', (i) => !i.time],
    ];
    const list = items.length
      ? groups.map(([label, fn]) => {
        const g = items.filter(fn);
        return g.length ? `<div class="group-label">${label}</div>${g.map((e) => P.plan.rowHTML(e, k)).join('')}` : '';
      }).join('')
      : ui.empty('🗓️', 'Nada planejado para este dia', 'Adicione uma tarefa acima ou crie uma rotina a partir de um modelo pronto.',
        '<button type="button" class="btn" data-action="plan-tab" data-value="rotinas">Ver modelos de rotina</button>');

    const todaysRoutines = S().routines.filter((r) => r.active && r.days.includes(P.weekday(k)) && !(r.createdAt && k < r.createdAt));
    const routineRows = todaysRoutines.map((r) => {
      const its = items.filter((i) => i.kind === 'routine' && i.routine.id === r.id);
      const done = its.filter((i) => i.done).length;
      const pct = its.length ? done / its.length : 0;
      return `<div style="margin-bottom:12px">
        <div class="budget-top" style="margin-bottom:6px"><span>${esc(r.emoji)}</span><span class="name">${esc(r.name)}</span><span class="vals">${done}/${its.length}</span></div>
        <div class="meter"><span style="width:${pct * 100}%;background:${esc(r.color)}"></span></div>
      </div>`;
    }).join('');
    const streak = P.plan.streak();

    return `<div class="grid grid-main">
      <section class="card">
        <form class="quick-add" data-submit="task-quick" autocomplete="off">
          <input class="input" name="title" placeholder="Adicionar tarefa para ${rel ? rel.toLowerCase() : P.fmtDayShort(k)}…" maxlength="140" aria-label="Nova tarefa">
          <input class="input" type="time" name="time" aria-label="Horário (opcional)" title="Horário (opcional)">
          <button class="btn btn-primary" type="submit">${icon('plus', 18)}<span>Adicionar</span></button>
        </form>
        ${list}
      </section>
      <aside class="grid">
        <div class="card">
          <div class="stat">
            ${ui.ring(st.pct, { size: 112, label: P.pct(st.pct), sub: 'concluído' })}
            <div>
              <div class="stat-label">${rel || P.fmtDayShort(k)}</div>
              <div class="stat-value">${st.done} de ${st.total}</div>
              <div class="stat-sub">atividades concluídas</div>
              <div class="stat-sub" style="margin-top:6px">🔥 ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'}</div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Rotinas ${rel ? 'de ' + rel.toLowerCase() : 'do dia'}</h3><button type="button" class="link" data-action="plan-tab" data-value="rotinas">Gerenciar</button></div>
          ${routineRows || '<p class="muted small">Nenhuma rotina para este dia da semana.</p>'}
        </div>
      </aside>
    </div>`;
  };

  /* ---------------- Rotinas ---------------- */
  const renderRoutines = () => {
    const rs = S().routines;
    const cards = rs.map((r) => {
      const sm = P.plan.routineSummary(r);
      const range = sm.first ? ` · ${sm.first}${sm.last && sm.last !== sm.first ? '–' + sm.last : ''}` : '';
      const its = r.items.slice().sort(byTime);
      return `<article class="card routine-card${r.active ? '' : ' paused'}" style="--c:${esc(r.color)}">
        <div class="rc-head">
          <div class="rc-emoji">${esc(r.emoji)}</div>
          <div style="flex:1;min-width:0"><h4>${esc(r.name)}</h4><p class="muted small">${sm.count} ${sm.count === 1 ? 'etapa' : 'etapas'}${sm.total ? ' · ' + P.durLabel(sm.total) : ''}${range}</p></div>
          <label class="switch" title="${r.active ? 'Ativa — clique para pausar' : 'Pausada — clique para ativar'}"><input type="checkbox" data-change="routine-active" data-id="${r.id}" ${r.active ? 'checked' : ''} aria-label="Rotina ativa"><span></span></label>
        </div>
        <div class="days" aria-label="Dias: ${esc(P.plan.daysLabel(r.days))}">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<span class="day-chip${r.days.includes(d) ? ' on' : ''}" title="${P.WEEK[d]}">${P.WEEK_LETTER[d]}</span>`).join('')}</div>
        <ul class="rc-items">
          ${its.slice(0, 4).map((i) => `<li><span class="t">${i.time || '—'}</span><span>${esc(i.title)}</span></li>`).join('')}
          ${its.length > 4 ? `<li class="muted small">+ ${its.length - 4} ${its.length - 4 === 1 ? 'etapa' : 'etapas'}</li>` : ''}
        </ul>
        <div class="rc-foot">
          <button type="button" class="btn btn-sm" data-action="routine-edit" data-id="${r.id}">${icon('edit', 15)} Editar</button>
          <span class="spacer"></span>
          <button type="button" class="icon-btn" data-action="routine-dup" data-id="${r.id}" title="Duplicar" aria-label="Duplicar rotina">${icon('copy', 17)}</button>
          <button type="button" class="icon-btn danger" data-action="routine-del" data-id="${r.id}" title="Excluir" aria-label="Excluir rotina">${icon('trash', 17)}</button>
        </div>
      </article>`;
    }).join('');

    const tpls = P.plan.TEMPLATES.map((t, i) => {
      const added = rs.some((r) => r.name === t.name);
      return `<article class="card template-card">
        <div class="rc-emoji">${t.emoji}</div>
        <div class="grow"><h4>${esc(t.name)}</h4><p class="muted small">${esc(t.desc)}</p><p class="hint" style="margin-top:6px">${t.items.length} etapas · ${P.plan.daysLabel(t.days)}</p></div>
        <button type="button" class="btn btn-sm${added ? '' : ' btn-primary'}" data-action="routine-template" data-index="${i}">${added ? 'Adicionar outra' : 'Adicionar'}</button>
      </article>`;
    }).join('');

    return `
      <div class="section-head"><div><h3>Minhas rotinas</h3><p class="muted small">Rotinas se repetem nos dias escolhidos e aparecem em "Meu dia".</p></div>
        <button type="button" class="btn btn-primary" data-action="routine-new">${icon('plus', 18)} Nova rotina</button></div>
      ${rs.length ? `<div class="grid grid-auto">${cards}</div>` : `<div class="card">${ui.empty('🧭', 'Você ainda não tem rotinas', 'Crie a sua do zero ou comece por um dos modelos abaixo.')}</div>`}
      <div class="section-head mt-lg"><div><h3>${icon('sparkle', 18)} Modelos prontos</h3><p class="muted small">Adicione com um clique e personalize como quiser.</p></div></div>
      <div class="grid grid-auto">${tpls}</div>`;
  };

  /* ---------------- Progresso ---------------- */
  const renderProgress = () => {
    const today = P.todayKey();
    const days = Array.from({ length: 14 }, (_, i) => P.addDays(today, i - 13));
    const stats = days.map((k) => Object.assign({ k }, P.plan.stats(k)));
    const week = stats.slice(-7).filter((s) => s.total);
    const avg = week.length ? week.reduce((a, s) => a + s.pct, 0) / week.length : 0;
    const streak = P.plan.streak();
    const focusWeek = P.focus.weekMinutes();
    const from = P.addDays(today, -6);
    const tasksDone = S().tasks.filter((t) => t.done && t.date >= from && t.date <= today).length;

    const groups = stats.map((s) => ({
      label: P.parseKey(s.k).getDate() + '',
      current: s.k === today,
      values: [s.pct * 100],
      tip: `${P.fmtDayShort(s.k)}\n${s.total ? `${P.pct(s.pct)} concluído (${s.done} de ${s.total})` : 'Sem atividades'}`,
    }));
    const chart = ui.columns(groups, [{ color: 'var(--accent)', name: 'Conclusão' }], { max: 100, fmtTick: (v) => `${Math.round(v)}%` });
    const table = ui.tableView(['Dia', 'Concluídas', 'Total', '%'], stats.map((s) => [P.fmtDayShort(s.k), s.done, s.total, s.total ? P.pct(s.pct) : '—']));

    const perRoutine = S().routines.filter((r) => r.active).map((r) => {
      let done = 0, total = 0;
      for (let i = 0; i < 7; i++) {
        const k = P.addDays(today, -i);
        P.plan.itemsFor(k).forEach((it) => {
          if (it.kind === 'routine' && it.routine.id === r.id) { total++; if (it.done) done++; }
        });
      }
      const pct = total ? done / total : 0;
      return `<div style="margin-bottom:14px">
        <div class="budget-top" style="margin-bottom:6px"><span>${esc(r.emoji)}</span><span class="name">${esc(r.name)}</span><span class="vals">${total ? P.pct(pct) : '—'}</span></div>
        <div class="meter"><span style="width:${pct * 100}%;background:${esc(r.color)}"></span></div>
      </div>`;
    }).join('');

    return `
      <div class="grid grid-3">
        <div class="card"><div class="stat-label">${icon('flame', 16)} Sequência</div><div class="stat-value">${streak} ${streak === 1 ? 'dia' : 'dias'}</div><div class="stat-sub">seguidos com 70% ou mais concluído</div></div>
        <div class="card"><div class="stat-label">${icon('circleCheck', 16)} Conclusão média</div><div class="stat-value">${week.length ? P.pct(avg) : '—'}</div><div class="stat-sub">nos últimos 7 dias · ${tasksDone} ${tasksDone === 1 ? 'tarefa concluída' : 'tarefas concluídas'}</div></div>
        <div class="card"><div class="stat-label">${icon('timer', 16)} Foco na semana</div><div class="stat-value">${P.durLabel(focusWeek) || '0 min'}</div><div class="stat-sub">em sessões Pomodoro</div></div>
      </div>
      <div class="grid grid-main mt">
        <section class="card"><div class="card-head"><h3>Conclusão diária — últimos 14 dias</h3></div>${chart}${table}</section>
        <section class="card"><div class="card-head"><h3>Por rotina — últimos 7 dias</h3></div>${perRoutine || '<p class="muted small">Nenhuma rotina ativa.</p>'}</section>
      </div>`;
  };

  P.views.planner = {
    render() {
      const tab = P.vs.plannerTab;
      const k = P.vs.plannerDate;
      const rel = P.relDay(k);
      const stepper = tab === 'dia' ? `
        <div class="stepper">
          <button type="button" class="icon-btn" data-action="plan-day" data-delta="-1" aria-label="Dia anterior">${icon('left')}</button>
          <button type="button" class="btn btn-ghost stepper-label" data-action="plan-today" title="Voltar para hoje">${rel ? rel + ' · ' : ''}${P.fmtDayShort(k)}</button>
          <button type="button" class="icon-btn" data-action="plan-day" data-delta="1" aria-label="Próximo dia">${icon('right')}</button>
        </div>` : '';
      const body = tab === 'rotinas' ? renderRoutines() : tab === 'progresso' ? renderProgress() : renderDay();
      return `<div class="page">
        <header class="page-head">
          <div><h1 class="page-title">Planner</h1><p class="page-sub">Rotinas personalizadas e tarefas do dia</p></div>
          <div class="head-actions">
            <button type="button" class="btn" data-action="routine-new">${icon('repeat', 18)} Nova rotina</button>
            <button type="button" class="btn btn-primary" data-action="task-new" data-date="${k}">${icon('plus', 18)} Nova tarefa</button>
          </div>
        </header>
        <div class="toolbar">${ui.seg('plan-tab', [['dia', 'Meu dia'], ['rotinas', 'Rotinas'], ['progresso', 'Progresso']], tab)}${stepper}</div>
        ${body}
      </div>`;
    },
  };

  /* ---------------- Modais ---------------- */
  P.plan.taskModal = (task, defaults = {}) => {
    const isNew = !task;
    const t = task || { title: '', date: defaults.date || P.todayKey(), time: '', priority: 'media', notes: '' };
    ui.modal({
      title: isNew ? 'Nova tarefa' : 'Editar tarefa',
      body: `
        <div class="field"><label for="f-title">O que precisa ser feito?</label>
          <input id="f-title" class="input" name="title" value="${esc(t.title)}" placeholder="Ex.: Revisar relatório mensal" maxlength="140" autocomplete="off"></div>
        <div class="field-row">
          <div class="field"><label for="f-date">Data</label><input id="f-date" type="date" class="input" name="date" value="${t.date}"></div>
          <div class="field"><label for="f-time">Horário <span class="hint">(opcional)</span></label><input id="f-time" type="time" class="input" name="time" value="${t.time || ''}"></div>
        </div>
        <div class="field"><span class="label">Prioridade</span>${ui.chipPicker('priority', [{ value: 'baixa', label: 'Baixa' }, { value: 'media', label: 'Média' }, { value: 'alta', label: '🔴 Alta' }], t.priority || 'media')}</div>
        <div class="field"><label for="f-notes">Anotações</label><textarea id="f-notes" class="input" name="notes" rows="2" placeholder="Detalhes, links, etc.">${esc(t.notes || '')}</textarea></div>`,
      foot: `${isNew ? '' : `<button type="button" class="btn btn-danger" data-m="delete">${icon('trash', 16)} Excluir</button>`}<span class="spacer"></span>
        <button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-primary">${isNew ? 'Adicionar' : 'Salvar'}</button>`,
      onMount(f, api) {
        const del = f.querySelector('[data-m=delete]');
        if (del) del.addEventListener('click', () => {
          api.close();
          ui.removeWithUndo('Tarefa excluída', (s) => { s.tasks = s.tasks.filter((x) => x.id !== t.id); });
        });
      },
      onSubmit(f, api) {
        const el = (n) => f.elements.namedItem(n);
        const title = el('title').value.trim();
        if (!title) { el('title').classList.add('invalid'); el('title').focus(); return; }
        const data = { title, date: el('date').value || P.todayKey(), time: el('time').value, priority: el('priority').value || 'media', notes: el('notes').value.trim() };
        P.store.update((s) => {
          if (isNew) s.tasks.push(Object.assign({ id: P.uid(), done: false, createdAt: Date.now() }, data));
          else Object.assign(s.tasks.find((x) => x.id === t.id) || {}, data);
        });
        api.close();
        ui.toast(isNew ? `Tarefa adicionada para ${(P.relDay(data.date) || P.fmtDayShort(data.date)).toLowerCase()}` : 'Tarefa atualizada');
      },
    });
  };

  P.plan.routineModal = (routine) => {
    const isNew = !routine;
    const r = routine
      ? JSON.parse(JSON.stringify(routine))
      : { name: '', emoji: '🎯', color: '#6a4ce2', days: [1, 2, 3, 4, 5], items: [{ id: '', time: '08:00', title: '', duration: 25 }] };
    const stepRow = (it) => `
      <div class="step-row" data-id="${esc(it.id || '')}">
        <input type="time" class="input" name="s-time" value="${esc(it.time || '')}" aria-label="Horário">
        <input class="input" name="s-title" value="${esc(it.title || '')}" placeholder="Descreva a etapa" maxlength="120" aria-label="Etapa">
        <input type="number" class="input" name="s-dur" min="0" max="720" step="5" value="${it.duration || ''}" placeholder="min" aria-label="Duração em minutos">
        <button type="button" class="icon-btn danger" data-m="rm-step" aria-label="Remover etapa">${icon('x', 16)}</button>
      </div>`;

    ui.modal({
      title: isNew ? 'Nova rotina' : 'Editar rotina',
      wide: true,
      body: `
        <div class="field"><label for="r-name">Nome da rotina</label>
          <input id="r-name" class="input" name="name" value="${esc(r.name)}" placeholder="Ex.: Manhã produtiva" maxlength="60" autocomplete="off"></div>
        <div class="field"><span class="label">Ícone</span>${ui.emojiPicker('emoji', r.emoji)}</div>
        <div class="field"><span class="label">Cor</span>${ui.colorPicker('color', r.color)}</div>
        <div class="field"><span class="label">Repetir em</span>${ui.dayPicker('days', r.days)}
          <div class="inline-actions">
            <button type="button" class="btn btn-sm" data-m="days" data-days="0,1,2,3,4,5,6">Todos os dias</button>
            <button type="button" class="btn btn-sm" data-m="days" data-days="1,2,3,4,5">Dias úteis</button>
            <button type="button" class="btn btn-sm" data-m="days" data-days="0,6">Fim de semana</button>
          </div></div>
        <div class="field"><span class="label">Etapas</span>
          <div class="step-head"><span>Horário</span><span>Atividade</span><span>Minutos</span><span></span></div>
          <div class="steps-editor" data-steps>${r.items.slice().sort(byTime).map(stepRow).join('')}</div>
          <div class="inline-actions"><button type="button" class="btn btn-sm" data-m="add-step">${icon('plus', 15)} Adicionar etapa</button></div>
          <p class="hint" style="margin-top:6px">Dica: o horário é opcional. Etapas sem horário aparecem no fim do dia.</p>
        </div>`,
      foot: `${isNew ? '' : `<button type="button" class="btn btn-danger" data-m="delete">${icon('trash', 16)} Excluir</button>`}<span class="spacer"></span>
        <button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-primary">${isNew ? 'Criar rotina' : 'Salvar'}</button>`,
      onMount(f, api) {
        const steps = f.querySelector('[data-steps]');
        f.addEventListener('click', (e) => {
          const b = e.target.closest('[data-m]');
          if (!b) return;
          const m = b.dataset.m;
          if (m === 'add-step') {
            const rows = P.$$('.step-row', steps);
            const last = rows[rows.length - 1];
            let time = '';
            if (last) {
              const lt = P.timeToMin(last.querySelector('[name=s-time]').value);
              const ld = Number(last.querySelector('[name=s-dur]').value) || 0;
              if (lt != null) time = P.minToTime(lt + ld);
            }
            steps.insertAdjacentHTML('beforeend', stepRow({ time, title: '', duration: '' }));
            steps.lastElementChild.querySelector('[name=s-title]').focus();
          } else if (m === 'rm-step') {
            const row = b.closest('.step-row');
            if (P.$$('.step-row', steps).length > 1) row.remove();
            else P.$$('input', row).forEach((i) => { i.value = ''; });
          } else if (m === 'days') {
            const set = b.dataset.days.split(',');
            const group = f.querySelector('[data-picker=days]');
            P.$$('[data-pick]', group).forEach((x) => x.classList.toggle('active', set.includes(x.dataset.pick)));
            group.querySelector('input').value = b.dataset.days;
          } else if (m === 'delete') {
            api.close();
            ui.removeWithUndo('Rotina excluída', (s) => { s.routines = s.routines.filter((x) => x.id !== r.id); });
          }
        });
      },
      onSubmit(f, api) {
        const el = (n) => f.elements.namedItem(n);
        const name = el('name').value.trim();
        if (!name) { el('name').classList.add('invalid'); el('name').focus(); return; }
        const days = el('days').value.split(',').filter((x) => x !== '').map(Number);
        if (!days.length) { ui.toast('Escolha pelo menos um dia da semana.'); return; }
        const items = P.$$('.step-row', f).map((row) => ({
          id: row.dataset.id || P.uid(),
          time: row.querySelector('[name=s-time]').value,
          title: row.querySelector('[name=s-title]').value.trim(),
          duration: Math.max(0, Number(row.querySelector('[name=s-dur]').value) || 0),
        })).filter((i) => i.title).sort(byTime);
        if (!items.length) { ui.toast('Adicione pelo menos uma etapa.'); return; }
        const data = { name, emoji: el('emoji').value || '🎯', color: el('color').value || '#6a4ce2', days, items };
        P.store.update((s) => {
          if (isNew) s.routines.push(Object.assign({ id: P.uid(), active: true, createdAt: P.todayKey() }, data));
          else Object.assign(s.routines.find((x) => x.id === r.id) || {}, data);
        });
        api.close();
        ui.toast(isNew ? 'Rotina criada! Ela já aparece em "Meu dia".' : 'Rotina atualizada');
      },
    });
  };

  /* ---------------- Ações ---------------- */
  Object.assign(P.actions, {
    'plan-tab': (el) => { P.vs.plannerTab = el.dataset.value; P.render(); },
    'plan-day': (el) => { P.vs.plannerDate = P.addDays(P.vs.plannerDate, Number(el.dataset.delta)); P.render(); },
    'plan-today': () => { P.vs.plannerDate = P.todayKey(); P.render(); },
    'plan-toggle': (el) => P.plan.toggle(el.dataset.date, el.dataset.key),
    'task-new': (el) => P.plan.taskModal(null, { date: el.dataset.date || P.todayKey() }),
    'task-edit': (el) => {
      const t = S().tasks.find((x) => x.id === el.dataset.id);
      if (t) P.plan.taskModal(t);
    },
    'task-quick': (form) => {
      const title = form.elements.namedItem('title').value.trim();
      if (!title) { form.elements.namedItem('title').focus(); return; }
      const time = form.elements.namedItem('time').value;
      P.store.update((s) => s.tasks.push({ id: P.uid(), title, date: P.vs.plannerDate, time, priority: 'media', done: false, notes: '', createdAt: Date.now() }));
      const input = document.querySelector('.quick-add input[name=title]');
      if (input) input.focus();
    },
    'routine-new': () => P.plan.routineModal(null),
    'routine-edit': (el) => {
      const r = S().routines.find((x) => x.id === el.dataset.id);
      if (r) P.plan.routineModal(r);
    },
    'routine-dup': (el) => {
      const r = S().routines.find((x) => x.id === el.dataset.id);
      if (!r) return;
      P.store.update((s) => {
        const copy = JSON.parse(JSON.stringify(r));
        copy.id = P.uid();
        copy.name = r.name + ' (cópia)';
        copy.createdAt = P.todayKey();
        copy.items.forEach((i) => { i.id = P.uid(); });
        s.routines.splice(s.routines.indexOf(r) + 1, 0, copy);
      });
      ui.toast('Rotina duplicada');
    },
    'routine-del': (el) => {
      const r = S().routines.find((x) => x.id === el.dataset.id);
      if (r) ui.removeWithUndo(`Rotina "${r.name}" excluída`, (s) => { s.routines = s.routines.filter((x) => x.id !== r.id); });
    },
    'routine-template': (el) => {
      const t = P.plan.TEMPLATES[Number(el.dataset.index)];
      P.store.update((s) => s.routines.push(P.plan.fromTemplate(t)));
      ui.toast(`"${t.name}" adicionada às suas rotinas`);
    },
    'routine-active': (el) => {
      P.store.update((s) => {
        const r = s.routines.find((x) => x.id === el.dataset.id);
        if (r) r.active = el.checked;
      });
    },
  });
})(window.P);
