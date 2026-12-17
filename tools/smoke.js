'use strict';

/* Morse Lab — сценарный смоук-тест.
   Запуск: npx electron tools/smoke.js
   Проверяет данные, все 4 режима, передачу ключом, курс и справочник,
   сохраняет скриншоты в test-out. */

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const OUT = path.join(ROOT, 'test-out');
const USER_DATA = path.join(OUT, 'userdata');

fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(USER_DATA, { recursive: true, force: true });
app.setPath('userData', USER_DATA);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.disableHardwareAcceleration();

let win = null;
let ref = null;
const results = [];
const pageErrors = [];
let currentTheme = 'dark';

ipcMain.handle('open-reference', function () {
  createReference();
  return true;
});
ipcMain.handle('app-info', function () {
  return { version: 'test', electron: process.versions.electron, platform: process.platform };
});
ipcMain.handle('set-theme', function (event, theme) {
  currentTheme = theme === 'light' ? 'light' : 'dark';
  BrowserWindow.getAllWindows().forEach(function (w) {
    if (w.webContents && !w.webContents.isDestroyed()) w.webContents.send('theme', currentTheme);
  });
  return true;
});

function options(extra) {
  return Object.assign({
    show: true,
    backgroundColor: '#080b11',
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0a0f17', symbolColor: '#e9eef8', height: 42 },
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false
    }
  }, extra || {});
}

function check(name, ok, extra) {
  results.push({ name: name, ok: !!ok, extra: extra });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
}

function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function js(code) {
  return win.webContents.executeJavaScript(code, true);
}

async function shot(name, w) {
  const target = w || win;
  let lastErr = null;
  for (let i = 0; i < 5; i++) {
    try {
      const img = await target.webContents.capturePage();
      if (img && !img.isEmpty()) {
        fs.writeFileSync(path.join(OUT, name), img.toPNG());
        return;
      }
    } catch (err) {
      lastErr = err;
    }
    await wait(500);
  }
  console.log('SHOT_FAIL', name, lastErr && lastErr.message);
}

function createMain() {
  win = new BrowserWindow(options({
    width: 1440, height: 940, minWidth: 1024, minHeight: 700,
    title: 'Morse Lab — тест'
  }));
  win.webContents.on('console-message', function (event) {
    if (event.level === 'error' || event.level === 'warning') console.log('[renderer]', event.message);
  });
  win.webContents.on('render-process-gone', function (e, d) {
    pageErrors.push('render-gone: ' + JSON.stringify(d));
  });
  win.webContents.on('preload-error', function (e, p, err) {
    pageErrors.push('preload: ' + (err && err.message));
  });
  win.loadFile(path.join(APP, 'index.html'));
  return win;
}

function createReference() {
  // Повторяем поведение main.js: свёрнутое или скрытое окно нужно
  // развернуть/показать, а не просто попытаться сфокусировать.
  if (ref && !ref.isDestroyed()) {
    try {
      if (ref.isMinimized()) ref.restore();
      if (!ref.isVisible()) ref.show();
      ref.moveTop();
      ref.focus();
      return ref;
    } catch (e) {
      try { ref.destroy(); } catch (err) {}
      ref = null;
    }
  }
  ref = new BrowserWindow(options({
    width: 1220, height: 880, minWidth: 900, minHeight: 600, title: 'Morse Lab — справочник'
  }));
  ref.webContents.on('console-message', function (event) {
    if (event.level === 'error' || event.level === 'warning') console.log('[ref]', event.message);
  });
  ref.loadFile(path.join(APP, 'reference.html'));
  return ref;
}

async function loadFresh(w) {
  await new Promise(function (resolve) { w.webContents.once('did-finish-load', resolve); });
  await wait(900);
  await w.webContents.executeJavaScript(`localStorage.clear(); true`, true);
  await new Promise(function (resolve) {
    w.webContents.once('did-finish-load', resolve);
    w.webContents.reload();
  });
  await wait(1000);
  await w.webContents.executeJavaScript(`
    window.__morseErrors = [];
    window.addEventListener('error', function (e) { window.__morseErrors.push(String(e.message)); });
    window.addEventListener('unhandledrejection', function (e) { window.__morseErrors.push('promise: ' + String(e.reason)); });
    true;
  `, true);
}

