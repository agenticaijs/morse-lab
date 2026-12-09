/* Morse Lab — генератор CW-тона на Web Audio API.
   Тайминг по стандарту ITU: точка 1, тире 3, пауза внутри знака 1,
   между знаками 3, между словами 7 единиц. Поддержка Farnsworth. */
(function () {
  'use strict';

  const D = () => window.MORSE_DATA;

  class MorseAudio {
    constructor() {
      this.ctx = null;
      this.current = null;
      this.onDone = null;
      this.listeners = new Set();
      this._primeBound = false;
      this.unlocked = false;
      this.sidetone = null;
      this.sidetoneWanted = false;
      this.playSeq = 0;
    }

    async ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC({ latencyHint: 'interactive' });
      }
      if (this.ctx.state === 'suspended') {
        try {
          await Promise.race([
            this.ctx.resume(),
            new Promise(function (resolve) { setTimeout(resolve, 350); })
          ]);
        } catch (e) { /* ignore */ }
      }
      this.unlocked = this.ctx.state === 'running';
      return this.ctx;
    }

    /* «Разбудить» аудиоконтекст при первом жесте пользователя */
    prime() {
      this.ensure().catch(function () {});
    }

    /* Тон самоконтроля при передаче */
    sidetoneStart(settings) {
      this.sidetoneWanted = true;
      if (!this.ctx || this.ctx.state !== 'running') {
        const self = this;
        this.ensure().then(function () {
          if (self.sidetoneWanted && !self.sidetone) self._sidetoneBegin(settings);
        }).catch(function () {});
        return;
      }
      this._sidetoneBegin(settings);
    }

    _sidetoneBegin(settings) {
      if (this.sidetone) return;
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const tone = Math.max(200, Math.min(1400, Number(settings.tone) || 700));
      const vol = Math.max(0, Math.min(1, (settings.volume == null ? 0.5 : Number(settings.volume)) * 0.55));
      osc.type = 'sine';
      osc.frequency.value = tone;
      g.gain.value = 0;
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.005);
      this.sidetone = { osc: osc, gain: g };
    }

    sidetoneStop() {
      this.sidetoneWanted = false;
      const s = this.sidetone;
      if (!s) return;
      this.sidetone = null;
      const ctx = this.ctx;
      try {
        s.gain.gain.cancelScheduledValues(ctx.currentTime);
        s.gain.gain.setValueAtTime(s.gain.gain.value, ctx.currentTime);
        s.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.005);
      } catch (e) {}
      setTimeout(function () {
        try { s.osc.stop(); } catch (e) {}
        try { s.osc.disconnect(); } catch (e) {}
        try { s.gain.disconnect(); } catch (e) {}
      }, 40);
    }

    timing(settings) {
      const wpm = Math.max(4, Number(settings.wpm) || 18);
      const eff = Math.max(4, Number(settings.effWpm) || wpm);
      const unit = 1.2 / wpm;
      const extra = eff < wpm ? Math.max(0, (60 / eff - 60 / wpm) / 4) : 0;
      return {
        wpm: wpm,
        unit: unit,
        charGap: 3 * unit + extra,
        wordGap: 7 * unit + extra,
        extra: extra
      };
    }

    /* Превращает токены {codes:[...], prosign} в расписание элементов.
       codes — коды отдельных букв, между ними пауза между знаками. */
    schedule(tokens, settings) {
      const t = this.timing(settings);
      const unit = t.unit;
      const elements = [];
      let time = 0.08; // небольшой запас перед началом

      tokens.forEach(function (token, tokenIndex) {
        const codes = token.codes && token.codes.length ? token.codes : [];
        codes.forEach(function (code, codeIndex) {
          if (codeIndex > 0) time += t.charGap;
          for (let i = 0; i < code.length; i++) {
            if (i > 0) time += unit;
            const dur = code[i] === '-' ? 3 * unit : unit;
            elements.push({
              start: time,
              dur: dur,
              tokenIndex: tokenIndex,
              codeIndex: codeIndex,
              charIndex: i,
              token: token
            });
            time += dur;
          }
        });
        // пауза между токенами (словами)
        time += t.wordGap;
      });

      if (elements.length) time -= t.wordGap - 0.02;
      return { elements: elements, total: time, timing: t };
    }

    _tokensForText(text, settings) {
      const data = D();
      const alphabet = settings && settings.alphabet;
      const prosignIds = {};
      data.prosigns.forEach(function (p) { prosignIds[p.id] = p; });
      const upper = String(text || '').toUpperCase();
      const tokens = upper.split(/\s+/).filter(Boolean).map(function (word) {
        if (prosignIds[word]) {
          return { codes: [prosignIds[word].code], prosign: true, text: word };
        }
        if (word === '=' && prosignIds['BT']) {
          return { codes: [prosignIds['BT'].code], prosign: true, text: word };
        }
        if (word === '+' && prosignIds['AR']) {
          return { codes: [prosignIds['AR'].code], prosign: true, text: word };
        }
        const codes = [];
        word.split('').forEach(function (ch) {
          let e = data.byId[ch];
          if (!e && ch === 'Ё') e = data.byId['Е'];
          if (e) {
            const code = data.codeOf(e, alphabet);
            if (code) codes.push(code);
          }
        });
        return { codes: codes, prosign: false, text: word };
      });
      return tokens.filter(function (tok) { return tok.codes.length > 0; });
    }

    _tokensForEntry(entry, settings) {
      const data = D();
      const parts = data.partsOf(entry, settings && settings.alphabet);
      return [{ codes: parts, prosign: entry.category === 'prosigns', text: entry.id }];
    }

    async playEntry(entry, settings, options) {
      return this.playTokens(this._tokensForEntry(entry, settings), settings, options);
    }

    async playEntryRepeated(entry, settings, repeats) {
      const token = this._tokensForEntry(entry, settings)[0];
      const tokens = [];
      const n = Math.max(1, Number(repeats) || 1);
      for (let i = 0; i < n; i++) tokens.push(token);
      return this.playTokens(tokens, settings);
    }

    async playTextRepeated(text, settings, repeats) {
      const base = this._tokensForText(text, settings);
      if (!base.length) return { stopped: true, total: 0 };
      const tokens = [];
      const n = Math.max(1, Number(repeats) || 1);
      for (let i = 0; i < n; i++) {
        base.forEach(function (t) { tokens.push(t); });
      }
      return this.playTokens(tokens, settings);
    }

    async playText(text, settings, options) {
      return this.playTokens(this._tokensForText(text, settings), settings, options);
    }

    async playCode(code, settings, options) {
      return this.playTokens([{ codes: [code], prosign: true, text: code }], settings, options);
    }

    async playTokens(tokens, settings, options) {
      options = options || {};
      const plan = this.schedule(tokens, settings);
      if (!plan.elements.length) return { stopped: true, total: 0 };
      // Новый запуск отменяет все предыдущие, включая те, что ещё ждут
      // разблокировки AudioContext. Иначе автозвук и нажатие «Слушать»
      // могли запуститься одновременно, и звучала не та фраза.
      this.stop();
      const seq = this.playSeq;
      const ctx = await this.ensure();
      if (seq !== this.playSeq) return { stopped: true, total: 0 };

      const master = ctx.createGain();
      const tone = Math.max(200, Math.min(1400, Number(settings.tone) || 700));
      const vol = Math.max(0, Math.min(1, settings.volume == null ? 0.5 : Number(settings.volume)));
      master.gain.value = vol;
      master.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = tone;

      const startAt = ctx.currentTime + 0.06;
      const g = ctx.createGain();
      // Формирование огибающей: без щелчков
      g.gain.setValueAtTime(0, startAt);
      plan.elements.forEach(function (el) {
        const t0 = startAt + el.start;
        const t1 = t0 + el.dur;
        const attack = Math.min(0.004, el.dur * 0.2);
        const release = Math.min(0.004, el.dur * 0.2);
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(1, t0 + attack);
        g.gain.setValueAtTime(1, Math.max(t0 + attack, t1 - release));
        g.gain.linearRampToValueAtTime(0, t1);
      });

      osc.connect(g);
      g.connect(master);
      osc.start(startAt);
      const stopAt = startAt + plan.total + 0.1;
      osc.stop(stopAt);

      const listeners = [];
      const self = this;
      const playId = Symbol('play');
      this.current = { playId: playId, osc: osc, gain: master, timers: listeners };

      plan.elements.forEach(function (el, i) {
        const timer = setTimeout(function () {
          if (!self.current || self.current.playId !== playId) return;
          self.listeners.forEach(function (fn) {
            try { fn({ index: i, element: el, total: plan.elements.length, plan: plan }); } catch (e) {}
          });
        }, Math.max(0, (0.06 + el.start) * 1000 - 8));
        listeners.push(timer);
      });

      return new Promise(function (resolve) {
        if (options.noWait) { resolve({ played: true }); return; }
        const timer = setTimeout(function () {
          if (!self.current || self.current.playId !== playId) {
            resolve({ stopped: true });
            return;
          }
          self.current = null;
          resolve({ played: true, total: plan.total });
        }, Math.max(0, (0.06 + plan.total + 0.07) * 1000));
        listeners.push(timer);
      });
    }

    stop() {
      this.playSeq = (this.playSeq || 0) + 1;
      const cur = this.current;
      if (!cur) return;
      this.current = null;
      (cur.timers || []).forEach(clearTimeout);
      try { cur.osc.stop(); } catch (e) {}
      try { cur.osc.disconnect(); } catch (e) {}
      try { cur.gain.disconnect(); } catch (e) {}
    }

    get isPlaying() { return !!this.current; }
  }

  window.MorseAudio = MorseAudio;
})();
