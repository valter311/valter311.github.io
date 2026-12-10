/* Prumo — regras de negócio: planner, finanças, foco, backup */
window.P = window.P || {};
(function (P) {
  'use strict';
  const S = () => P.store.state;

  /* =====================================================
     PLANNER
     ===================================================== */
  const plan = (P.plan = {});

  plan.TEMPLATES = [
    {
      key: 'manha', name: 'Manhã produtiva', emoji: '☀️', color: '#f2a600', days: [1, 2, 3, 4, 5],
      desc: 'Comece o dia com energia e as prioridades claras.',
      items: [['06:30', 'Beber água e arrumar a cama', 5], ['06:40', 'Exercício leve ou alongamento', 20], ['07:10', 'Banho e café da manhã', 30], ['07:45', 'Revisar metas e definir as 3 prioridades do dia', 10], ['08:00', 'Primeira tarefa importante (sem celular)', 90]],
    },
    {
      key: 'foco', name: 'Bloco de foco profundo', emoji: '🎯', color: '#6a4ce2', days: [1, 2, 3, 4, 5],
      desc: 'Pomodoros para o trabalho que exige concentração.',
      items: [['09:30', 'Silenciar notificações e fechar abas', 5], ['09:35', 'Pomodoro 1 — tarefa principal', 25], ['10:00', 'Pausa curta', 5], ['10:05', 'Pomodoro 2', 25], ['10:30', 'Pausa curta', 5], ['10:35', 'Pomodoro 3', 25], ['11:00', 'Pausa longa', 15]],
    },
    {
      key: 'estudo', name: 'Rotina de estudos', emoji: '📚', color: '#00b894', days: [1, 3, 5],
      desc: 'Aprendizado com revisão ativa e resumo.',
      items: [['19:00', 'Revisar anotações da última aula', 15], ['19:15', 'Estudo ativo do conteúdo novo', 45], ['20:00', 'Exercícios ou flashcards', 20], ['20:20', 'Escrever um resumo do que aprendeu', 10]],
    },
    {
      key: 'noite', name: 'Encerramento do dia', emoji: '🌙', color: '#257de0', days: [0, 1, 2, 3, 4, 5, 6],
      desc: 'Feche o dia com calma e prepare o amanhã.',
      items: [['18:00', 'Revisar o que foi concluído hoje', 10], ['18:10', 'Planejar as prioridades de amanhã', 10], ['18:20', 'Organizar mesa e caixa de entrada', 10], ['22:00', 'Desconectar das telas', 0], ['22:15', 'Leitura', 20]],
    },
    {
      key: 'financas', name: 'Revisão financeira semanal', emoji: '💰', color: '#008a17', days: [0],
      desc: 'Lance os gastos e confira os orçamentos.',
      items: [['10:00', 'Lançar os gastos da semana', 15], ['10:15', 'Conferir orçamentos por categoria', 10], ['10:25', 'Separar um valor para as metas', 5]],
    },
  ];

  plan.fromTemplate = (t, createdAt) => ({
    id: P.uid(), name: t.name, emoji: t.emoji, color: t.color, days: t.days.slice(), active: true,
    createdAt: createdAt || P.todayKey(),
    items: t.items.map(([time, title, duration]) => ({ id: P.uid(), time, title, duration })),
  });

  const PRIO = { alta: 0, media: 1, baixa: 2 };

  /** Todas as atividades de um dia (etapas de rotinas + tarefas), ordenadas por horário */
  plan.itemsFor = (k) => {
    const s = S();
    const wd = P.weekday(k);
    const log = s.routineLog[k] || {};
    const out = [];
    for (const r of s.routines) {
      if (!r.active || !r.days.includes(wd) || (r.createdAt && k < r.createdAt)) continue;
      for (const it of r.items) {
        const key = r.id + ':' + it.id;
        out.push({ kind: 'routine', key, routine: r, item: it, title: it.title, time: it.time || '', duration: Number(it.duration) || 0, done: !!log[key], rank: 1 });
      }
    }
    for (const t of s.tasks) {
      if (t.date !== k) continue;
      out.push({ kind: 'task', key: 't:' + t.id, task: t, title: t.title, time: t.time || '', duration: 0, done: !!t.done, priority: t.priority || 'media', rank: PRIO[t.priority || 'media'] });
    }
    out.sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99') || a.rank - b.rank || a.title.localeCompare(b.title));
    return out;
  };

  plan.toggle = (k, key) => {
    P.store.update((s) => {
      if (key.startsWith('t:')) {
        const t = s.tasks.find((x) => x.id === key.slice(2));
        if (t) t.done = !t.done;
      } else {
        const log = s.routineLog[k] || (s.routineLog[k] = {});
        if (log[key]) delete log[key];
        else log[key] = true;
        if (!Object.keys(log).length) delete s.routineLog[k];
      }
    });
  };

  plan.stats = (k) => {
    const items = plan.itemsFor(k);
    const done = items.filter((i) => i.done).length;
    return { total: items.length, done, pct: items.length ? done / items.length : 0 };
  };

  /** Dias seguidos com pelo menos 70% concluído (dias sem atividades não quebram a sequência) */
  plan.STREAK_MIN = 0.7;
  plan.streak = () => {
    let k = P.todayKey();
    let n = 0;
    const today = plan.stats(k);
    if (today.total && today.pct >= plan.STREAK_MIN) n = 1;
    k = P.addDays(k, -1);
    for (let i = 0; i < 366; i++, k = P.addDays(k, -1)) {
      const st = plan.stats(k);
      if (!st.total) continue;
      if (st.pct >= plan.STREAK_MIN) n++;
      else break;
    }
    return n;
  };

  /** Item em andamento agora (horário atual dentro da duração) */
  plan.isNow = (entry, k) => {
    if (k !== P.todayKey() || !entry.time || entry.done) return false;
    const start = P.timeToMin(entry.time);
    const now = P.nowMinutes();
    return now >= start && now < start + Math.max(entry.duration, 15);
  };

  plan.routineSummary = (r) => {
    const total = r.items.reduce((a, i) => a + (Number(i.duration) || 0), 0);
    const times = r.items.map((i) => i.time).filter(Boolean).sort();
    return { count: r.items.length, total, first: times[0], last: times[times.length - 1] };
  };

  /* =====================================================
     FINANÇAS
     ===================================================== */
  const fin = (P.fin = {});

  fin.cat = (id) => S().categories.find((c) => c.id === id) || { id, name: 'Sem categoria', emoji: '❔', color: '#8d8d8d', type: 'expense', budget: 0 };
  fin.cats = (type) => S().categories.filter((c) => c.type === type);
  fin.txOf = (mk) => S().transactions.filter((t) => t.date.startsWith(mk));

  fin.totals = (mk) => {
    let income = 0, expense = 0;
    for (const t of fin.txOf(mk)) {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    }
    return { income, expense, balance: income - expense };
  };

  fin.balanceUntil = (k) => {
    let b = 0;
    for (const t of S().transactions) if (t.date <= k) b += t.type === 'income' ? t.amount : -t.amount;
    return b;
  };

  fin.byCategory = (mk, type = 'expense') => {
    const m = {};
    for (const t of fin.txOf(mk)) if (t.type === type) m[t.category] = (m[t.category] || 0) + t.amount;
    return Object.entries(m).map(([id, total]) => ({ cat: fin.cat(id), total })).sort((a, b) => b.total - a.total);
  };

  fin.history = (mk, n) => {
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const m = P.addMonths(mk, -i);
      out.push(Object.assign({ mk: m }, fin.totals(m)));
    }
    return out;
  };

  /** Situação do orçamento: good (<80%), warning (80–100%), critical (>100%) */
  fin.budgetStatus = (spent, budget) => {
    if (!budget) return null;
    const pct = spent / budget;
    if (pct > 1) return { key: 'critical', label: 'Acima do limite', icon: 'alert', pct };
    if (pct >= 0.8) return { key: 'warning', label: 'Perto do limite', icon: 'alert', pct };
    return { key: 'good', label: 'Dentro do limite', icon: 'circleCheck', pct };
  };

  fin.budgetRows = (mk) => {
    const spent = {};
    for (const t of fin.txOf(mk)) if (t.type === 'expense') spent[t.category] = (spent[t.category] || 0) + t.amount;
    return fin.cats('expense').map((cat) => {
      const s = spent[cat.id] || 0;
      return { cat, spent: s, budget: cat.budget || 0, status: fin.budgetStatus(s, cat.budget || 0) };
    });
  };

  /** Gera os lançamentos recorrentes até o mês atual */
  fin.applyRecurring = () => {
    const s = S();
    const cur = P.thisMonth();
    let changed = false;
    for (const r of s.recurring) {
      let m = r.last ? P.addMonths(r.last, 1) : r.start;
      let guard = 0;
      while (m <= cur && guard++ < 240) {
        const day = Math.min(r.day, P.daysInMonth(m));
        s.transactions.push({ id: P.uid(), type: r.type, amount: r.amount, desc: r.desc, category: r.category, date: `${m}-${P.pad(day)}`, recurringId: r.id, createdAt: Date.now() });
        r.last = m;
        m = P.addMonths(m, 1);
        changed = true;
      }
    }
    if (changed) P.store.save();
    return changed;
  };

  /* =====================================================
     FOCO (Pomodoro)
     ===================================================== */
  const focus = (P.focus = {});
  focus.MODES = { focus: 'Foco', short: 'Pausa curta', long: 'Pausa longa' };
  const NOTIF_ID = 7001;

  focus.duration = (mode) => {
    const st = S().settings;
    return 60 * (mode === 'focus' ? st.focusMin : mode === 'short' ? st.shortMin : st.longMin);
  };
  focus.remaining = () => {
    const f = S().focus;
    if (f.running && f.endAt) return Math.max(0, Math.ceil((f.endAt - Date.now()) / 1000));
    return f.remaining != null ? f.remaining : focus.duration(f.mode);
  };
  focus.fmt = (sec) => `${P.pad(Math.floor(sec / 60))}:${P.pad(sec % 60)}`;

  const scheduleNative = (endAt, mode) => {
    const LN = P.plugin('LocalNotifications');
    if (!LN) return;
    const body = mode === 'focus' ? 'Sessão de foco concluída. Hora de uma pausa!' : 'Pausa encerrada. Bora voltar ao foco?';
    LN.requestPermissions()
      .then(() => LN.schedule({ notifications: [{ id: NOTIF_ID, title: 'Prumo', body, schedule: { at: new Date(endAt), allowWhileIdle: true } }] }))
      .catch(() => {});
  };
  const cancelNative = () => {
    const LN = P.plugin('LocalNotifications');
    if (LN) LN.cancel({ notifications: [{ id: NOTIF_ID }] }).catch(() => {});
  };

  focus.start = () => {
    if ('Notification' in window && Notification.permission === 'default' && !P.isNative()) {
      try { Notification.requestPermission(); } catch (e) { /* ignora */ }
    }
    P.store.update((s) => {
      const rem = focus.remaining();
      s.focus.endAt = Date.now() + rem * 1000;
      s.focus.running = true;
      s.focus.remaining = null;
    });
    scheduleNative(S().focus.endAt, S().focus.mode);
  };
  focus.pause = () => {
    P.store.update((s) => {
      s.focus.remaining = focus.remaining();
      s.focus.running = false;
      s.focus.endAt = null;
    });
    cancelNative();
  };
  focus.reset = () => {
    P.store.update((s) => Object.assign(s.focus, { running: false, endAt: null, remaining: null }));
    cancelNative();
  };
  focus.setMode = (mode) => {
    P.store.update((s) => Object.assign(s.focus, { mode, running: false, endAt: null, remaining: null }));
    cancelNative();
  };
  /** Conclui a sessão atual (log = conta como sessão de foco feita) */
  focus.complete = (log = true) => {
    const wasMode = S().focus.mode;
    P.store.update((s) => {
      const f = s.focus;
      let next = 'focus';
      if (f.mode === 'focus') {
        if (log) {
          const k = P.todayKey();
          const entry = s.focusLog[k] || (s.focusLog[k] = { sessions: 0, minutes: 0 });
          entry.sessions += 1;
          entry.minutes += s.settings.focusMin;
        }
        f.cycle = (f.cycle || 0) + 1;
        next = f.cycle % 4 === 0 ? 'long' : 'short';
      }
      Object.assign(f, { mode: next, running: false, endAt: null, remaining: null });
    });
    cancelNative();
    if (log) {
      P.ui.beep();
      const msg = wasMode === 'focus' ? 'Sessão de foco concluída! Faça uma pausa.' : 'Pausa encerrada. Vamos voltar ao foco?';
      P.ui.notify('Prumo', msg);
      P.ui.toast(msg);
    }
  };
  focus.weekMinutes = () => {
    let m = 0;
    for (let i = 0; i < 7; i++) {
      const e = S().focusLog[P.addDays(P.todayKey(), -i)];
      if (e) m += e.minutes;
    }
    return m;
  };

  /* =====================================================
     BACKUP
     ===================================================== */
  const backup = (P.backup = {});

  backup.export = async () => {
    const json = JSON.stringify({ app: 'prumo', exportedAt: new Date().toISOString(), data: S() }, null, 2);
    const name = `prumo-backup-${P.todayKey()}.json`;
    const fs = P.plugin('Filesystem'), share = P.plugin('Share');
    if (fs && share) {
      const r = await fs.writeFile({ path: name, data: json, directory: 'CACHE', encoding: 'utf8' });
      await share.share({ title: 'Backup do Prumo', url: r.uri });
      return;
    }
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) && navigator.canShare && typeof File === 'function') {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Backup do Prumo' });
        return;
      }
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  backup.parse = (text) => {
    const obj = JSON.parse(text);
    const data = obj && obj.app === 'prumo' ? obj.data : obj;
    if (!data || !Array.isArray(data.routines) || !Array.isArray(data.transactions)) throw new Error('Arquivo não é um backup do Prumo.');
    return data;
  };

  /* =====================================================
     DADOS DE EXEMPLO
     ===================================================== */
  P.demoData = () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const today = P.todayKey();
    const s = P.defaults();
    s.onboarded = true;
    s.settings.name = S().settings.name || '';
    s.settings.theme = S().settings.theme;

    const start = P.addDays(today, -35);
    s.routines = [plan.fromTemplate(plan.TEMPLATES[0], start), plan.fromTemplate(plan.TEMPLATES[1], start), plan.fromTemplate(plan.TEMPLATES[3], start)];

    // histórico de conclusão dos últimos 35 dias
    P.store.state = s; // temporário para usar itemsFor
    for (let i = 35; i >= 1; i--) {
      const k = P.addDays(today, -i);
      const log = {};
      const rate = i < 10 ? 0.85 : 0.6;
      for (const it of plan.itemsFor(k)) if (rnd() < rate) log[it.key] = true;
      if (Object.keys(log).length) s.routineLog[k] = log;
      if (rnd() < 0.7) s.focusLog[k] = { sessions: 2 + Math.floor(rnd() * 4), minutes: 0 };
      if (s.focusLog[k]) s.focusLog[k].minutes = s.focusLog[k].sessions * 25;
    }
    const todayLog = {};
    plan.itemsFor(today).slice(0, 3).forEach((it) => { if (it.time < P.minToTime(P.nowMinutes())) todayLog[it.key] = true; });
    if (Object.keys(todayLog).length) s.routineLog[today] = todayLog;

    s.tasks = [
      { id: P.uid(), title: 'Enviar proposta para o cliente', date: today, time: '14:00', priority: 'alta', done: false, notes: '' },
      { id: P.uid(), title: 'Pagar fatura do cartão', date: today, time: '', priority: 'alta', done: false, notes: '' },
      { id: P.uid(), title: 'Ligar para o dentista', date: today, time: '', priority: 'baixa', done: true, notes: '' },
      { id: P.uid(), title: 'Comprar presente de aniversário', date: P.addDays(today, 1), time: '', priority: 'media', done: false, notes: '' },
    ];

    // finanças — 6 meses
    const cur = P.thisMonth();
    const first = P.addMonths(cur, -5);
    const budgets = { e0: 180000, e1: 120000, e2: 50000, e3: 45000, e4: 30000, e5: 40000, e6: 35000, e7: 40000 };
    s.categories.forEach((c) => { if (budgets[c.id]) c.budget = budgets[c.id]; });
    s.recurring = [
      { id: 'rsal', type: 'income', amount: 650000, desc: 'Salário', category: 'i0', day: 5, start: first, last: null },
      { id: 'rrent', type: 'expense', amount: 165000, desc: 'Aluguel', category: 'e0', day: 10, start: first, last: null },
      { id: 'rnet', type: 'expense', amount: 11990, desc: 'Internet', category: 'e3', day: 15, start: first, last: null },
      { id: 'rgym', type: 'expense', amount: 8990, desc: 'Academia', category: 'e4', day: 3, start: first, last: null },
    ];
    const variable = [
      ['Supermercado', 'e1', 28000, 4], ['Padaria', 'e1', 3500, 6], ['iFood', 'e1', 6500, 4],
      ['Combustível', 'e2', 22000, 2], ['Uber', 'e2', 2800, 3], ['Conta de luz', 'e3', 21000, 1],
      ['Farmácia', 'e4', 6000, 1], ['Curso online', 'e5', 9900, 1], ['Cinema', 'e6', 7000, 1],
      ['Restaurante', 'e6', 12000, 2], ['Roupas', 'e7', 18000, 1],
    ];
    for (let m = first; m <= cur; m = P.addMonths(m, 1)) {
      const lastDay = m === cur ? Number(today.slice(8, 10)) : P.daysInMonth(m);
      for (const [desc, cat, base, times] of variable) {
        for (let i = 0; i < times; i++) {
          if (rnd() < 0.15) continue;
          const day = 1 + Math.floor(rnd() * lastDay);
          s.transactions.push({ id: P.uid(), type: 'expense', amount: Math.round(base * (0.7 + rnd() * 0.6)), desc, category: cat, date: `${m}-${P.pad(day)}`, createdAt: Date.now() });
        }
      }
      if (rnd() < 0.5) {
        const day = 1 + Math.floor(rnd() * lastDay);
        s.transactions.push({ id: P.uid(), type: 'income', amount: 80000 + Math.round(rnd() * 120000), desc: 'Projeto freelance', category: 'i1', date: `${m}-${P.pad(day)}`, createdAt: Date.now() });
      }
    }
    s.goals = [
      { id: P.uid(), name: 'Reserva de emergência', emoji: '🛟', target: 2000000, saved: 840000, deadline: P.addDays(today, 365) },
      { id: P.uid(), name: 'Viagem de férias', emoji: '✈️', target: 600000, saved: 210000, deadline: P.addDays(today, 200) },
    ];
    return s;
  };
})(window.P);
