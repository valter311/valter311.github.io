/* Prumo — tela Ajustes */
window.P = window.P || {};
(function (P) {
  'use strict';
  const S = () => P.store.state;
  const { esc, icon } = P;
  const ui = P.ui;
  P.views = P.views || {};
  P.actions = P.actions || {};

  const CURRENCIES = [['BRL', 'Real (R$)'], ['USD', 'Dólar (US$)'], ['EUR', 'Euro (€)'], ['GBP', 'Libra (£)'], ['ARS', 'Peso argentino'], ['JPY', 'Iene (¥)']];

  P.views.settings = {
    render() {
      const st = S().settings;
      const counts = `${S().routines.length} rotinas · ${S().tasks.length} tarefas · ${S().transactions.length} lançamentos · ${S().goals.length} metas`;
      return `<div class="page" style="max-width:760px">
        <header class="page-head"><div><h1 class="page-title">Ajustes</h1><p class="page-sub">Personalize o Prumo do seu jeito</p></div></header>

        <section class="card">
          <div class="card-head"><h3>Perfil e aparência</h3></div>
          <div class="settings-row"><div class="grow"><div class="title">Seu nome</div><div class="muted small">Usado na saudação da tela inicial</div></div>
            <input class="input" value="${esc(st.name)}" maxlength="40" placeholder="Como quer ser chamado?" data-change="set" data-key="name" aria-label="Seu nome"></div>
          <div class="settings-row"><div class="grow"><div class="title">Tema</div><div class="muted small">Automático segue o sistema</div></div>
            ${ui.seg('set-theme', [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']], st.theme)}</div>
          <div class="settings-row"><div class="grow"><div class="title">Moeda</div><div class="muted small">Formato dos valores em Finanças</div></div>
            <select class="input" data-change="set" data-key="currency" aria-label="Moeda">${CURRENCIES.map(([v, l]) => `<option value="${v}" ${st.currency === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="settings-row"><div class="grow"><div class="title">Som ao terminar o foco</div><div class="muted small">Aviso sonoro no fim de cada sessão</div></div>
            <label class="switch"><input type="checkbox" data-change="set-bool" data-key="sound" ${st.sound ? 'checked' : ''} aria-label="Som ao terminar o foco"><span></span></label></div>
        </section>

        <section class="card mt">
          <div class="card-head"><h3>Seus dados</h3></div>
          <p class="muted small" style="margin-bottom:6px">${icon('info', 14)} Tudo fica salvo somente neste dispositivo. Use o backup para guardar uma cópia ou levar seus dados para outro aparelho (ex.: do Windows para o iPhone).</p>
          <p class="hint" style="margin-bottom:8px">${counts}</p>
          <div class="settings-row"><div class="grow"><div class="title">Exportar backup</div><div class="muted small">Salva um arquivo .json com todos os dados</div></div>
            <button type="button" class="btn" data-action="backup-export">${icon('download', 17)} Exportar</button></div>
          <div class="settings-row"><div class="grow"><div class="title">Importar backup</div><div class="muted small">Substitui os dados atuais pelos do arquivo</div></div>
            <button type="button" class="btn" data-action="backup-import">${icon('upload', 17)} Importar</button>
            <input type="file" id="import-file" accept="application/json,.json" class="hidden" data-change="backup-file"></div>
          <div class="settings-row"><div class="grow"><div class="title">Dados de exemplo</div><div class="muted small">Preenche o app para você explorar os recursos</div></div>
            <button type="button" class="btn" data-action="demo-load">${icon('sparkle', 17)} Carregar</button></div>
          <div class="settings-row"><div class="grow"><div class="title">Apagar tudo</div><div class="muted small">Remove todas as rotinas, tarefas e finanças</div></div>
            <button type="button" class="btn btn-danger" data-action="data-reset">${icon('trash', 17)} Apagar</button></div>
        </section>

        <section class="card mt">
          <div class="card-head"><h3>Sobre</h3></div>
          <p><strong>Prumo</strong> 1.0.0 · ${P.platformName()}</p>
          <p class="muted small" style="margin-top:4px">Planner de rotinas produtivas e gestão financeira pessoal. Funciona offline.</p>
          <p class="muted small" style="margin-top:10px">Atalhos no computador: <strong>N</strong> nova tarefa · <strong>D</strong> nova despesa · <strong>R</strong> nova receita · <strong>1–5</strong> trocar de tela.</p>
        </section>
      </div>`;
    },
  };

  P.applyTheme = () => {
    document.documentElement.dataset.theme = S().settings.theme || 'auto';
  };

  const DEMO_WARN = 'Isso substitui os dados atuais por dados de exemplo. Se quiser guardar o que já tem, exporte um backup antes.';

  Object.assign(P.actions, {
    set: (el) => P.store.update((s) => { s.settings[el.dataset.key] = el.value.trim(); }),
    'set-bool': (el) => P.store.update((s) => { s.settings[el.dataset.key] = el.checked; }),
    'set-theme': (el) => {
      P.store.update((s) => { s.settings.theme = el.dataset.value; });
      P.applyTheme();
    },
    'backup-export': async () => {
      try {
        await P.backup.export();
        if (!P.isNative()) ui.toast('Backup exportado');
      } catch (e) {
        if (e && e.name === 'AbortError') return; // usuário fechou a folha de compartilhamento
        console.error(e);
        ui.toast('Não foi possível exportar o backup.');
      }
    },
    'backup-import': () => document.getElementById('import-file').click(),
    'backup-file': (el) => {
      const file = el.files && el.files[0];
      el.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        let data;
        try { data = P.backup.parse(String(reader.result)); } catch (e) { ui.toast(e.message || 'Arquivo inválido.'); return; }
        const ok = await ui.confirm({ title: 'Importar backup?', message: `Os dados atuais serão substituídos pelos do arquivo "${file.name}".`, ok: 'Importar' });
        if (!ok) return;
        data.onboarded = true;
        P.store.restore(data);
        P.fin.applyRecurring();
        P.applyTheme();
        P.store.emit();
        ui.toast('Backup importado com sucesso');
      };
      reader.readAsText(file);
    },
    'demo-load': async () => {
      const hasData = S().routines.length || S().transactions.length || S().tasks.length;
      if (hasData && !(await ui.confirm({ title: 'Carregar dados de exemplo?', message: DEMO_WARN, ok: 'Carregar' }))) return;
      const snap = P.store.snapshot();
      P.store.restore(P.demoData());
      P.fin.applyRecurring();
      P.store.emit();
      ui.toast('Dados de exemplo carregados', { undo: () => P.store.restore(snap) });
    },
    'data-reset': async () => {
      const ok = await ui.confirm({ title: 'Apagar todos os dados?', message: 'Rotinas, tarefas, lançamentos, orçamentos e metas serão removidos deste dispositivo.', ok: 'Apagar tudo', danger: true });
      if (!ok) return;
      const snap = P.store.snapshot();
      const theme = S().settings.theme;
      P.store.reset();
      P.store.update((s) => { s.onboarded = true; s.settings.theme = theme; });
      ui.toast('Dados apagados', { undo: () => P.store.restore(snap) });
    },
  });
})(window.P);
