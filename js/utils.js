/* Prumo — utilitários de data, dinheiro e texto */
window.P = window.P || {};
(function (P) {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  P.pad = pad;
  P.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------- Datas (sempre no fuso local, formato AAAA-MM-DD) ---------- */
  P.dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  P.todayKey = () => P.dateKey(new Date());
  P.parseKey = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d || 1);
  };
  P.addDays = (k, n) => {
    const d = P.parseKey(k);
    d.setDate(d.getDate() + n);
    return P.dateKey(d);
  };
  P.monthOf = (k) => k.slice(0, 7);
  P.thisMonth = () => P.monthOf(P.todayKey());
  P.addMonths = (mk, n) => {
    const [y, m] = mk.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  P.daysInMonth = (mk) => {
    const [y, m] = mk.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  };
  P.weekday = (k) => P.parseKey(k).getDay();
  P.nowMinutes = () => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  };

  P.WEEK = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  P.WEEK_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  P.WEEK_LETTER = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  P.MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  P.MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  P.fmtDayLong = (k) => {
    const d = P.parseKey(k);
    return `${P.WEEK[d.getDay()]}, ${d.getDate()} de ${P.MONTHS[d.getMonth()].toLowerCase()}`;
  };
  P.fmtDayShort = (k) => {
    const d = P.parseKey(k);
    return `${P.WEEK_SHORT[d.getDay()]}, ${d.getDate()} ${P.MONTHS_SHORT[d.getMonth()]}`;
  };
  P.fmtDate = (k) => {
    const d = P.parseKey(k);
    return `${d.getDate()} ${P.MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  };
  P.fmtMonth = (mk) => {
    const [y, m] = mk.split('-').map(Number);
    return `${P.MONTHS[m - 1]} ${y}`;
  };
  P.fmtMonthShort = (mk) => P.MONTHS_SHORT[Number(mk.slice(5, 7)) - 1];
  P.relDay = (k) => {
    const t = P.todayKey();
    if (k === t) return 'Hoje';
    if (k === P.addDays(t, -1)) return 'Ontem';
    if (k === P.addDays(t, 1)) return 'Amanhã';
    return null;
  };
  P.monthsBetween = (fromKey, toKey) => {
    const a = P.parseKey(fromKey), b = P.parseKey(toKey);
    return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  };

  /* ---------- Texto ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  P.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

  /* ---------- Dinheiro (guardado em centavos inteiros) ---------- */
  const fmtCache = {};
  const currency = () => (P.store && P.store.state && P.store.state.settings.currency) || 'BRL';
  const fmt = (cur, compact) => {
    const key = cur + (compact ? ':c' : '');
    if (!fmtCache[key]) {
      fmtCache[key] = new Intl.NumberFormat('pt-BR', compact
        ? { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 1 }
        : { style: 'currency', currency: cur });
    }
    return fmtCache[key];
  };
  P.money = (cents) => fmt(currency()).format((cents || 0) / 100);
  P.moneyCompact = (cents) => {
    const v = (cents || 0) / 100;
    return Math.abs(v) < 10000 ? fmt(currency()).format(Math.round(v)).replace(/,00$/, '') : fmt(currency(), true).format(v);
  };
  P.currencySymbol = () => {
    const parts = fmt(currency()).formatToParts(0);
    const c = parts.find((p) => p.type === 'currency');
    return c ? c.value : '';
  };
  /** Aceita "1.234,56", "1234,5", "1234.56", "R$ 50" → centavos (NaN se inválido) */
  P.parseMoney = (str) => {
    let s = String(str == null ? '' : str).replace(/[^\d,.-]/g, '');
    if (!s) return NaN;
    const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
    if (lc > -1 && lc > ld) s = s.replace(/\./g, '').replace(',', '.');
    else if (lc > -1 && ld > lc) s = s.replace(/,/g, '');
    else if (ld > -1) {
      const dots = (s.match(/\./g) || []).length;
      if (dots > 1 || s.length - ld - 1 === 3) s = s.replace(/\./g, '');
    }
    const v = parseFloat(s);
    return Number.isFinite(v) ? Math.round(Math.abs(v) * 100) : NaN;
  };
  P.centsToInput = (c) => (c ? (c / 100).toFixed(2).replace('.', ',') : '');

  /* ---------- Tempo ---------- */
  P.timeToMin = (t) => {
    if (!t) return null;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + (m || 0);
  };
  P.minToTime = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
  P.durLabel = (min) => {
    min = Math.round(min || 0);
    if (!min) return '';
    const h = Math.floor(min / 60), m = min % 60;
    return h ? `${h}h${m ? ' ' + m + 'min' : ''}` : `${m} min`;
  };
  P.greeting = () => {
    const h = new Date().getHours();
    return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  };

  /* ---------- Diversos ---------- */
  P.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  P.pct = (v) => `${Math.round(v * 100)}%`;
  P.debounce = (fn, ms) => {
    let t;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  };
  P.isNative = () => !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  P.isElectron = () => /Electron\//.test(navigator.userAgent);
  P.plugin = (name) => (P.isNative() && window.Capacitor.Plugins && window.Capacitor.Plugins[name]) || null;
  P.platformName = () => (P.isNative() ? 'iOS' : P.isElectron() ? 'Windows' : 'Web');
})(window.P);