app.whenReady().then(async function () {
  win = createMain();
  await loadFresh(win);

  /* -------------------- 1. Данные и стартовый экран -------------------- */
  const data = await js(`(function () {
    const D = window.MORSE_DATA;
    const ids = D.lessons.reduce(function (a, l) { return a.concat(l.newIds); }, []);
    return {
      lessons: D.lessons.length,
      maxNew: Math.max.apply(null, D.lessons.map(function (l) { return l.newEntries.length; })),
      minNew: Math.min.apply(null, D.lessons.map(function (l) { return l.newEntries.length; })),
      first: D.lessons[0].newEntries.map(function (e) { return e.latin || e.id; }),
      totalCourse: ids.length,
      uniqueCourse: new Set(ids).size,
      stages: ['letters', 'digits', 'punctuation', 'prosigns', 'qcodes', 'abbreviations'].map(function (stage) {
        const ls = D.lessons.filter(function (l) { return l.stage === stage; });
        return {
          stage: stage,
          lessons: ls.length,
          pure: ls.every(function (l) { return l.newEntries.every(function (e) { return e.category === stage; }); })
        };
      }),
      prosignCourse: D.lessons.filter(function (l) { return l.stage === 'prosigns'; })
        .reduce(function (a, l) { return a.concat(l.newEntries); }, [])
        .filter(function (e) { return ['KA', 'VE', 'IMI', 'BK'].indexOf(e.id) !== -1; })
        .map(function (e) { return e.id; }),
      qsoMin: D.qsoTemplates.filter(function (t) { return t.id === 'minimum'; })[0].steps.length,
      qsoExt: D.qsoTemplates.filter(function (t) { return t.id === 'extended'; })[0].steps.length,
      letters: D.letters.length,
      digits: D.digits.length,
      punctuation: D.punctuation.length,
      prosigns: D.prosigns.length,
      qcodes: D.qcodes.length,
      abbreviations: D.abbreviations.length,
      scenarios: D.scenarios.length,
      qth: D.codeOf(D.entryFor('QTH')),
      qthParts: D.partsOf(D.entryFor('QTH')),
      sosParts: D.partsOf(D.entryFor('SOS')),
      referenceProsigns: D.referenceProsigns.length,
      cqParts: D.partsOf(D.referenceProsigns.filter(function (e) { return e.id === 'CQ'; })[0]),
      underscoreMnem: D.entryFor('_', 'punctuation').mnemRu,
      dollarMnem: D.entryFor('$', 'punctuation').mnemRu,
      ampMnem: D.entryFor('&', 'punctuation').mnemRu,
      ampNote: D.entryFor('&', 'punctuation').note,
      yaMnem: D.entryFor('YA').mnemRu,
      hardMnem: D.entryFor('HARD').mnemRu,
      sevenMnem: D.entryFor('7').mnemRu,
      latinCommaMnem: D.entryFor(',', 'punctuation').mnemRu,
      ituDotMnem: D.entryFor('.', 'punctuation').mnemRu,
      pairCommaBang: (function () {
        const p = D.punctuationPairs.filter(function (x) { return x.latin === ',' && x.cyr === '!'; })[0];
        return p ? { mnemRu: p.mnemRu, cyrMnemRu: p.cyrMnemRu } : null;
      })(),
      pairUnderscoreMnem: D.punctuationPairs.filter(function (p) { return p.latin === '_'; })[0].mnemRu,
      pairDollarMnem: D.punctuationPairs.filter(function (p) { return p.latin === '$'; })[0].mnemRu,
      pairAmpMnem: D.punctuationPairs.filter(function (p) { return p.latin === '&'; })[0].mnemRu,
      punctMnem: {
        dot: D.entryFor('.', 'punctuation').cyrMnemRu,
        comma: D.entryFor(',', 'punctuation').cyrMnemRu,
        bang: D.entryFor('!', 'punctuation').cyrMnemRu,
        dash: D.entryFor('-', 'punctuation').mnemRu,
        slash: D.entryFor('/', 'punctuation').mnemRu,
        close: D.entryFor(')', 'punctuation').mnemRu
      }
    };
  })()`);
  check('уроков 36, блоки не смешиваются', data.lessons === 36 && data.stages.every(function (s) { return s.pure; }), { lessons: data.lessons, stages: data.stages });
  check('в уроке не больше 4 новых знаков', data.maxNew <= 4 && data.minNew >= 1, { min: data.minNew, max: data.maxNew });
  check('старт с E, T, A, N', data.first.join(',') === 'E,T,A,N', data.first);
  check('в курсе нет дублей', data.totalCourse === data.uniqueCourse && data.totalCourse === 131, data);
  check('13 процедурных сигналов в тренажёре', data.prosigns === 13, data.prosigns);
  check('новые сигналы KA, VE, IMI, BK в курсе',
    data.prosignCourse.join(',') === 'KA,VE,IMI,BK', data.prosignCourse);
  check('25 Q-кодов в тренажёре', data.qcodes === 25, data.qcodes);
  check('шаблоны QSO: минимальный 5 шагов, расширенный 13', data.qsoMin === 5 && data.qsoExt === 13, { min: data.qsoMin, ext: data.qsoExt });
  check('QTH передаётся по буквам', data.qthParts.join('|') === '--.-|-|....' && data.qth === '--.--....', { parts: data.qthParts, code: data.qth });
  check('SOS — слитный сигнал', data.sosParts.length === 1 && data.sosParts[0] === '...---...', data.sosParts);
  check('справочник: 16 процедурных сигналов', data.referenceProsigns === 16, data.referenceProsigns);
  check('CQ в справочнике передаётся по буквам', data.cqParts.join('|') === '-.-.|--.-', data.cqParts);
  const prosignFacts = await js(`(function () {
    const D = window.MORSE_DATA;
    const trainer = D.prosigns.filter(function (e) { return e.id === 'AS'; })[0];
    const ref = D.referenceProsigns.filter(function (e) { return e.id === 'AS'; })[0];
    const cl = D.referenceProsigns.filter(function (e) { return e.id === 'CL'; })[0];
    return {
      trainerAs: trainer.meaning,
      refAs: ref.meaning,
      clParts: D.partsOf(cl),
      clCode: cl.code
    };
  })()`);
  check('AS: по ITU пауза больше десяти минут (тренажёр и справочник)',
    /десяти минут/.test(prosignFacts.trainerAs) && /десяти минут/.test(prosignFacts.refAs), prosignFacts);
  check('CL в справочнике — один слитный сигнал',
    prosignFacts.clParts.length === 1 && prosignFacts.clParts[0] === '-.-..-..', prosignFacts.clParts);
  check('мнемоника подчёркивания', data.underscoreMnem === 'ЮА / бе-ре-ГААА-ООО-ке-АААН', data.underscoreMnem);
  check('мнемоника доллара', data.dollarMnem === 'СЬ', data.dollarMnem);
  check('мнемоника амперсанда и пометка AS',
    data.ampMnem === 'АС' && /AS/.test(data.ampNote) && /процедурн/i.test(data.ampNote), data);
  check('мнемоники в строках справочника',
    data.pairUnderscoreMnem === data.underscoreMnem && data.pairDollarMnem === data.dollarMnem &&
    data.pairAmpMnem === data.ampMnem, data);
  check('мнемоники пунктуации: !, ,, .',
    data.punctMnem.bang === 'ОО-НАА-вос-кли-ЦАА-ЛАА' &&
    data.punctMnem.comma === 'я ВААМ за-ПЯЯ-та-ЯЯ' &&
    data.punctMnem.dot === 'то-чеч-ка то-чеч-ка' &&
    data.ituDotMnem === 'и-СТООП и-СТООП и-СТООП', data.punctMnem);
  check('мнемоники пунктуации: -, /, )',
    data.punctMnem.dash === 'чёёр-точ-ку-мне-да-ваай / чёёр-точ-ку-ты-пи-шии / даай-ти-ре-де-фис-наам' &&
    data.punctMnem.slash === 'дробь-здесь-пред-ставь-те' &&
    data.punctMnem.close === 'скооб-ку-стаавь-скооб-ку-стаавь', data.punctMnem);
  check('мнемоники Я, Ъ и 7',
    data.yaMnem === 'я-МААЛ-я-МААЛ' &&
    data.hardMnem === 'твЁЁр-дЫЫй не мЯЯг-кИИй' &&
    data.sevenMnem === 'ДА-ДА-се-ме-ри',
    { ya: data.yaMnem, hard: data.hardMnem, seven: data.sevenMnem });
  check('пунктуация: у «,» ITU новый напев, у «!» рус. — свой',
    data.latinCommaMnem === 'ЭЭ-ТОО за-пя-ТАА-ЯЯ / II-ТUU за-пя-ТАА-ЯЯ' &&
    data.pairCommaBang && data.pairCommaBang.mnemRu === data.latinCommaMnem &&
    data.pairCommaBang.cyrMnemRu === 'ОО-НАА-вос-кли-ЦАА-ЛАА',
    { latin: data.latinCommaMnem, pair: data.pairCommaBang });

  const boot = await js(`({
    title: document.title,
    modes: document.querySelectorAll('.mode-card').length,
    pool: document.querySelector('#poolInfo') && document.querySelector('#poolInfo').textContent,
    h2: document.querySelector('#stage h2').textContent,
    total: document.querySelector('#learnedTotal').textContent,
    statsInSidebar: !!document.querySelector('.sidebar #statsPanel'),
    queueLen: AppCtx.getState().queue ? AppCtx.getState().queue.length : 0,
    queueUnique: AppCtx.getState().queue ? new Set(AppCtx.getState().queue.map(function (e) { return e.category + ':' + e.id; })).size : 0,
    goalHidden: !document.querySelector('#goalSel'),
    groups: ['speed', 'tone', 'misc'].map(function (key) {
      const btn = document.querySelector('[data-toggle="' + key + '"]');
      const group = btn && btn.closest('.set-group');
      const body = group && group.querySelector('.set-body');
      return {
        key: key,
        exists: !!group,
        collapsed: !!group && group.classList.contains('collapsed'),
        expanded: btn && btn.getAttribute('aria-expanded'),
        bodyHidden: !body || getComputedStyle(body).display === 'none'
      };
    }),
    errors: window.__morseErrors || []
  })`);
  check('5 карточек режимов', boot.modes === 5, boot.modes);
  check('пул по умолчанию 36 знаков (латиница + цифры)', /36/.test(boot.pool), boot.pool);
  check('режим 1 отрисован', /Приём/.test(boot.h2), boot.h2);
  check('статистика перенесена в левую панель', boot.statsInSidebar, boot.statsInSidebar);
  check('очередь сессии без повторов', boot.queueLen === 36 && boot.queueUnique === boot.queueLen, { len: boot.queueLen, unique: boot.queueUnique });
  check('режимы 1–2: цель ответов скрыта', boot.goalHidden, boot.goalHidden);
  check('настройки: скорость, тон и тренировка свёрнуты по умолчанию',
    boot.groups.every(function (g) { return g.exists && g.collapsed && g.expanded === 'false' && g.bodyHidden; }),
    boot.groups);
  await shot('01-trainer.png');

  /* -------------------- 2. Режим 1: приём знака -------------------- */
  const q1 = await js(`(function () {
    const st = AppCtx.getState();
    return { id: st.question.entry.id, label: AppCtx.compactLabel(st.question.entry) };
  })()`);
  await js(`(function (id) {
    const el = document.querySelector('#answerInput');
    el.value = id;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#answerForm').requestSubmit();
    return true;
  })(${JSON.stringify(q1.id)})`);
  await wait(350);
  const a1 = await js(`({
    cls: document.querySelector('#feedback').className,
    text: document.querySelector('#feedback').textContent,
    answered: AppCtx.getState().session.answered,
    accuracy: AppCtx.getState().session.correct
  })`);
  check('приём: верный ответ засчитан', /ok/.test(a1.cls) && a1.accuracy === 1, a1);
  await shot('02-mode1-answer.png');

  await wait(1500);
  const a1next = await js(`(function () {
    const st = AppCtx.getState();
    return { answered: st.session.answered, input: document.querySelector('#answerInput').value, hasQ: !!st.question };
  })()`);
  check('приём: автопереход к новому знаку', a1next.hasQ && a1next.input === '' && a1next.answered === 1, a1next);

  const wrong = await js(`(function () {
    const st = AppCtx.getState();
    const right = st.question.entry.id;
    const el = document.querySelector('#answerInput');
    el.value = right === 'Z' ? 'Q' : 'Z';
    document.querySelector('#answerForm').requestSubmit();
    return { right: right };
  })()`);
  await wait(300);
  const a1wrong = await js(`({
    cls: document.querySelector('#feedback').className,
    text: document.querySelector('#feedback').textContent
  })`);
  check('приём: неверный ответ показывает эталон', /err/.test(a1wrong.cls) && /Правильный ответ/.test(a1wrong.text), a1wrong.text.slice(0, 120));

  const a1queue = await js(`(function () {
    const st = AppCtx.getState();
    return { len: st.queue.length, idx: st.queue.indexOf(st.question.entry) };
  })()`);
  check('приём: ошибочный знак возвращён в очередь', a1queue.len === 35 && a1queue.idx >= 1, a1queue);

  /* -------------------- 2b. Завершение очереди -------------------- */
  await js(`(function () {
    const s = AppCtx.settings;
    s.categories = { letters: true, digits: false, punctuation: false, prosigns: false, qcodes: false, abbreviations: false };
    s.selected.letters = ['E'];
    AppCtx.saveSettings();
    AppCtx.setMode(2);
    AppCtx.setMode(1);
    return true;
  })()`);
  await wait(900);
  const singleQ = await js(`(function () {
    const st = AppCtx.getState();
    return { id: st.question.entry.id, total: st.queueTotal, len: st.queue.length };
  })()`);
  check('очередь: сессия из одного знака', singleQ.total === 1 && singleQ.len === 1, singleQ);
  await js(`(function () {
    const el = document.querySelector('#answerInput');
    el.value = 'E';
    document.querySelector('#answerForm').requestSubmit();
    return true;
  })()`);
  await wait(1500);
  const done1 = await js(`({
    done: !!document.querySelector('.session-done'),
    title: document.querySelector('.done-title') && document.querySelector('.done-title').textContent,
    restart: !!document.querySelector('#restartSession'),
    queue: AppCtx.getState().queue.length,
    doneFlag: AppCtx.getState().sessionDone
  })`);
  check('очередь: сессия завершается после всех верных', done1.done && done1.doneFlag && done1.queue === 0, done1);
  check('очередь: итоговый экран с новой сессией', /Принято/.test(done1.title) && done1.restart, done1);
  await shot('02b-session-done.png');
  await js(`document.querySelector('#restartSession').click(); true`);
  await wait(700);
  const restarted = await js(`(function () {
    const st = AppCtx.getState();
    return { done: st.sessionDone, total: st.queueTotal, len: st.queue.length, hasQ: !!st.question };
  })()`);
  check('очередь: «Новая сессия» перезапускает', !restarted.done && restarted.total === 1 && restarted.len === 1 && restarted.hasQ, restarted);

  const focus1 = await js(`(async function () {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const btn = document.querySelector('#playBtn');
    btn.focus();
    btn.click();
    await sleep(80);
    const focused = document.activeElement === document.querySelector('#answerInput');
    AppCtx.audio.stop();
    return { focused: focused };
  })()`);
  check('режим 1: фокус в поле после «Слушать»', focus1.focused, focus1);

  const clear1 = await js(`(function () {
    const el = document.querySelector('#answerInput');
    el.value = 'E';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'T', bubbles: true }));
    const clearedOnKey = el.value;
    el.value += 'T';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    const afterTyping = el.value;
    el.value = 'ET';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    const afterMulti = el.value;
    el.value = '';
    return { clearedOnKey: clearedOnKey, afterTyping: afterTyping, afterMulti: afterMulti };
  })()`);
  check('режим 1: новая буква/цифра заменяет предыдущую в поле',
    clear1.clearedOnKey === '' && clear1.afterTyping === 'T' && clear1.afterMulti === 'T', clear1);

  const auto1 = await js(`(async function () {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const before = AppCtx.settings.autoSubmitSign;
    AppCtx.settings.autoSubmitSign = true;
    const st = AppCtx.getState();
    const prev = st.session.answered;
    const id = st.question.entry.id;
    const el = document.querySelector('#answerInput');
    el.value = id;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(200);
    const out = {
      id: id,
      delta: st.session.answered - prev,
      cls: document.querySelector('#feedback').className
    };
    AppCtx.settings.autoSubmitSign = before;
    return out;
  })()`);
  check('режим 1: автопроверка ответа без Enter', auto1.delta === 1 && /ok/.test(auto1.cls), auto1);
  await wait(1300);

  /* -------------------- 3. Режим 2: передача ключом -------------------- */
  await js(`(function () {
    const s = AppCtx.settings;
    s.selected.letters = [];
    s.categories = { letters: true, digits: true, punctuation: false, prosigns: false, qcodes: false, abbreviations: false };
    AppCtx.saveSettings();
    window.__origPlayEntry = AppCtx.audio.playEntry;
    window.__autoPlayCalls = 0;
    AppCtx.audio.playEntry = function () {
      window.__autoPlayCalls++;
      return window.__origPlayEntry.apply(this, arguments);
    };
    AppCtx.setMode(3);
    AppCtx.setMode(2);
    return true;
  })()`);
  await wait(800);
  const noAuto = await js(`({
    calls: window.__autoPlayCalls,
    autoRow: !!document.querySelector('#autoPlay'),
    goalRow: !!document.querySelector('#goalSel'),
    stage: document.querySelector('#stage h2').textContent
  })`);
  check('передача: звук знака не проигрывается автоматически', noAuto.calls === 0, noAuto);
  check('передача: настройка автозвука скрыта', !noAuto.autoRow && !noAuto.goalRow, noAuto);
  const target2 = await js(`(function () {
    const st = AppCtx.getState();
    const e = st.question.entry;
    return { id: e.id, code: AppCtx.D.codeOf(e) };
  })()`);
  await js(`(async function (code) {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const key = function (type) {
      document.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true, cancelable: true }));
    };
    const unit = 90;
    for (let i = 0; i < code.length; i++) {
      if (i) await sleep(unit);
      key('keydown');
      await sleep(code[i] === '-' ? unit * 3 : unit);
      key('keyup');
    }
    return true;
  })(${JSON.stringify(target2.code)})`);
  await wait(2900);
  const t2 = await js(`({
    cls: document.querySelector('#feedback').className,
    text: document.querySelector('#feedback').textContent,
    meta: document.querySelector('#liveMeta').textContent,
    targetId: AppCtx.getState().question.entry.id,
    evaluated: AppCtx.getState().evaluated
  })`);
  check('передача: знак распознан верно', /ok/.test(t2.cls) && /Верно передано/.test(t2.text), t2.text.slice(0, 140));
  check('передача: показан ритм', /ритм/.test(t2.text), t2.text);
  await js(`AppCtx.audio.playEntry = window.__origPlayEntry; true`);
  await shot('03-mode2-answer.png');

  /* -------------------- 4. Режим 3: приём фразы -------------------- */
  await js(`AppCtx.setMode(3); true`);
  await wait(900);
  const focus3 = await js(`(async function () {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const btn = document.querySelector('#playBtn');
    btn.focus();
    btn.click();
    await sleep(80);
    const focused = document.activeElement === document.querySelector('#phraseInput');
    AppCtx.audio.stop();
    return { focused: focused };
  })()`);
  check('режим 3: фокус в поле после «Слушать»', focus3.focused, focus3);
  const contestSync = await js(`(async function () {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const sel = document.querySelector('#scenarioSelect');
    sel.value = 'contest';
    sel.dispatchEvent(new Event('change'));
    await sleep(350);
    const before = AppCtx.settings.autoPlay;
    AppCtx.settings.autoPlay = false;
    const calls = [];
    const orig = AppCtx.audio.playTokens;
    AppCtx.audio.playTokens = function (tokens) {
      calls.push(tokens.map(function (t) { return t.text; }).join(' '));
      return Promise.resolve({ stopped: true, total: 0 });
    };
    document.querySelector('#revealBtn').click();
    const target = document.querySelector('.phrase-answer-reveal .val').textContent;
    document.querySelector('#playBtn').click();
    await sleep(300);
    AppCtx.audio.playTokens = orig;
    AppCtx.settings.autoPlay = before;
    const norm = function (s) { return String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    const targetNorm = norm(target);
    const callNorm = norm(calls[calls.length - 1] || '');
    return { target: target, call: calls[calls.length - 1] || '', match: !!targetNorm && callNorm.indexOf(targetNorm) === 0 };
  })()`);
  check('режим 3: озвучка совпадает с эталоном после «Показать ответ»',
    contestSync.match, contestSync);
  await js(`(function () {
    const sel = document.querySelector('#scenarioSelect');
    sel.value = 'call';
    sel.dispatchEvent(new Event('change'));
    AppCtx.getState().phraseIndex = 0;
    return true;
  })()`);
  await wait(400);
  await js(`document.querySelector('#revealBtn').click(); true`);
  await wait(250);
  const phrase3 = await js(`document.querySelector('.phrase-answer-reveal .val').textContent`);
  await js(`(function (text) {
    const el = document.querySelector('#phraseInput');
    el.value = text;
    document.querySelector('#checkPhrase').click();
    return true;
  })(${JSON.stringify(phrase3)})`);
  await wait(400);
  const r3 = await js(`({
    cls: document.querySelector('#feedback').className,
    text: document.querySelector('#feedback').textContent,
    diffOk: document.querySelectorAll('#diffBox .ok').length,
    reveal: !!document.querySelector('.phrase-answer-reveal'),
    counter: document.querySelector('#phraseCounter').textContent,
    badge: document.querySelector('#poolInfo').textContent
  })`);
  check('приём фразы: совпадение', /ok/.test(r3.cls) && r3.diffOk > 0, r3.text);
  check('приём фразы: эталон показан', r3.reveal, r3);
  check('режим 3: счётчик сценариев вместо пула', /сценари/.test(r3.badge), r3.badge);
  await shot('04-mode3-phrase.png');

  await wait(3900);
  const r3next = await js(`({ counter: document.querySelector('#phraseCounter').textContent, input: document.querySelector('#phraseInput').value })`);
  check('приём фразы: автопереход', /Фраза 2/.test(r3next.counter) && r3next.input === '', r3next);

  const auto3 = await js(`(async function () {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const beforeSubmit = AppCtx.settings.autoSubmitSign;
    const beforeNext = AppCtx.settings.autoNext;
    AppCtx.settings.autoSubmitSign = true;
    AppCtx.settings.autoNext = false;
    document.querySelector('#revealBtn').click();
    await sleep(150);
    const target = document.querySelector('.phrase-answer-reveal .val').textContent;
    const el = document.querySelector('#phraseInput');
    el.value = target;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(250);
    const out = {
      target: target,
      checked: AppCtx.getState().phraseChecked,
      cls: document.querySelector('#feedback').className
    };
    AppCtx.settings.autoSubmitSign = beforeSubmit;
    AppCtx.settings.autoNext = beforeNext;
    return out;
  })()`);
  check('режим 3: автопроверка при совпадении фразы', auto3.checked && /ok/.test(auto3.cls), auto3);

  /* -------------------- 5. Режим 4: передача фразы -------------------- */
  await js(`AppCtx.setMode(4); true`);
  await wait(900);
  const phrase4 = await js(`Array.prototype.map.call(document.querySelectorAll('#phraseTarget .tok'), function (t) { return t.textContent; }).join(' ')`);
  const t4start = Date.now();
  await js(`(async function (text) {
    const D = window.MORSE_DATA;
    const tokens = AppCtx.audio._tokensForText(text);
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const key = function (type) {
      document.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true, cancelable: true }));
    };
    const unit = 60;
    for (let ti = 0; ti < tokens.length; ti++) {
      if (ti) await sleep(unit * 8);
      const codes = tokens[ti].codes;
      for (let ci = 0; ci < codes.length; ci++) {
        if (ci) await sleep(unit * 3.6);
        const code = codes[ci];
        for (let i = 0; i < code.length; i++) {
          if (i) await sleep(unit);
          key('keydown');
          await sleep(code[i] === '-' ? unit * 3 : unit);
          key('keyup');
        }
      }
    }
    return true;
  })(${JSON.stringify(phrase4)})`);
  const keyedMs = Date.now() - t4start;
  await wait(400);
  await js(`document.querySelector('#checkKey4').click(); true`);
  await wait(600);
  const t4 = await js(`({
    cls: document.querySelector('#feedback').className,
    text: document.querySelector('#feedback').textContent,
    live: document.querySelector('#liveCode').textContent,
    gaps: document.querySelectorAll('#liveCode .word-gap').length,
    diff: document.querySelector('#diffBox').textContent,
    counter: document.querySelector('#phraseCounter').textContent
  })`);
  check('передача фразы: принята', /ok/.test(t4.cls) && /верно/i.test(t4.text), { text: t4.text.slice(0, 160), keyedMs: keyedMs });
  check('передача фразы: живой текст и граница слов', t4.live.replace(/\s+/g, '') === phrase4.replace(/\s+/g, '') && t4.gaps === phrase4.split(/\s+/).length - 1, { live: t4.live, gaps: t4.gaps, phrase: phrase4 });
  await shot('05-mode4-phrase.png');

  /* -------------------- 5b. Режим 5: диалог QSO -------------------- */
  const dlg = await js(`(async function () {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    AppCtx.setMode(5);
    await sleep(600);
    const D = window.MORSE_DATA;
    const st = AppCtx.getState();
    const tpl = D.qsoTemplates.filter(function (t) { return t.id === st.dialog.templateId; })[0];
    const initial = {
      template: document.querySelector('#dialogTemplate') && document.querySelector('#dialogTemplate').value,
      steps: tpl.steps.length,
      stepIndex: st.dialog.stepIndex,
      fields: document.querySelectorAll('[data-dialog-val]').length,
      target: !!document.querySelector('#dialogTargetText'),
      keyPad: !!document.querySelector('#keyPad'),
      roleOptions: document.querySelectorAll('#dialogRole option').length,
      repeatOnce: tpl.steps.filter(function (s) { return s.repeat === 'once'; }).length,
      repeatOver: tpl.steps.filter(function (s) { return s.repeat === 'over'; }).length,
      repeatEnd: tpl.steps.filter(function (s) { return s.repeat === 'end'; }).length
    };
    const role = document.querySelector('#dialogRole');
    AppCtx.settings.autoPlay = false;
    AppCtx.getState().dialog.heard = false;
    role.value = 'b';
    role.dispatchEvent(new Event('change'));
    await sleep(250);
    const hidden = !!document.querySelector('#dialogCurrentBubble .dlg-hidden');
    const d = AppCtx.getState().dialog;
    const targetText = tpl.steps[0].text.replace(/\\{(\\w+)\\}/g, function (m, key) { return d.values[key] == null ? m : d.values[key]; });
    const inp = document.querySelector('#dialogInput');
    const listen0 = document.querySelector('#dialogListen');
    const controls = {
      label: listen0 ? listen0.textContent.trim() : '',
      replayButton: !!document.querySelector('#dialogReplay'),
      stopButton: !!document.querySelector('#dialogStop'),
      focused: document.activeElement === inp,
      rules: document.querySelector('.dlg-rules') ? document.querySelector('.dlg-rules').textContent : ''
    };
    if (listen0) listen0.click();
    await sleep(250);
    const afterFirst = {
      label: document.querySelector('#dialogListen') ? document.querySelector('#dialogListen').textContent.trim() : '',
      focused: document.activeElement === document.querySelector('#dialogInput')
    };
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const listen1 = document.querySelector('#dialogListen');
    if (listen1) listen1.click();
    await sleep(150);
    const afterAgain = {
      label: document.querySelector('#dialogListen') ? document.querySelector('#dialogListen').textContent.trim() : '',
      focused: document.activeElement === document.querySelector('#dialogInput')
    };
    const stopBtn = document.querySelector('#dialogStop');
    if (stopBtn) stopBtn.click();
    const paused = !AppCtx.audio.isPlaying;
    AppCtx.settings.autoPlay = true;
    inp.value = targetText;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#dialogCheckRecv').click();
    await sleep(250);
    const recv = {
      cls: document.querySelector('#feedback').className,
      revealed: document.querySelector('#dialogCurrentBubble .dlg-text').textContent,
      checked: d.checked,
      ok: d.ok
    };
    document.querySelector('#dialogNext').click();
    await sleep(250);
    document.querySelector('#dialogNext').click();
    await sleep(300);
    const d2 = AppCtx.getState().dialog;
    const noteEl = document.querySelector('#dialogCurrentBubble .dlg-note');
    const learner = {
      stepIndex: d2.stepIndex,
      mine: tpl.steps[d2.stepIndex].from === d2.learner,
      target: !!document.querySelector('#dialogTargetText'),
      keyPad: !!document.querySelector('#keyPad'),
      note: noteEl ? noteEl.textContent : ''
    };
    return {
      initial: initial, hidden: hidden, controls: controls,
      afterFirst: afterFirst, afterAgain: afterAgain, paused: paused,
      recv: recv, learner: learner
    };
  })()`);
  check('режим 5: минимальный шаблон и порядок этапов',
    dlg.initial.template === 'minimum' && dlg.initial.steps === 5 &&
    dlg.initial.fields === 6 && dlg.initial.target && dlg.initial.keyPad &&
    dlg.initial.repeatOnce === 2 && dlg.initial.repeatOver === 2 && dlg.initial.repeatEnd === 1,
    dlg.initial);
  check('режим 5: при приёме фраза скрыта до проверки', dlg.hidden, dlg.hidden);
  check('режим 5: приём проверяется и раскрывает эталон',
    /ok/.test(dlg.recv.cls) && dlg.recv.checked && dlg.recv.ok &&
    dlg.recv.revealed.indexOf('QRL') !== -1, dlg.recv);
  check('режим 5: на шаге передачи показан целевой текст и ключ',
    dlg.learner.mine && dlg.learner.target && dlg.learner.keyPad, dlg.learner);
  check('режим 5: приём — одна кнопка Слушать → Повторить и «Стоп»',
    /Слушать/.test(dlg.controls.label) && !dlg.controls.replayButton && dlg.controls.stopButton &&
    /Повторить/.test(dlg.afterFirst.label) && /Повторить/.test(dlg.afterAgain.label), dlg.controls);
  check('режим 5: фокус в поле после «Слушать»/«Повторить», «Стоп» останавливает звук',
    dlg.controls.focused && dlg.afterFirst.focused && dlg.afterAgain.focused && dlg.paused,
    { focused: dlg.controls.focused, first: dlg.afterFirst.focused, again: dlg.afterAgain.focused, paused: dlg.paused });
  check('режим 5: подсказка про позывные до/после DE',
    /до DE/.test(dlg.learner.note) && /после DE/.test(dlg.learner.note) &&
    /позывной адресата/.test(dlg.learner.note), dlg.learner.note);
  await shot('05b-mode5-dialog.png');

  const live5 = await js(`(async function () {
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    AppCtx.setAlphabet('cyr');
    AppCtx.keyer.reset();
    AppCtx.getState().evaluated = false;
    const tokens = AppCtx.audio._tokensForText('AS QRL');
    const key = function (type) {
      document.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true, cancelable: true }));
    };
    const unit = 80;
    for (let ti = 0; ti < tokens.length; ti++) {
      if (ti) await sleep(unit * 8);
      const codes = tokens[ti].codes;
      for (let ci = 0; ci < codes.length; ci++) {
        if (ci) await sleep(unit * 3.6);
        const code = codes[ci];
        for (let i = 0; i < code.length; i++) {
          if (i) await sleep(unit);
          key('keydown');
          await sleep(code[i] === '-' ? unit * 3 : unit);
          key('keyup');
        }
      }
    }
    await sleep(150);
    const live = document.querySelector('#liveCode') ? document.querySelector('#liveCode').textContent : '';
    AppCtx.keyer.reset();
    AppCtx.getState().evaluated = true;
    AppCtx.setAlphabet('latin');
    return { live: live };
  })()`);
  check('режим 5: ручная передача показывает латиницу даже при кириллице',
    /AS/.test(live5.live) && /QRL/.test(live5.live), live5);

  await js(`AppCtx.setMode(4); true`);
  await wait(400);

  /* -------------------- 6. Настройки -------------------- */
  await js(`document.querySelector('[data-toggle="speed"]').click(); true`);
  await wait(200);
  const groupOpen = await js(`(function () {
    const btn = document.querySelector('[data-toggle="speed"]');
    const group = btn.closest('.set-group');
    const body = group.querySelector('.set-body');
    return {
      collapsed: group.classList.contains('collapsed'),
      expanded: btn.getAttribute('aria-expanded'),
      bodyVisible: getComputedStyle(body).display !== 'none',
      rangeVisible: !!document.querySelector('#wpmRange') && getComputedStyle(document.querySelector('#wpmRange')).display !== 'none'
    };
  })()`);
  check('настройки: группа скорости раскрывается по клику',
    !groupOpen.collapsed && groupOpen.expanded === 'true' && groupOpen.bodyVisible && groupOpen.rangeVisible, groupOpen);

  await js(`(function () {
    const el = document.querySelector('#wpmRange');
    el.value = 24;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await wait(200);
  const setInfo = await js(`({
    wpm: AppCtx.settings.wpm,
    stored: JSON.parse(localStorage.getItem('morseLab.settings.v1') || '{}').wpm,
    hint: document.querySelector('#speedHint').textContent,
    meta: document.querySelector('#liveMeta').textContent
  })`);
  check('настройки: WPM меняется и сохраняется', setInfo.wpm === 24 && setInfo.stored === 24, setInfo);
  check('настройки: пересчёт точки', /50/.test(setInfo.hint) || /50/.test(setInfo.meta), setInfo);

  await js(`AppCtx.openPicker('letters'); true`);
  await wait(300);
  const picker = await js(`({
    modal: !document.querySelector('#modalBackdrop').hidden,
    chips: document.querySelectorAll('#modal [data-pick-id]').length,
    tabs: document.querySelectorAll('#modal [data-pick-cat]').length
  })`);
  check('выбор знаков: модальное окно', picker.modal && picker.chips === 32 && picker.tabs === 6, picker);
  await js(`document.querySelector('#modal [data-pick-cat="qcodes"]').click(); true`);
  await wait(150);
  const pickerQ = await js(`({ chips: document.querySelectorAll('#modal [data-pick-id]').length, count: document.querySelector('#pickCount').textContent })`);
  check('выбор знаков: вкладка Q-кодов', pickerQ.chips === 25 && /25/.test(pickerQ.count), pickerQ);
  await js(`document.querySelector('#modal [data-act="closeModal"]').click(); true`);
  await wait(200);

  const resetInfo = await js(`(function () {
    const btn = document.querySelector('#resetSettingsBtn');
    if (!btn) return { found: false };
    const before = { wpm: AppCtx.settings.wpm, mode: AppCtx.getState().mode };
    btn.click();
    const stored = JSON.parse(localStorage.getItem('morseLab.settings.v1') || '{}');
    return {
      found: true,
      before: before,
      wpm: AppCtx.settings.wpm,
      storedWpm: stored.wpm,
      letters: AppCtx.settings.categories.letters,
      digits: AppCtx.settings.categories.digits,
      punctuation: AppCtx.settings.categories.punctuation,
      mode: AppCtx.getState().mode,
      stage: document.querySelector('#stage h2') ? document.querySelector('#stage h2').textContent : ''
    };
  })()`);
  check('параметры: кнопка сброса возвращает настройки по умолчанию',
    resetInfo.found && resetInfo.before.wpm === 24 && resetInfo.wpm === 18 && resetInfo.storedWpm === 18 &&
    resetInfo.letters && resetInfo.digits && !resetInfo.punctuation && resetInfo.mode === 4, resetInfo);
  await wait(400);

  /* -------------------- 7. Обучение -------------------- */
  await js(`AppCtx.setView('learn'); true`);
  await wait(900);
  const learn = await js(`({
    lessons: document.querySelectorAll('.lesson-btn').length,
    cards: document.querySelectorAll('.new-symbol').length,
    title: document.querySelector('#lessonBody h2').textContent,
    symbols: Array.prototype.map.call(document.querySelectorAll('.lesson-btn .lsyms'), function (e) { return e.textContent; }).slice(0, 3),
    total: document.querySelector('#learnedTotal').textContent,
    locked: document.querySelectorAll('.lesson-btn.locked').length,
    statsHidden: document.querySelector('#statsPanel').hidden,
    courseHidden: document.querySelector('.course-card').hidden
  })`);
  check('курс: 36 уроков и 4 новые карточки', learn.lessons === 36 && learn.cards === 4, learn);
  check('курс: первый урок E/T/A/N', learn.symbols[0] === 'E T A N', learn.symbols);
  check('курс: остальные уроки закрыты', learn.locked === 35, learn.locked);
  check('панели: в курсе скрыта «Сессия», показана «Программа обучения»',
    learn.statsHidden && !learn.courseHidden, learn);
  await shot('05-learn.png');

  await js(`AppCtx.$('#lessonBody [data-act="startDrill"]').click(); true`);
  await wait(700);
  let lastPhase = '';
  for (let i = 0; i < 30; i++) {
    const q = await js(`(function () {
      const st = MorseLearn._debugState();
      if (st.phase !== 'drill') return { phase: st.phase };
      const e = st.questions[st.qIndex];
      const el = document.querySelector('#learnAnswer');
      el.value = e.latin || e.cyr || e.id;
      document.querySelector('#learnForm').requestSubmit();
      return { phase: st.phase, qIndex: st.qIndex, id: e.id };
    })()`);
    lastPhase = q.phase;
    if (q.phase !== 'drill') break;
    await wait(1250);
  }
  const learnResult = await js(`(function () {
    const st = MorseLearn._debugState();
    const prog = MorseLearn._debugProgress();
    return {
      phase: st.phase,
      correct: st.correct,
      pct: st.lastPct,
      passed: st.lastPassed,
      completed: !!prog.completed['l1'],
      score: prog.completed['l1'] && prog.completed['l1'].score,
      lesson2locked: document.querySelector('.lesson-btn[data-lesson="1"]').classList.contains('locked'),
      learned: document.querySelector('#learnedCount').textContent,
      sidebar: document.querySelector('#courseSub').textContent,
      resultTitle: document.querySelector('#lessonBody h2') && document.querySelector('#lessonBody h2').textContent
    };
  })()`);
  check('курс: тренировка завершена', learnResult.phase === 'result', learnResult);
  check('курс: урок 1 засчитан', learnResult.completed && learnResult.score >= 75, learnResult);
  check('курс: урок 2 открыт', !learnResult.lesson2locked, learnResult);
  check('курс: прогресс в сайдбаре обновлён', learnResult.learned === '4', learnResult.learned);
  await shot('06-learn-result.png');

  await js(`AppCtx.$('#lessonBody [data-act="nextLesson"]').click(); true`);
  await wait(600);
  const lesson2 = await js(`({ title: document.querySelector('#lessonBody h2').textContent, cards: document.querySelectorAll('.new-symbol').length })`);
  check('курс: переход к уроку 2', /Урок 2/.test(lesson2.title) && lesson2.cards === 4, lesson2);

  const punctLesson = await js(`(function () {
    const idx = AppCtx.D.lessons.findIndex(function (l) {
      return l.newEntries.some(function (e) { return e.category === 'punctuation'; });
    });
    MorseLearn._debugProgress().unlockAll = true;
    MorseLearn.open();
    const btn = document.querySelector('.lesson-btn[data-lesson="' + idx + '"]');
    if (btn) btn.click();
    return {
      idx: idx,
      title: document.querySelector('#lessonBody h2') ? document.querySelector('#lessonBody h2').textContent : '',
      cards: document.querySelectorAll('.new-symbol').length
    };
  })()`);
  check('курс: урок пунктуации открыт', punctLesson.idx === 11 && /Урок 12/.test(punctLesson.title), punctLesson);

  let punctDrill = null;
  for (let i = 0; i < 20; i++) {
    await js(`document.querySelector('#lessonBody [data-act="startDrill"]').click(); true`);
    await wait(120);
    punctDrill = await js(`(function () {
      const st = MorseLearn._debugState();
      const e = st.questions[st.qIndex];
      const kb = document.querySelector('#learnPunctKeyboard');
      return {
        category: e && e.category,
        label: e ? AppCtx.compactLabel(e) : '',
        hasKb: !!kb,
        visible: !!kb && !kb.hidden
      };
    })()`);
    if (punctDrill.category === 'punctuation') break;
    await js(`document.querySelector('#lessonBody [data-act="backToList"]').click(); true`);
    await wait(80);
  }
  check('курс: клавиатура показана для знака препинания',
    punctDrill && punctDrill.category === 'punctuation' && punctDrill.hasKb && punctDrill.visible, punctDrill);

  const learnPk = await js(`(function () {
    const st = MorseLearn._debugState();
    const e = st.questions[st.qIndex];
    const target = AppCtx.compactLabel(e);
    const kb = document.querySelector('#learnPunctKeyboard');
    const keys = kb ? Array.prototype.slice.call(kb.querySelectorAll('.pk-key')) : [];
    const btn = keys.filter(function (k) { return k.dataset.punct === target; })[0];
    let picked = '';
    if (btn) { picked = btn.dataset.punct; btn.click(); }
    const input = document.querySelector('#learnAnswer');
    const fb = document.querySelector('#learnFeedback');
    return {
      target: target,
      picked: picked,
      value: input ? input.value : '',
      evaluated: !!st.evaluated,
      feedback: fb ? fb.className : '',
      keys: keys.length
    };
  })()`);
  check('курс: клавиша пунктуации сразу проверяет ответ',
    !!learnPk.picked && learnPk.picked === learnPk.target && learnPk.value === learnPk.picked &&
    learnPk.evaluated && /show ok/.test(learnPk.feedback), learnPk);
  await shot('06b-learn-punctuation.png');

  /* -------------------- 8. Справочник -------------------- */
  await js(`window.morseAPI.openReference(); true`);
  await new Promise(function (resolve) {
    if (ref.webContents.isLoading()) ref.webContents.once('did-finish-load', resolve);
    else resolve();
  });
  await wait(900);
  const refInfo = await ref.webContents.executeJavaScript(`({
    tabs: document.querySelectorAll('.ref-tab').length,
    rows: document.querySelectorAll('.ref-table tbody tr').length,
    firstSection: document.querySelector('#refContent h2').textContent,
    letters: document.querySelectorAll('.ref-table tbody tr').length
  })`, true);
  check('справочник: 9 вкладок', refInfo.tabs === 9, refInfo.tabs);
  check('справочник: таблицы отрисованы', refInfo.rows > 100, refInfo.rows);

  /* Повторное открытие: окно могли свернуть или спрятать. */
  ref.minimize();
  await wait(400);
  const refMinBefore = ref.isMinimized();
  await js(`window.morseAPI.openReference(); true`);
  await wait(500);
  check('справочник: повторный клик разворачивает свёрнутое окно',
    refMinBefore && !ref.isMinimized() && ref.isVisible(), { minimizedBefore: refMinBefore, minimized: ref.isMinimized(), visible: ref.isVisible() });

  ref.hide();
  await wait(300);
  await js(`window.morseAPI.openReference(); true`);
  await wait(500);
  check('справочник: повторный клик показывает скрытое окно',
    ref.isVisible(), { visible: ref.isVisible() });

  const refId = ref.id;
  await js(`window.morseAPI.openReference(); true`);
  await wait(250);
  await js(`window.morseAPI.openReference(); true`);
  await wait(250);
  await js(`window.morseAPI.openReference(); true`);
  await wait(500);
  check('справочник: несколько кликов не создают дубликатов',
    ref && !ref.isDestroyed() && ref.id === refId && ref.isVisible() &&
    BrowserWindow.getAllWindows().length === 2,
    { id: ref.id, expected: refId, windows: BrowserWindow.getAllWindows().length });

  await ref.webContents.executeJavaScript(`(function () {
    const s = document.querySelector('#refSearch');
    s.value = 'QTH';
    s.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, true);
  await wait(350);
  const refSearch = await ref.webContents.executeJavaScript(`({
    rows: document.querySelectorAll('.ref-table tbody tr').length,
    note: document.querySelector('.ref-note') && document.querySelector('.ref-note').textContent,
    hit: document.querySelector('#refContent').textContent.indexOf('QTH') !== -1
  })`, true);
  check('справочник: поиск QTH фильтрует', refSearch.rows > 0 && refSearch.rows < 136 && refSearch.hit, refSearch);

  await ref.webContents.executeJavaScript(`(function () {
    const s = document.querySelector('#refSearch');
    s.value = '';
    s.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-tab="prosigns"]').click();
    return true;
  })()`, true);
  await wait(350);
  const refTab = await ref.webContents.executeJavaScript(`({
    active: document.querySelector('.ref-tab.active').textContent,
    rows: document.querySelectorAll('.ref-table tbody tr').length,
    play: document.querySelectorAll('.ref-table .mini-play').length,
    gaps: document.querySelectorAll('.ref-table .code i.gap').length,
    clGaps: (function () {
      const rows = Array.prototype.slice.call(document.querySelectorAll('.ref-table tbody tr'));
      const row = rows.filter(function (r) {
        const sym = r.querySelector('.sym');
        return sym && /^CL/.test(sym.textContent.trim());
      })[0];
      return row ? row.querySelectorAll('.code i.gap').length : -1;
    })(),
    rowHints: document.querySelectorAll('.ref-table .meaning em').length,
    subtitle: document.querySelector('.ref-section p').textContent,
    text: document.querySelector('.ref-table').textContent
  })`, true);
  check('справочник: вкладка prosigns', refTab.active === 'Процедурные сигналы' && refTab.rows === 16 && refTab.play === 16, refTab);
  check('справочник: CQ/DE показаны с межбуквенным промежутком', refTab.gaps >= 2, refTab.gaps);
  check('справочник: CL показан слитно, без промежутка', refTab.clGaps === 0, refTab.clGaps);
  check('справочник: пояснение о слитной передаче только над таблицей',
    refTab.rowHints === 0 && /Составные сигналы/.test(refTab.subtitle) && /CQ, DE, K и R/.test(refTab.subtitle), refTab.subtitle);
  check('справочник: индивидуальные подсказки prosigns',
    /Всем, всем, кто меня слышит/.test(refTab.text) && /Отвечайте только вы/.test(refTab.text) &&
    /Спасите/.test(refTab.text), refTab.text.slice(0, 180));
  await shot('07-reference.png', ref);

  await ref.webContents.executeJavaScript(`document.querySelector('[data-tab="letters"]').click(); true`, true);
  await wait(300);
  const refLetters = await ref.webContents.executeJavaScript(`document.querySelector('.ref-table').textContent`, true);
  check('справочник: новые напевы Я и Ъ',
    /я-МААЛ-я-МААЛ/.test(refLetters) && /твЁЁр-дЫЫй не мЯЯг-кИИй/.test(refLetters), refLetters.slice(0, 220));

  await ref.webContents.executeJavaScript(`document.querySelector('[data-tab="digits"]').click(); true`, true);
  await wait(300);
  const refDigits = await ref.webContents.executeJavaScript(`document.querySelector('.ref-table').textContent`, true);
  check('справочник: напев цифры 7', /ДА-ДА-се-ме-ри/.test(refDigits), refDigits.slice(0, 160));

  await ref.webContents.executeJavaScript(`document.querySelector('[data-tab="theory"]').click(); true`, true);
  await wait(300);
  const theory = await ref.webContents.executeJavaScript(`({ cards: document.querySelectorAll('.theory-card').length, tables: document.querySelectorAll('.timing-table').length })`, true);
  check('справочник: вкладка теории', theory.cards === 7 && theory.tables === 1, theory);

  /* -------------------- 9. Пунктуация и светлая тема -------------------- */
  await ref.webContents.executeJavaScript(`document.querySelector('[data-tab="punctuation"]').click(); true`, true);
  await wait(400);
  const punct = await ref.webContents.executeJavaScript(`({
    active: document.querySelector('.ref-tab.active').textContent,
    rows: document.querySelectorAll('.ref-table tbody tr').length,
    mismatch: document.querySelectorAll('.ref-table tbody tr.mismatch').length,
    headers: Array.prototype.map.call(document.querySelectorAll('.ref-table thead th'), function (th) { return th.textContent; }),
    warn: !!document.querySelector('.warn-text'),
    ruEmpty: document.querySelectorAll('.ref-table .na').length,
    mnemonics: Array.prototype.map.call(document.querySelectorAll('.ref-table tbody td.mnem'), function (td) { return td.textContent; }).join('|')
  })`, true);
  check('пунктуация: 19 строк соответствия', punct.rows === 19, punct);
  check('пунктуация: 5 несовпадений подсвечены', punct.mismatch === 5, punct.mismatch);
  check('пунктуация: колонки латиница/кириллица/мнемоника',
    punct.headers.length === 5 && /Латиница/.test(punct.headers[0]) &&
    /Кириллица/.test(punct.headers[1]) && punct.headers[3] === 'Мнемоника', punct.headers);
  check('пунктуация: пояснение о жёлтых строках', punct.warn, punct.warn);
  check('пунктуация: в таблице показаны мнемоники',
    /ЮА \/ бе-ре-ГААА-ООО-ке-АААН/.test(punct.mnemonics) &&
    /СЬ/.test(punct.mnemonics) && /АС/.test(punct.mnemonics), punct.mnemonics.slice(0, 220));
  check('пунктуация: новые русские напевы в таблице',
    /ОО-НАА-вос-кли-ЦАА-ЛАА/.test(punct.mnemonics) &&
    /я ВААМ за-ПЯЯ-та-ЯЯ/.test(punct.mnemonics) &&
    /то-чеч-ка то-чеч-ка/.test(punct.mnemonics) &&
    /и-СТООП и-СТООП и-СТООП/.test(punct.mnemonics) &&
    /ЭЭ-ТОО за-пя-ТАА-ЯЯ/.test(punct.mnemonics) &&
    /II-ТUU за-пя-ТАА-ЯЯ/.test(punct.mnemonics) &&
    /чёёр-точ-ку-мне-да-ваай/.test(punct.mnemonics) &&
    /дробь-здесь-пред-ставь-те/.test(punct.mnemonics) &&
    /скооб-ку-стаавь-скооб-ку-стаавь/.test(punct.mnemonics), punct.mnemonics);
  check('пунктуация: ITU-запятая и русское «!» показаны отдельно',
    !/КОМ-МА/.test(punct.mnemonics) &&
    /рус\.: ОО-НАА-вос-кли-ЦАА-ЛАА/.test(punct.mnemonics), punct.mnemonics);
  await shot('07b-punctuation.png', ref);

  /* -------------------- 9b. Язык кода и клавиатура пунктуации -------------------- */
  const langInfo = await js(`(function () {
    AppCtx.setAlphabet('cyr');
    const D = window.MORSE_DATA;
    const a = D.letters.filter(function (e) { return e.id === 'A'; })[0];
    const stored = JSON.parse(localStorage.getItem('morseLab.settings.v1') || '{}');
    return {
      on: document.querySelector('#langSwitch [data-lang="cyr"]').classList.contains('on'),
      latinOn: document.querySelector('#langSwitch [data-lang="latin"]').classList.contains('on'),
      stored: stored.alphabet,
      label: AppCtx.compactLabel(a),
      keyerLetter: window.MorseKeyer.labelOf(D.entryFor('C', 'letters'))
    };
  })()`);
  check('язык: переключатель на кириллицу', langInfo.on && !langInfo.latinOn && langInfo.stored === 'cyr' && langInfo.label === 'А', langInfo);
  check('язык: ручная передача фраз остаётся в латинице', langInfo.keyerLetter === 'C', langInfo);

  const courseCyr = await js(`(function () {
    const st = MorseLearn._debugState();
    const prog = MorseLearn._debugProgress();
    const prevIndex = st.index;
    const prevUnlock = prog.unlockAll;
    prog.unlockAll = true;
    MorseLearn.open();
    const out = {};
    [11].forEach(function (i) {
      const btn = document.querySelector('.lesson-btn[data-lesson="' + i + '"]');
      if (btn) btn.click();
      out[i] = {
        labels: Array.prototype.map.call(document.querySelectorAll('.new-symbol .ns-label'), function (e) { return e.textContent; }),
        codes: Array.prototype.map.call(document.querySelectorAll('.new-symbol .ns-code'), function (e) { return e.dataset.code; })
      };
    });
    st.index = prevIndex;
    prog.unlockAll = prevUnlock;
    MorseLearn.open();
    return out;
  })()`);
  check('курс: в кириллице точка и запятая с русскими кодами',
    courseCyr['11'].codes[0] === '......' && courseCyr['11'].codes[1] === '.-.-.-', courseCyr['11']);
  check('курс: в кириллице ? и ! с русскими кодами',
    courseCyr['11'].labels[2] === '?' && courseCyr['11'].codes[2] === '..--..' &&
    courseCyr['11'].labels[3] === '!' && courseCyr['11'].codes[3] === '--..--', courseCyr['11']);

  const courseMnem = await js(`(function () {
    const D = window.MORSE_DATA;
    const st = MorseLearn._debugState();
    const prog = MorseLearn._debugProgress();
    const prevIndex = st.index;
    const prevUnlock = prog.unlockAll;
    prog.unlockAll = true;
    const out = {};
    ['_', '$', '&'].forEach(function (id) {
      const idx = D.lessons.findIndex(function (l) {
        return l.newEntries.some(function (e) { return e.id === id; });
      });
      const btn = document.querySelector('.lesson-btn[data-lesson="' + idx + '"]');
      if (btn) btn.click();
      const cards = Array.prototype.map.call(document.querySelectorAll('.new-symbol'), function (c) {
        return { label: c.querySelector('.ns-label').textContent, mnem: c.querySelector('.ns-mnem').textContent };
      });
      out[id] = cards.filter(function (c) { return c.label === id; })[0] || cards[0];
    });
    st.index = prevIndex;
    prog.unlockAll = prevUnlock;
    MorseLearn.open();
    return out;
  })()`);
  check('курс: новые мнемоники подчёркивания, доллара и амперсанда',
    courseMnem['_'].mnem === 'ЮА / бе-ре-ГААА-ООО-ке-АААН' &&
    courseMnem['$'].mnem === 'СЬ' && courseMnem['&'].mnem === 'АС', courseMnem);

  const punctCyr = await js(`(function () {
    const D = window.MORSE_DATA;
    const period = D.entryFor('.', 'punctuation');
    const comma = D.entryFor(',', 'punctuation');
    const bang = D.entryFor('!', 'punctuation');
    const open = D.entryFor('(', 'punctuation');
    const close = D.entryFor(')', 'punctuation');
    const pool = {};
    AppCtx.poolForCategory('punctuation').forEach(function (e) {
      pool[e.id] = D.codeOf(e, 'cyr');
    });
    return {
      periodCode: D.codeOf(period, 'cyr'),
      commaCode: D.codeOf(comma, 'cyr'),
      bangCode: D.codeOf(bang, 'cyr'),
      openCode: D.codeOf(open, 'cyr'),
      closeCode: D.codeOf(close, 'cyr'),
      latinBangCode: D.codeOf(bang, 'latin'),
      poolPeriod: pool['.'],
      poolComma: pool[','],
      poolBang: pool['!'],
      poolOpen: pool['('],
      audioBang: AppCtx.audio._tokensForEntry(bang, AppCtx.audioSettings())[0].codes.join(''),
      audioTextBang: AppCtx.audio._tokensForText('!', AppCtx.audioSettings())[0].codes.join(''),
      periodDot: AppCtx.isCorrectEntry(period, '.'),
      periodComma: AppCtx.isCorrectEntry(period, ','),
      commaDot: AppCtx.isCorrectEntry(comma, '.'),
      bangBang: AppCtx.isCorrectEntry(bang, '!'),
      openClose: AppCtx.isCorrectEntry(open, ')'),
      closeOpen: AppCtx.isCorrectEntry(close, '('),
      wrong: AppCtx.isCorrectEntry(period, 'X')
    };
  })()`);
  check('пунктуация: русские коды точки, запятой и восклицания',
    punctCyr.periodCode === '......' && punctCyr.commaCode === '.-.-.-' && punctCyr.bangCode === '--..--', punctCyr);
  check('пунктуация: пул и озвучка в кириллице берут русские коды',
    punctCyr.poolPeriod === '......' && punctCyr.poolComma === '.-.-.-' &&
    punctCyr.poolBang === '--..--' && punctCyr.poolOpen === '-.--.-' &&
    punctCyr.audioBang === '--..--' && punctCyr.audioTextBang === '--..--', punctCyr);
  check('пунктуация: в кириллице скобки с одним кодом',
    punctCyr.openCode === '-.--.-' && punctCyr.closeCode === '-.--.-', punctCyr);
  check('пунктуация: русская точка не принимает запятую',
    punctCyr.periodDot && !punctCyr.periodComma && punctCyr.commaDot, punctCyr);
  check('пунктуация: скобки принимают друг друга',
    punctCyr.openClose && punctCyr.closeOpen, punctCyr);
  check('пунктуация: латинский код «!» не попадает в кириллицу',
    punctCyr.latinBangCode === '-.-.--' && punctCyr.bangCode === '--..--', punctCyr);
  check('пунктуация: посторонний знак отклонён', !punctCyr.wrong, punctCyr);

  const punctLatin = await js(`(function () {
    AppCtx.setAlphabet('latin');
    const D = window.MORSE_DATA;
    const period = D.entryFor('.', 'punctuation');
    const comma = D.entryFor(',', 'punctuation');
    return {
      periodDot: AppCtx.isCorrectEntry(period, '.'),
      periodComma: AppCtx.isCorrectEntry(period, ','),
      commaBang: AppCtx.isCorrectEntry(comma, '!'),
      wrong: AppCtx.isCorrectEntry(period, 'X')
    };
  })()`);
  check('пунктуация: латиница принимает русскую запятую для точки', punctLatin.periodDot && punctLatin.periodComma, punctLatin);
  check('пунктуация: латиница принимает восклицание для запятой', punctLatin.commaBang, punctLatin);
  check('пунктуация: латиница отклоняет посторонний знак', !punctLatin.wrong, punctLatin);

  await js(`AppCtx.setAlphabet('cyr'); true`);
  await wait(250);

  await js(`(function () {
    const s = AppCtx.settings;
    s.categories = { letters: false, digits: false, punctuation: true, prosigns: false, qcodes: false, abbreviations: false };
    s.selected.punctuation = [];
    AppCtx.saveSettings();
    AppCtx.setMode(1);
    return true;
  })()`);
  await wait(800);
  const pkInfo = await js(`(function () {
    const kb = document.querySelector('#punctKeyboard');
    const keyEls = kb ? Array.prototype.slice.call(kb.querySelectorAll('.pk-key')) : [];
    const alt = kb ? kb.querySelectorAll('.pk-key.alt').length : 0;
    const st = AppCtx.getState();
    const target = st.question ? AppCtx.compactLabel(st.question.entry) : '';
    const btn = keyEls.filter(function (k) { return k.dataset.punct === target; })[0] || keyEls[0];
    let filled = '';
    let picked = '';
    let feedback = '';
    let answered = false;
    if (btn) {
      picked = btn.dataset.punct;
      btn.click();
      filled = document.querySelector('#answerInput').value;
      feedback = document.querySelector('#feedback').className;
      answered = !!AppCtx.getState().answered;
    }
    return {
      visible: !!kb && !kb.hidden,
      keys: keyEls.length,
      alt: alt,
      filled: filled,
      picked: picked,
      target: target,
      feedback: feedback,
      answered: answered,
      question: st.question && st.question.entry.category
    };
  })()`);
  check('пунктуация: виртуальная клавиатура показана', pkInfo.visible && pkInfo.question === 'punctuation' && pkInfo.keys === 18, pkInfo);
  check('пунктуация: клавиша подставляет и сразу проверяет ответ',
    !!pkInfo.picked && pkInfo.filled === pkInfo.picked && pkInfo.answered && /ok/.test(pkInfo.feedback), pkInfo);
  await shot('10-punctuation-keyboard.png');

  await js(`(function () {
    const s = AppCtx.settings;
    s.categories = { letters: true, digits: true, punctuation: false, prosigns: false, qcodes: false, abbreviations: false };
    s.selected.punctuation = [];
    AppCtx.setAlphabet('latin');
    AppCtx.saveSettings();
    AppCtx.setMode(1);
    return true;
  })()`);
  await wait(800);

  await js(`AppCtx.setMode(1); AppCtx.setView('trainer'); true`);
  await wait(800);
  const trainerPanels = await js(`({
    statsHidden: document.querySelector('#statsPanel').hidden,
    courseHidden: document.querySelector('.course-card').hidden
  })`);
  check('панели: в тренажёре показана «Сессия», скрыта «Программа обучения»',
    !trainerPanels.statsHidden && trainerPanels.courseHidden, trainerPanels);
  await js(`document.querySelector('#btnTheme').click(); true`);
  await wait(600);
  const themeInfo = await js(`({
    theme: document.documentElement.dataset.theme,
    stored: localStorage.getItem('morseLab.theme.v1'),
    label: document.querySelector('#btnTheme').textContent,
    lightVar: getComputedStyle(document.documentElement).getPropertyValue('--text').trim()
  })`);
  check('тема: переключение на светлую', themeInfo.theme === 'light' && themeInfo.stored === 'light' && themeInfo.label === '☾', themeInfo);
  check('тема: светлая палитра применена', themeInfo.lightVar === '#17243a', themeInfo.lightVar);
  await shot('08-light-trainer.png');

  await wait(350);
  const refTheme = await ref.webContents.executeJavaScript(`document.documentElement.dataset.theme`, true);
  check('тема: синхронизирована со справочником', refTheme === 'light', refTheme);
  await shot('09-punctuation-light.png', ref);

  await ref.webContents.executeJavaScript(`document.querySelector('#btnTheme').click(); true`, true);
  await wait(500);
  const themeBack = await js(`({ main: document.documentElement.dataset.theme, stored: localStorage.getItem('morseLab.theme.v1') })`);
  const refBack = await ref.webContents.executeJavaScript(`document.documentElement.dataset.theme`, true);
  check('тема: переключение из справочника обновляет оба окна', themeBack.main === 'dark' && refBack === 'dark', { main: themeBack, ref: refBack });

  /* -------------------- Итог -------------------- */
  const errors = await js(`window.__morseErrors || []`);
  const failed = results.filter(function (r) { return !r.ok; });
  console.log('SUMMARY', JSON.stringify({
    total: results.length,
    passed: results.length - failed.length,
    failed: failed.map(function (r) { return r.name; }),
    pageErrors: pageErrors,
    rendererErrors: errors
  }, null, 2));

  await wait(300);
  app.exit(failed.length ? 1 : 0);
}).catch(function (err) {
  console.error('SMOKE_ERROR', err && err.stack ? err.stack : err);
  app.exit(2);
});
