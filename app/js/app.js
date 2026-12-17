/* Morse Lab — основной тренажёр */
(function () {
  'use strict';

  const D = window.MORSE_DATA;
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ================= Настройки ================= */
  const LS_SETTINGS = 'morseLab.settings.v1';

  const DEFAULT_SETTINGS = {
    wpm: 18,
    farnsworth: false,
    effWpm: 12,
    tone: 700,
    volume: 0.55,
    alphabet: 'latin',
    categories: {
      letters: true, digits: true, punctuation: false,
      prosigns: false, qcodes: false, abbreviations: false
    },
    selected: {
      letters: [], digits: [], punctuation: [],
      prosigns: [], qcodes: [], abbreviations: []
    },
    repeats: 2,
    autoNext: true,
    autoPlay: true,
    hintCode: false,
    strict: false,
    autoSubmitSign: false,
    scenarios: ['minimum', 'call', 'qso', 'close'],
    sessionGoal: 20
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function loadSettings() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_SETTINGS) || 'null'); } catch (e) {}
    const out = clone(DEFAULT_SETTINGS);
    if (!saved || typeof saved !== 'object') return out;
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
      if (saved[k] === undefined) return;
      if (k === 'categories' || k === 'selected') {
        out[k] = Object.assign({}, out[k], saved[k] || {});
        Object.keys(out[k]).forEach(function (cat) {
          if (k === 'selected' && !Array.isArray(out[k][cat])) out[k][cat] = [];
        });
      } else if (Array.isArray(DEFAULT_SETTINGS[k])) {
        if (Array.isArray(saved[k])) out[k] = saved[k].slice();
      } else {
        out[k] = saved[k];
      }
    });
    return out;
  }

  let settings = loadSettings();
  if (settings.alphabet !== 'latin' && settings.alphabet !== 'cyr') settings.alphabet = 'latin';

  // Свёрнутые по умолчанию группы настроек. Состояние живёт до перезапуска,
  // чтобы перерисовка панели не схлопывала открытую пользователем группу.
  const settingsOpen = { speed: false, tone: false, misc: false };

  function saveSettings() {
    try { localStorage.setItem(LS_SETTINGS, JSON.stringify(settings)); } catch (e) {}
  }

  const audio = new window.MorseAudio();
  const keyer = new window.MorseKeyer();

  /* ================= Тема ================= */
  const LS_THEME = 'morseLab.theme.v1';
  let theme = 'dark';
  try {
    const savedTheme = localStorage.getItem(LS_THEME);
    if (savedTheme === 'light' || savedTheme === 'dark') theme = savedTheme;
  } catch (e) {}
  document.documentElement.dataset.theme = theme;

  function paintThemeButton() {
    const btn = $('#btnTheme');
    if (!btn) return;
    btn.textContent = theme === 'dark' ? '☀' : '☾';
    btn.title = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
  }

  function applyTheme(next, broadcast) {
    theme = next === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(LS_THEME, theme); } catch (e) {}
    paintThemeButton();
    if (broadcast !== false && window.morseAPI && window.morseAPI.setTheme) {
      window.morseAPI.setTheme(theme);
    }
  }

  if (window.morseAPI && window.morseAPI.onTheme) {
    window.morseAPI.onTheme(function (next) {
      if (next !== 'light' && next !== 'dark') return;
      if (next === theme) return;
      applyTheme(next, false);
    });
  }

  const MODES = {
    1: { num: '01', title: 'Приём · знаки', sub: 'Слушайте одиночный знак и вводите его' },
    2: { num: '02', title: 'Передача · знаки', sub: 'Передайте знак ключом в заданном темпе' },
    3: { num: '03', title: 'Приём · радиообмен', sub: 'Сигналы, Q-коды и фразы в сценариях' },
    4: { num: '04', title: 'Передача · радиообмен', sub: 'Передайте фразу по правилам эфира' },
    5: { num: '05', title: 'Диалог · QSO', sub: 'Пошаговое QSO: приём, передача и порядок сигналов' }
  };

  const state = {
    mode: 1,
    view: 'trainer',
    question: null,
    answered: false,
    evaluated: false,
    questionStart: 0,
    scenarioId: null,
    dialog: null,
    phraseIndex: 0,
    phraseChecked: false,
    keyDown: false,
    evalTimer: null,
    session: null,
    queue: null,
    queueTotal: 0,
    queueSig: '',
    sessionDone: false,
    modalOpen: false
  };

  const timers = new Set();

  function later(fn, ms) {
    const id = setTimeout(function () {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearTimers() {
    timers.forEach(function (id) { clearTimeout(id); });
    timers.clear();
    // Таймер автопроверки передачи живёт отдельно от timers и тоже должен
    // отменяться, иначе он может сработать уже в другом режиме.
    if (state.evalTimer) { clearTimeout(state.evalTimer); state.evalTimer = null; }
  }

  function freshSession() {
    return {
      goal: settings.sessionGoal || 20,
      answered: 0,
      correct: 0,
      streak: 0,
      best: 0,
      times: [],
      results: [],
      startedAt: performance.now()
    };
  }

  state.session = freshSession();

  function effectiveWpm() {
    return settings.farnsworth ? Math.min(settings.wpm, settings.effWpm) : settings.wpm;
  }

  function audioSettings() {
    return {
      wpm: settings.wpm,
      effWpm: effectiveWpm(),
      tone: settings.tone,
      volume: settings.volume,
      alphabet: settings.alphabet
    };
  }

  /* ================= Утилиты ================= */
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function codeOf(entry) {
    return D.codeOf(entry, settings.alphabet);
  }

  function codeHtml(code, cls) {
    if (!code) return '';
    const spans = String(code).split('').map(function (ch) {
      if (ch === ' ') return '<i class="gap"></i>';
      return ch === '-' ? '<i class="dash"></i>' : '<i></i>';
    }).join('');
    return '<span class="code ' + (cls || '') + '">' + spans + '</span>';
  }

  function codeText(code) {
    return String(code || '').replace(/-/g, '−').replace(/\./g, '·');
  }

  function displayLabel(entry) {
    if (!entry) return '?';
    return D.labelOf(entry, settings.alphabet) || '?';
  }

  function compactLabel(entry) {
    if (!entry) return '?';
    return D.labelOf(entry, settings.alphabet) || '?';
  }

  function entryTitle(entry) {
    if (!entry) return '';
    if (entry.category === 'letters') {
      const parts = [];
      if (entry.latin) parts.push('латиница ' + entry.latin);
      if (entry.cyr) parts.push('кириллица ' + entry.cyr);
      return parts.join(' · ');
    }
    if (entry.category === 'punctuation') return entry.name || entry.label;
    if (entry.category === 'qcodes') return entry.name || entry.id;
    if (entry.category === 'prosigns') return entry.name || entry.id;
    if (entry.category === 'abbreviations') return entry.name || entry.id;
    return entry.id;
  }

  function entryNote(entry) {
    if (!entry) return '';
    if (entry.category === 'qcodes') {
      if (entry.question && entry.question !== '—') {
        return 'Вопрос: ' + entry.question + ' Ответ: ' + entry.answer;
      }
      return entry.answer || entry.meaning || '';
    }
    if (entry.category === 'abbreviations') return entry.meaning || '';
    if (entry.category === 'prosigns') return entry.meaning || '';
    if (entry.category === 'letters') return entry.mnemRu || '';
    if (entry.category === 'punctuation') {
      const mnem = settings.alphabet === 'cyr' ? (entry.cyrMnemRu || entry.mnemRu) : entry.mnemRu;
      const note = settings.alphabet === 'cyr' ? (entry.cyrNote || entry.note) : entry.note;
      return [mnem, note].filter(Boolean).join(' · ');
    }
    return entry.mnemRu || '';
  }

  function variantsOf(entry) {
    const set = new Set();
    function add(v) {
      if (v == null) return;
      const s = String(v).toUpperCase().replace(/Ё/g, 'Е').replace(/\s+/g, ' ').trim();
      if (s) set.add(s);
    }
    add(entry.id);
    add(entry.label);
    add(entry.latin);
    add(entry.cyr);
    add(entry.name);
    if (entry.category === 'qcodes') {
      add(entry.id + '?');
    }
    return Array.from(set);
  }

  function isCorrectEntry(entry, input) {
    if (!entry) return false;
    const val = String(input == null ? '' : input).toUpperCase().replace(/Ё/g, 'Е').replace(/\s+/g, ' ').trim();
    if (!val) return false;
    if (variantsOf(entry).some(function (v) { return v === val; })) return true;
    if (entry.category !== 'punctuation') return false;
    // Один код Морзе может обозначать разные знаки в ITU и русской традиции:
    // например, «точка» (ITU) и «запятая» (рус.) передаются как .-.-.-
    const targetCode = codeOf(entry);
    return (D.punctuationPairs || []).some(function (p) {
      const code = settings.alphabet === 'cyr' ? p.cyrCode : p.latinCode;
      if (!code || code !== targetCode) return false;
      return [p.latin, p.cyr].some(function (sym) {
        return sym && String(sym).toUpperCase().trim() === val;
      });
    });
  }

  function normToken(tok) {
    let s = String(tok || '').toUpperCase().replace(/Ё/g, 'Е');
    if (s === '=') s = 'BT';
    if (s === '+') s = 'AR';
    if (!settings.strict) s = s.replace(/[.,?!;:'"()@+\-=_/]/g, '');
    return s;
  }

  function normalizePhrase(text) {
    return String(text || '')
      .toUpperCase()
      .replace(/Ё/g, 'Е')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean)
      .map(normToken)
      .filter(Boolean)
      .join(' ');
  }

  function phraseMatches(target, answer) {
    const a = normalizePhrase(answer);
    const b = normalizePhrase(target);
    if (!b) return false;
    if (a === b) return true;
    if (!settings.strict) return a.replace(/ /g, '') === b.replace(/ /g, '');
    return false;
  }

  function diffTokens(target, answer) {
    const t = String(target || '').toUpperCase().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const a = String(answer || '').toUpperCase().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const nt = t.map(normToken);
    const na = a.map(normToken);
    const n = nt.length, m = na.length;
    const dp = [];
    for (let i = 0; i <= n; i++) { dp.push(new Array(m + 1).fill(0)); }
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        dp[i][j] = nt[i - 1] === na[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const ops = [];
    let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && nt[i - 1] === na[j - 1]) {
        ops.push({ type: 'ok', text: t[i - 1] }); i--; j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        ops.push({ type: 'extra', text: a[j - 1] }); j--;
      } else {
        ops.push({ type: 'miss', text: t[i - 1] }); i--;
      }
    }
    ops.reverse();
    if (!ops.length) return '';
    return '<div class="diff">' + ops.map(function (op) {
      return '<span class="' + (op.type === 'ok' ? 'ok' : op.type === 'miss' ? 'bad' : 'extra') + '">' + escapeHtml(op.text) + '</span>';
    }).join('') + '</div>';
  }

  function pickRandom(list, exclude) {
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    let entry = list[Math.floor(Math.random() * list.length)];
    let guard = 0;
    while (exclude && entry === exclude && guard++ < 12) {
      entry = list[Math.floor(Math.random() * list.length)];
    }
    return entry;
  }

  function entriesForCategory(cat) {
    if (cat === 'letters') {
      return D.letters.filter(function (e) {
        if (settings.alphabet === 'latin') return !!e.latin;
        if (settings.alphabet === 'cyr') return !!e.cyr;
        return true;
      });
    }
    return D[cat] || [];
  }

  function poolForCategory(cat) {
    const list = entriesForCategory(cat);
    const sel = settings.selected[cat];
    if (sel && sel.length) {
      return list.filter(function (e) { return sel.indexOf(e.id) !== -1; });
    }
    return list;
  }

  function getPool() {
    let pool = [];
    Object.keys(settings.categories).forEach(function (cat) {
      if (settings.categories[cat]) pool = pool.concat(poolForCategory(cat));
    });
    return pool;
  }

  /* ---- Виртуальная клавиатура знаков, сигналов и Q-кодов ---- */
  function punctKeyMarkup(sym, name, altLabel, code, hint) {
    return '<button type="button" class="pk-key' + (altLabel ? ' alt' : '') + '" data-punct="' + escapeHtml(sym) + '"' +
      ' title="' + escapeHtml(hint || ((name || sym) + (code ? ' · код ' + codeText(code) : ''))) + '">' +
      '<span class="pk-sym">' + escapeHtml(sym) + '</span>' +
      '<span class="pk-name">' + escapeHtml(altLabel || name || '') + '</span>' +
      (code ? '<span class="pk-code">' + escapeHtml(codeText(code)) + '</span>' : '') +
      '</button>';
  }

  function keyboardHead(cat) {
    if (cat === 'punctuation') {
      return '<b>Виртуальная клавиатура</b><span>Один код Морзе может означать разные знаки в ITU и русской традиции — подойдёт любой.</span>';
    }
    if (cat === 'prosigns') {
      return '<b>Процедурные сигналы</b><span>Передаются слитно. Нажмите сигнал, чтобы подставить его в ответ; в подсказке — когда он нужен.</span>';
    }
    return '<b>Q-коды</b><span>Передаются по буквам. Нажмите код, чтобы подставить его в ответ; в подсказке — вопрос и значение.</span>';
  }

  function keyboardInner(entries, cat) {
    const keys = [];
    const seen = {};
    function add(sym, name, alt, code, hint) {
      if (!sym || seen[sym]) return;
      seen[sym] = true;
      keys.push(punctKeyMarkup(sym, name, alt || '', code, hint));
    }

    if (cat === 'punctuation') {
      entries.forEach(function (e) {
        add(D.labelOf(e, settings.alphabet) || e.id, e.name, '', codeOf(e));
      });
      const codes = {};
      entries.forEach(function (e) { codes[codeOf(e)] = true; });
      const altLabel = settings.alphabet === 'cyr' ? 'лат.' : 'рус.';
      (D.punctuationPairs || []).forEach(function (p) {
        const code = settings.alphabet === 'cyr' ? (p.cyrCode || p.latinCode) : (p.latinCode || p.cyrCode);
        if (!code || !codes[code]) return;
        const candidates = settings.alphabet === 'cyr' ? [[p.latin, p.latinName]] : [[p.cyr, p.cyrName]];
        candidates.forEach(function (pair) { add(pair[0], pair[1], altLabel, code); });
      });
    } else {
      entries.forEach(function (e) {
        const label = D.labelOf(e, settings.alphabet) || e.id;
        const hint = [label, e.name, e.meaning || e.question || ''].filter(Boolean).join(' · ');
        add(label, e.name || '', '', entryKeyCode(e), hint);
      });
    }

    if (!keys.length) return '';
    return '<div class="pk-head">' + keyboardHead(cat) + '</div><div class="pk-keys">' + keys.join('') + '</div>';
  }

  function punctuationKeyboardMarkup(opts) {
    opts = opts || {};
    const id = opts.id || 'punctKeyboard';
    if (!opts.entries || !opts.entries.length) {
      return '<div class="punct-keyboard" id="' + id + '" hidden></div>';
    }
    const cat = opts.entries[0].category || 'punctuation';
    return '<div class="punct-keyboard" id="' + id + '"' + (opts.hidden === false ? '' : ' hidden') + '>' +
      keyboardInner(opts.entries, cat) + '</div>';
  }

  function entryKeyCode(entry) {
    const parts = D.partsOf(entry, settings.alphabet);
    return parts.map(function (p) { return codeText(p); }).join(' ');
  }

  function updatePunctKeyboard() {
    const kb = $('#punctKeyboard');
    if (!kb) return;
    const entry = state.question && state.question.entry;
    const cat = entry && (entry.category === 'punctuation' || entry.category === 'prosigns' || entry.category === 'qcodes')
      ? entry.category
      : null;
    if (!cat) { kb.hidden = true; return; }
    const entries = settings.categories[cat] ? poolForCategory(cat) : [];
    const html = keyboardInner(entries, cat);
    if (!html) { kb.hidden = true; return; }
    kb.innerHTML = html;
    kb.hidden = false;
  }

  /* ---- Очередь сессии для режимов 1–2: знаки без повторов ---- */
  function poolSignature(pool) {
    return pool.map(function (e) { return e.category + ':' + e.id; }).join('|');
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function startQueue(pool) {
    state.queue = shuffle(pool);
    state.queueTotal = state.queue.length;
    state.queueSig = poolSignature(pool);
    state.sessionDone = false;
    state.session.goal = state.queueTotal;
  }

  function ensureQueue() {
    const pool = getPool();
    const sig = poolSignature(pool);
    if (!state.queue || state.queueSig !== sig) startQueue(pool);
    return pool;
  }

  function masteredCount() {
    const total = state.queueTotal || 0;
    return Math.max(0, total - (state.queue ? state.queue.length : 0));
  }

  function markMastered(entry) {
    if (!state.queue) return;
    state.queue = state.queue.filter(function (e) { return e !== entry; });
  }

  function requeueWrong(entry) {
    if (!state.queue) return;
    state.queue = state.queue.filter(function (e) { return e !== entry; });
    if (!state.queue.length) { state.queue.push(entry); return; }
    const pos = 1 + Math.floor(Math.random() * Math.min(state.queue.length, 4));
    state.queue.splice(Math.min(pos, state.queue.length), 0, entry);
  }

  function restartSession() {
    stopEverything();
    state.session = freshSession();
    state.answered = false;
    state.evaluated = false;
    state.phraseChecked = false;
    state.sessionDone = false;
    state.queue = null;
    state.question = null;
    renderStage();
    renderStats();
  }

  function scenarioById(id) {
    return D.scenarios.filter(function (s) { return s.id === id; })[0] || null;
  }

  function enabledScenarios() {
    return D.scenarios.filter(function (s) { return settings.scenarios.indexOf(s.id) !== -1; });
  }

  function activeScenario() {
    const list = enabledScenarios();
    if (!list.length) return null;
    let sc = scenarioById(state.scenarioId);
    if (!sc || list.indexOf(sc) === -1) {
      sc = list[0];
      state.scenarioId = sc.id;
    }
    return sc;
  }

  function stopEverything() {
    audio.stop();
    audio.sidetoneStop();
    clearTimers();
    if (state.evalTimer) { clearTimeout(state.evalTimer); state.evalTimer = null; }
    keyer.reset();
    state.keyDown = false;
    state.evaluated = false;
    setPlaying(false);
  }

  function setPlaying(flag) {
    const btn = $('#playBtn');
    const anim = $('#signalAnim');
    if (btn) btn.classList.toggle('playing', !!flag);
    if (anim) anim.classList.toggle('playing', !!flag);
  }

  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function openModal(html) {
    const back = $('#modalBackdrop');
    const modal = $('#modal');
    if (!back || !modal) return;
    modal.innerHTML = html;
    back.hidden = false;
    state.modalOpen = true;
  }

  function closeModal() {
    const back = $('#modalBackdrop');
    if (!back) return;
    back.hidden = true;
    state.modalOpen = false;
  }

  function isModalOpen() {
    const back = $('#modalBackdrop');
    return state.modalOpen || (back && !back.hidden);
  }

  function isTypingTarget() {
    const el = document.activeElement;
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      return type !== 'range' && type !== 'checkbox' && type !== 'radio' && type !== 'button';
    }
    return false;
  }

  function isTrainerVisible() {
    const v = $('#view-trainer');
    return v && v.classList.contains('active');
  }

  function recordResult(ok, timeMs) {
    const s = state.session;
    s.answered++;
    if (ok) {
      s.correct++;
      s.streak++;
      if (s.streak > s.best) s.best = s.streak;
    } else {
      s.streak = 0;
    }
    if (timeMs && isFinite(timeMs)) s.times.push(timeMs);
    s.results.push(!!ok);
    if (s.results.length > 60) s.results.shift();
    if (state.mode >= 3 && state.mode !== 5 && s.answered === s.goal) {
      const acc = Math.round(100 * s.correct / Math.max(1, s.answered));
      later(function () { toast('Сессия завершена: ' + acc + '% точности. «Новая сессия» — начать заново.'); }, 600);
    }
    renderStats();
  }

  function accuracy() {
    const s = state.session;
    return s.answered ? Math.round(100 * s.correct / s.answered) : 0;
  }

  function avgTime() {
    const t = state.session.times;
    if (!t.length) return 0;
    return t.reduce(function (a, b) { return a + b; }, 0) / t.length;
  }

  function hideFeedback() {
    const fb = $('#feedback');
    if (!fb) return;
    fb.className = 'feedback';
    fb.innerHTML = '';
  }

  function showFeedback(kind, title, body) {
    const fb = $('#feedback');
    if (!fb) return;
    fb.className = 'feedback show ' + kind;
    fb.innerHTML = '<div class="fb-title">' + title + '</div>' +
      '<div class="fb-body">' + body + '</div>';
  }

  /* ================= Режимы и вид ================= */
  function renderModeCards() {
    const grid = $('#modeGrid');
    if (!grid) return;
    grid.innerHTML = Object.keys(MODES).map(function (id) {
      const m = MODES[id];
      return '<button class="mode-card' + (Number(id) === state.mode ? ' active' : '') + '" data-mode="' + id + '">' +
        '<span class="mode-num">РЕЖИМ ' + m.num + '</span>' +
        '<span class="mode-title">' + m.title + '</span>' +
        '<span class="mode-sub">' + m.sub + '</span>' +
        '</button>';
    }).join('');
  }

  function setMode(mode) {
    mode = Number(mode);
    if (!MODES[mode] || mode === state.mode) return;
    stopEverything();
    state.mode = mode;
    state.question = null;
    state.answered = false;
    state.evaluated = false;
    state.phraseIndex = 0;
    state.phraseChecked = false;
    state.scenarioId = null;
    state.dialog = mode === 5 ? freshDialog() : null;
    state.session = freshSession();
    state.queue = null;
    state.queueTotal = 0;
    state.queueSig = '';
    state.sessionDone = false;
    renderModeCards();
    renderSettings();
    renderStage();
    renderStats();
  }

  function paintLangSwitch() {
    const sw = $('#langSwitch');
    if (!sw) return;
    $$('[data-lang]', sw).forEach(function (btn) {
      const on = btn.dataset.lang === settings.alphabet;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setAlphabet(next) {
    const value = next === 'cyr' ? 'cyr' : 'latin';
    if (settings.alphabet === value) return;
    settings.alphabet = value;
    saveSettings();
    paintLangSwitch();
    renderSettings();
    if (window.MorseLearn && state.view === 'learn') {
      window.MorseLearn.open();
    }
    if (state.mode === 1 || state.mode === 2) {
      state.session = freshSession();
      state.queue = null;
      state.queueTotal = 0;
      state.queueSig = '';
      state.sessionDone = false;
      state.question = null;
      state.answered = false;
      state.evaluated = false;
      renderStage();
      renderStats();
    }
    toast(value === 'cyr' ? 'Язык кода: кириллица (русский)' : 'Язык кода: латиница (ITU)');
  }

  function updateSidePanels(view) {
    const stats = $('#statsPanel');
    const course = $('.course-card');
    if (stats) stats.hidden = view !== 'trainer';
    if (course) course.hidden = view !== 'learn';
  }

  function setView(view) {
    if (view === state.view) return;
    state.view = view;
    $$('.nav-item').forEach(function (b) { b.classList.toggle('active', b.dataset.view === view); });
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + view); });
    updateSidePanels(view);
    if (view === 'learn') {
      stopEverything();
      if (window.MorseLearn) window.MorseLearn.open();
    } else if (window.MorseLearn) {
      window.MorseLearn.pause();
    }
  }

  /* ================= Клавиатура (прямой ключ) ================= */
  function handleKeyDown() {
    if (state.mode !== 2 && state.mode !== 4 && state.mode !== 5) return;
    if (state.mode === 5) {
      const d = ensureDialog();
      const t = qsoTemplateById(d.templateId);
      const step = t && t.steps[d.stepIndex];
      if (!step || !dialogIsLearner(step)) return;
    }
    if (state.sessionDone || !$('#keyPad')) return;
    if (state.keyDown) return;
    if (state.evaluated) resetAttempt();
    audio.stop();
    audio.prime();
    audio.sidetoneStart(settings);
    keyer.down();
    state.keyDown = true;
    const pad = $('#keyPad');
    if (pad) pad.classList.add('active');
    if (state.evalTimer) { clearTimeout(state.evalTimer); state.evalTimer = null; }
  }

  function handleKeyUp() {
    if (!state.keyDown) return;
    keyer.up();
    state.keyDown = false;
    audio.sidetoneStop();
    const pad = $('#keyPad');
    if (pad) pad.classList.remove('active');
    updateLive();
    scheduleEval(state.mode === 2 ? 2200 : 6000);
  }  function resetAttempt() {
    keyer.reset();
    state.evaluated = false;
    state.keyDown = false;
    hideFeedback();
    const diff = $('#diffBox');
    if (diff) diff.innerHTML = '';
    updateLive();
  }

  function scheduleEval(ms) {
    if (state.evalTimer) clearTimeout(state.evalTimer);
    state.evalTimer = setTimeout(function () {
      state.evalTimer = null;
      if (!state.evaluated && keyer.marks.length) evaluateTransmit();
    }, ms);
  }

  function updateLive() {
    const el = $('#liveCode');
    if (!el) return;
    const now = performance.now();
    const decoded = keyer.decode(now, state.mode >= 4 ? 'latin' : null);
    if (!decoded.symbols.length) {
      el.innerHTML = '<span class="live-empty">Удерживайте ПРОБЕЛ или кнопку ключа — знак появится здесь</span>';
    } else {
      let lastWord = null;
      el.innerHTML = decoded.symbols.map(function (sym) {
        let html = '';
        if (lastWord !== null && sym.wordIndex !== lastWord) {
          html += '<span class="word-gap"></span>';
        }
        lastWord = sym.wordIndex;
        const label = state.mode >= 4 ? (sym.label || compactLabel(sym.entry)) : compactLabel(sym.entry);
        return html + '<span class="live-char"><b>' + escapeHtml(label) + '</b>' + codeHtml(sym.code, 'dim') + '</span>';
      }).join('');
    }
    const meta = $('#liveMeta');
    if (meta) {
      const wpm = decoded.wpm ? Math.round(decoded.wpm) : 0;
      meta.innerHTML = decoded.marks.length
        ? 'Элементов: <b>' + decoded.marks.length + '</b> · ваш темп: <b>' + wpm + ' WPM</b> · точка ≈ <b>' + Math.round(decoded.unit) + ' мс</b>'
        : 'Темп: <b>' + settings.wpm + ' WPM</b> · точка ≈ <b>' + Math.round(1200 / settings.wpm) + ' мс</b>';
    }
  }

  function evaluateTransmit() {
    if (!keyer.marks.length) return;
    const decoded = keyer.decode(performance.now(), state.mode >= 4 ? 'latin' : null);
    if (!decoded.symbols.length) return;
    if (state.evaluated) return;
    state.evaluated = true;
    const s = state.session;

    if (state.mode === 2) {
      const entry = state.question && state.question.entry;
      if (!entry) return;
      const targetCode = codeOf(entry);
      const userCode = decoded.codes.join('');
      const ok = userCode === targetCode;
      if (ok) markMastered(entry);
      else requeueWrong(entry);
      recordResult(ok, performance.now() - (state.question.startedAt || performance.now()));
      updateFoot2();
      const rhythm = keyer.rhythmScore(targetCode, decoded.unit);
      const rhythmHtml = rhythm && rhythm.expected === rhythm.actual
        ? ' · ритм <b>' + rhythm.score + '%</b>'
        : '';
      const targetHtml = '<b>' + escapeHtml(displayLabel(entry)) + '</b> · ' + codeHtml(targetCode, 'accent');
      if (ok) {
        showFeedback('ok', 'Верно передано',
          targetHtml + rhythmHtml + '<br>Точность ритма и скорости — главное в CW, а не абсолютный темп.');
      } else {
        const got = decoded.symbols.map(function (sym) { return escapeHtml(compactLabel(sym.entry)); }).join(' ') || '—';
        showFeedback('err', 'Не совпало',
          'Нужно: ' + targetHtml + '<br>Передано: <b>' + got + '</b> · ' + codeHtml(userCode, 'dim') +
          (rhythm ? '<br>Ритм: <b>' + rhythm.score + '%</b>' : '') +
          '<br><span class="muted">Сброс — попробовать ещё · Enter — следующий знак · этот знак вернётся позже</span>');
      }
      keyer.reset();
      state.keyDown = false;
      if (ok && settings.autoNext) later(nextTransmit, 1500);
      return;
    }

    if (state.mode === 4) {
      const sc = activeScenario();
      if (!sc) return;
      const phrase = sc.phrases[state.phraseIndex % sc.phrases.length];
      if (!phrase) return;
      const ok = phraseMatches(phrase.text, decoded.text);
      recordResult(ok, null);
      const diff = $('#diffBox');
      if (diff) diff.innerHTML = diffTokens(phrase.text, decoded.text);
      showFeedback(ok ? 'ok' : 'err', ok ? 'Фраза принята верно' : 'Есть расхождения',
        'Эталон: <b>' + escapeHtml(phrase.text) + '</b><br>Передано: <b>' + escapeHtml(decoded.text || '—') + '</b>' +
        (ok ? '<br>Отличная работа — ритм и интервалы выдержаны.' : '<br><span class="muted">Сброс — повторить · Enter — следующая фраза</span>'));
      keyer.reset();
      state.keyDown = false;
      if (ok && settings.autoNext) later(nextTransmit, 3200);
      return;
    }

    if (state.mode === 5) {
      const d = ensureDialog();
      const t = qsoTemplateById(d.templateId);
      if (!t) return;
      const step = t.steps[d.stepIndex];
      if (!step || !dialogIsLearner(step)) return;
      const target = dialogStepText(step);
      const ok = phraseMatches(target, decoded.text);
      d.checked = true;
      d.ok = ok;
      recordResult(ok, null);
      const diff = $('#diffBox');
      if (diff) diff.innerHTML = diffTokens(target, decoded.text);
      showFeedback(ok ? 'ok' : 'err', ok ? 'Передача принята верно' : 'Есть расхождения',
        'Эталон: <b>' + escapeHtml(target) + '</b><br>Передано: <b>' + escapeHtml(decoded.text || '—') + '</b>' +
        (ok ? '<br><span class="muted">Позывные повторяются в начале каждой передачи, а сведения — один раз.</span>'
          : '<br><span class="muted">Сброс — повторить · Enter — следующий шаг</span>'));
      keyer.reset();
      state.keyDown = false;
      updateDialogFoot();
      if (ok && settings.autoNext) later(dialogNext, 2600);
    }
  }

  function nextTransmit() {
    clearTimers();
    if (state.mode === 2) renderStage2();
    else if (state.mode === 4) {
      const sc = activeScenario();
      if (sc) state.phraseIndex = (state.phraseIndex + 1) % sc.phrases.length;
      state.phraseChecked = false;
      renderStage4();
    }
  }

  function openReference() {
    if (window.morseAPI && window.morseAPI.openReference) {
      window.morseAPI.openReference();
    } else {
      window.open('reference.html', '_blank', 'width=1180,height=840');
    }
  }

  function showAbout() {
    openModal(
      '<div class="modal-head"><div><h2>Morse Lab</h2>' +
      '<p>Тренажёр приёма и передачи азбуки Морзе по международному стандарту ITU с русской (кириллической) таблицей соответствий.</p></div>' +
      '<button class="modal-close" data-act="closeModal">×</button></div>' +
      '<div class="modal-body">' +
      '<div class="theory-grid">' +
      '<div class="theory-card"><h3>Что внутри</h3><ul>' +
      '<li>5 режимов тренировки: приём и передача одиночных знаков, приём и передача радиообмена, диалог QSO.</li>' +
      '<li>Курс с нуля: 36 уроков, старт с Е и Т; в уроке только знаки его категории.</li>' +
      '<li>Отдельное окно-справочник: буквы, цифры, пунктуация, процедурные сигналы, Q-коды, сокращения, сценарии.</li>' +
      '<li>Гибкие категории и выбор отдельных знаков, Farnsworth, тон и громкость.</li></ul></div>' +
      '<div class="theory-card"><h3>Горячие клавиши</h3><ul>' +
      '<li><code>Space</code> — ключ в режимах передачи (удерживайте).</li>' +
      '<li><code>Enter</code> — проверить ответ / следующий знак.</li>' +
      '<li><code>Ctrl+Enter</code> — проверить фразу в режиме 3.</li>' +
      '<li><code>Esc</code> — закрыть окно.</li></ul></div>' +
      '<div class="theory-card"><h3>Тайминг</h3><p>Точка — 1 единица, тире — 3, пауза внутри знака — 1, между знаками — 3, между словами — 7. Единица = 1200 / WPM мс. Farnsworth сохраняет скорость знаков, растягивая паузы между ними.</p></div>' +
      '<div class="theory-card"><h3>Данные</h3><p>Коды и мнемоники взяты из материалов проекта (Notes): международная и русская азбука, ITU-тайминг, процедурные сигналы, Q-коды, сокращения и практические правила радиообмена. Всё работает офлайн, прогресс хранится локально.</p></div>' +
      '</div></div>' +
      '<div class="modal-foot"><span class="muted" style="font-size:11px;color:var(--dim)">Morse Lab v1.0.4 · Windows 11</span>' +
      '<button class="btn primary small" data-act="closeModal">Понятно</button></div>'
    );
  }

  /* ================= Панель настроек ================= */
  function rangeMarkup(id, min, max, value, step) {
    const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
    return '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + (step || 1) +
      '" value="' + value + '" style="--fill:' + pct + '%">';
  }

  function switchMarkup(id, checked) {
    return '<label class="switch"><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + '><span class="track"></span></label>';
  }

  function collapsibleSetGroup(key, title, right, body) {
    const open = !!settingsOpen[key];
    return '<div class="set-group collapsible' + (open ? '' : ' collapsed') + '" data-group="' + key + '">' +
      '<div class="set-group-title">' +
      '<button type="button" class="set-toggle" data-toggle="' + key + '" aria-expanded="' + open + '">' +
      '<span class="set-caret">▸</span>' + title + '</button>' +
      (right || '') +
      '</div>' +
      '<div class="set-body">' + body + '</div>' +
      '</div>';
  }

  function speedGroupMarkup() {
    const body = rangeMarkup('wpmRange', 6, 40, settings.wpm, 1) +
      '<div class="set-row" style="margin-top:2px"><span class="set-label">Растягивать паузы (Farnsworth)</span>' +
      switchMarkup('farnsworth', settings.farnsworth) + '</div>' +
      '<div id="effWrap"' + (settings.farnsworth ? '' : ' style="display:none"') + '>' +
      '<div class="set-row" style="margin-top:8px"><span class="set-label">Эффективная скорость</span>' +
      '<span class="set-value" id="effVal">' + effectiveWpm() + ' <small>WPM</small></span></div>' +
      rangeMarkup('effRange', 5, 40, settings.effWpm, 1) +
      '</div>' +
      '<div class="hint-line" id="speedHint"></div>';
    return collapsibleSetGroup('speed', 'Скорость',
      '<span class="set-value" id="wpmVal">' + settings.wpm + ' <small>WPM</small></span>', body);
  }

  function toneGroupMarkup() {
    const body = '<div class="set-row"><span class="set-label">Частота</span><span class="set-value" id="toneVal">' + settings.tone + ' <small>Гц</small></span></div>' +
      rangeMarkup('toneRange', 300, 1200, settings.tone, 10) +
      '<div class="set-row" style="margin-top:8px"><span class="set-label">Громкость</span><span class="set-value" id="volVal">' + Math.round(settings.volume * 100) + '%</span></div>' +
      rangeMarkup('volRange', 0, 100, Math.round(settings.volume * 100), 1);
    return collapsibleSetGroup('tone', 'Тон', '<a data-act="testTone">прослушать</a>', body);
  }

  function categoryGroupMarkup() {
    return '<div class="set-group">' +
      '<div class="set-group-title">Категории знаков <a data-act="pickAll">выбрать знаки</a></div>' +
      '<div class="cat-list">' +
      D.categories.map(function (c) {
        const total = entriesForCategory(c.key).length;
        const active = poolForCategory(c.key).length;
        return '<div class="cat-item' + (settings.categories[c.key] ? ' on' : '') + '" data-cat="' + c.key + '">' +
          '<span class="cat-check"></span>' +
          '<span class="cat-name">' + c.title + '</span>' +
          '<span class="cat-count">' + active + '/' + total + '</span>' +
          '<button class="cat-pick" data-pick="' + c.key + '">выбрать</button>' +
          '</div>';
      }).join('') +
      '</div>' +
      '<div class="hint-line">Клик по строке включает или выключает категорию. «Выбрать» — отдельные знаки.</div>' +
      '</div>';
  }

  function scenarioGroupMarkup() {
    return '<div class="set-group">' +
      '<div class="set-group-title">Сценарии <a data-act="allScenarios">включить все</a></div>' +
      '<div class="cat-list">' +
      D.scenarios.map(function (s) {
        const on = settings.scenarios.indexOf(s.id) !== -1;
        return '<div class="cat-item' + (on ? ' on' : '') + '" data-scn="' + s.id + '">' +
          '<span class="cat-check"></span>' +
          '<span class="cat-name">' + escapeHtml(s.title) + '<br><small style="color:var(--dim);font-size:10.5px">' +
          escapeHtml(s.level) + ' · ' + s.phrases.length + ' фраз</small></span>' +
          '</div>';
      }).join('') +
      '</div>' +
      '<div class="hint-line">Активный сценарий выбирается в тренажёре над фразой.</div>' +
      '</div>';
  }

  function dialogTemplateGroupMarkup() {
    const current = state.dialog ? state.dialog.templateId : null;
    return '<div class="set-group">' +
      '<div class="set-group-title">Шаблоны QSO</div>' +
      '<div class="cat-list">' +
      qsoTemplateList().map(function (t) {
        const on = t.id === current;
        return '<div class="cat-item' + (on ? ' on' : '') + '" data-tpl="' + t.id + '">' +
          '<span class="cat-check"></span>' +
          '<span class="cat-name">' + escapeHtml(t.title) + '<br><small style="color:var(--dim);font-size:10.5px">' +
          escapeHtml(t.level) + ' · ' + t.steps.length + ' шагов</small></span>' +
          '</div>';
      }).join('') +
      '</div>' +
      '<div class="hint-line">Шаблон и роль можно сменить и над диалогом. Шаги идут в правильном порядке эфира.</div>' +
      '</div>';
  }

  function miscGroupMarkup() {
    const receive = state.mode === 1 || state.mode === 3 || state.mode === 5;
    const single = state.mode === 1 || state.mode === 2;
    const phraseMode = state.mode >= 3;
    let html = '';
    if (receive) {
      html += '<div class="set-row"><span class="set-label">Повторов при приёме</span>' +
        '<select class="select" id="repeatsSel" style="height:30px">' +
        [1, 2, 3, 4, 5].map(function (n) {
          return '<option value="' + n + '"' + (settings.repeats === n ? ' selected' : '') + '>' + n + '</option>';
        }).join('') + '</select></div>';
    }
    if (phraseMode && state.mode !== 5) {
      html += '<div class="set-row"><span class="set-label">Длина сессии</span>' +
        '<select class="select" id="goalSel" style="height:30px">' +
        [10, 20, 30, 50].map(function (n) {
          return '<option value="' + n + '"' + (settings.sessionGoal === n ? ' selected' : '') + '>' + n + ' ответов</option>';
        }).join('') + '</select></div>';
    }
    if (state.mode !== 2) {
      html += '<div class="set-row"><span class="set-label">Автозвук вопроса</span>' + switchMarkup('autoPlay', settings.autoPlay) + '</div>';
    }
    html += '<div class="set-row"><span class="set-label">Автопереход после верного</span>' + switchMarkup('autoNext', settings.autoNext) + '</div>';
    if (state.mode === 1 || state.mode === 3) {
      html += '<div class="set-row"><span class="set-label">Автопроверка ввода</span>' + switchMarkup('autoSubmitSign', settings.autoSubmitSign) + '</div>';
      html += '<div class="hint-line">' + (state.mode === 1
        ? 'Ответ из одной буквы или цифры проверяется сразу после ввода — без Enter и «Проверить».'
        : 'Как только введённая фраза совпадёт с эталоном, ответ проверится автоматически — без Ctrl+Enter и «Проверить».') + '</div>';
    }
    if (single) {
      html += '<div class="set-row"><span class="set-label">Показывать код знака</span>' + switchMarkup('hintCode', settings.hintCode) + '</div>';
      html += '<div class="hint-line">' + (state.mode === 2
        ? 'В передаче код по умолчанию скрыт: знак нужно вспомнить самому. Подсказка кода доступна на старте.'
        : 'Подсказка кода полезна на старте, но мешает узнавать знак на слух.') + '</div>';
    }
    if (!single) {
      html += '<div class="set-row"><span class="set-label">Строгая пунктуация</span>' + switchMarkup('strict', settings.strict) + '</div>';
      html += '<div class="hint-line">Если выключено, при проверке фраз не учитываются знаки препинания и регистр.</div>';
    }
    if (state.mode === 1 || state.mode === 2) {
      html += '<div class="hint-line">Новая сессия: знаки идут в случайном порядке без повторов. ' +
        'Ошибочные возвращаются в очередь, сессия завершается, когда очередь пуста.</div>';
    }
    return collapsibleSetGroup('misc', 'Тренировка', '', html);
  }

  function renderSettings() {
    const panel = $('#settingsPanel');
    if (!panel) return;
    const phraseMode = state.mode >= 3;
    let html = '<div class="panel-title"><h3>Параметры</h3><span class="sub">' +
      (phraseMode ? 'Радиообмен' : 'Знаки') + '</span></div>';
    html += speedGroupMarkup();
    html += toneGroupMarkup();
    if (state.mode === 5) html += dialogTemplateGroupMarkup();
    else if (phraseMode) html += scenarioGroupMarkup();
    else html += categoryGroupMarkup();
    html += miscGroupMarkup();
    html += '<div class="btn-row" style="margin-top:14px"><button class="btn ghost small" id="resetSettingsBtn" type="button">Сбросить настройки</button></div>';
    panel.innerHTML = html;
    bindSettings();
    updateSpeedHint();
    updatePanelCounts();
  }

  function resetSettingsToDefaults() {
    stopEverything();
    const mode = state.mode;
    // Меняем объект настроек на месте: на него ссылаются AppCtx.settings,
    // модуль курса и расшифровка ручной передачи.
    Object.keys(settings).forEach(function (key) { delete settings[key]; });
    Object.assign(settings, clone(DEFAULT_SETTINGS));
    saveSettings();
    keyer.setTiming(settings.wpm, effectiveWpm());
    paintLangSwitch();
    state.question = null;
    state.answered = false;
    state.evaluated = false;
    state.phraseIndex = 0;
    state.phraseChecked = false;
    state.scenarioId = null;
    state.dialog = mode === 5 ? freshDialog() : null;
    state.session = freshSession();
    state.queue = null;
    state.queueTotal = 0;
    state.queueSig = '';
    state.sessionDone = false;
    renderSettings();
    renderStage();
    renderStats();
    toast('Параметры сброшены по умолчанию');
  }

  function setRangeFill(el) {
    if (!el) return;
    const min = Number(el.min) || 0;
    const max = Number(el.max) || 100;
    const val = Number(el.value) || 0;
    el.style.setProperty('--fill', ((val - min) / (max - min) * 100) + '%');
  }

  function updateSpeedHint() {
    const t = audio.timing(audioSettings());
    const hint = $('#speedHint');
    if (hint) {
      hint.innerHTML = 'Точка ≈ <b>' + Math.round(t.unit * 1000) + '</b> мс · пауза между знаками ≈ <b>' +
        Math.round(t.charGap * 1000) + '</b> мс' + (settings.farnsworth && effectiveWpm() < settings.wpm ? ' · Farnsworth' : '');
    }
    $$('[data-live-wpm]').forEach(function (el) { el.textContent = settings.wpm + ' WPM'; });
    $$('[data-live-unit]').forEach(function (el) { el.textContent = Math.round(1200 / settings.wpm) + ' мс'; });
  }

  function updatePanelCounts() {
    const badge = $('#poolInfo');
    if (!badge) return;
    if (state.mode >= 3) {
      const scn = enabledScenarios();
      const phrases = scn.reduce(function (n, s) { return n + s.phrases.length; }, 0);
      badge.textContent = scn.length + ' ' + plural(scn.length, 'сценарий', 'сценария', 'сценариев') +
        ' · ' + phrases + ' ' + plural(phrases, 'фраза', 'фразы', 'фраз');
      return;
    }
    const pool = getPool();
    badge.textContent = pool.length + ' ' + plural(pool.length, 'знак', 'знака', 'знаков') + ' в пуле';
  }

  function plural(n, one, few, many) {
    const mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  }

  function bindSettings() {
    const panel = $('#settingsPanel');
    if (!panel) return;

    $$('[data-toggle]', panel).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.dataset.toggle;
        settingsOpen[key] = !settingsOpen[key];
        const group = btn.closest('.set-group');
        if (group) group.classList.toggle('collapsed', !settingsOpen[key]);
        btn.setAttribute('aria-expanded', settingsOpen[key] ? 'true' : 'false');
      });
    });

    function onRange(id, handler) {
      const el = $('#' + id, panel);
      if (!el) return;
      setRangeFill(el);
      el.addEventListener('input', function () {
        setRangeFill(el);
        handler(Number(el.value));
      });
    }

    onRange('wpmRange', function (v) {
      settings.wpm = v;
      if (settings.effWpm > v) settings.effWpm = v;
      saveSettings();
      keyer.setTiming(settings.wpm, effectiveWpm());
      const wpmVal = $('#wpmVal');
      if (wpmVal) wpmVal.innerHTML = v + ' <small>WPM</small>';
      const effVal = $('#effVal');
      if (effVal) effVal.innerHTML = effectiveWpm() + ' <small>WPM</small>';
      const effRange = $('#effRange');
      if (effRange) { effRange.value = settings.effWpm; setRangeFill(effRange); }
      updateSpeedHint();
      updateStageSpeedMeta();
    });

    onRange('effRange', function (v) {
      settings.effWpm = Math.min(v, settings.wpm);
      saveSettings();
      const effVal = $('#effVal');
      if (effVal) effVal.innerHTML = effectiveWpm() + ' <small>WPM</small>';
      updateSpeedHint();
      updateStageSpeedMeta();
    });

    onRange('toneRange', function (v) {
      settings.tone = v;
      saveSettings();
      const el = $('#toneVal');
      if (el) el.innerHTML = v + ' <small>Гц</small>';
    });

    onRange('volRange', function (v) {
      settings.volume = v / 100;
      saveSettings();
      const el = $('#volVal');
      if (el) el.textContent = v + '%';
    });

    const farn = $('#farnsworth', panel);
    if (farn) {
      farn.addEventListener('change', function () {
        settings.farnsworth = farn.checked;
        if (settings.farnsworth) {
          if (settings.effWpm >= settings.wpm) settings.effWpm = Math.max(5, Math.round(settings.wpm * 0.6));
        }
        saveSettings();
        renderSettings();
        keyer.setTiming(settings.wpm, effectiveWpm());
        updateStageSpeedMeta();
      });
    }

    const repeats = $('#repeatsSel', panel);
    if (repeats) {
      repeats.addEventListener('change', function () {
        settings.repeats = Number(repeats.value);
        saveSettings();
        $$('[data-live-repeats]').forEach(function (el) { el.textContent = settings.repeats; });
      });
    }

    const goalSel = $('#goalSel', panel);
    if (goalSel) {
      goalSel.addEventListener('change', function () {
        settings.sessionGoal = Number(goalSel.value);
        state.session.goal = settings.sessionGoal;
        saveSettings();
        renderStats();
        updateFoot1();
        updateFoot2();
        updateFoot3();
        updateFoot4();
      });
    }

    ['autoPlay', 'autoNext', 'hintCode', 'strict', 'autoSubmitSign'].forEach(function (key) {
      const el = $('#' + key, panel);
      if (!el) return;
      el.addEventListener('change', function () {
        settings[key] = el.checked;
        saveSettings();
        if (key === 'hintCode') renderStage();
      });
    });

    $$('[data-cat]', panel).forEach(function (row) {
      row.addEventListener('click', function (e) {
        if (e.target.closest('[data-pick]')) return;
        const cat = row.dataset.cat;
        settings.categories[cat] = !settings.categories[cat];
        saveSettings();
        row.classList.toggle('on', settings.categories[cat]);
        updatePanelCounts();
        updateAfterPoolChange();
      });
    });

    $$('[data-pick]', panel).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openPicker(btn.dataset.pick);
      });
    });

    $$('[data-scn]', panel).forEach(function (row) {
      row.addEventListener('click', function () {
        const id = row.dataset.scn;
        const idx = settings.scenarios.indexOf(id);
        if (idx === -1) {
          settings.scenarios.push(id);
        } else {
          if (settings.scenarios.length === 1) { toast('Нужен хотя бы один сценарий'); return; }
          settings.scenarios.splice(idx, 1);
        }
        saveSettings();
        row.classList.toggle('on', settings.scenarios.indexOf(id) !== -1);
        if (state.mode >= 3) {
          if (settings.scenarios.indexOf(state.scenarioId) === -1) state.scenarioId = settings.scenarios[0];
          renderStage();
        }
      });
    });

    $$('[data-tpl]', panel).forEach(function (row) {
      row.addEventListener('click', function () {
        const id = row.dataset.tpl;
        const t = qsoTemplateById(id);
        if (!t) return;
        state.dialog = freshDialog();
        state.dialog.templateId = id;
        state.dialog.values = Object.assign({}, t.defaults);
        state.evaluated = false;
        renderSettings();
        renderStage5();
      });
    });

    const resetBtn = $('#resetSettingsBtn', panel);
    if (resetBtn) resetBtn.addEventListener('click', resetSettingsToDefaults);
  }

  function updateStageSpeedMeta() {
    $$('[data-live-wpm]').forEach(function (el) { el.textContent = settings.wpm + ' WPM'; });
    $$('[data-live-unit]').forEach(function (el) { el.textContent = Math.round(1200 / settings.wpm) + ' мс'; });
    const meta = $('#liveMeta');
    if (meta && !keyer.marks.length) {
      meta.innerHTML = 'Темп: <b>' + settings.wpm + ' WPM</b> · точка ≈ <b>' + Math.round(1200 / settings.wpm) + ' мс</b>';
    }
  }

  function updateAfterPoolChange() {
    const pool = getPool();
    updatePanelCounts();
    if (!pool.length) {
      if (state.mode === 1 || state.mode === 2) renderStage();
      return;
    }
    if (state.mode === 1 || state.mode === 2) {
      if (state.queueSig !== poolSignature(pool) || !state.queue) {
        renderStage();
        return;
      }
    }
    if (state.mode === 1) {
      if (!state.question || pool.indexOf(state.question.entry) === -1) newQuestion1();
      else updateFoot1();
    } else if (state.mode === 2) {
      if (!state.question || pool.indexOf(state.question.entry) === -1) renderStage2();
      else updateTarget2();
    }
  }

  /* ================= Выбор отдельных знаков ================= */
  function openPicker(initialCat) {
    const cats = D.categories.map(function (c) { return c.key; });
    const picks = {};
    cats.forEach(function (cat) {
      const all = D[cat].map(function (e) { return e.id; });
      const sel = settings.selected[cat];
      picks[cat] = sel && sel.length ? sel.slice() : all.slice();
    });
    let current = initialCat && cats.indexOf(initialCat) !== -1 ? initialCat : cats[0];

    function paint() {
      const cat = current;
      const list = D[cat];
      const title = D.categories.filter(function (c) { return c.key === cat; })[0].title;
      const chips = list.map(function (e) {
        const lbl = e.category === 'letters'
          ? [e.latin, e.cyr].filter(Boolean).join('/')
          : (e.label || e.id);
        return '<button class="pick' + (picks[cat].indexOf(e.id) !== -1 ? ' on' : '') + '" data-pick-id="' + e.id + '">' +
          '<span class="p-label">' + escapeHtml(lbl) + '</span>' +
          '<span class="p-code">' + escapeHtml(codeText(codeOf(e))) + '</span>' +
          '</button>';
      }).join('');
      const tabs = cats.map(function (c) {
        const cc = D.categories.filter(function (x) { return x.key === c; })[0];
        return '<button data-pick-cat="' + c + '" class="btn tiny ' + (c === cat ? 'primary' : 'ghost') + '" style="margin:2px">' +
          cc.title + '</button>';
      }).join('');
      openModal(
        '<div class="modal-head"><div><h2>Выбор знаков · ' + title + '</h2>' +
        '<p>Снимите отметку со знаков, которые не должны попадать в тренировку. Категория должна быть включена в параметрах.</p></div>' +
        '<button class="modal-close" data-act="closeModal">×</button></div>' +
        '<div class="modal-body">' +
        '<div style="display:flex;flex-wrap:wrap;gap:2px;margin-bottom:16px">' + tabs + '</div>' +
        '<div class="pick-grid" id="pickGrid">' + chips + '</div>' +
        '</div>' +
        '<div class="modal-foot"><span id="pickCount" style="font-size:12px;color:var(--muted)"></span>' +
        '<div style="display:flex;gap:8px"><button class="btn ghost small" data-pick-all="1">Все</button>' +
        '<button class="btn ghost small" data-pick-none="1">Ничего</button>' +
        '<button class="btn primary small" data-pick-save="1">Готово</button></div></div>'
      );

      function refreshCount() {
        const el = $('#pickCount');
        if (el) el.textContent = 'Выбрано ' + picks[cat].length + ' из ' + list.length;
      }
      refreshCount();

      $$('#modal [data-pick-cat]').forEach(function (b) {
        b.addEventListener('click', function () {
          current = b.dataset.pickCat;
          paint();
        });
      });

      $$('#modal [data-pick-id]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          const id = chip.dataset.pickId;
          const idx = picks[cat].indexOf(id);
          if (idx === -1) picks[cat].push(id);
          else picks[cat].splice(idx, 1);
          chip.classList.toggle('on', picks[cat].indexOf(id) !== -1);
          refreshCount();
        });
      });

      const allBtn = $('#modal [data-pick-all]');
      if (allBtn) allBtn.addEventListener('click', function () {
        picks[cat] = list.map(function (e) { return e.id; });
        $$('#modal [data-pick-id]').forEach(function (c) { c.classList.add('on'); });
        refreshCount();
      });

      const noneBtn = $('#modal [data-pick-none]');
      if (noneBtn) noneBtn.addEventListener('click', function () {
        picks[cat] = [];
        $$('#modal [data-pick-id]').forEach(function (c) { c.classList.remove('on'); });
        refreshCount();
      });

      const saveBtn = $('#modal [data-pick-save]');
      if (saveBtn) saveBtn.addEventListener('click', function () {
        cats.forEach(function (c) {
          if (picks[c].length === D[c].length) settings.selected[c] = [];
          else settings.selected[c] = picks[c].slice();
        });
        saveSettings();
        closeModal();
        renderSettings();
        updateAfterPoolChange();
        toast('Набор знаков обновлён');
      });
    }

    paint();
  }

  /* ================= Сцена тренажёра ================= */
  function renderStage() {
    if (state.mode === 1) renderStage1();
    else if (state.mode === 2) renderStage2();
    else if (state.mode === 3) renderStage3();
    else if (state.mode === 4) renderStage4();
    else if (state.mode === 5) renderStage5();
  }

  function renderEmptyPool() {
    const stage = $('#stage');
    if (!stage) return;
    stopEverything();
    stage.innerHTML =
      '<div class="stage-head"><div class="badge-row"><span class="badge">Режим ' + MODES[state.mode].num + '</span></div>' +
      '<h2>' + MODES[state.mode].title + '</h2><p>' + MODES[state.mode].sub + '</p></div>' +
      '<div class="stage-body"><div class="stage-empty"><b>Нет доступных знаков.</b><br>' +
      'Включите хотя бы одну категорию или снимите ограничения в выборе знаков.<br>' +
      '<button class="btn primary small" id="emptyPickBtn" style="margin-top:14px">Выбрать знаки</button></div></div>';
    const btn = $('#emptyPickBtn');
    if (btn) btn.addEventListener('click', function () { openPicker('letters'); });
  }

  function renderSessionDone() {
    const stage = $('#stage');
    if (!stage) return;
    stopEverything();
    state.sessionDone = true;
    const s = state.session;
    const total = state.queueTotal || s.goal || 0;
    const transmit = state.mode === 2;
    stage.innerHTML =
      '<div class="stage-head">' +
      '<div class="badge-row"><span class="badge">Режим ' + MODES[state.mode].num + '</span><span class="badge ghost" id="poolInfo"></span></div>' +
      '<h2>Сессия завершена</h2>' +
      '<p>Все знаки ' + (transmit ? 'переданы' : 'приняты') + ' верно — очередь пуста.</p>' +
      '</div>' +
      '<div class="stage-body"><div class="session-done">' +
      '<div class="done-mark">✓</div>' +
      '<div class="done-title">' + (transmit ? 'Передано' : 'Принято') + ' <b>' + total + '</b> ' +
      plural(total, 'знак', 'знака', 'знаков') + '</div>' +
      '<div class="done-stats">' +
      '<span>Точность <b>' + accuracy() + '%</b></span>' +
      '<span>Верных <b>' + s.correct + '</b></span>' +
      '<span>Лучшая серия <b>' + s.best + '</b></span>' +
      '</div>' +
      '<div class="done-note">Ошибочные знаки возвращались в очередь, поэтому сессия заканчивается только после ' +
      'безошибочного прохождения всех знаков.</div>' +
      '<button class="btn primary" id="restartSession">Новая сессия</button>' +
      '</div></div>';
    const btn = $('#restartSession');
    if (btn) btn.addEventListener('click', restartSession);
    updatePanelCounts();
    renderStats();
  }

  /* ---------------- Режим 1: приём одного знака ---------------- */
  function renderStage1() {
    const stage = $('#stage');
    if (!stage) return;
    clearTimers();
    audio.stop();
    keyer.reset();
    state.evaluated = false;
    const pool = getPool();
    if (!pool.length) { renderEmptyPool(); return; }

    stage.innerHTML =
      '<div class="stage-head">' +
      '<div class="badge-row"><span class="badge">Режим 01</span><span class="badge ghost" id="poolInfo"></span></div>' +
      '<h2>Приём на слух · один знак</h2>' +
      '<p>Нажмите «Слушать», узнайте знак на слух и введите его. Enter — проверить, «Слушать» — повторить.</p>' +
      '</div>' +
      '<div class="stage-body">' +
      '<div class="listen-panel">' +
      '<button class="play-btn" id="playBtn" type="button"><span class="play-icon">▶</span><span>Слушать</span></button>' +
      '<div class="signal-anim" id="signalAnim">' + new Array(26).fill('<i></i>').join('') + '</div>' +
      '<div class="listen-meta"><span>Повторов: <b data-live-repeats>' + settings.repeats + '</b></span>' +
      '<span>Скорость: <b data-live-wpm>' + settings.wpm + ' WPM</b></span></div>' +
      '</div>' +
      '<form id="answerForm" autocomplete="off">' +
      '<div class="answer-row">' +
      '<div class="answer-wrap"><input id="answerInput" class="answer-input" type="text" spellcheck="false" autocomplete="off" placeholder="Введите знак и нажмите Enter…">' +
      '<div class="answer-hint" id="answerHint"></div></div>' +
      '<button class="btn primary" type="submit" id="checkBtn">Проверить</button>' +
      '</div></form>' +
      punctuationKeyboardMarkup() +
      '<div class="feedback" id="feedback"></div>' +
      '<div class="stage-note"><b>Как узнавать на слух.</b> Не считайте точки и тире — запоминайте рисунок и напев целиком. ' +
      'Если знак не узнаётся, нажмите «Слушать» ещё раз: повтор в том же темпе полезнее, чем разбор по элементам. ' +
      'Знаки идут в случайном порядке без повторов; ошибочные возвращаются в очередь, а сессия завершается, когда все знаки приняты верно.</div>' +
      '<div class="stage-foot">' +
      '<div class="progress"><div class="progress-fill" id="progressFill"></div></div>' +
      '<div class="foot-meta"><span id="qCounter"></span><span id="qScore"></span></div>' +
      '</div></div>';

    const form = $('#answerForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      checkAnswer1();
    });
    $('#playBtn').addEventListener('click', function () {
      audio.prime();
      playCurrent1();
      const input = $('#answerInput');
      if (input) input.focus();
    });
    const answerInput = $('#answerInput');
    if (answerInput) {
      // В тренировке букв и цифр в поле всегда остаётся только один знак:
      // новая буква или цифра заменяет предыдущую, а не дописывается к ней.
      answerInput.addEventListener('keydown', function (e) {
        if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
        const entry = state.question && state.question.entry;
        if (!entry || (entry.category !== 'letters' && entry.category !== 'digits')) return;
        if (typeof e.key === 'string' && e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key)) {
          answerInput.value = '';
        }
      });
      answerInput.addEventListener('input', function () {
        const entry = state.question && state.question.entry;
        if (entry && (entry.category === 'letters' || entry.category === 'digits')) {
          const val = answerInput.value.trim();
          if (val.length > 1) answerInput.value = val.slice(-1);
        }
        if (!settings.autoSubmitSign || state.answered) return;
        if (!entry || (entry.category !== 'letters' && entry.category !== 'digits')) return;
        if (answerInput.value.trim().length !== 1) return;
        checkAnswer1();
      });
    }

    newQuestion1(true);
  }

  function updateFoot1() {
    const s = state.session;
    const total = state.queueTotal || s.goal || 1;
    const done = masteredCount();
    const left = state.queue ? state.queue.length : 0;
    const fill = $('#progressFill');
    if (fill) fill.style.width = Math.min(100, total ? (done / total) * 100 : 0) + '%';
    const counter = $('#qCounter');
    if (counter) {
      counter.innerHTML = 'Принято <b>' + done + '</b> из <b>' + total + '</b>';
    }
    const score = $('#qScore');
    if (score) {
      score.innerHTML = 'Осталось <b>' + left + '</b> · точность <b>' + accuracy() + '%</b> · серия <b>' + s.streak + '</b>';
    }
    updatePanelCounts();
  }

  function updateHint1() {
    const hint = $('#answerHint');
    if (!hint) return;
    if (!state.question) { hint.innerHTML = ''; return; }
    if (settings.hintCode) {
      hint.innerHTML = codeHtml(codeOf(state.question.entry), 'accent');
    } else {
      hint.innerHTML = '';
    }
  }

  function newQuestion1() {
    clearTimers();
    const pool = ensureQueue();
    if (!pool.length) { renderEmptyPool(); return; }
    if (!state.queue.length) { renderSessionDone(); return; }
    const entry = state.queue[0];
    state.question = { entry: entry, startedAt: performance.now() };
    state.answered = false;
    state.evaluated = false;
    const input = $('#answerInput');
    if (input) {
      input.value = '';
      input.classList.remove('ok', 'err');
      input.focus();
    }
    hideFeedback();
    updateHint1();
    updatePunctKeyboard();
    updateFoot1();
    setPlaying(false);
    if (settings.autoPlay) {
      later(playCurrent1, 300);
    }
  }

  function playCurrent1() {
    const entry = state.question && state.question.entry;
    if (!entry) return;
    audio.prime();
    setPlaying(true);
    audio.playEntryRepeated(entry, audioSettings(), settings.repeats).then(function () {
      setPlaying(false);
    }).catch(function () { setPlaying(false); });
  }

  function checkAnswer1() {
    const entry = state.question && state.question.entry;
    if (!entry) return;
    if (state.answered) { newQuestion1(); return; }
    const input = $('#answerInput');
    const value = input.value;
    if (!value.trim()) { input.focus(); return; }

    const ok = isCorrectEntry(entry, value);
    state.answered = true;
    if (state.evaluated) return;
    state.evaluated = true;
    const dt = performance.now() - state.question.startedAt;
    if (ok) markMastered(entry);
    else requeueWrong(entry);
    recordResult(ok, dt);
    input.classList.add(ok ? 'ok' : 'err');
    updateFoot1();

    const detail = '<b>' + escapeHtml(displayLabel(entry)) + '</b>' +
      (entry.category === 'letters' ? ' <span class="muted">(' + escapeHtml(entryTitle(entry)) + ')</span>' : '') +
      ' · ' + codeHtml(codeOf(entry), 'accent');
    const altNote = (ok && entry.category === 'punctuation' &&
      String(value).trim() !== (entry.label || entry.id))
      ? '<br><span class="muted">Этот знак использует тот же код Морзе — ответ принят.</span>'
      : '';

    if (ok) {
      const finished = state.queue && state.queue.length === 0;
      showFeedback('ok', 'Верно!',
        detail + '<br>' + escapeHtml(entryNote(entry) || '') + altNote +
        (finished ? '<br><span class="muted">Это был последний знак сессии.</span>'
          : (settings.autoNext ? '' : '<br><span class="muted">Enter — следующий знак</span>')));
      if (settings.autoNext) later(newQuestion1, 1000);
    } else {
      const mnem = entryNote(entry);
      showFeedback('err', 'Не угадали',
        'Правильный ответ: ' + detail +
        (mnem ? '<br>' + escapeHtml(mnem) : '') +
        '<br><span class="muted">Enter — следующий знак · «Слушать» — повторить · этот знак вернётся в очереди позже</span>');
      audio.playEntry(entry, audioSettings());
    }
  }

  /* ---------------- Режим 2: передача одного знака ---------------- */
  function renderStage2() {
    const stage = $('#stage');
    if (!stage) return;
    stopEverything();
    const pool = ensureQueue();
    if (!pool.length) { renderEmptyPool(); return; }
    if (!state.queue.length) { renderSessionDone(); return; }

    const entry = state.queue[0];
    state.question = { entry: entry, startedAt: performance.now() };
    state.evaluated = false;
    keyer.setTiming(settings.wpm, effectiveWpm());

    stage.innerHTML =
      '<div class="stage-head">' +
      '<div class="badge-row"><span class="badge">Режим 02</span><span class="badge ghost" id="poolInfo"></span></div>' +
      '<h2>Передача · один знак</h2>' +
      '<p>Передайте показанный знак прямым ключом: удерживайте <b>ПРОБЕЛ</b> или кнопку ключа. Короткое нажатие — точка, длинное — тире.</p>' +
      '</div>' +
      '<div class="stage-body">' +
      '<div class="transmit-grid">' +
      '<div class="target-panel">' +
      '<div class="target-label" id="targetLabel"></div>' +
      '<div class="target-code" id="targetCode"></div>' +
      '<div class="target-note" id="targetNote"></div>' +
      '<button class="btn ghost small" id="listenRef" style="margin-top:8px">▶ Эталон</button>' +
      '</div>' +
      '<div class="key-area">' +
      '<div class="key-pad" id="keyPad"><span>КЛЮЧ</span><small>ПРОБЕЛ или мышь — удерживайте</small></div>' +
      '<div class="live-code" id="liveCode"></div>' +
      '<div class="key-meta" id="liveMeta"></div>' +
      '</div></div>' +
      '<div class="feedback" id="feedback"></div>' +
      '<div class="stage-note"><b>Прямой ключ.</b> Короткое нажатие — точка, нажатие примерно в три раза дольше — тире. ' +
      'Пауза внутри знака — одна точка, между знаками — три, между словами — семь. Звук знака не проигрывается: код нужно ' +
      'вспомнить самому, а «Эталон» — подсказка. Знаки идут без повторов, ошибочные возвращаются в очередь; сессия ' +
      'завершается, когда все знаки переданы верно.</div>' +
      '<div class="stage-foot">' +
      '<div class="btn-row" style="margin-top:0">' +
      '<button class="btn primary small" id="checkKey2">Проверить</button>' +
      '<button class="btn ghost small" id="resetKey">Сброс</button>' +
      '<button class="btn ghost small" id="skipKey">Пропустить</button>' +
      '</div>' +
      '<div class="progress" style="margin-top:12px"><div class="progress-fill" id="progressFill"></div></div>' +
      '<div class="foot-meta"><span id="qCounter"></span><span id="qScore"></span></div>' +
      '</div></div>';

    const pad = $('#keyPad');
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { pad.setPointerCapture(e.pointerId); } catch (err) {}
      handleKeyDown();
    });
    pad.addEventListener('pointerup', function (e) {
      e.preventDefault();
      handleKeyUp();
    });
    pad.addEventListener('pointercancel', function () { handleKeyUp(); });
    pad.addEventListener('lostpointercapture', function () { if (state.keyDown) handleKeyUp(); });
    pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    $('#listenRef').addEventListener('click', function () {
      audio.prime();
      audio.playEntry(state.question.entry, audioSettings());
    });
    $('#checkKey2').addEventListener('click', function () {
      if (!keyer.marks.length) {
        showFeedback('info', 'Пока ничего не передано', 'Удерживайте ПРОБЕЛ или кнопку ключа, чтобы передать знак.');
        return;
      }
      evaluateTransmit();
    });
    $('#resetKey').addEventListener('click', function () {
      resetAttempt();
      hideFeedback();
      state.evaluated = false;
    });
    $('#skipKey').addEventListener('click', function () {
      if (!state.queue || !state.queue.length) return;
      const skipped = state.queue.shift();
      state.queue.push(skipped);
      state.question = null;
      renderStage2();
    });

    updateTarget2();
    updateLive();
    updateFoot2();
  }

  function updateTarget2() {
    const entry = state.question && state.question.entry;
    if (!entry) return;
    const label = displayLabel(entry);
    const target = $('#targetLabel');
    if (target) {
      target.textContent = label;
      target.className = 'target-label' + (label.length > 2 ? ' multi' : '');
    }
    const codeEl = $('#targetCode');
    if (codeEl) {
      if (settings.hintCode) {
        codeEl.innerHTML = codeHtml(codeOf(entry), 'lg accent');
      } else {
        codeEl.innerHTML = '<span class="target-note">Код скрыт — передайте знак по памяти</span>';
      }
    }
    const note = $('#targetNote');
    if (note) {
      let noteText = entryTitle(entry);
      if (settings.hintCode && entry.mnemRu) noteText += ' · ' + entry.mnemRu;
      note.textContent = noteText;
    }
    updatePanelCounts();
    updateFoot2();
  }

  function updateFoot2() {
    const s = state.session;
    const total = state.queueTotal || s.goal || 1;
    const done = masteredCount();
    const left = state.queue ? state.queue.length : 0;
    const fill = $('#progressFill');
    if (fill) fill.style.width = Math.min(100, total ? (done / total) * 100 : 0) + '%';
    const counter = $('#qCounter');
    if (counter) counter.innerHTML = 'Передано <b>' + done + '</b> из <b>' + total + '</b>';
    const score = $('#qScore');
    if (score) score.innerHTML = 'Осталось <b>' + left + '</b> · точность <b>' + accuracy() + '%</b> · серия <b>' + s.streak + '</b>';
  }

  /* ---------------- Режим 5: диалог QSO ---------------- */
  const DLG_LABELS = {
    aCall: 'Позывной A', bCall: 'Позывной B',
    aName: 'Имя A', bName: 'Имя B',
    aQth: 'QTH A', bQth: 'QTH B',
    aRst: 'RST A', bRst: 'RST B',
    aRig: 'Аппарат A', bRig: 'Аппарат B',
    aAnt: 'Антенна A', bAnt: 'Антенна B',
    aPwr: 'Мощность A', bPwr: 'Мощность B',
    aWx: 'Погода A', bWx: 'Погода B',
    aSerial: 'Номер A', bSerial: 'Номер B'
  };

  const DLG_RANDOM = {
    calls: ['R1ABC', 'UA3XYZ', 'RW9DX', 'RA6LFE', 'UA1ZZ', 'R3DDD', 'UA4WQ', 'RZ9AA'],
    namesA: ['ИВАН', 'ПЁТР', 'СЕРГЕЙ', 'МИХАИЛ', 'АНДРЕЙ', 'АЛЕКСЕЙ'],
    namesB: ['ОЛЕГ', 'ДМИТРИЙ', 'НИКОЛАЙ', 'ПАВЕЛ', 'ВИКТОР', 'ЮРИЙ'],
    qthA: ['МОСКВА', 'ТВЕРЬ', 'КАЗАНЬ', 'СОЧИ', 'ПСКОВ', 'ОРЁЛ'],
    qthB: ['ТУЛА', 'СПБ', 'ОМСК', 'УФА', 'КУРСК', 'ТОМСК'],
    rigsA: ['IC7300', 'FT991', 'KX3', 'TS590'],
    rigsB: ['FT891', 'IC718', 'G90', 'TS480'],
    antsA: ['DIPOLE', 'VERTICAL', 'LW', 'YAGI'],
    antsB: ['WIRE', 'GP', 'DP', 'INV V'],
    wx: ['SUNNY 22C', 'CLOUDY 18C', 'RAIN 12C', 'WINDY 15C', 'CLEAR 25C']
  };

  function qsoTemplateList() { return D.qsoTemplates || []; }

  function qsoTemplateById(id) {
    return qsoTemplateList().filter(function (t) { return t.id === id; })[0] || null;
  }

  function freshDialog() {
    const t = qsoTemplateById('minimum') || qsoTemplateList()[0];
    return {
      templateId: t ? t.id : null,
      stepIndex: 0,
      learner: 'a',
      values: t ? Object.assign({}, t.defaults) : {},
      checked: false,
      ok: false,
      heard: false,
      input: '',
      finished: false
    };
  }

  function ensureDialog() {
    if (!state.dialog) state.dialog = freshDialog();
    let t = qsoTemplateById(state.dialog.templateId);
    if (!t) {
      state.dialog.templateId = qsoTemplateList()[0] ? qsoTemplateList()[0].id : null;
      t = qsoTemplateById(state.dialog.templateId);
      if (t) state.dialog.values = Object.assign({}, t.defaults);
    }
    return state.dialog;
  }

  function dialogRender(text) {
    const d = ensureDialog();
    return String(text || '').replace(/\{(\w+)\}/g, function (m, key) {
      return d.values[key] == null ? m : String(d.values[key]);
    });
  }

  function dialogStepText(step) { return dialogRender(step && step.text); }
  function dialogStepRu(step) { return dialogRender(step && step.ru); }

  function dialogIsLearner(step) {
    const d = ensureDialog();
    return !!step && step.from === d.learner;
  }

  function dialogStation(role) {
    const d = ensureDialog();
    const call = role === 'a' ? d.values.aCall : d.values.bCall;
    const mine = role === d.learner;
    return (role === 'a' ? 'A' : 'B') + ' · ' + (call || '—') + (mine ? ' · вы' : ' · корреспондент');
  }

  function repeatBadge(rep) {
    if (rep === 'over') return '<span class="badge good">в каждой передаче</span>';
    if (rep === 'end') return '<span class="badge warn">только в конце</span>';
    return '<span class="badge ghost">один раз</span>';
  }

  function dialogPhases(t) {
    const out = [];
    t.steps.forEach(function (s) {
      if (out.indexOf(s.phase) === -1) out.push(s.phase);
    });
    return out;
  }

  function dialogRuleMarkup() {
    return '<details class="dlg-rules">' +
      '<summary>Что повторять, а что — нет</summary>' +
      '<div class="dlg-rules-body">' +
      '<div><b>Повторяется в каждой передаче</b><ul>' +
      '<li><code>[позывной адресата] DE [ваш позывной]</code> — идентификация в начале: до DE — кому отвечаете, после DE — от кого.</li>' +
      '<li><code>K</code> или <code>KN</code> — приглашение к ответу в конце.</li></ul></div>' +
      '<div><b>Передаётся один раз</b><ul>' +
      '<li><code>QRL?</code> и <code>CQ</code> — только до установления связи.</li>' +
      '<li><code>RST</code>, <code>NAME</code>, <code>QTH</code> — сведения для лога, их не дублируют в следующих сообщениях.</li>' +
      '<li><code>RIG</code>, <code>ANT</code>, <code>PWR</code>, <code>WX</code> — дополнительная информация, тоже один раз.</li>' +
      '<li><code>73</code> и <code>SK</code> — только в самом конце.</li></ul></div>' +
      '<div><b>Запомнить порядок</b><ol>' +
      '<li>Проверка частоты: <code>QRL?</code></li>' +
      '<li>Вызов или ответ: <code>CQ … K</code> / <code>[позывной адресата] DE [ваш позывной] KN</code></li>' +
      '<li>Установление связи: приветствие и <code>UR RST</code></li>' +
      '<li>Основные сведения: <code>NAME</code>, <code>QTH</code></li>' +
      '<li>Проверка приёма: <code>HW CPY?</code></li>' +
      '<li>Завершение: <code>73</code>, <code>SK</code></li></ol></div>' +
      '</div></details>';
  }

  function renderDialogInputs(t) {
    const keys = Object.keys(t.defaults);
    return '<div class="dlg-values">' + keys.map(function (key) {
      return '<label class="dlg-field"><span>' + escapeHtml(DLG_LABELS[key] || key) + '</span>' +
        '<input type="text" spellcheck="false" data-dialog-val="' + key + '" value="' +
        escapeHtml(ensureDialog().values[key] == null ? '' : ensureDialog().values[key]) + '"></label>';
    }).join('') + '</div>';
  }

  function dialogBubble(step, index, current) {
    const d = ensureDialog();
    const mine = step.from === d.learner;
    const hidden = current && !mine && !d.checked;
    const text = hidden
      ? '<span class="dlg-hidden">Слушайте корреспондента и запишите услышанное…</span>'
      : escapeHtml(dialogStepText(step));
    const ru = hidden ? '' : '<div class="dlg-ru" data-dialog-ru="' + index + '">' + escapeHtml(dialogStepRu(step)) + '</div>';
    return '<div class="dlg-bubble ' + step.from + (mine ? ' mine' : '') + (current ? ' current' : '') + '"' +
      ' id="' + (current ? 'dialogCurrentBubble' : 'dialogStep' + index) + '" data-dialog-step="' + index + '">' +
      '<div class="dlg-meta"><span class="dlg-who">' + escapeHtml(dialogStation(step.from)) + '</span>' +
      '<span class="dlg-phase-name">' + escapeHtml(step.phase) + '</span>' + repeatBadge(step.repeat) + '</div>' +
      '<div class="dlg-text" data-dialog-text="' + index + '">' + text + '</div>' + ru +
      (current && step.note ? '<div class="dlg-note">' + escapeHtml(step.note) + '</div>' : '') +
      '</div>';
  }

  function renderDialogTranscript(t) {
    const d = ensureDialog();
    const box = $('#dialogTranscript');
    if (!box) return;
    const parts = t.steps.map(function (step, i) {
      if (i > d.stepIndex) return '';
      return dialogBubble(step, i, i === d.stepIndex);
    }).join('');
    box.innerHTML = parts;
  }

  function dialogTargetMarkup(t) {
    const d = ensureDialog();
    if (d.finished || d.stepIndex >= t.steps.length) return '';
    const step = t.steps[d.stepIndex];
    if (!dialogIsLearner(step)) return '';
    return '<div class="dlg-target"><div class="dlg-target-lbl">Передайте ключом</div>' +
      '<div class="dlg-target-text" id="dialogTargetText">' + escapeHtml(dialogStepText(step)) + '</div></div>';
  }

  function dialogActionMarkup(t) {
    const d = ensureDialog();
    if (d.finished || d.stepIndex >= t.steps.length) return '';
    const step = t.steps[d.stepIndex];
    let html = '<div class="dlg-action">' +
      '<div class="dlg-action-head"><b>' + (dialogIsLearner(step) ? 'Ваша передача' : 'Приём от корреспондента') + '</b>' +
      '<span class="badge ghost">' + escapeHtml(step.phase) + '</span></div>';
    if (dialogIsLearner(step)) {
      html += dialogTargetMarkup(t) +
        '<div class="transmit-grid" style="margin-top:10px">' +
        '<div class="key-area"><div class="key-pad" id="keyPad" style="min-height:112px"><span>КЛЮЧ</span>' +
        '<small>ПРОБЕЛ или мышь — удерживайте</small></div></div>' +
        '<div class="key-area"><div class="live-code" id="liveCode"></div><div class="key-meta" id="liveMeta"></div>' +
        '<button class="btn ghost small" id="dialogListen">▶ Слушать эталон</button></div>' +
        '</div>' +
        '<div class="btn-row">' +
        '<button class="btn primary small" id="dialogCheckKey">Проверить</button>' +
        '<button class="btn ghost small" id="dialogResetKey">Сброс</button>' +
        '</div>';
    } else {
      html += '<p class="dlg-instruction">Слушайте корреспондента и запишите услышанное. Проверка не учитывает регистр и знаки препинания — как в реальном эфире.</p>' +
        '<div class="btn-row"><button class="btn small" id="dialogListen">' + (d.heard ? '↻ Повторить' : '▶ Слушать') + '</button>' +
        '<button class="btn ghost small" id="dialogStop">■ Стоп</button></div>' +
        '<textarea id="dialogInput" class="phrase-input" spellcheck="false" placeholder="Запишите услышанную фразу…"></textarea>' +
        '<div class="btn-row"><button class="btn primary small" id="dialogCheckRecv">Проверить приём</button></div>';
    }
    html += '</div>';
    return html;
  }

  function dialogFootMarkup(t) {
    const d = ensureDialog();
    const total = t.steps.length;
    const pos = Math.min(d.stepIndex, total);
    return '<div class="stage-foot">' +
      '<div class="progress"><div class="progress-fill" style="width:' + (total ? (pos / total) * 100 : 0) + '%"></div></div>' +
      '<div class="foot-meta"><span id="qCounter">Шаг <b>' + (pos + (d.finished ? 0 : 1)) + '</b> из <b>' + total + '</b></span>' +
      '<span id="qScore">Точность <b>' + accuracy() + '%</b> · серия <b>' + state.session.streak + '</b></span></div>' +
      '</div>';
  }

  function renderStage5() {
    const stage = $('#stage');
    if (!stage) return;
    stopEverything();
    const d = ensureDialog();
    const t = qsoTemplateById(d.templateId);
    if (!t) {
      stage.innerHTML = '<div class="stage-head"><div class="badge-row"><span class="badge">Режим 05</span></div>' +
        '<h2>Диалог QSO</h2><p>Шаблоны диалогов не найдены.</p></div>';
      return;
    }
    d.values = Object.assign({}, t.defaults, d.values);
    const phases = dialogPhases(t);
    const currentPhase = d.stepIndex < t.steps.length ? t.steps[d.stepIndex].phase : '';
    const phaseChips = phases.map(function (p) {
      const idx = t.steps.findIndex(function (s) { return s.phase === p; });
      const done = idx !== -1 && d.stepIndex > idx && currentPhase !== p;
      const active = p === currentPhase;
      return '<span class="dlg-phase' + (done ? ' done' : '') + (active ? ' active' : '') + '">' + escapeHtml(p) + '</span>';
    }).join('');
    const finished = d.finished || d.stepIndex >= t.steps.length;

    let body;
    if (finished) {
      body = '<div class="dlg-done">' +
        '<div class="done-mark">✓</div>' +
        '<div class="done-title">Диалог завершён</div>' +
        '<p>Вы прошли все этапы QSO: от проверки частоты до <code>SK</code>. ' +
        'Обратите внимание: <b>позывные повторяются в каждой передаче</b>, а <b>RST, NAME, QTH и 73 — один раз</b>.</p>' +
        '<div class="done-stats"><span>Ответов <b>' + state.session.answered + '</b></span>' +
        '<span>Точность <b>' + accuracy() + '%</b></span>' +
        '<span>Лучшая серия <b>' + state.session.best + '</b></span></div>' +
        '<div class="btn-row" style="justify-content:center">' +
        '<button class="btn primary" id="dialogRestart">Пройти диалог заново</button>' +
        '<button class="btn ghost" id="dialogSwitch">Выбрать другой шаблон</button></div>' +
        '</div>';
    } else {
      body = '<div class="dlg-phases">' + phaseChips + '</div>' +
        '<div class="dlg-transcript" id="dialogTranscript">' + '</div>' +
        dialogActionMarkup(t) +
        '<div class="feedback" id="feedback"></div><div id="diffBox"></div>' +
        '<div class="btn-row"><button class="btn" id="dialogNext">' +
        (d.stepIndex + 1 >= t.steps.length ? 'Завершить диалог' : 'Следующий шаг →') + '</button>' +
        '<button class="btn ghost" id="dialogRestart">Начать заново</button></div>' +
        dialogFootMarkup(t);
    }

    stage.innerHTML =
      '<div class="stage-head">' +
      '<div class="badge-row"><span class="badge">Режим 05</span><span class="badge ghost">' +
      escapeHtml(t.level) + ' · ' + t.steps.length + ' шагов</span></div>' +
      '<h2>Диалог QSO · ' + escapeHtml(t.title) + '</h2>' +
      '<p>' + escapeHtml(t.description) + '</p>' +
      '<div class="dlg-setup">' +
      '<label><span>Шаблон</span><select class="select" id="dialogTemplate">' +
      qsoTemplateList().map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === t.id ? ' selected' : '') + '>' + escapeHtml(x.title) + '</option>';
      }).join('') + '</select></label>' +
      '<label><span>Я играю</span><select class="select" id="dialogRole">' +
      '<option value="a"' + (d.learner === 'a' ? ' selected' : '') + '>A · ' + escapeHtml(d.values.aCall || '') + '</option>' +
      '<option value="b"' + (d.learner === 'b' ? ' selected' : '') + '>B · ' + escapeHtml(d.values.bCall || '') + '</option>' +
      '</select></label>' +
      '<button class="btn ghost small" id="dialogRandom">Случайные данные</button>' +
      '</div>' + renderDialogInputs(t) +
      '</div>' +
      '<div class="stage-body">' + body + '</div>';

    renderDialogTranscript(t);
    bindDialogUI(t);
    updateLive();
    renderStats();
    if (settings.autoPlay && !finished) {
      const step = t.steps[d.stepIndex];
      if (step && !dialogIsLearner(step)) later(playDialogCurrent, 350);
    }
  }

  function bindDialogUI(t) {
    const d = ensureDialog();
    const tpl = $('#dialogTemplate');
    if (tpl) tpl.addEventListener('change', function () {
      state.dialog = freshDialog();
      state.dialog.templateId = tpl.value;
      const nt = qsoTemplateById(tpl.value);
      if (nt) state.dialog.values = Object.assign({}, nt.defaults);
      state.evaluated = false;
      renderStage5();
    });
    const role = $('#dialogRole');
    if (role) role.addEventListener('change', function () {
      d.learner = role.value === 'b' ? 'b' : 'a';
      d.stepIndex = 0;
      d.checked = false;
      d.ok = false;
      d.finished = false;
      state.evaluated = false;
      renderStage5();
    });
    const rnd = $('#dialogRandom');
    if (rnd) rnd.addEventListener('click', function () {
      randomizeDialog();
      renderStage5();
      toast('Позывные и данные обновлены');
    });
    $$('[data-dialog-val]').forEach(function (input) {
      input.addEventListener('input', function () {
        d.values[input.dataset.dialogVal] = input.value;
        refreshDialogTexts(t);
      });
    });

    $$('#dialogTranscript .dlg-bubble').forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e.target.closest('details')) return;
        const idx = Number(b.dataset.dialogStep);
        const step = t.steps[idx];
        if (step && (idx < d.stepIndex || (idx === d.stepIndex && !dialogIsLearner(step) && d.checked))) {
          audio.prime();
          audio.playText(dialogStepText(step), audioSettings());
        }
      });
    });

    const listen = $('#dialogListen');
    if (listen) listen.addEventListener('click', function () {
      clearTimers();
      audio.prime();
      playDialogCurrent();
      const input = $('#dialogInput');
      if (input) input.focus();
    });
    const stop = $('#dialogStop');
    if (stop) stop.addEventListener('click', function () {
      clearTimers();
      audio.stop();
      setPlaying(false);
    });

    const current = d.stepIndex < t.steps.length ? t.steps[d.stepIndex] : null;
    if (current && dialogIsLearner(current)) {
      const pad = $('#keyPad');
      if (pad) {
        pad.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          try { pad.setPointerCapture(e.pointerId); } catch (err) {}
          handleKeyDown();
        });
        pad.addEventListener('pointerup', function (e) { e.preventDefault(); handleKeyUp(); });
        pad.addEventListener('pointercancel', function () { handleKeyUp(); });
        pad.addEventListener('lostpointercapture', function () { if (state.keyDown) handleKeyUp(); });
        pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      }
      const check = $('#dialogCheckKey');
      if (check) check.addEventListener('click', function () {
        if (!keyer.marks.length) {
          showFeedback('info', 'Пока ничего не передано', 'Удерживайте ПРОБЕЛ или кнопку ключа, чтобы передать фразу.');
          return;
        }
        evaluateTransmit();
      });
      const reset = $('#dialogResetKey');
      if (reset) reset.addEventListener('click', function () {
        resetAttempt();
        hideFeedback();
        const diff = $('#diffBox');
        if (diff) diff.innerHTML = '';
      });
    } else if (current) {
      const recv = $('#dialogCheckRecv');
      if (recv) recv.addEventListener('click', checkDialogReceive);
      const input = $('#dialogInput');
      if (input) {
        input.value = d.input || '';
        input.focus();
        input.addEventListener('input', function () { d.input = input.value; });
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            checkDialogReceive();
          }
        });
      }
    }

    const next = $('#dialogNext');
    if (next) next.addEventListener('click', dialogNext);
    const restart = $('#dialogRestart');
    if (restart) restart.addEventListener('click', function () {
      const id = state.dialog ? state.dialog.templateId : null;
      state.dialog = freshDialog();
      if (id) {
        state.dialog.templateId = id;
        const nt = qsoTemplateById(id);
        if (nt) state.dialog.values = Object.assign({}, nt.defaults);
      }
      state.evaluated = false;
      renderStage5();
    });
    const sw = $('#dialogSwitch');
    if (sw) sw.addEventListener('click', function () {
      const sel = $('#dialogTemplate');
      if (sel) { sel.focus(); sel.scrollIntoView({ block: 'nearest' }); }
    });
  }

  function refreshDialogTexts(t) {
    const d = ensureDialog();
    const target = $('#dialogTargetText');
    if (target) {
      const step = t.steps[d.stepIndex];
      if (step) target.textContent = dialogStepText(step);
    }
    renderDialogTranscript(t);
    const bubbles = $$('#dialogTranscript .dlg-bubble');
    bubbles.forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e.target.closest('details')) return;
        const idx = Number(b.dataset.dialogStep);
        const step = t.steps[idx];
        if (step && (idx < d.stepIndex || (idx === d.stepIndex && !dialogIsLearner(step) && d.checked))) {
          audio.prime();
          audio.playText(dialogStepText(step), audioSettings());
        }
      });
    });
  }

  function playDialogCurrent() {
    const d = ensureDialog();
    const t = qsoTemplateById(d.templateId);
    if (!t) return;
    const step = t.steps[d.stepIndex];
    if (!step) return;
    audio.prime();
    if (!dialogIsLearner(step)) {
      d.heard = true;
      const btn = $('#dialogListen');
      if (btn) btn.textContent = '↻ Повторить';
    }
    audio.playTextRepeated(dialogStepText(step), audioSettings(), settings.repeats);
  }

  function randomizeDialog() {
    const d = ensureDialog();
    function pick(arr, seed) { return arr[Math.floor(Math.random() * arr.length)]; }
    let a = pick(DLG_RANDOM.calls);
    let b = pick(DLG_RANDOM.calls);
    let guard = 0;
    while (b === a && guard++ < 10) b = pick(DLG_RANDOM.calls);
    d.values.aCall = a;
    d.values.bCall = b;
    if (d.values.aName != null) d.values.aName = pick(DLG_RANDOM.namesA);
    if (d.values.bName != null) d.values.bName = pick(DLG_RANDOM.namesB);
    if (d.values.aQth != null) d.values.aQth = pick(DLG_RANDOM.qthA);
    if (d.values.bQth != null) d.values.bQth = pick(DLG_RANDOM.qthB);
    if (d.values.aRig != null) d.values.aRig = pick(DLG_RANDOM.rigsA);
    if (d.values.bRig != null) d.values.bRig = pick(DLG_RANDOM.rigsB);
    if (d.values.aAnt != null) d.values.aAnt = pick(DLG_RANDOM.antsA);
    if (d.values.bAnt != null) d.values.bAnt = pick(DLG_RANDOM.antsB);
    if (d.values.aWx != null) d.values.aWx = pick(DLG_RANDOM.wx);
    if (d.values.bWx != null) d.values.bWx = pick(DLG_RANDOM.wx);
    if (d.values.aRst != null) d.values.aRst = String(599 - 10 * Math.floor(Math.random() * 3));
    if (d.values.bRst != null) d.values.bRst = String(579 + 10 * Math.floor(Math.random() * 2));
    if (d.values.aSerial != null) d.values.aSerial = String(1 + Math.floor(Math.random() * 999)).padStart(3, '0');
    if (d.values.bSerial != null) d.values.bSerial = String(1 + Math.floor(Math.random() * 999)).padStart(3, '0');
  }

  function checkDialogReceive() {
    const d = ensureDialog();
    const t = qsoTemplateById(d.templateId);
    if (!t) return;
    const step = t.steps[d.stepIndex];
    if (!step || dialogIsLearner(step)) return;
    const input = $('#dialogInput');
    if (!input) return;
    const value = input.value;
    if (!value.trim()) { input.focus(); return; }
    d.input = value;
    const target = dialogStepText(step);
    const ok = phraseMatches(target, value);
    const first = !d.checked;
    if (first) {
      d.checked = true;
      d.ok = ok;
      recordResult(ok, null);
    }
    input.classList.remove('ok', 'err');
    input.classList.add(ok ? 'ok' : 'err');
    const bubble = $('#dialogCurrentBubble');
    if (bubble) {
      const txt = bubble.querySelector('.dlg-text');
      if (txt) txt.innerHTML = escapeHtml(target);
      if (!bubble.querySelector('.dlg-ru')) {
        const meta = bubble.querySelector('.dlg-meta');
        if (meta) bubble.insertAdjacentHTML('beforeend', '<div class="dlg-ru">' + escapeHtml(dialogStepRu(step)) + '</div>');
      }
    }
    const diff = $('#diffBox');
    if (diff) diff.innerHTML = diffTokens(target, value);
    showFeedback(ok ? 'ok' : 'err', ok ? 'Принято верно' : 'Есть расхождения',
      'Эталон: <b>' + escapeHtml(target) + '</b><br>Записано: <b>' + escapeHtml(value) + '</b>' +
      (ok ? '<br><span class="muted">Верно. Обратите внимание, какие элементы этой передачи повторяются в следующих.</span>'
        : '<br><span class="muted">Сверьте с эталоном и попробуйте ещё раз или переходите к следующему шагу.</span>'));
    updateDialogFoot();
  }

  function updateDialogFoot() {
    const t = qsoTemplateById(ensureDialog().templateId);
    if (!t) return;
    const d = ensureDialog();
    const counter = $('#qCounter');
    if (counter) counter.innerHTML = 'Шаг <b>' + Math.min(d.stepIndex + 1, t.steps.length) + '</b> из <b>' + t.steps.length + '</b>';
    const score = $('#qScore');
    if (score) score.innerHTML = 'Точность <b>' + accuracy() + '%</b> · серия <b>' + state.session.streak + '</b>';
  }

  function dialogNext() {
    const d = ensureDialog();
    const t = qsoTemplateById(d.templateId);
    if (!t) return;
    clearTimers();
    audio.stop();
    if (d.stepIndex + 1 >= t.steps.length) {
      d.stepIndex = t.steps.length;
      d.finished = true;
      state.evaluated = false;
      renderStage5();
      return;
    }
    d.stepIndex++;
    d.checked = false;
    d.ok = false;
    d.heard = false;
    d.input = '';
    d.finished = false;
    state.evaluated = false;
    state.answered = false;
    keyer.reset();
    renderStage5();
  }

  /* ---------------- Режим 3: приём фраз ---------------- */
  function scSelectMarkup() {
    return '<select class="select" id="scenarioSelect">' + enabledScenarios().map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === state.scenarioId ? ' selected' : '') + '>' +
        escapeHtml(s.title) + '</option>';
    }).join('') + '</select>';
  }

  function renderStage3() {
    const stage = $('#stage');
    if (!stage) return;
    stopEverything();
    const list = enabledScenarios();
    if (!list.length) {
      stage.innerHTML =
        '<div class="stage-head"><div class="badge-row"><span class="badge">Режим 03</span></div>' +
        '<h2>Приём · радиообмен</h2><p>Сигналы, Q-коды и фразы в реальных сценариях.</p></div>' +
        '<div class="stage-body"><div class="stage-empty"><b>Нет включённых сценариев.</b><br>' +
        'Включите хотя бы один сценарий в параметрах справа.<br>' +
        '<button class="btn primary small" id="enableScn" style="margin-top:14px">Включить все сценарии</button></div></div>';
      const btn = $('#enableScn');
      if (btn) btn.addEventListener('click', function () {
        settings.scenarios = D.scenarios.map(function (s) { return s.id; });
        saveSettings();
        renderSettings();
        renderStage();
      });
      return;
    }

    const sc = activeScenario();
    const phrase = sc.phrases[state.phraseIndex % sc.phrases.length];

    stage.innerHTML =
      '<div class="stage-head">' +
      '<div class="badge-row"><span class="badge">Режим 03</span>' +
      '<span class="badge ghost" id="poolInfo"></span></div>' +
      '<h2>Приём на слух · радиообмен</h2>' +
      '<p>Слушайте фразу и записывайте её так, как принимаете. Проверка учитывает сокращения, Q-коды и процедурные сигналы.</p>' +
      '<div class="scenario-row">' + scSelectMarkup() +
      '<span class="badge ghost" id="phraseCounter"></span>' +
      '<button class="btn ghost small" id="revealBtn">Показать ответ</button>' +
      '</div></div>' +
      '<div class="stage-body">' +
      '<div class="phrase-context" id="phraseContext"></div>' +
      '<div class="listen-panel compact">' +
      '<button class="play-btn" id="playBtn" type="button"><span class="play-icon">▶</span><span>Слушать</span></button>' +
      '<div class="signal-anim" id="signalAnim">' + new Array(26).fill('<i></i>').join('') + '</div>' +
      '<div class="listen-meta"><span>Повторов: <b data-live-repeats>' + settings.repeats + '</b></span>' +
      '<span><b data-live-wpm>' + settings.wpm + ' WPM</b></span></div>' +
      '</div>' +
      '<textarea id="phraseInput" class="phrase-input" spellcheck="false" placeholder="Запишите услышанное… (Ctrl+Enter — проверить)"></textarea>' +
      '<div class="btn-row">' +
      '<button class="btn primary" id="checkPhrase">Проверить</button>' +
      '<button class="btn ghost" id="nextPhrase">Следующая фраза</button>' +
      '<button class="btn ghost" id="playAgain">Повторить звук</button>' +
      '</div>' +
      '<div class="feedback" id="feedback"></div>' +
      '<div id="diffBox"></div>' +
      '<div id="revealBox"></div>' +
      '<div class="stage-foot">' +
      '<div class="progress"><div class="progress-fill" id="progressFill"></div></div>' +
      '<div class="foot-meta"><span id="qCounter"></span><span id="qScore"></span></div>' +
      '</div></div>';

    const sel = $('#scenarioSelect');
    sel.addEventListener('change', function () {
      state.scenarioId = sel.value;
      state.phraseIndex = 0;
      state.phraseChecked = false;
      renderStage3();
    });

    $('#playBtn').addEventListener('click', function () { audio.prime(); playPhrase3(); const input = $('#phraseInput'); if (input) input.focus(); });
    $('#playAgain').addEventListener('click', function () { audio.prime(); playPhrase3(); const input = $('#phraseInput'); if (input) input.focus(); });
    $('#checkPhrase').addEventListener('click', checkPhrase3);
    $('#nextPhrase').addEventListener('click', nextPhrase3);
    $('#revealBtn').addEventListener('click', revealPhrase3);
    $('#phraseInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        checkPhrase3();
      }
    });
    $('#phraseInput').addEventListener('input', function () {
      if (!settings.autoSubmitSign || state.phraseChecked) return;
      const phrase = currentPhrase3();
      if (!phrase) return;
      const target = normalizePhrase(phrase.text).replace(/\s+/g, '');
      const value = normalizePhrase($('#phraseInput').value).replace(/\s+/g, '');
      if (!target || value !== target) return;
      checkPhrase3();
    });

    updatePhrase3();
    updateFoot3();
    updatePanelCounts();
    if (settings.autoPlay) later(playPhrase3, 350);
  }

  function currentPhrase3() {
    const sc = activeScenario();
    if (!sc) return null;
    return sc.phrases[state.phraseIndex % sc.phrases.length];
  }

  function updatePhrase3() {
    const sc = activeScenario();
    const phrase = currentPhrase3();
    if (!sc || !phrase) return;
    const ctx = $('#phraseContext');
    if (ctx) {
      ctx.innerHTML = '<span class="badge ghost" style="margin-right:6px">' + escapeHtml(sc.level) + '</span>' +
        escapeHtml(sc.description) +
        '<div style="margin-top:5px;color:var(--dim);font-size:11.5px">Сокращения и Q-коды идут по буквам, процедурные сигналы — слитно, с обычными паузами радиообмена.</div>';
    }
    const counter = $('#phraseCounter');
    if (counter) counter.textContent = 'Фраза ' + (state.phraseIndex + 1) + ' из ' + sc.phrases.length;
    const input = $('#phraseInput');
    if (input) { input.value = ''; input.classList.remove('ok', 'err'); input.focus(); }
    hideFeedback();
    const diff = $('#diffBox');
    if (diff) diff.innerHTML = '';
    const rev = $('#revealBox');
    if (rev) rev.innerHTML = '';
    state.phraseChecked = false;
  }

  function playPhrase3() {
    const phrase = currentPhrase3();
    if (!phrase) return;
    audio.prime();
    setPlaying(true);
    audio.playTextRepeated(phrase.text, audioSettings(), settings.repeats).then(function () {
      setPlaying(false);
    }).catch(function () { setPlaying(false); });
  }

  function checkPhrase3() {
    const phrase = currentPhrase3();
    if (!phrase) return;
    const input = $('#phraseInput');
    const value = input.value;
    if (!value.trim()) { input.focus(); return; }

    const ok = phraseMatches(phrase.text, value);
    const firstCheck = !state.phraseChecked;
    if (firstCheck) {
      recordResult(ok, null);
      state.phraseChecked = true;
      updateFoot3();
    }
    input.classList.remove('ok', 'err');
    input.classList.add(ok ? 'ok' : 'err');

    const diff = $('#diffBox');
    if (diff) diff.innerHTML = diffTokens(phrase.text, value);

    if (ok) {
      showFeedback('ok', 'Принято верно', 'Фраза совпала с эталоном. ' +
        (settings.autoNext ? 'Можно переходить к следующей.' : ''));
    } else {
      showFeedback('err', 'Есть расхождения',
        'Сверьте приём с эталоном ниже. Неподошедшие слова подсвечены красным, лишние — жёлтым.');
    }
    revealPhrase3(false);
    if (ok && firstCheck && settings.autoNext) {
      later(nextPhrase3, 3600);
    }
  }

  function revealPhrase3(scroll) {
    const phrase = currentPhrase3();
    if (!phrase) return;
    const box = $('#revealBox');
    if (!box) return;
    box.innerHTML = '<div class="phrase-answer-reveal" style="margin-top:12px">' +
      '<div class="lbl">Эталон</div>' +
      '<div class="val">' + escapeHtml(phrase.text) + '</div>' +
      (phrase.ru ? '<div class="ru">' + escapeHtml(phrase.ru) + '</div>' : '') +
      '</div>';
    if (scroll !== false) {
      try { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }
  }

  function nextPhrase3() {
    clearTimers();
    const sc = activeScenario();
    if (!sc) return;
    state.phraseIndex = (state.phraseIndex + 1) % sc.phrases.length;
    state.phraseChecked = false;
    updatePhrase3();
    updateFoot3();
    if (settings.autoPlay) later(playPhrase3, 250);
  }

  function updateFoot3() {
    const s = state.session;
    const fill = $('#progressFill');
    if (fill) fill.style.width = Math.min(100, (s.answered / s.goal) * 100) + '%';
    const counter = $('#qCounter');
    if (counter) counter.innerHTML = 'Принято фраз: <b>' + s.answered + '</b> · цель <b>' + s.goal + '</b>';
    const score = $('#qScore');
    if (score) score.innerHTML = 'Точность <b>' + accuracy() + '%</b> · серия <b>' + s.streak + '</b>';
  }

  /* ---------------- Режим 4: передача фраз ---------------- */
  function phraseTargetHtml(text) {
    const prosigns = {};
    D.prosigns.forEach(function (p) { prosigns[p.id] = true; });
    return String(text || '').split(/\s+/).map(function (tok) {
      const up = tok.toUpperCase();
      const pro = prosigns[up] || up === '=' || up === '+';
      return '<span class="tok' + (pro ? ' pro' : '') + '">' + escapeHtml(tok) + '</span>';
    }).join(' ');
  }

  function renderStage4() {
    const stage = $('#stage');
    if (!stage) return;
    stopEverything();
    const list = enabledScenarios();
    if (!list.length) {
      stage.innerHTML =
        '<div class="stage-head"><div class="badge-row"><span class="badge">Режим 04</span></div>' +
        '<h2>Передача · радиообмен</h2><p>Передайте фразу по правилам радиообмена.</p></div>' +
        '<div class="stage-body"><div class="stage-empty"><b>Нет включённых сценариев.</b><br>' +
        'Включите хотя бы один сценарий в параметрах справа.<br>' +
        '<button class="btn primary small" id="enableScn4" style="margin-top:14px">Включить все сценарии</button></div></div>';
      const btn = $('#enableScn4');
      if (btn) btn.addEventListener('click', function () {
        settings.scenarios = D.scenarios.map(function (s) { return s.id; });
        saveSettings();
        renderSettings();
        renderStage();
      });
      return;
    }

    const sc = activeScenario();
    const phrase = sc.phrases[state.phraseIndex % sc.phrases.length];
    state.evaluated = false;
    keyer.setTiming(settings.wpm, effectiveWpm());
    keyer.reset();

    stage.innerHTML =
      '<div class="stage-head">' +
      '<div class="badge-row"><span class="badge">Режим 04</span><span class="badge ghost">Радиообмен</span></div>' +
      '<h2>Передача · радиообмен</h2>' +
      '<p>Передайте фразу ключом. Процедурные сигналы (K, KN, AR, SK, BT) передаются слитно, сокращения — по буквам.</p>' +
      '<div class="scenario-row">' + scSelectMarkup() +
      '<span class="badge ghost" id="phraseCounter"></span>' +
      '<button class="btn ghost small" id="revealTranslation">Перевод</button>' +
      '</div></div>' +
      '<div class="stage-body">' +
      '<div class="phrase-target" id="phraseTarget">' + phraseTargetHtml(phrase.text) + '</div>' +
      '<div id="translationBox" style="margin-top:8px"></div>' +
      '<div class="transmit-grid" style="margin-top:12px">' +
      '<div class="key-area">' +
      '<div class="key-pad" id="keyPad" style="min-height:132px"><span>КЛЮЧ</span><small>ПРОБЕЛ или мышь — удерживайте</small></div>' +
      '</div>' +
      '<div class="key-area">' +
      '<div class="live-code" id="liveCode" style="min-height:64px"></div>' +
      '<div class="key-meta" id="liveMeta"></div>' +
      '<button class="btn ghost small" id="listenRef4">▶ Прослушать эталон</button>' +
      '</div></div>' +
      '<div class="btn-row" style="margin-top:14px">' +
      '<button class="btn primary small" id="checkKey4">Проверить</button>' +
      '<button class="btn ghost small" id="resetKey4">Сброс</button>' +
      '<button class="btn ghost small" id="nextKey4">Следующая фраза</button>' +
      '</div>' +
      '<div class="feedback" id="feedback"></div>' +
      '<div id="diffBox"></div>' +
      '<div class="stage-note"><b>Как передавать фразу.</b> Процедурные сигналы (K, KN, AR, SK, BT) звучат слитно, ' +
      'сокращения и Q-коды — по буквам. Держите ровный ритм: важнее стабильность, чем скорость. Проверка — кнопкой ' +
      'или автоматически через 6 секунд после последнего нажатия.</div>' +
      '<div class="stage-foot">' +
      '<div class="progress" style="margin-top:12px"><div class="progress-fill" id="progressFill"></div></div>' +
      '<div class="foot-meta"><span id="qCounter"></span><span id="qScore"></span></div>' +
      '</div></div>';

    const counter = $('#phraseCounter');
    if (counter) counter.textContent = 'Фраза ' + (state.phraseIndex + 1) + ' из ' + sc.phrases.length;

    const sel = $('#scenarioSelect');
    sel.addEventListener('change', function () {
      state.scenarioId = sel.value;
      state.phraseIndex = 0;
      state.phraseChecked = false;
      renderStage4();
    });

    const pad = $('#keyPad');
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { pad.setPointerCapture(e.pointerId); } catch (err) {}
      handleKeyDown();
    });
    pad.addEventListener('pointerup', function (e) { e.preventDefault(); handleKeyUp(); });
    pad.addEventListener('pointercancel', function () { handleKeyUp(); });
    pad.addEventListener('lostpointercapture', function () { if (state.keyDown) handleKeyUp(); });
    pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    $('#listenRef4').addEventListener('click', function () {
      audio.prime();
      audio.playTextRepeated(phrase.text, audioSettings(), 1);
    });
    $('#checkKey4').addEventListener('click', function () {
      if (!keyer.marks.length) {
        showFeedback('info', 'Пока ничего не передано', 'Удерживайте ПРОБЕЛ или кнопку ключа, чтобы передать фразу.');
        return;
      }
      evaluateTransmit();
    });
    $('#resetKey4').addEventListener('click', function () {
      resetAttempt();
      hideFeedback();
      const diff = $('#diffBox');
      if (diff) diff.innerHTML = '';
    });
    $('#nextKey4').addEventListener('click', nextTransmit);
    $('#revealTranslation').addEventListener('click', function () {
      const box = $('#translationBox');
      if (!box) return;
      if (box.innerHTML) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="phrase-context"><b>Перевод:</b> ' + escapeHtml(phrase.ru || '—') + '</div>';
    });

    updateLive();
    updateFoot4();
    updatePanelCounts();
    if (settings.autoPlay) {
      later(function () { audio.playTextRepeated(phrase.text, audioSettings(), 1); }, 400);
    }
  }

  function updateFoot4() {
    const s = state.session;
    const fill = $('#progressFill');
    if (fill) fill.style.width = Math.min(100, (s.answered / s.goal) * 100) + '%';
    const counter = $('#qCounter');
    if (counter) counter.innerHTML = 'Передано фраз: <b>' + s.answered + '</b> · цель <b>' + s.goal + '</b>';
    const score = $('#qScore');
    if (score) score.innerHTML = 'Точность <b>' + accuracy() + '%</b> · серия <b>' + s.streak + '</b>';
  }

  /* ================= Статистика ================= */
  function renderStats() {
    const panel = $('#statsPanel');
    if (!panel) return;
    const s = state.session;
    const acc = accuracy();
    const transmit = state.mode === 2 || state.mode === 4;
    const queueMode = state.mode === 1 || state.mode === 2;
    const dialogT = state.mode === 5 ? qsoTemplateById(state.dialog && state.dialog.templateId) : null;
    const total = queueMode ? (state.queueTotal || 0) : (dialogT ? dialogT.steps.length : s.goal);
    const done = queueMode ? masteredCount() : s.answered;
    const left = queueMode
      ? (state.queue ? state.queue.length : 0)
      : Math.max(0, total - s.answered);
    const avg = avgTime();
    const hist = s.results.slice(-18).map(function (r) {
      return '<i class="' + (r ? 'ok' : 'err') + '"></i>';
    }).join('');
    let hint;
    if (queueMode) {
      hint = state.sessionDone
        ? 'Все знаки пройдены верно. «Новая сессия» — начать заново.'
        : 'Осталось ' + left + ' ' + plural(left, 'знак', 'знака', 'знаков') +
          '. Ошибочные знаки возвращаются в очередь.';
    } else {
      hint = dialogT
        ? 'Шагов в диалоге: ' + dialogT.steps.length + '. Сначала приём, затем ваша передача — по порядку эфира.'
        : (s.answered >= s.goal
          ? 'Цель сессии выполнена. Можно продолжать или начать новую.'
          : 'До цели сессии: ' + left + ' ' + plural(left, 'ответ', 'ответа', 'ответов') + '.');
    }
    panel.innerHTML =
      '<div class="panel-title"><h3>Сессия</h3><span class="sub">' + MODES[state.mode].title + '</span></div>' +
      '<div class="stats-grid">' +
      '<div class="stat accent"><div class="v">' + acc + '<small>%</small></div><div class="k">Точность</div></div>' +
      '<div class="stat"><div class="v">' + done + '<small> / ' + total + '</small></div><div class="k">' +
      (queueMode ? 'Пройдено' : 'Верных ответов') + '</div></div>' +
      '<div class="stat good"><div class="v">' + s.streak + '<small> / ' + s.best + '</small></div><div class="k">Серия / лучшая</div></div>' +
      (transmit
        ? '<div class="stat"><div class="v">' + settings.wpm + '<small> WPM</small></div><div class="k">Заданный темп</div></div>'
        : '<div class="stat"><div class="v">' + (avg ? (avg / 1000).toFixed(1) + '<small> с</small>' : '—') + '</div><div class="k">Средний ответ</div></div>') +
      '</div>' +
      '<div class="history">' + (hist || '<i></i><i></i><i></i>') + '</div>' +
      '<div class="hint-line">' + hint + '</div>';
  }

  /* ================= Общие обработчики ================= */
  function bindGlobalUI() {
    const grid = $('#modeGrid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-mode]');
        if (btn) setMode(Number(btn.dataset.mode));
      });
    }

    const stageBox = $('#stage');
    if (stageBox) {
      stageBox.addEventListener('click', function (e) {
        if (state.mode !== 1) return;
        const btn = e.target.closest('[data-punct]');
        if (!btn) return;
        const input = $('#answerInput');
        if (!input) return;
        input.value = btn.dataset.punct;
        input.focus();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        // Клавиша сразу отправляет ответ: отдельное нажатие «Проверить» не нужно.
        if (!state.answered) checkAnswer1();
      });
    }

    $$('.nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () { setView(btn.dataset.view); });
    });

    const resetBtn = $('#btnResetSession');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        restartSession();
        toast('Начата новая сессия');
      });
    }

    const themeBtn = $('#btnTheme');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        applyTheme(theme === 'dark' ? 'light' : 'dark');
      });
    }

    const langSwitch = $('#langSwitch');
    if (langSwitch) {
      langSwitch.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-lang]');
        if (btn) setAlphabet(btn.dataset.lang);
      });
    }

    const refBtn = $('#btnReference');
    if (refBtn) refBtn.addEventListener('click', openReference);

    const aboutBtn = $('#btnAbout');
    if (aboutBtn) aboutBtn.addEventListener('click', showAbout);

    const back = $('#modalBackdrop');
    if (back) {
      back.addEventListener('click', function (e) {
        if (e.target === back) closeModal();
      });
    }

    const modal = $('#modal');
    if (modal) {
      modal.addEventListener('click', function (e) {
        const act = e.target.closest('[data-act]');
        if (act && act.dataset.act === 'closeModal') closeModal();
      });
    }

    const settingsPanel = $('#settingsPanel');
    if (settingsPanel) {
      settingsPanel.addEventListener('click', function (e) {
        const act = e.target.closest('[data-act]');
        if (!act) return;
        const name = act.dataset.act;
        if (name === 'testTone') {
          audio.prime();
          audio.playCode('.-.', audioSettings());
        } else if (name === 'pickAll') {
          openPicker('letters');
        } else if (name === 'allScenarios') {
          settings.scenarios = D.scenarios.map(function (s) { return s.id; });
          saveSettings();
          renderSettings();
          if (state.mode >= 3) renderStage();
          toast('Включены все сценарии');
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isModalOpen()) {
        closeModal();
        return;
      }
      if (isModalOpen()) return;
      if (e.code === 'Space') {
        if (!isTrainerVisible() || isTypingTarget()) return;
        if (state.mode !== 2 && state.mode !== 4 && state.mode !== 5) return;
        e.preventDefault();
        if (!e.repeat) handleKeyDown();
        return;
      }
      if (e.key === 'Enter' && !isTypingTarget()) {
        if (state.sessionDone && (state.mode === 1 || state.mode === 2)) {
          e.preventDefault();
          restartSession();
          return;
        }
        if (state.mode === 2 || state.mode === 4 || state.mode === 5) {
          e.preventDefault();
          if (state.mode === 5) {
            const d = ensureDialog();
            const t = qsoTemplateById(d.templateId);
            const step = t && t.steps[d.stepIndex];
            if (!step) return;
            if (dialogIsLearner(step)) {
              if (state.evaluated) dialogNext();
              else if (keyer.marks.length) evaluateTransmit();
            } else {
              const inp = $('#dialogInput');
              if (inp && inp.value.trim()) checkDialogReceive();
              else dialogNext();
            }
            return;
          }
          if (state.evaluated) nextTransmit();
          else if (keyer.marks.length) evaluateTransmit();
        }
      }
    });

    document.addEventListener('keyup', function (e) {
      if (e.code === 'Space') handleKeyUp();
    });

    window.addEventListener('blur', function () {
      if (state.keyDown) {
        keyer.up();
        state.keyDown = false;
        audio.sidetoneStop();
        const pad = $('#keyPad');
        if (pad) pad.classList.remove('active');
        updateLive();
      }
    });

    const prime = function () { audio.prime(); };
    window.addEventListener('pointerdown', prime, { once: true });
    window.addEventListener('keydown', prime, { once: true });

    window.addEventListener('dragover', function (e) { e.preventDefault(); });
    window.addEventListener('drop', function (e) { e.preventDefault(); });
  }

  /* ================= Публичный контекст для курса ================= */
  window.AppCtx = {
    D: D,
    settings: settings,
    MODES: MODES,
    audio: audio,
    keyer: keyer,
    audioSettings: audioSettings,
    effectiveWpm: effectiveWpm,
    saveSettings: saveSettings,
    codeHtml: codeHtml,
    codeText: codeText,
    escapeHtml: escapeHtml,
    displayLabel: displayLabel,
    compactLabel: compactLabel,
    entryTitle: entryTitle,
    entryNote: entryNote,
    isCorrectEntry: isCorrectEntry,
    normalizePhrase: normalizePhrase,
    phraseMatches: phraseMatches,
    diffTokens: diffTokens,
    pickRandom: pickRandom,
    getPool: getPool,
    entriesForCategory: entriesForCategory,
    poolForCategory: poolForCategory,
    punctuationKeyboardMarkup: punctuationKeyboardMarkup,
    toast: toast,
    openPicker: openPicker,
    openModal: openModal,
    closeModal: closeModal,
    plural: plural,
    setMode: setMode,
    setView: setView,
    setAlphabet: setAlphabet,
    getState: function () { return state; },
    $: $,
    $$: $$
  };

  /* ================= Запуск ================= */
  function initApp() {
    applyTheme(theme, true);
    paintLangSwitch();
    renderModeCards();
    renderSettings();
    renderStage();
    renderStats();
    updateSidePanels(state.view);
    bindGlobalUI();
    if (window.MorseLearn && window.MorseLearn.refreshSidebar) {
      window.MorseLearn.refreshSidebar();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
