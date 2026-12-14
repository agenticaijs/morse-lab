/* Morse Lab — расшифровка ручной манипуляции (прямой ключ).
   Пользователь удерживает пробел или кнопку мыши; длительность нажатия
   классифицируется как точка или тире, паузы — как границы знаков и слов. */
(function () {
  'use strict';

  function currentAlphabet() {
    return window.AppCtx && window.AppCtx.settings && window.AppCtx.settings.alphabet === 'cyr' ? 'cyr' : 'latin';
  }

  function labelOf(entry) {
    if (!entry) return '?';
    if (entry.category === 'letters') {
      // Фразы радиообмена записаны латиницей, поэтому ручная передача
      // расшифровывается в латиницу независимо от выбранного алфавита.
      return entry.latin || entry.cyr || '?';
    }
    return entry.label || entry.id;
  }

  class MorseKeyer {
    constructor() {
      this.targetWpm = 18;
      this.effWpm = 18;
      this.reset();
    }

    setTiming(wpm, effWpm) {
      this.targetWpm = Math.max(4, Number(wpm) || 18);
      this.effWpm = Math.max(4, Number(effWpm) || this.targetWpm);
      this.targetUnit = 1200 / this.targetWpm;
    }

    timing() {
      const wpm = this.targetWpm;
      const eff = Math.min(this.effWpm, wpm);
      const unit = 1200 / wpm;
      const extra = eff < wpm ? Math.max(0, (60000 / eff - 60000 / wpm) / 4) : 0;
      return {
        unit: unit,
        charGap: 3 * unit + extra,
        wordGap: 7 * unit + extra,
        charThreshold: 2 * unit + extra * 0.5,
        wordThreshold: 5 * unit + extra,
        extra: extra
      };
    }

    reset() {
      this.marks = [];
      this.downAt = null;
      this.lastUpAt = null;
      this.startedAt = null;
    }

    get isEmpty() { return this.marks.length === 0 && this.downAt === null; }
    get isDown() { return this.downAt !== null; }

    down(now) {
      if (this.downAt !== null) return;
      now = now == null ? performance.now() : now;
      if (!this.marks.length) this.startedAt = now;
      this.downAt = now;
    }

    up(now) {
      if (this.downAt === null) return null;
      now = now == null ? performance.now() : now;
      const dur = now - this.downAt;
      const prev = this.marks[this.marks.length - 1];
      const gapBefore = prev ? this.downAt - prev.up : null;
      const mark = { down: this.downAt, up: now, dur: dur, gapBefore: gapBefore };
      this.marks.push(mark);
      this.lastUpAt = now;
      this.downAt = null;
      return mark;
    }

    /* Оценка длительности точки по нажатиям пользователя */
    estimateUnit() {
      const target = this.targetUnit || 1200 / this.targetWpm;
      const durs = this.marks.map(function (m) { return m.dur; });
      if (!durs.length) return target;
      let best = null;
      const cands = [];
      durs.forEach(function (d) {
        if (d > 0) { cands.push(d); cands.push(d / 3); }
      });
      cands.forEach(function (u) {
        if (!isFinite(u) || u <= 0) return;
        if (u < target * 0.45 || u > target * 2.2) return;
        let err = 0;
        durs.forEach(function (d) {
          const e1 = Math.abs(d - u) / u;
          const e3 = Math.abs(d - 3 * u) / u;
          err += Math.min(e1, e3);
        });
        const prior = 0.08 * Math.abs(Math.log(u / target));
        const score = err + prior;
        if (!best || score < best.score) best = { unit: u, score: score };
      });
      return best ? best.unit : target;
    }

    /* Полная расшифровка нажатий на текущий момент */
    decode(now, alphabetOverride) {
      now = now == null ? performance.now() : now;
      const t = this.timing();
      const unit = this.estimateUnit();
      const data = window.MORSE_DATA;
      // Фразы радиообмена записаны латиницей: в режимах фраз расшифровка
      // принудительно латинская, иначе русская пунктуация перекрывает
      // процедурные сигналы (например, «&» вместо AS).
      const alphabet = alphabetOverride || currentAlphabet();
      const result = { symbols: [], text: '', words: [], unit: unit, wpm: unit ? 1200 / unit : 0, marks: this.marks.slice() };
      if (!this.marks.length) return result;

      const charThreshold = (2 * unit + (3 * unit + t.extra)) / 2;
      const wordThreshold = (3 * unit + t.extra + 7 * unit + t.extra) / 2;

      let code = '';
      let words = [];
      let current = [];
      let wordIndex = 0;

      for (let i = 0; i < this.marks.length; i++) {
        const m = this.marks[i];
        code += m.dur < 2 * unit ? '.' : '-';
        const next = this.marks[i + 1];
        const gapAfter = next ? next.gapBefore : Math.max(0, now - m.up);
        if (gapAfter < charThreshold) continue;

        const entry = data.entryByCode ? data.entryByCode(code, alphabet) : (data.codeToEntry[code] || null);
        const symbol = { code: code, entry: entry, label: labelOf(entry), wordIndex: wordIndex };
        result.symbols.push(symbol);
        current.push(symbol.label);
        code = '';

        if (gapAfter >= wordThreshold) {
          if (current.length) words.push(current.join(''));
          current = [];
          wordIndex++;
        }
      }
      if (code) {
        const entry = data.entryByCode ? data.entryByCode(code, alphabet) : (data.codeToEntry[code] || null);
        const symbol = { code: code, entry: entry, label: labelOf(entry), wordIndex: wordIndex };
        result.symbols.push(symbol);
        current.push(symbol.label);
      }
      if (current.length) words.push(current.join(''));

      result.words = words;
      result.text = words.join(' ');
      result.codes = result.symbols.map(function (s) { return s.code; });
      return result;
    }

    /* Сравнение ритма с эталонным кодом */
    rhythmScore(targetCode, unit) {
      if (!targetCode) return null;
      const expected = [];
      for (let i = 0; i < targetCode.length; i++) expected.push(targetCode[i] === '-' ? 3 : 1);
      const actual = this.marks.map(function (m) { return m.dur; });
      if (!actual.length) return { score: 0, expected: expected.length, actual: 0 };
      if (actual.length !== expected.length) {
        return { score: 0, expected: expected.length, actual: actual.length, reason: 'elements' };
      }
      const u = unit || this.estimateUnit();
      let err = 0;
      actual.forEach(function (dur, i) {
        const exp = expected[i] * u;
        err += Math.abs(dur - exp) / exp;
      });
      const avg = err / actual.length;
      return {
        score: Math.max(0, Math.round(100 * (1 - avg / 0.9))),
        expected: expected.length,
        actual: actual.length,
        avgError: avg
      };
    }
  }

  MorseKeyer.labelOf = labelOf;
  window.MorseKeyer = MorseKeyer;
  window.morseLabel = labelOf;
})();
