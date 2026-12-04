/* Morse Lab — курс обучения с нуля (не более 4 новых знаков за урок) */
(function () {
  'use strict';

  const D = window.MORSE_DATA;
  const LS_PROGRESS = 'morseLab.progress.v1';
  const QUESTIONS_PER_LESSON = 12;
  const PASS_RATIO = 0.75;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  const state = {
    built: false,
    initialized: false,
    index: 0,
    phase: 'intro',
    questions: [],
    qIndex: 0,
    correct: 0,
    evaluated: false,
    draft: '',
    playing: false,
    timers: new Set()
  };

  let progress = loadProgress();

  function loadProgress() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(LS_PROGRESS) || 'null'); } catch (e) {}
    if (!p || typeof p !== 'object') p = {};
    return {
      completed: (p.completed && typeof p.completed === 'object') ? p.completed : {},
      unlockAll: !!p.unlockAll
    };
  }

  function saveProgress() {
    try { localStorage.setItem(LS_PROGRESS, JSON.stringify(progress)); } catch (e) {}
  }

  function totalSymbols() {
    return D.lessons.reduce(function (sum, l) { return sum + l.newEntries.length; }, 0);
  }

  function learnedEntries() {
    let out = [];
    D.lessons.forEach(function (l) {
      if (progress.completed[l.id]) out = out.concat(l.newEntries);
    });
    return out;
  }

  function unlockedCount() {
    if (progress.unlockAll) return D.lessons.length;
    let unlocked = 1;
    for (let i = 0; i < D.lessons.length; i++) {
      if (progress.completed[D.lessons[i].id]) unlocked = i + 2;
      else break;
    }
    return Math.min(D.lessons.length, unlocked);
  }

  function isUnlocked(index) {
    return index < unlockedCount();
  }

  function completedCount() {
    return D.lessons.filter(function (l) { return !!progress.completed[l.id]; }).length;
  }

  function lessonSymbolsLine(lesson) {
    return lesson.newEntries.map(function (e) {
      return D.labelOf(e, AppCtx.settings.alphabet) || e.label || e.id;
    }).join(' ');
  }

  function symbolLabel(entry) {
    return D.labelOf(entry, AppCtx.settings.alphabet) || entry.label || entry.id;
  }

  function symbolSub(entry) {
    if (entry.category === 'letters') {
      const parts = [];
      if (entry.latin) parts.push('латиница ' + entry.latin);
      if (entry.cyr) parts.push('кириллица ' + entry.cyr);
      return parts.join(' · ');
    }
    if (entry.category === 'qcodes') return entry.qDesc || (entry.question && entry.question !== '—' ? entry.question : 'Q-код');
    if (entry.category === 'prosigns') return 'процедурный сигнал · слитно';
    if (entry.category === 'abbreviations') return 'сокращение · по буквам';
    if (entry.category === 'punctuation') {
      return (AppCtx.settings.alphabet === 'cyr' ? 'русская традиция · ' : '') + (entry.name || 'знак препинания');
    }
    return '';
  }

  function symbolMnem(entry) {
    if (entry.category === 'punctuation' && AppCtx.settings.alphabet === 'cyr') {
      return entry.cyrMnemRu || entry.mnemRu || '';
    }
    return entry.mnemRu || (entry.category === 'qcodes' ? entry.answer : '') || '';
  }

  function later(fn, ms) {
    const id = setTimeout(function () { state.timers.delete(id); fn(); }, ms);
    state.timers.add(id);
    return id;
  }

  function clearTimers() {
    state.timers.forEach(function (id) { clearTimeout(id); });
    state.timers.clear();
  }

  function stopLearn() {
    clearTimers();
    if (window.AppCtx && AppCtx.audio) AppCtx.audio.stop();
    state.playing = false;
    setAnim(false);
  }

  function setAnim(on) {
    const btn = $('[data-act="replay"]');
    const anim = $('#learnAnim');
    if (btn) btn.classList.toggle('playing', !!on);
    if (anim) anim.classList.toggle('playing', !!on);
  }

  /* ================= Прогресс в сайдбаре ================= */
  function refreshSidebar() {
    const learned = learnedEntries().length;
    const total = totalSymbols();
    const countEl = $('#learnedCount');
    const totalEl = $('#learnedTotal');
    if (countEl) countEl.textContent = learned;
    if (totalEl) totalEl.textContent = total;
    const fill = $('#learnProgressFill');
    if (fill) fill.style.width = Math.min(100, (learned / Math.max(1, total)) * 100) + '%';
    const sub = $('#courseSub');
    if (sub) {
      const next = D.lessons.filter(function (l) { return !progress.completed[l.id]; })[0];
      if (!next) {
        sub.textContent = 'Курс пройден полностью · ' + completedCount() + ' уроков';
      } else {
        sub.textContent = 'Урок ' + (next.index + 1) + ' · ' + lessonSymbolsLine(next);
      }
    }
  }

  /* ================= Каркас вида ================= */
  function build() {
    const root = $('#learnRoot');
    if (!root) return;
    root.innerHTML =
      '<div class="learn-hero card">' +
      '<div><h2>Обучение с нуля</h2>' +
      '<p>Короткие уроки по 4 новых знака. Сначала слушаем и разбираем напев, затем проверяем узнавание на слух. ' +
      'Стартуем с «Е» и «Т» — самых простых сигналов, постепенно добавляя буквы, цифры, знаки, сигналы, Q-коды и сокращения.</p></div>' +
      '<div class="hero-progress">' +
      '<div class="top"><span>Изучено знаков</span><span><b id="lhCount">0</b> / <span id="lhTotal">0</span></span></div>' +
      '<div class="progress"><div class="progress-fill" id="lhFill"></div></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:9px;gap:8px">' +
      '<span class="hint-line" id="lhStage"></span>' +
      '<button class="btn ghost tiny" data-learn-act="unlockAll">Открыть все уроки</button>' +
      '</div></div></div>' +
      '<div class="learn-layout">' +
      '<div class="lesson-list card" id="lessonList"></div>' +
      '<div class="lesson-body card" id="lessonBody"></div>' +
      '</div>';

    root.addEventListener('click', function (e) {
      const lessonBtn = e.target.closest('[data-lesson]');
      if (lessonBtn) {
        selectLesson(Number(lessonBtn.dataset.lesson));
        return;
      }
      const act = e.target.closest('[data-learn-act]');
      if (act) {
        if (act.dataset.learnAct === 'unlockAll') unlockAll();
        if (act.dataset.learnAct === 'reset') resetProgress();
        return;
      }
      const play = e.target.closest('[data-play]');
      if (play) {
        const lesson = currentLesson();
        const entry = lesson && lesson.newEntries[Number(play.dataset.play)];
        if (entry) {
          AppCtx.audio.prime();
          AppCtx.audio.playEntryRepeated(entry, AppCtx.audioSettings(), 2);
        }
        return;
      }
      const bodyAct = e.target.closest('[data-act]');
      if (bodyAct) handleBodyAction(bodyAct.dataset.act);
    });

    state.built = true;
  }

  function currentLesson() {
    return D.lessons[state.index] || null;
  }

  function selectLesson(index) {
    if (!D.lessons[index]) return;
    if (!isUnlocked(index)) {
      AppCtx.toast('Сначала пройдите предыдущий урок');
      return;
    }
    stopLearn();
    state.index = index;
    state.phase = 'intro';
    state.questions = [];
    state.qIndex = 0;
    state.correct = 0;
    state.evaluated = false;
    state.draft = '';
    renderList();
    renderBody();
  }

  function unlockAll() {
    if (progress.unlockAll) { AppCtx.toast('Все уроки уже открыты'); return; }
    if (!window.confirm('Открыть все уроки? Это для тех, кто уже знает код и хочет повторить материал.')) return;
    progress.unlockAll = true;
    saveProgress();
    refreshSidebar();
    renderList();
    AppCtx.toast('Все уроки открыты');
  }

  function resetProgress() {
    if (!window.confirm('Сбросить весь прогресс обучения? Отметки о пройденных уроках будут удалены.')) return;
    progress = { completed: {}, unlockAll: false };
    saveProgress();
    state.index = 0;
    state.phase = 'intro';
    stopLearn();
    refreshSidebar();
    renderList();
    renderBody();
    AppCtx.toast('Прогресс сброшен');
  }

  /* ================= Список уроков ================= */
  function renderList() {
    const list = $('#lessonList');
    if (!list) return;
    const unlocked = unlockedCount();
    let html = '';
    let stage = '';
    D.lessons.forEach(function (lesson, i) {
      if (lesson.stage !== stage) {
        stage = lesson.stage;
        html += '<div class="lesson-stage-title">' + lesson.stageTitle + '</div>';
      }
      const done = !!progress.completed[lesson.id];
      const locked = i >= unlocked;
      const cls = ['lesson-btn'];
      if (done) cls.push('done');
      if (locked) cls.push('locked');
      if (i === state.index) cls.push('active');
      const score = done && progress.completed[lesson.id].score != null ? progress.completed[lesson.id].score + '%' : '';
      html += '<button class="' + cls.join(' ') + '" data-lesson="' + i + '">' +
        '<span class="ln">' + (done ? '✓' : (i + 1)) + '</span>' +
        '<span class="lsyms">' + lessonSymbolsLine(lesson) + '</span>' +
        '<span class="lstate">' + (locked ? '🔒' : score) + '</span>' +
        '</button>';
    });
    html += '<div style="padding:12px 8px 4px;display:flex;justify-content:space-between;align-items:center">' +
      '<span style="font-size:10.5px;color:var(--dim)">Пройдено: ' + completedCount() + ' из ' + D.lessons.length + '</span>' +
      '<button class="btn ghost tiny" data-learn-act="reset">Сбросить</button></div>';
    list.innerHTML = html;

    const activeBtn = list.querySelector('.lesson-btn.active');
    if (activeBtn && activeBtn.scrollIntoView) {
      try { activeBtn.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }

    const learned = learnedEntries().length;
    const total = totalSymbols();
    const hc = $('#lhCount'), ht = $('#lhTotal'), hf = $('#lhFill');
    if (hc) hc.textContent = learned;
    if (ht) ht.textContent = total;
    if (hf) hf.style.width = Math.min(100, (learned / Math.max(1, total)) * 100) + '%';
    const stageEl = $('#lhStage');
    if (stageEl) {
      stageEl.textContent = 'Уроков пройдено: ' + completedCount() + ' из ' + D.lessons.length;
    }
  }

  /* ================= Тело урока ================= */
  function renderBody() {
    const el = $('#lessonBody');
    if (!el) return;
    const lesson = currentLesson();
    if (!lesson) { el.innerHTML = '<div class="empty-state">Выберите урок</div>'; return; }
    if (state.phase === 'drill') renderDrill(el, lesson);
    else if (state.phase === 'result') renderResult(el, lesson);
    else renderIntro(el, lesson);
  }

  function lessonNote(lesson) {
    if (lesson.stage === 'mixed') return 'Смешанный блок: на стыке разделов в урок попали знаки из соседних групп. Слушайте ритм и опирайтесь на уже знакомые рисунки.';
    if (lesson.stage === 'letters') return 'Слушайте ритм: точка — короткий сигнал, тире — длинный. Проговаривайте напев, пока не запомнится рисунок.';
    if (lesson.stage === 'digits') return 'Цифры имеют длинные структуры: от 1 до 5 тире прибавляется по одному, от 6 до 0 — наоборот, точек становится меньше.';
    if (lesson.stage === 'punctuation') return 'Знаки препинания в русской и международной традиции местами расходятся — в справочнике есть пометки.';
    if (lesson.stage === 'prosigns') return '<b>Процедурные сигналы</b> передаются слитно, без пауз между буквами: это единый знак эфирного управления.';
    if (lesson.stage === 'qcodes') return 'Q-код — это три буквы, передаваемые по буквам. С «?» это вопрос, без «?» — ответ или утверждение.';
    return 'Сокращения передаются по буквам с обычными межбуквенными паузами — в отличие от процедурных сигналов.';
  }

  function renderIntro(el, lesson) {
    const prev = D.lessons.slice(0, lesson.index).reduce(function (acc, l) { return acc.concat(l.newEntries); }, []);
    const done = progress.completed[lesson.id];
    el.innerHTML =
      '<div class="lesson-head">' +
      '<div><div class="badge-row"><span class="badge">' + lesson.stageTitle + '</span>' +
      '<span class="badge ghost">Урок ' + (lesson.index + 1) + ' из ' + D.lessons.length + '</span>' +
      (done ? '<span class="badge good">Пройден · ' + done.score + '%</span>' : '') + '</div>' +
      '<h2>Урок ' + (lesson.index + 1) + ' · ' + lesson.stageTitle + '</h2>' +
      '<p>Новых знаков: <b>' + lesson.newEntries.length + '</b>. Знакомый материал: ' + prev.length +
      ' — он будет повторяться вперемешку с новым.</p></div>' +
      '</div>' +
      '<div class="new-symbols">' +
      lesson.newEntries.map(function (e, i) {
        return '<div class="new-symbol">' +
          '<button class="ns-play" data-play="' + i + '" title="Прослушать">▶</button>' +
          '<div class="ns-label">' + AppCtx.escapeHtml(symbolLabel(e)) + '</div>' +
          '<div class="ns-alt">' + AppCtx.escapeHtml(symbolSub(e)) + '</div>' +
          '<div class="ns-code" data-code="' + AppCtx.escapeHtml(D.codeOf(e, AppCtx.settings.alphabet)) + '">' + AppCtx.codeHtml(D.codeOf(e, AppCtx.settings.alphabet), 'lg accent') + '</div>' +
          '<div class="ns-mnem">' + AppCtx.escapeHtml(symbolMnem(e)) + '</div>' +
          '</div>';
      }).join('') +
      '</div>' +
      '<div class="lesson-note">' + lessonNote(lesson) + '</div>' +
      '<div class="btn-row">' +
      '<button class="btn primary" data-act="startDrill">' + (done ? 'Повторить тренировку' : 'Начать тренировку') + ' · ' + QUESTIONS_PER_LESSON + ' вопросов</button>' +
      (done ? '<button class="btn ghost" data-act="backToList">К списку уроков</button>' : '') +
      '</div>';
  }

  function makeQuestions(lesson) {
    const fresh = lesson.newEntries;
    const prev = D.lessons.slice(0, lesson.index).reduce(function (acc, l) { return acc.concat(l.newEntries); }, []);
    const out = [];
    for (let i = 0; i < QUESTIONS_PER_LESSON; i++) {
      const usePrev = prev.length && Math.random() < 0.3;
      const src = usePrev ? prev : fresh;
      out.push(src[Math.floor(Math.random() * src.length)]);
    }
    for (let i = 1; i < out.length; i++) {
      if (out[i] === out[i - 1] && out.length > 2) {
        out[i] = out[(i + 1) % out.length];
      }
    }
    return out;
  }

  function startDrill() {
    const lesson = currentLesson();
    if (!lesson) return;
    stopLearn();
    state.questions = makeQuestions(lesson);
    state.qIndex = 0;
    state.correct = 0;
    state.evaluated = false;
    state.draft = '';
    state.phase = 'drill';
    renderBody();
    autoPlayCurrent();
  }

  function autoPlayCurrent() {
    if (!AppCtx.settings.autoPlay) return;
    later(playCurrent, 350);
  }

  function playCurrent() {
    const entry = state.questions[state.qIndex];
    if (!entry) return;
    AppCtx.audio.prime();
    state.playing = true;
    setAnim(true);
    AppCtx.audio.playEntryRepeated(entry, AppCtx.audioSettings(), AppCtx.settings.repeats).then(function () {
      state.playing = false;
      setAnim(false);
    }).catch(function () { setAnim(false); });
  }

  function renderDrill(el, lesson) {
    const entry = state.questions[state.qIndex];
    if (!entry) { state.phase = 'intro'; renderBody(); return; }
    const total = state.questions.length;
    el.innerHTML =
      '<div class="lesson-head">' +
      '<div><div class="badge-row"><span class="badge">Урок ' + (lesson.index + 1) + '</span>' +
      '<span class="badge ghost">' + lesson.stageTitle + '</span></div>' +
      '<h2>Узнайте знак на слух</h2>' +
      '<p>Слушайте сигнал и введите знак. Enter — проверить.' +
      (entry.category === 'punctuation'
        ? ' Можно нажать знак на виртуальной клавиатуре — ответ проверится сразу.'
        : ' Подсказка кода — в параметрах тренажёра.') + '</p></div>' +
      '<div class="lesson-nav"><button class="btn ghost tiny" data-act="backToList">К теории</button></div>' +
      '</div>' +
      '<div class="drill">' +
      '<div class="listen-panel" style="margin-bottom:12px">' +
      '<button class="play-btn" data-act="replay" type="button"><span class="play-icon">▶</span><span>Слушать</span></button>' +
      '<div class="signal-anim" id="learnAnim">' + new Array(22).fill('<i></i>').join('') + '</div>' +
      '<div class="listen-meta"><span>Вопрос <b>' + (state.qIndex + 1) + '</b> из <b>' + total + '</b></span>' +
      '<span>' + AppCtx.settings.wpm + ' WPM</span></div>' +
      '</div>' +
      '<form id="learnForm" autocomplete="off">' +
      '<div class="answer-row">' +
      '<div class="answer-wrap"><input id="learnAnswer" class="answer-input" type="text" spellcheck="false" autocomplete="off" placeholder="Введите знак…">' +
      '<div class="answer-hint" id="learnHint"></div></div>' +
      '<button class="btn primary" type="submit">Проверить</button>' +
      '</div></form>' +
      (entry.category === 'punctuation'
        ? AppCtx.punctuationKeyboardMarkup({ id: 'learnPunctKeyboard', entries: D.punctuation, hidden: false })
        : '') +
      '<div class="feedback" id="learnFeedback"></div>' +
      '<div class="drill-foot"><span>Верно: <b>' + state.correct + '</b> из ' + total + '</span>' +
      '<span>Точность: <b>' + (state.qIndex ? Math.round(100 * state.correct / state.qIndex) : 100) + '%</b></span></div>' +
      '<div class="progress" style="margin-top:8px"><div class="progress-fill" style="width:' +
      ((state.qIndex / total) * 100) + '%"></div></div>' +
      '</div>';

    const input = $('#learnAnswer');
    if (input) {
      input.value = state.draft || '';
      input.focus();
      input.addEventListener('input', function () { state.draft = input.value; });
    }

    const hint = $('#learnHint');
    if (hint && AppCtx.settings.hintCode) {
      hint.innerHTML = AppCtx.codeHtml(D.codeOf(entry, AppCtx.settings.alphabet), 'accent');
    }

    const form = $('#learnForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      checkDrill();
    });

    $$('[data-punct]', el).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (state.evaluated) return;
        const answer = $('#learnAnswer');
        if (!answer) return;
        answer.value = btn.dataset.punct;
        answer.dispatchEvent(new Event('input', { bubbles: true }));
        answer.focus();
        // Как и в тренажёре, клавиша сразу проверяет ответ.
        checkDrill();
      });
    });
  }

  function checkDrill() {
    const entry = state.questions[state.qIndex];
    const input = $('#learnAnswer');
    if (!entry || !input) return;
    if (state.evaluated) { nextQuestion(); return; }
    if (!input.value.trim()) { input.focus(); return; }

    const ok = AppCtx.isCorrectEntry(entry, input.value);
    state.evaluated = true;
    state.draft = input.value;
    if (ok) state.correct++;
    input.classList.add(ok ? 'ok' : 'err');

    const fb = $('#learnFeedback');
    const detail = '<b>' + AppCtx.escapeHtml(symbolLabel(entry)) + '</b> · ' + AppCtx.codeHtml(D.codeOf(entry, AppCtx.settings.alphabet), 'accent') +
      (symbolMnem(entry) ? ' · ' + AppCtx.escapeHtml(symbolMnem(entry)) : '');
    if (fb) {
      fb.className = 'feedback show ' + (ok ? 'ok' : 'err');
      fb.innerHTML = '<div class="fb-title">' + (ok ? 'Верно!' : 'Пока не узнали') + '</div>' +
        '<div class="fb-body">' + (ok ? '' : 'Правильный ответ: ') + detail +
        (ok ? '' : '<br><span class="muted">Enter — следующий вопрос</span>') + '</div>';
    }
    if (ok) AppCtx.audio.playEntry(entry, AppCtx.audioSettings());
    else AppCtx.audio.playEntry(entry, AppCtx.audioSettings());

    if (ok) later(nextQuestion, 950);
    const foot = $('.drill-foot', $('#lessonBody'));
    if (foot) {
      foot.innerHTML = '<span>Верно: <b>' + state.correct + '</b> из ' + state.questions.length + '</span>' +
        '<span>Точность: <b>' + Math.round(100 * state.correct / (state.qIndex + 1)) + '%</b></span>';
    }
  }

  function nextQuestion() {
    clearTimers();
    if (state.qIndex + 1 >= state.questions.length) {
      finishDrill();
      return;
    }
    state.qIndex++;
    state.evaluated = false;
    state.draft = '';
    renderBody();
    autoPlayCurrent();
  }

  function finishDrill() {
    const lesson = currentLesson();
    if (!lesson) return;
    state.phase = 'result';
    const pct = Math.round(100 * state.correct / state.questions.length);
    const passed = pct >= Math.round(PASS_RATIO * 100);
    state.lastPassed = passed;
    state.lastPct = pct;
    if (passed) {
      const prev = progress.completed[lesson.id];
      if (!prev || prev.score == null || pct > prev.score) {
        progress.completed[lesson.id] = { score: pct, date: Date.now() };
        saveProgress();
      }
      refreshSidebar();
      renderList();
    }
    renderBody();
  }

  function renderResult(el, lesson) {
    const pct = state.lastPct == null ? Math.round(100 * state.correct / state.questions.length) : state.lastPct;
    const passed = state.lastPassed != null ? state.lastPassed : pct >= Math.round(PASS_RATIO * 100);
    const nextIndex = lesson.index + 1;
    const hasNext = nextIndex < D.lessons.length;
    const unlockedNext = hasNext && isUnlocked(nextIndex);
    el.innerHTML =
      '<div class="lesson-head"><div><div class="badge-row"><span class="badge">Урок ' + (lesson.index + 1) + '</span>' +
      '<span class="badge ghost">' + lesson.stageTitle + '</span></div>' +
      '<h2>' + (passed ? 'Урок пройден' : 'Нужно ещё потренироваться') + '</h2>' +
      '<p>' + (passed ? 'Результат засчитан. Следующий урок уже открыт.' :
        'Порог урока — ' + Math.round(PASS_RATIO * 100) + '%. Повторите тренировку: узнавание на слух требует повторений.') + '</p></div></div>' +
      '<div class="lesson-result ' + (passed ? 'ok' : 'fail') + '">' +
      '<h3>' + state.correct + ' из ' + state.questions.length + ' · ' + pct + '%</h3>' +
      '<p>' + (passed ? 'Отличный темп. Новые знаки добавлены в изученные.' :
        'Стоит вернуться к карточкам и послушать напевы ещё раз.') + '</p>' +
      '</div>' +
      '<div class="btn-row">' +
      (passed && unlockedNext ? '<button class="btn primary" data-act="nextLesson">Следующий урок</button>' : '') +
      '<button class="btn ' + (passed ? 'ghost' : 'primary') + '" data-act="repeatLesson">Повторить тренировку</button>' +
      '<button class="btn ghost" data-act="backToList">К теории урока</button>' +
      '</div>';
  }

  function handleBodyAction(act) {
    if (act === 'startDrill' || act === 'repeatLesson') { startDrill(); return; }
    if (act === 'replay') { playCurrent(); return; }
    if (act === 'nextLesson') {
      const next = state.index + 1;
      if (D.lessons[next] && isUnlocked(next)) selectLesson(next);
      return;
    }
    if (act === 'backToList') {
      state.phase = 'intro';
      stopLearn();
      renderBody();
      return;
    }
  }

  /* ================= Публичный API ================= */
  window.MorseLearn = {
    open: function () {
      if (!state.built) build();
      if (!state.initialized) {
        state.initialized = true;
        const firstIncomplete = D.lessons.filter(function (l) { return !progress.completed[l.id]; })[0];
        state.index = firstIncomplete ? firstIncomplete.index : D.lessons.length - 1;
        state.index = Math.min(state.index, unlockedCount() - 1);
        state.phase = 'intro';
        renderList();
        renderBody();
      } else {
        refreshSidebar();
        renderList();
        renderBody();
      }
      refreshSidebar();
    },
    pause: function () {
      stopLearn();
    },
    refreshSidebar: refreshSidebar,
    _debugState: function () { return state; },
    _debugProgress: function () { return progress; }
  };
})();
