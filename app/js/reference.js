/* Morse Lab — окно-справочник */
(function () {
  'use strict';

  const D = window.MORSE_DATA;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const audio = new window.MorseAudio();

  /* ---------------- Тема ---------------- */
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

  function toggleTheme() {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function codeHtml(code, cls) {
    if (!code) return '';
    return '<span class="code ' + (cls || '') + '">' + String(code).split('').map(function (ch) {
      if (ch === ' ') return '<i class="gap"></i>';
      return ch === '-' ? '<i class="dash"></i>' : '<i></i>';
    }).join('') + '</span>';
  }

  function codeText(code) {
    return String(code || '').replace(/-/g, '−').replace(/\./g, '·');
  }

  function loadSettings() {
    const out = { wpm: 18, effWpm: 18, farnsworth: false, tone: 700, volume: 0.6, alphabet: 'latin' };
    try {
      const saved = JSON.parse(localStorage.getItem('morseLab.settings.v1') || 'null');
      if (saved) {
        if (saved.wpm) out.wpm = saved.wpm;
        if (saved.tone) out.tone = saved.tone;
        if (saved.volume != null) out.volume = saved.volume;
        out.farnsworth = !!saved.farnsworth;
        if (saved.farnsworth && saved.effWpm) out.effWpm = saved.effWpm;
        out.alphabet = saved.alphabet === 'cyr' ? 'cyr' : 'latin';
      }
    } catch (e) {}
    return out;
  }

  const settings = loadSettings();
  const audioSettings = function () {
    return {
      wpm: settings.wpm,
      effWpm: settings.farnsworth ? Math.min(settings.wpm, settings.effWpm) : settings.wpm,
      tone: settings.tone,
      volume: settings.volume,
      alphabet: settings.alphabet
    };
  };

  const TABS = [
    { id: 'all', title: 'Все' },
    { id: 'letters', title: 'Буквы' },
    { id: 'digits', title: 'Цифры' },
    { id: 'punctuation', title: 'Пунктуация' },
    { id: 'prosigns', title: 'Процедурные сигналы' },
    { id: 'qcodes', title: 'Q-коды' },
    { id: 'abbreviations', title: 'Сокращения' },
    { id: 'scenarios', title: 'Сценарии' },
    { id: 'theory', title: 'Теория' }
  ];

  const registry = {};
  const prosignList = D.referenceProsigns || D.prosigns;
  ['letters', 'digits', 'punctuation', 'prosigns', 'qcodes', 'abbreviations'].forEach(function (cat) {
    const list = cat === 'prosigns' ? prosignList : D[cat];
    list.forEach(function (e, i) { registry[cat + ':' + i] = e; });
  });
  (D.punctuationPairs || []).forEach(function (p, i) { registry['pairs:' + i] = p; });

  let activeTab = 'all';
  let query = '';
  let lastContent = '';

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е');
  }

  function entryHaystack(e) {
    const bits = [
      e.id, e.label, e.latin, e.cyr, e.name, e.mnemRu, e.mnemEn,
      e.meaning, e.question, e.answer, e.note, e.code || '', codeText(e.code || ''),
      D.codeOf(e), codeText(D.codeOf(e))
    ];
    return norm(bits.filter(Boolean).join(' '));
  }

  function matchEntry(e, extra) {
    if (!query) return true;
    const q = norm(query).trim();
    return entryHaystack(e).indexOf(q) !== -1 || (extra && norm(extra).indexOf(q) !== -1);
  }

  function matchPair(p) {
    if (!query) return true;
    const q = norm(query).trim();
    const bits = [p.latin, p.cyr, p.latinName, p.cyrName, p.latinCode, p.cyrCode,
      codeText(p.latinCode), codeText(p.cyrCode), p.mnemRu, p.cyrMnemRu, p.note];
    return norm(bits.filter(Boolean).join(' ')).indexOf(q) !== -1;
  }

  function playBtn(key) {
    return '<button class="mini-play" data-play="' + key + '" title="Прослушать">▶</button>';
  }

  function table(headers, rows) {
    return '<table class="ref-table"><thead><tr>' +
      headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
      '<th></th></tr></thead><tbody>' +
      rows.map(function (r) {
        if (typeof r === 'string') return r;
        return '<tr>' + r.join('') + '</tr>';
      }).join('') +
      '</tbody></table>';
  }

  function section(title, subtitle, body) {
    return '<section class="ref-section"><h2>' + title + '</h2>' +
      (subtitle ? '<p>' + subtitle + '</p>' : '') + body + '</section>';
  }

  function lettersSection() {
    const rows = D.letters.filter(function (e) { return matchEntry(e); }).map(function (e, i) {
      const idx = D.letters.indexOf(e);
      return [
        '<td class="sym">' + escapeHtml(e.latin || '—') + '</td>',
        '<td class="sym">' + escapeHtml(e.cyr || '—') + '</td>',
        '<td class="code-cell">' + codeHtml(e.code, 'lg') + '</td>',
        '<td class="mnem">' + escapeHtml(e.mnemRu || '—') + '<em>' + escapeHtml(e.mnemEn || '') + '</em></td>',
        '<td class="play-cell">' + playBtn('letters:' + idx) + '</td>'
      ];
    });
    if (!rows.length) return '';
    return section('Буквы: международный код и русское соответствие',
      'Русские буквы кодируются кодами сходных латинских. Уникальные для кириллицы: Ч, Ш, Ъ, Э, Ю, Я. Буква Ё передаётся как Е (·).',
      table(['Латиница', 'Кириллица', 'Код', 'Напев / мнемоника'], rows));
  }

  function digitsSection() {
    const rows = D.digits.filter(function (e) { return matchEntry(e); }).map(function (e) {
      const idx = D.digits.indexOf(e);
      return [
        '<td class="sym">' + e.id + '</td>',
        '<td class="code-cell">' + codeHtml(e.code, 'lg') + '</td>',
        '<td class="mnem">' + escapeHtml(e.mnemRu || '') + '</td>',
        '<td class="play-cell">' + playBtn('digits:' + idx) + '</td>'
      ];
    });
    if (!rows.length) return '';
    return section('Цифры', 'Коды цифр в международной и русской системах совпадают.',
      table(['Цифра', 'Код', 'Напев'], rows));
  }

  function punctuationSection() {
    const pairs = D.punctuationPairs || [];
    const rows = pairs.filter(matchPair).map(function (p) {
      const idx = pairs.indexOf(p);
      const latinCell = p.latin
        ? escapeHtml(p.latin) + '<small>' + escapeHtml(p.latinName) + '</small>'
        : '<span class="na">нет знака</span>';
      const cyrCell = p.cyr
        ? escapeHtml(p.cyr) + '<small>' + escapeHtml(p.cyrName) + '</small>'
        : '<span class="na">нет знака</span>';
      let codes = '';
      if (p.latinCode) {
        codes += '<div class="code-line"><span class="code-tag">ITU</span>' + codeHtml(p.latinCode, 'lg') + '</div>';
      }
      if (p.cyrCode && p.cyrCode !== p.latinCode) {
        codes += '<div class="code-line"><span class="code-tag">рус.</span>' + codeHtml(p.cyrCode, 'lg') + '</div>';
      }
      if (!codes) codes = '<span class="na">—</span>';
      const cyrMnem = p.cyrMnemRu && p.cyrMnemRu !== p.mnemRu
        ? '<em>рус.: ' + escapeHtml(p.cyrMnemRu) + '</em>'
        : '';
      const mnem = escapeHtml(p.mnemRu || '—') + cyrMnem;
      return '<tr class="' + (p.match ? '' : 'mismatch') + '">' +
        '<td class="sym">' + latinCell + '</td>' +
        '<td class="sym">' + cyrCell + '</td>' +
        '<td class="code-cell">' + codes + '</td>' +
        '<td class="mnem">' + mnem + '</td>' +
        '<td class="play-cell">' + (p.code ? playBtn('pairs:' + idx) : '') + '</td>' +
        '</tr>';
    });
    if (!rows.length) return '';
    return section('Пунктуация: латиница и кириллица',
      'Слева — международный стандарт ITU, справа — русская традиция. ' +
      '<b class="warn-text">Жёлтым выделены строки, где знак или его код не совпадают.</b> ' +
      'В эфире с иностранными корреспондентами используйте ITU.',
      table(['Латиница (ITU)', 'Кириллица (рус.)', 'Код', 'Мнемоника'], rows));
  }

  function prosignsSection() {
    const rows = prosignList.filter(function (e) { return matchEntry(e); }).map(function (e) {
      const idx = prosignList.indexOf(e);
      const code = e.parts ? e.parts.join(' ') : e.code;
      return [
        '<td class="sym">' + escapeHtml(e.label || e.id) + '<small>' + escapeHtml(e.name) + '</small></td>',
        '<td class="code-cell">' + codeHtml(code, 'lg') + '</td>',
        '<td class="meaning">' + escapeHtml(e.meaning) + '</td>',
        '<td class="play-cell">' + playBtn('prosigns:' + idx) + '</td>'
      ];
    });
    if (!rows.length) return '';
    return section('Процедурные сигналы (prosigns)',
      'Служебные слова эфира. Составные сигналы (AR, SK, BT, KN, AS, CL, KA, BK, IMI, VE, HH, SOS) ' +
      'передаются слитно, как один знак, без пауз между буквами. ' +
      'CQ, DE, K и R передаются как обычные буквы, с обычными паузами.',
      table(['Сигнал', 'Код', 'Когда и как использовать'], rows));
  }

  function qcodesSection() {
    const rows = D.qcodes.filter(function (e) { return matchEntry(e); }).map(function (e) {
      const idx = D.qcodes.indexOf(e);
      return [
        '<td class="sym">' + escapeHtml(e.id) + '</td>',
        '<td class="code-cell">' + codeHtml(D.codeOf(e), '') + '<div style="font-family:var(--mono);font-size:9.5px;color:var(--dim);margin-top:3px">' + escapeHtml(codeText(D.codeOf(e))) + '</div></td>',
        '<td class="meaning"><b>' + escapeHtml(e.question || '—') + '</b><br>' + escapeHtml(e.answer || '') + '</td>',
        '<td class="play-cell">' + playBtn('qcodes:' + idx) + '</td>'
      ];
    });
    if (!rows.length) return '';
    return section('Q-коды', 'Три буквы, которые заменяют целую фразу. С «?» — вопрос, без «?» — ответ или утверждение. Передаются по буквам.',
      table(['Q-код', 'Код', 'Вопрос / ответ'], rows));
  }

  function abbreviationsSection() {
    const rows = D.abbreviations.filter(function (e) { return matchEntry(e); }).map(function (e) {
      const idx = D.abbreviations.indexOf(e);
      return [
        '<td class="sym">' + escapeHtml(e.id) + '</td>',
        '<td class="code-cell">' + codeHtml(D.codeOf(e), '') + '<div style="font-family:var(--mono);font-size:9.5px;color:var(--dim);margin-top:3px">' + escapeHtml(codeText(D.codeOf(e))) + '</div></td>',
        '<td class="meaning"><b>' + escapeHtml(e.name) + '</b><br>' + escapeHtml(e.meaning || '') + '</td>',
        '<td class="play-cell">' + playBtn('abbreviations:' + idx) + '</td>'
      ];
    });
    if (!rows.length) return '';
    return section('Служебные сокращения',
      'Передаются по буквам с обычными межбуквенными паузами — в отличие от процедурных сигналов.',
      table(['Сокращение', 'Код', 'Значение'], rows));
  }

  function scenariosSection() {
    const q = norm(query).trim();
    const cards = D.scenarios.map(function (sc, si) {
      const phrases = sc.phrases.filter(function (p) {
        if (!q) return true;
        return norm(sc.title).indexOf(q) !== -1 || norm(sc.description).indexOf(q) !== -1 ||
          norm(p.text).indexOf(q) !== -1 || norm(p.ru).indexOf(q) !== -1;
      });
      if (!phrases.length) return '';
      return '<div class="scenario-card">' +
        '<div class="sc-head"><h3>' + escapeHtml(sc.title) + '</h3><span class="badge ghost">' + escapeHtml(sc.level) + '</span></div>' +
        '<div class="sc-desc">' + escapeHtml(sc.description) + '</div>' +
        phrases.map(function (p) {
          const pi = sc.phrases.indexOf(p);
          return '<div class="scenario-line">' +
            '<button class="mini-play" data-scenario="' + si + ':' + pi + '" title="Прослушать">▶</button>' +
            '<div class="sc-text">' + escapeHtml(p.text) + '</div>' +
            '<div class="sc-ru">' + escapeHtml(p.ru || '') + '</div>' +
            '</div>';
        }).join('') +
        '</div>';
    }).join('');
    if (!cards) return '<div class="empty-state">Ничего не найдено</div>';
    return section('Сценарии радиообмена',
      'Реальные последовательности по правилам эфира. Процедурные сигналы (K, KN, BT, AR, SK) звучат слитно, сокращения — по буквам.',
      cards);
  }

  function theorySection() {
    return section('Теория и ориентиры',
      'Краткая выжимка из материалов проекта: тайминг ITU, скорость, различия таблиц и правила радиообмена.',
      '<div class="theory-grid">' +
      '<div class="theory-card"><h3>Тайминг ITU</h3>' +
      '<table class="timing-table">' +
      '<tr><td>Точка</td><td>1</td></tr>' +
      '<tr><td>Тире</td><td>3</td></tr>' +
      '<tr><td>Пауза внутри знака</td><td>1</td></tr>' +
      '<tr><td>Пауза между знаками</td><td>3</td></tr>' +
      '<tr><td>Пауза между словами</td><td>7</td></tr></table>' +
      '<p>Все интервалы кратны длительности точки. До 1949 года пауза между словами составляла 5 точек.</p></div>' +
      '<div class="theory-card"><h3>Скорость (WPM)</h3>' +
      '<p>Стандартное слово — PARIS (50 знаков). Длительность точки: <code>1200 / WPM</code> мс.</p>' +
      '<ul><li>5–10 WPM — начало обучения;</li><li>15–20 WPM — уверенная связь;</li><li>25+ WPM — профессиональный уровень.</li></ul>' +
      '<p>Качество и ритм важнее скорости: передавайте так, чтобы принимать без ошибок.</p></div>' +
      '<div class="theory-card"><h3>Prosign или сокращение?</h3>' +
      '<p><code>AR</code>, <code>SK</code>, <code>BT</code>, <code>K</code>, <code>KN</code>, <code>AS</code>, <code>HH</code>, <code>SOS</code>, <code>CL</code> — процедурные сигналы, звучат слитно.</p>' +
      '<p><code>CQ</code>, <code>DE</code>, <code>TNX</code>, <code>PSE</code>, <code>R</code>, <code>73</code> — сокращения, передаются по буквам.</p></div>' +
      '<div class="theory-card"><h3>Русская и международная таблицы</h3>' +
      '<p>Международная буква → русская: <code>Q→Щ</code>, <code>V→Ж</code>, <code>W→В</code>, <code>X→Ь</code>. Уникальные кириллические: Ч, Ш, Ъ, Э, Ю, Я. Ё = Е.</p>' +
      '<p>Цифры совпадают. Пунктуация расходится: международная точка (·−·−·−) в русской традиции может читаться как запятая, а запятая (−−··−−) — как восклицательный знак.</p></div>' +
      '<div class="theory-card"><h3>Порядок QSO</h3>' +
      '<ul><li><code>QRL?</code> — проверка частоты.</li><li><code>CQ CQ CQ DE [позывной] K</code> — общий вызов.</li>' +
      '<li><code>[позывной] DE [ваш] K</code> — ответ.</li><li>Рапорт <code>RST 599</code>, <code>NAME</code>, <code>QTH</code>.</li>' +
      '<li><code>73</code> и <code>SK</code> — завершение.</li></ul></div>' +
      '<div class="theory-card"><h3>Ошибки и повторы</h3>' +
      '<p><code>RPT</code> или <code>AGN?</code> — повторите. <code>HH</code> (8 точек) — «передал неверно», затем повторите последнее верное слово. <code>QRM</code> + <code>QSY [частота]</code> — помехи и смена частоты.</p></div>' +
      '<div class="theory-card"><h3>Обозначения</h3>' +
      '<p><code>·</code> — точка, <code>−</code> — тире. В таблицах код показан визуально; кнопка ▶ проигрывает его в текущем темпе с настройками тренажёра.</p></div>' +
      '</div>');
  }

  function render() {
    const content = $('#refContent');
    if (!content) return;
    const q = query.trim();
    let html = '';

    if (activeTab === 'all' || activeTab === 'letters') html += lettersSection();
    if (activeTab === 'all' || activeTab === 'digits') html += digitsSection();
    if (activeTab === 'all' || activeTab === 'punctuation') html += punctuationSection();
    if (activeTab === 'all' || activeTab === 'prosigns') html += prosignsSection();
    if (activeTab === 'all' || activeTab === 'qcodes') html += qcodesSection();
    if (activeTab === 'all' || activeTab === 'abbreviations') html += abbreviationsSection();
    if (activeTab === 'scenarios') html += scenariosSection();
    if (activeTab === 'theory') html += theorySection();

    if (!html) {
      html = '<div class="empty-state">Ничего не найдено. Попробуйте другой запрос или вкладку.' +
        (q ? '<br><button class="btn ghost small" data-clear-search="1" style="margin-top:12px">Сбросить поиск</button>' : '') +
        '</div>';
    }
    if (q && activeTab !== 'theory') {
      html = '<div class="ref-note">Поиск: <b>' + escapeHtml(q) + '</b>' +
        '<a data-clear-search="1" style="margin-left:10px;cursor:pointer;color:var(--accent)">сбросить</a></div>' + html;
    }
    if (html !== lastContent) {
      content.innerHTML = html;
      lastContent = html;
    }
  }

  function renderTabs() {
    const tabs = $('#refTabs');
    if (!tabs) return;
    tabs.innerHTML = TABS.map(function (t) {
      return '<button class="ref-tab' + (t.id === activeTab ? ' active' : '') + '" data-tab="' + t.id + '">' + t.title + '</button>';
    }).join('');
    $$('[data-tab]', tabs).forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTab = btn.dataset.tab;
        renderTabs();
        const content = $('#refContent');
        if (content) content.scrollTop = 0;
        render();
      });
    });
  }

  function playEntry(entry) {
    if (!entry) return;
    audio.prime();
    audio.playEntry(entry, audioSettings());
  }

  function bind() {
    const themeBtn = $('#btnTheme');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
    if (window.morseAPI && window.morseAPI.onTheme) {
      window.morseAPI.onTheme(function (next) { applyTheme(next, false); });
    }

    const search = $('#refSearch');
    if (search) {
      search.addEventListener('input', function () {
        query = search.value;
        render();
      });
    }

    const content = $('#refContent');
    content.addEventListener('click', function (e) {
      const clear = e.target.closest('[data-clear-search]');
      if (clear) {
        query = '';
        const s = $('#refSearch');
        if (s) { s.value = ''; s.focus(); }
        render();
        return;
      }
      const btn = e.target.closest('[data-play]');
      if (btn) {
        const entry = registry[btn.dataset.play];
        playEntry(entry);
        return;
      }
      const scBtn = e.target.closest('[data-scenario]');
      if (scBtn) {
        const parts = scBtn.dataset.scenario.split(':');
        const sc = D.scenarios[Number(parts[0])];
        const phrase = sc && sc.phrases[Number(parts[1])];
        if (phrase) {
          audio.prime();
          audio.playText(phrase.text, audioSettings());
        }
      }
    });

    const prime = function () { audio.prime(); };
    window.addEventListener('pointerdown', prime, { once: true });
    window.addEventListener('keydown', prime, { once: true });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') window.close();
    });
  }

  function init() {
    document.documentElement.dataset.theme = theme;
    paintThemeButton();
    if (window.morseAPI && window.morseAPI.setTheme) window.morseAPI.setTheme(theme);
    renderTabs();
    render();
    bind();
    document.title = 'Morse Lab — справочник кода';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
