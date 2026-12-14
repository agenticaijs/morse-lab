/* Morse Lab — таблицы кода, справочные данные и программа обучения.
   Нотация кода: точка = ".", тире = "-". */
(function () {
  'use strict';

  /* ---------------- Буквы ---------------- */
  const letters = [
    { id: 'A', latin: 'A', cyr: 'А', code: '.-',     mnemRu: 'ай-ДАА',                mnemEn: 'aPART' },
    { id: 'B', latin: 'B', cyr: 'Б', code: '-...',   mnemRu: 'БАА-ки-те-кут',         mnemEn: 'BOOT to the head' },
    { id: 'C', latin: 'C', cyr: 'Ц', code: '-.-.',   mnemRu: 'ЦАА-пли-НАА-ши',        mnemEn: 'CO-ca CO-la' },
    { id: 'D', latin: 'D', cyr: 'Д', code: '-..',    mnemRu: 'ДОО-ми-ки',             mnemEn: 'DOCK work-er' },
    { id: 'E', latin: 'E', cyr: 'Е', code: '.',      mnemRu: 'есть',                  mnemEn: 'eh?' },
    { id: 'F', latin: 'F', cyr: 'Ф', code: '..-.',   mnemRu: 'фи-ли-МООН-чик',        mnemEn: 'get a HAIR-cut' },
    { id: 'G', latin: 'G', cyr: 'Г', code: '--.',    mnemRu: 'ГАА-ГАА-рин',           mnemEn: 'GOOD GRAV-y' },
    { id: 'H', latin: 'H', cyr: 'Х', code: '....',   mnemRu: 'хи-ми-чи-те',           mnemEn: 'hip-pi-ty hop' },
    { id: 'I', latin: 'I', cyr: 'И', code: '..',     mnemRu: 'и-ди',                  mnemEn: 'i-i' },
    { id: 'J', latin: 'J', cyr: 'Й', code: '.---',   mnemRu: 'и КРААТ-КОО-ЕЕ',        mnemEn: 'lets JUMP JUMP JUMP' },
    { id: 'K', latin: 'K', cyr: 'К', code: '-.-',    mnemRu: 'КААК-де-ЛАА',           mnemEn: 'KAN-ga-ROO' },
    { id: 'L', latin: 'L', cyr: 'Л', code: '.-..',   mnemRu: 'лу-НАА-ти-ки',          mnemEn: 'he LOST his lid' },
    { id: 'M', latin: 'M', cyr: 'М', code: '--',     mnemRu: 'МАА-МАА',               mnemEn: 'MMMM-MMMM' },
    { id: 'N', latin: 'N', cyr: 'Н', code: '-.',     mnemRu: 'НОО-мер',               mnemEn: 'NA-vy' },
    { id: 'O', latin: 'O', cyr: 'О', code: '---',    mnemRu: 'ОО-ЛОО-ВОО',            mnemEn: 'ONE OF US' },
    { id: 'P', latin: 'P', cyr: 'П', code: '.--.',   mnemRu: 'пи-ЛАА-по-ЁЁТ',         mnemEn: 'a POO-py smell' },
    { id: 'Q', latin: 'Q', cyr: 'Щ', code: '--.-',   mnemRu: 'ЩАА-ВААМ-не-ЩАА',       mnemEn: 'GOD SAVE the QUEEN' },
    { id: 'R', latin: 'R', cyr: 'Р', code: '.-.',    mnemRu: 'ре-ШАА-ет',             mnemEn: 'ro-TA-tion' },
    { id: 'S', latin: 'S', cyr: 'С', code: '...',    mnemRu: 'си-не-е',               mnemEn: 'si-si-si' },
    { id: 'T', latin: 'T', cyr: 'Т', code: '-',      mnemRu: 'ТААК',                  mnemEn: 'TALL' },
    { id: 'U', latin: 'U', cyr: 'У', code: '..-',    mnemRu: 'у-нес-ЛОО',             mnemEn: 'un-der-WHERE?!' },
    { id: 'V', latin: 'V', cyr: 'Ж', code: '...-',   mnemRu: 'жди-те ме-НЯ',          mnemEn: "Beet-ho-ven's FIFTH" },
    { id: 'W', latin: 'W', cyr: 'В', code: '.--',    mnemRu: 'ви-ДАА-ЛАА',            mnemEn: 'a WHITE WHALE' },
    { id: 'X', latin: 'X', cyr: 'Ь', code: '-..-',   mnemRu: 'ТОО-мяг-кий-ЗНААК',     mnemEn: 'X marks the SPOT' },
    { id: 'Y', latin: 'Y', cyr: 'Ы', code: '-.--',   mnemRu: 'ЫЫ-не-НАА-ДОО',         mnemEn: 'WHY did I DIE?' },
    { id: 'Z', latin: 'Z', cyr: 'З', code: '--..',   mnemRu: 'ЗАА-КАА-ти-ки',         mnemEn: 'ZINC ZOO-keep-er' },
    { id: 'CH', latin: null, cyr: 'Ч', code: '---.', mnemRu: 'ЧАА-ШАА-ТОО-нет',       mnemEn: '' },
    { id: 'SH', latin: null, cyr: 'Ш', code: '----', mnemRu: 'ШАА-РОО-ВАА-РЫЫ',       mnemEn: '' },
    { id: 'HARD', latin: null, cyr: 'Ъ', code: '--.--', mnemRu: 'твЁЁр-дЫЫй не мЯЯг-кИИй', mnemEn: '' },
    { id: 'EH', latin: null, cyr: 'Э', code: '..-..', mnemRu: 'э-ле-КТРОО-ни-ка',      mnemEn: '' },
    { id: 'YU', latin: null, cyr: 'Ю', code: '..--', mnemRu: 'ю-ли-АА-НАА',           mnemEn: '' },
    { id: 'YA', latin: null, cyr: 'Я', code: '.-.-', mnemRu: 'я-МААЛ-я-МААЛ',        mnemEn: '' }
  ];

  /* ---------------- Цифры ---------------- */
  const digitMnem = {
    '1': 'и-ТООЛЬ-КОО-ОО-ДНАА',
    '2': 'две-не-ХОО-РОО-ШОО',
    '3': 'три-те-БЕЕ-МАА-ЛОО',
    '4': 'че-тве-РИ-ТЕЕ-КАА',
    '5': 'пя-ти-ЛЕЕ-ТИ-Е',
    '6': 'ПОО-шес-ти-бе-ри',
    '7': 'ДА-ДА-се-ме-ри',
    '8': 'МОО-ЛОО-КОО-ки-пит',
    '9': 'ВОО-ДОО-ПРОО-ВООД-чик',
    '0': 'ЭЭ-ТОО-БУУ-ДЕЕТ-НООЛЬ'
  };
  const digits = [
    ['1', '.----'], ['2', '..---'], ['3', '...--'], ['4', '....-'], ['5', '.....'],
    ['6', '-....'], ['7', '--...'], ['8', '---..'], ['9', '----.'], ['0', '-----']
  ].map(function (d) {
    return { id: d[0], label: d[0], code: d[1], mnemRu: digitMnem[d[0]], mnemEn: '' };
  });

  /* ---------------- Знаки препинания ----------------
     У знака два кода: международный (ITU) и русский. В кириллическом
     режиме тренажёр и курс используют русские коды; в справочнике
     показаны оба варианта. */
  const punctuation = [
    {
      id: '.', latin: '.', cyr: '.', label: '.', name: 'точка',
      code: '.-.-.-', latinCode: '.-.-.-', cyrCode: '......',
      mnemRu: 'и-СТООП и-СТООП и-СТООП',
      cyrMnemRu: 'то-чеч-ка то-чеч-ка',
      note: 'В русской традиции этот код часто читают как запятую.',
      cyrNote: 'Русская точка — шесть точек (......).'
    },
    {
      id: ',', latin: ',', cyr: ',', label: ',', name: 'запятая',
      code: '--..--', latinCode: '--..--', cyrCode: '.-.-.-',
      mnemRu: 'ЭЭ-ТОО за-пя-ТАА-ЯЯ / II-ТUU за-пя-ТАА-ЯЯ',
      cyrMnemRu: 'я ВААМ за-ПЯЯ-та-ЯЯ',
      note: 'В русской традиции этот код часто означает восклицательный знак «!».',
      cyrNote: 'Русская запятая передаётся кодом ·−·−·− (как точка ITU).'
    },
    { id: '?', latin: '?', cyr: '?', label: '?', name: 'вопрос', code: '..--..', latinCode: '..--..', cyrCode: '..--..', mnemRu: 'вы-ку-ДАА-СМО-ТРИ-те' },
    {
      id: '!', latin: '!', cyr: '!', label: '!', name: 'восклицание',
      code: '-.-.--', latinCode: '-.-.--', cyrCode: '--..--',
      mnemRu: 'ОО-ЧЕНЬ-ДАА-ЖЕ-ВААЖ-НОО',
      cyrMnemRu: 'ОО-НАА-вос-кли-ЦАА-ЛАА',
      note: 'Только ITU: в русской традиции «!» передают кодом −−··−−.',
      cyrNote: 'Русское восклицание передаётся кодом −−··−− (как запятая ITU).'
    },
    { id: ':', latin: ':', cyr: ':', label: ':', name: 'двоеточие', code: '---...', latinCode: '---...', cyrCode: '---...', mnemRu: 'ДВОО-ЕЕ-ТОО-чи-е-ставь' },
    { id: ';', latin: ';', cyr: ';', label: ';', name: 'точка с запятой', code: '-.-.-.', latinCode: '-.-.-.', cyrCode: '-.-.-.', mnemRu: 'ТОО-чка-ЗАА-пя-ТАА-я' },
    { id: '-', latin: '-', cyr: '-', label: '-', name: 'дефис', code: '-....-', latinCode: '-....-', cyrCode: '-....-', mnemRu: 'чёёр-точ-ку-мне-да-ваай / чёёр-точ-ку-ты-пи-шии / даай-ти-ре-де-фис-наам' },
    { id: '/', latin: '/', cyr: '/', label: '/', name: 'дробная черта', code: '-..-.', latinCode: '-..-.', cyrCode: '-..-.', mnemRu: 'дробь-здесь-пред-ставь-те' },
    { id: '=', latin: '=', cyr: '=', label: '=', name: 'равенство', code: '-...-', latinCode: '-...-', cyrCode: '-...-', mnemRu: 'РАА-вен-ство-мо-ЁЁ', note: 'Совпадает с процедурным сигналом BT.' },
    { id: "'", latin: "'", cyr: "'", label: "'", name: 'апостроф', code: '.----.', latinCode: '.----.', cyrCode: '.----.', mnemRu: 'крю-ЧООК-тыы-ВЕЕРХ-ний-стаавь' },
    { id: '"', latin: '"', cyr: '"', label: '"', name: 'кавычки', code: '.-..-.', latinCode: '.-..-.', cyrCode: '.-..-.', mnemRu: 'ка-ВЫЫ-чки-ка-ВЫЫ-чки' },
    {
      id: '(', latin: '(', cyr: '(', label: '(', name: 'открывающая скобка',
      code: '-.--.', latinCode: '-.--.', cyrCode: '-.--.-',
      mnemRu: 'СКОО-бку-стаавь',
      note: 'Совпадает с процедурным сигналом KN.',
      cyrNote: 'В русской традиции открывающая и закрывающая скобки передаются одним кодом −·−−·−.'
    },
    {
      id: ')', latin: ')', cyr: ')', label: ')', name: 'закрывающая скобка',
      code: '-.--.-', latinCode: '-.--.-', cyrCode: '-.--.-',
      mnemRu: 'скооб-ку-стаавь-скооб-ку-стаавь',
      cyrNote: 'В русской традиции открывающая и закрывающая скобки передаются одним кодом −·−−·−.'
    },
    { id: '@', latin: '@', cyr: '@', label: '@', name: 'собака', code: '.--.-.', latinCode: '.--.-.', cyrCode: '.--.-.', mnemRu: 'со-БАА-ЧКАА-на-ПОО-чте' },
    { id: '+', latin: '+', cyr: '+', label: '+', name: 'плюс', code: '.-.-.', latinCode: '.-.-.', cyrCode: '.-.-.', mnemRu: 'плю-СОО-вать-НАА-до', note: 'Совпадает с процедурным сигналом AR.' },
    { id: '_', latin: '_', cyr: '_', label: '_', name: 'подчёркивание', code: '..--.-', latinCode: '..--.-', cyrCode: '..--.-', mnemRu: 'ЮА / бе-ре-ГААА-ООО-ке-АААН' },
    { id: '$', latin: '$', cyr: '$', label: '$', name: 'доллар', code: '...-..-', latinCode: '...-..-', cyrCode: '...-..-', mnemRu: 'СЬ' },
    {
      id: '&', latin: '&', cyr: '&', label: '&', name: 'амперсанд', code: '.-...', latinCode: '.-...', cyrCode: '.-...',
      mnemRu: 'АС',
      note: 'Соответствует процедурному сигналу AS.',
      cyrNote: 'Соответствует процедурному сигналу AS.'
    }
  ];

  /* ---------------- Соответствие пунктуации: латиница ↔ кириллица ----------------
     Строки с match: false в справочнике подсвечиваются: знак или его код
     в международной (ITU) и русской традиции не совпадает. */
  const punctuationPairs = [
    {
      latin: '.', latinName: 'точка', latinCode: '.-.-.-',
      cyr: ',', cyrName: 'запятая', cyrCode: '.-.-.-',
      match: false,
      note: 'Один код — разные знаки: в ITU это точка, в русской традиции — запятая.'
    },
    {
      latin: ',', latinName: 'запятая', latinCode: '--..--',
      cyr: '!', cyrName: 'восклицание', cyrCode: '--..--',
      match: false,
      note: 'Один код — разные знаки: в ITU это запятая, в русской традиции — восклицательный знак.'
    },
    {
      latin: '!', latinName: 'восклицание', latinCode: '-.-.--',
      cyr: null, cyrName: '', cyrCode: null,
      match: false,
      note: 'Только ITU: в русской традиции «!» передают кодом −−··−−.'
    },
    {
      latin: null, latinName: '', latinCode: null,
      cyr: '.', cyrName: 'точка', cyrCode: '......',
      match: false,
      note: 'Только русская традиция: точка — шесть точек.'
    },
    {
      latin: '?', latinName: 'вопрос', latinCode: '..--..',
      cyr: '?', cyrName: 'вопрос', cyrCode: '..--..',
      match: true, note: ''
    },
    {
      latin: ':', latinName: 'двоеточие', latinCode: '---...',
      cyr: ':', cyrName: 'двоеточие', cyrCode: '---...',
      match: true, note: ''
    },
    {
      latin: ';', latinName: 'точка с запятой', latinCode: '-.-.-.',
      cyr: ';', cyrName: 'точка с запятой', cyrCode: '-.-.-.',
      match: true, note: ''
    },
    {
      latin: '-', latinName: 'дефис', latinCode: '-....-',
      cyr: '-', cyrName: 'дефис', cyrCode: '-....-',
      match: true, note: ''
    },
    {
      latin: '/', latinName: 'дробная черта', latinCode: '-..-.',
      cyr: '/', cyrName: 'дробная черта', cyrCode: '-..-.',
      match: true, note: ''
    },
    {
      latin: '=', latinName: 'равенство', latinCode: '-...-',
      cyr: '=', cyrName: 'равенство', cyrCode: '-...-',
      match: true, note: 'Совпадает с процедурным сигналом BT.'
    },
    {
      latin: "'", latinName: 'апостроф', latinCode: '.----.',
      cyr: "'", cyrName: 'апостроф', cyrCode: '.----.',
      match: true, note: ''
    },
    {
      latin: '"', latinName: 'кавычки', latinCode: '.-..-.',
      cyr: '"', cyrName: 'кавычки', cyrCode: '.-..-.',
      match: true, note: ''
    },
    {
      latin: '(', latinName: 'открывающая скобка', latinCode: '-.--.',
      cyr: '(', cyrName: 'открывающая скобка', cyrCode: '-.--.-',
      match: false,
      note: 'Коды скобок расходятся: в ITU у каждой свой код, в русской традиции обе скобки — −·−−·−.'
    },
    {
      latin: ')', latinName: 'закрывающая скобка', latinCode: '-.--.-',
      cyr: ')', cyrName: 'закрывающая скобка', cyrCode: '-.--.-',
      match: true, note: ''
    },
    {
      latin: '@', latinName: 'собака', latinCode: '.--.-.',
      cyr: '@', cyrName: 'собака', cyrCode: '.--.-.',
      match: true, note: ''
    },
    {
      latin: '+', latinName: 'плюс', latinCode: '.-.-.',
      cyr: '+', cyrName: 'плюс', cyrCode: '.-.-.',
      match: true, note: 'Совпадает с процедурным сигналом AR.'
    },
    {
      latin: '_', latinName: 'подчёркивание', latinCode: '..--.-',
      cyr: '_', cyrName: 'подчёркивание', cyrCode: '..--.-',
      match: true, note: ''
    },
    {
      latin: '$', latinName: 'доллар', latinCode: '...-..-',
      cyr: '$', cyrName: 'доллар', cyrCode: '...-..-',
      match: true, note: ''
    },
    {
      latin: '&', latinName: 'амперсанд', latinCode: '.-...',
      cyr: '&', cyrName: 'амперсанд', cyrCode: '.-...',
      match: true, note: 'Соответствует процедурному сигналу AS.'
    }
  ];

  // Мнемоники для строк справочника берём у самого знака: у русской точки
  // и русского восклицания свои напевы, даже если код совпадает с ITU.
  function punctEntry(sym) {
    if (!sym) return null;
    return punctuation.filter(function (e) { return e.id === sym; })[0] || null;
  }
  function punctMnem(sym, alphabet) {
    const e = punctEntry(sym);
    if (!e) return '';
    return alphabet === 'cyr' ? (e.cyrMnemRu || e.mnemRu || '') : (e.mnemRu || e.cyrMnemRu || '');
  }

  // Код для воспроизведения строки (приоритет — международный вариант)
  punctuationPairs.forEach(function (p) {
    p.code = p.latinCode || p.cyrCode;
    p.mnemRu = punctMnem(p.latin, 'latin') || punctMnem(p.cyr, 'cyr');
    p.cyrMnemRu = punctMnem(p.cyr, 'cyr');
  });

  /* ---------------- Процедурные сигналы ---------------- */
  const prosigns = [
    { id: 'AR', label: 'AR', code: '.-.-.', name: 'Конец передачи', meaning: 'Конец сообщения или его части. Часто пишется как «+».', mnemRu: 'плю-СОО-вать-НАА-до' },
    { id: 'SK', label: 'SK', code: '...-.-', name: 'Конец связи', meaning: '«До свидания». Передаётся в самом конце QSO.', mnemRu: 'СИ-лент КИИ' },
    { id: 'BT', label: 'BT', code: '-...-', name: 'Разделитель', meaning: 'Разделяет смысловые части сообщения. Часто пишется как «=».', mnemRu: 'БРЕЕК ТЕКСТ' },
    { id: 'K', label: 'K', code: '-.-', name: 'Приглашение к передаче', meaning: '«Вас понял, передавайте» — для любой станции.', mnemRu: 'КОМ' },
    { id: 'KN', label: 'KN', code: '-.--.', name: 'Приглашение только вам', meaning: 'Отвечайте только вы (конкретная станция).', mnemRu: 'КОМ НАУ' },
    { id: 'AS', label: 'AS', code: '.-...', name: 'Подождите', meaning: '«Подождите, я отвлёкся». Например, ответили другой станции или нужна пауза. Если пауза затянется (по ITU — больше десяти минут), сообщите причину и срок — например, QRX 5.', mnemRu: 'э-СЕКОНД' },
    { id: 'HH', label: 'HH', code: '........', name: 'Ошибка', meaning: '8 точек: «я передал неверно, следите за исправлением».', mnemRu: 'ХЕ-ви ХЕ-дейк' },
    { id: 'SOS', label: 'SOS', code: '...---...', name: 'Сигнал бедствия', meaning: 'Только при непосредственной угрозе жизни или судну.', mnemRu: 'СЭЙВ ОУР СОЛЗ' },
    { id: 'CL', label: 'CL', code: '-.-..-..', name: 'Ухожу из эфира', meaning: 'Clear — закрываю станцию.', mnemRu: 'КЛИР' },
    { id: 'KA', label: 'KA', code: '-.-.-', name: 'Начало передачи', meaning: '«Внимание, начинаю». Ставят перед сообщением, чтобы слушающий приготовился.', mnemRu: 'КААК-на-чи-НАА-ю' },
    { id: 'VE', label: 'VE', code: '...-.', name: 'Понято', meaning: '«Понял, подтверждаю». Ответ на вопрос или проверку.', mnemRu: 'ВСЁ-по-НЯЯТ-но' },
    { id: 'IMI', label: 'IMI', code: '..--..', name: 'Повторите', meaning: '«Не расслышал, повторите». Тот же код, что у вопросительного знака «?».', mnemRu: 'ПО-вто-РИЫ-те' },
    { id: 'BK', label: 'BK', code: '-...-.-', name: 'Прерываю', meaning: '«Стоп, у меня срочное». Вклиниваетесь в чужую передачу только по делу.', mnemRu: 'БРЕЕК-в-э-ФИИР' }
  ];

  /* ---------------- Процедурные сигналы для справочника ----------------
     Полная таблица по материалам ProSigns.md. CQ и DE передаются
     по буквам (обычные межбуквенные паузы), остальные составные сигналы —
     слитно. Для озвучки у многобуквенных сигналов задан parts. */
  const referenceProsigns = [
    { id: 'CQ', label: 'CQ', code: '-.-. --.-', parts: ['-.-.', '--.-'], name: 'Общий вызов',
      meaning: '«Всем, всем, кто меня слышит». Ищете собеседника и не знаете, кто в эфире. Обычно: CQ CQ CQ DE <ваш позывной>.' },
    { id: 'DE', label: 'DE', code: '-.. .', parts: ['-..', '.'], name: '«От» / «это»',
      meaning: 'Стоит между позывными: сначала тот, кого вызываете, потом вы. Например: R1ABC DE R2XYZ.' },
    { id: 'KA', label: 'KA', code: '-.-.-', name: 'Начало передачи',
      meaning: '«Внимание, начинаю». Ставят перед самим сообщением, чтобы слушающий был готов принимать.' },
    { id: 'K', label: 'K', code: '-.-', name: 'Приглашение к передаче',
      meaning: '«Я закончил, говорите». В конце своей реплики, когда готовы слушать любую станцию.' },
    { id: 'KN', label: 'KN', code: '-.--.', name: 'Приглашение только вам',
      meaning: '«Отвечайте только вы». Нужно, когда в эфире много желающих, а ответа ждёте от одной названной станции. Остальные не вмешиваются.' },
    { id: 'R', label: 'R', code: '.-.', name: 'Принято',
      meaning: '«Всё принял». Подтверждение, что вы расслышали передачу. Это ещё не согласие, а только «слышу и принимаю».' },
    { id: 'VE', label: 'VE', code: '...-.', name: 'Понято',
      meaning: '«Понял, подтверждаю». Ответ на вопрос или проверку, когда нужно показать, что смысл сообщения усвоен.' },
    { id: 'IMI', label: 'IMI ~ "?"', code: '..--..', name: 'Повторите',
      meaning: '«Не расслышал, повторите». Это тот же сигнал, что и вопросительный знак «?».' },
    { id: 'AS', label: 'AS', code: '.-...', name: 'Подождите',
      meaning: '«Подождите, я отвлёкся». Например, ответили другой станции или нужна пауза. Если пауза затянется (по ITU — больше десяти минут), сообщите причину и срок (например, QRX 5).' },
    { id: 'BT', label: 'BT ~ "="', code: '-...-', name: 'Разделитель',
      meaning: '«Новая мысль, новый абзац». Отделяет части сообщения, как пустая строка. Часто записывают как «=».' },
    { id: 'BK', label: 'BK', code: '-...-.-', name: 'Прерываю',
      meaning: '«Стоп, у меня срочное». Вклиниваетесь в чужую идущую передачу. Нужен редко и только по делу.' },
    { id: 'HH', label: 'HH', code: '........', name: 'Ошибка',
      meaning: '«Я ошибся, сейчас исправлю». Восемь точек подряд, потом повторите последнее слово заново, правильно.' },
    { id: 'AR', label: 'AR ~ "+"', code: '.-.-.', name: 'Конец передачи',
      meaning: '«Я всё сказал». Ставят в конце своей передачи, например после общего вызова. Часто записывают как «+».' },
    { id: 'SK', label: 'SK', code: '...-.-', name: 'Конец связи',
      meaning: '«До свидания». Последний сигнал разговора, после него вы больше не передаёте. Тот же сигнал называют VA.' },
    { id: 'CL', label: 'CL', code: '-.-..-..', name: 'Ухожу из эфира (Clear)',
      meaning: '«Закрываю станцию, не вызывайте меня». Отличие от SK: SK завершает разговор, CL означает, что вы совсем выключаетесь.' },
    { id: 'SOS', label: 'SOS', code: '...---...', name: 'Сигнал бедствия',
      meaning: '«Спасите!» Только при реальной угрозе жизни людей, судну или самолёту. В обычных ситуациях не использовать.' }
  ];
  referenceProsigns.forEach(function (e) { e.category = 'prosigns'; });

  /* ---------------- Q-коды ---------------- */
  const qcodes = [
    { id: 'QRL', code: '--.-.-..', question: 'Частота занята?', answer: 'Частота занята / свободна.', name: 'Частота занята?', meaning: 'Всегда спрашивайте перед вызовом CQ.' },
    { id: 'QRM', code: '--.-.-..--', question: 'Вам мешают другие станции?', answer: 'Мне мешают станции (помехи).', name: 'Помехи от станций', meaning: 'Man-made interference.' },
    { id: 'QRN', code: '--.-.-..-.', question: 'Вам мешают атмосферные помехи?', answer: 'Мне мешают атмосферные помехи.', name: 'Атмосферные помехи', meaning: 'Natural noise, static.' },
    { id: 'QRO', code: '--.-.-..---', question: 'Увеличить мощность?', answer: 'Увеличьте мощность передатчика.', name: 'Большая мощность', meaning: 'Увеличение мощности.' },
    { id: 'QRP', code: '--.-.-..--.', question: 'Уменьшить мощность?', answer: 'Уменьшите мощность передатчика.', name: 'Малая мощность', meaning: 'Работа малой мощностью.' },
    { id: 'QRQ', code: '--.-.-..-.-', question: 'Передавать быстрее?', answer: 'Передавайте быстрее.', name: 'Быстрее', meaning: 'Request quick / increase speed.' },
    { id: 'QRS', code: '--.-.-....', question: 'Передавать медленнее?', answer: 'Передавайте медленнее.', name: 'Медленнее', meaning: 'Reduce speed.' },
    { id: 'QRT', code: '--.-.-..-', question: '—', answer: 'Прекращаю работу (выключаю станцию).', name: 'Прекращаю работу', meaning: 'Radio terminate.' },
    { id: 'QRX', code: '--.-.-..-..-', question: 'Когда вы снова вызовете меня?', answer: 'Я вызову вас в... (пауза больше 10 минут).', name: 'Когда снова?', meaning: 'Подождите / вызову позже.' },
    { id: 'QRZ', code: '--.-.-..--..', question: 'Кто меня вызывает?', answer: 'Вас вызывает...', name: 'Кто меня вызывает?', meaning: 'Используется, если не расслышали позывной.' },
    { id: 'QSB', code: '--.-.-.....', question: 'Замирают ли мои сигналы?', answer: 'Ваши сигналы замирают (фединг).', name: 'Замирание сигнала', meaning: 'Signal fading.' },
    { id: 'QSL', code: '--.-.-.....-..', question: 'Подтверждаете приём?', answer: 'Подтверждаю приём.', name: 'Подтверждение', meaning: 'Квитанция о связи.' },
    { id: 'QSY', code: '--.-.-....-.--', question: 'Перейти на другую частоту?', answer: 'Перейдите на частоту...', name: 'Смена частоты', meaning: 'Switch your frequency.' },
    { id: 'QTH', code: '--.-.-..-....', question: 'Ваше местоположение?', answer: 'Моё местоположение...', name: 'Местоположение', meaning: 'Town / house — ваш QTH.' },
    { id: 'QTR', code: '--.-.-..-.-.', question: 'Который час?', answer: 'Точное время...', name: 'Точное время', meaning: 'Time.' },
    { id: 'QRA', code: null, question: 'Как называется ваша станция?', answer: 'Моя станция называется...', name: 'Название станции', meaning: 'Имя / название радиостанции.' },
    { id: 'QRG', code: null, question: 'Какая моя точная частота?', answer: 'Ваша частота ... кГц.', name: 'Точная частота', meaning: 'Exact frequency.' },
    { id: 'QRK', code: null, question: 'Какова разборчивость моего сигнала?', answer: 'Разборчивость 1–5.', name: 'Разборчивость', meaning: 'Readability 1–5.' },
    { id: 'QRU', code: null, question: 'Есть ли что-нибудь для меня?', answer: 'У меня ничего нет для вас.', name: 'Ничего для меня', meaning: 'Nothing for you.' },
    { id: 'QRV', code: null, question: 'Готовы ли вы?', answer: 'Я готов.', name: 'Готовность', meaning: 'Ready to work.' },
    { id: 'QSK', code: null, question: 'Слышите ли вы между своими знаками?', answer: 'Да, возможен полный break-in.', name: 'Break-in', meaning: 'Работа с перебиванием между знаками.' },
    { id: 'QSO', code: null, question: 'Можете связаться с ...?', answer: 'Могу связаться / связь состоялась.', name: 'Связь', meaning: 'Radio contact.' },
    { id: 'QSP', code: null, question: 'Можете передать сообщение ...?', answer: 'Могу передать сообщение.', name: 'Передача сообщения', meaning: 'Relay a message.' },
    { id: 'QTC', code: null, question: 'Сколько у вас сообщений?', answer: 'У меня ... сообщений.', name: 'Телеграммы', meaning: 'Traffic / messages.' },
    { id: 'QOD', code: null, question: 'Можете работать по-русски?', answer: 'Могу работать по-русски.', name: 'Русский язык', meaning: 'Work in Russian.' }
  ];

  // Q-коды передаются по буквам — отдельного «слитного» кода у них нет
  qcodes.forEach(function (e) { e.code = null; });

  /* ---------------- Служебные сокращения ---------------- */
  const abbreviations = [
    { id: 'CQ', code: null, name: 'Общий вызов', meaning: 'Вызов всех станций (Come Quick / Call Quarters).' },
    { id: 'DE', code: null, name: 'От', meaning: 'Указывает позывной вызывающей станции («от»).' },
    { id: 'R', code: null, name: 'Принято', meaning: 'Roger — «вас понял».' },
    { id: 'PSE', code: null, name: 'Пожалуйста', meaning: 'Please.' },
    { id: 'TNX', code: null, name: 'Спасибо', meaning: 'Thanks. Также TU.' },
    { id: 'TU', code: null, name: 'Спасибо', meaning: 'Thank You.' },
    { id: 'RPT', code: null, name: 'Повторите', meaning: 'Repeat — повторите переданное.' },
    { id: 'AGN', code: null, name: 'Снова', meaning: 'Again — повторите ещё раз.' },
    { id: 'ES', code: null, name: 'И', meaning: 'Союз «и» (амперсанд).' },
    { id: 'FB', code: null, name: 'Отлично', meaning: 'Fine Business — отлично, прекрасно.' },
    { id: 'CUL', code: null, name: 'До встречи', meaning: 'See You Later — увидимся позже.' },
    { id: '73', code: null, name: 'Наилучшие пожелания', meaning: 'Стандартное завершение QSO.' },
    { id: '88', code: null, name: 'Любовь и поцелуи', meaning: 'Love and kisses.' },
    { id: 'WX', code: null, name: 'Погода', meaning: 'Weather.' },
    { id: 'NAME', code: null, name: 'Имя', meaning: 'Имя оператора.' },
    { id: 'OP', code: null, name: 'Оператор', meaning: 'Operator.' },
    { id: 'ANT', code: null, name: 'Антенна', meaning: 'Antenna.' },
    { id: 'GM', code: null, name: 'Доброе утро', meaning: 'Good Morning.' },
    { id: 'GA', code: null, name: 'Добрый день', meaning: 'Good Afternoon.' },
    { id: 'GE', code: null, name: 'Добрый вечер', meaning: 'Good Evening.' },
    { id: 'DR', code: null, name: 'Дорогой', meaning: 'Dear — уважительное обращение.' },
    { id: 'FER', code: null, name: 'За', meaning: 'For — «за» (TNX FER CALL).' },
    { id: 'UR', code: null, name: 'Ваш', meaning: 'Your.' },
    { id: 'RST', code: null, name: 'Рапорт', meaning: 'Readability, Strength, Tone — 599 для CW.' },
    { id: 'HW', code: null, name: 'Как?', meaning: 'How — HW CPY? «как приняли?».' },
    { id: 'CPY', code: null, name: 'Копия', meaning: 'Copy — приём, копирование.' },
    { id: 'CUAGN', code: null, name: 'До встречи снова', meaning: 'See You Again.' },
    { id: 'HPE', code: null, name: 'Надеюсь', meaning: 'Hope.' },
    { id: 'OM', code: null, name: 'Старина', meaning: 'Old Man — дружеское обращение к радисту.' },
    { id: 'YL', code: null, name: 'Молодая леди', meaning: 'Young Lady — радистка.' },
    { id: 'XYL', code: null, name: 'Жена', meaning: 'Ex-Young Lady — супруга.' },
    { id: 'PWR', code: null, name: 'Мощность', meaning: 'Power — мощность передатчика.' },
    { id: 'RIG', code: null, name: 'Аппарат', meaning: 'Трансивер, радиостанция.' }
  ];

  /* ---------------- Сценарии радиообмена ----------------
     Порядок — от минимального обмена к расширенному. Сначала ученик
     осваивает короткую последовательность, затем добавляет детали. */
  const scenarios = [
    {
      id: 'minimum',
      title: 'Минимальное QSO',
      level: 'Старт',
      description: 'Самый короткий полноценный обмен: проверить частоту, вызвать, дать рапорт, подтвердить и попрощаться.',
      phrases: [
        { text: 'QRL? QRL? DE R1ABC', ru: 'Частота занята? Это R1ABC.' },
        { text: 'CQ CQ CQ DE R1ABC R1ABC K', ru: 'Общий вызов: всем, от R1ABC, приём.' },
        { text: 'R1ABC DE UA3XYZ UA3XYZ KN', ru: 'R1ABC, вас вызывает UA3XYZ. Отвечайте только вы.' },
        { text: 'UA3XYZ DE R1ABC UR RST 599 599 KN', ru: 'UA3XYZ, от R1ABC: ваш рапорт 599. Отвечайте только вы.' },
        { text: 'R1ABC DE UA3XYZ R UR RST 599 599 73 SK', ru: 'Принято, ваш рапорт 599, 73, конец связи.' }
      ]
    },
    {
      id: 'call',
      title: 'Проверка частоты и общий вызов',
      level: 'Базовый',
      description: 'Проверяем, свободна ли частота, и даём общий вызов CQ.',
      phrases: [
        { text: 'QRL? QRL? DE R1ABC', ru: 'Частота занята? Это R1ABC.' },
        { text: 'CQ CQ CQ DE R1ABC R1ABC K', ru: 'Общий вызов: всем, от R1ABC, приём.' },
        { text: 'R1ABC DE UA3XYZ UA3XYZ KN', ru: 'Ответ на вызов: R1ABC, вас вызывает UA3XYZ. Отвечайте только вы.' }
      ]
    },
    {
      id: 'qso',
      title: 'Классическое QSO: рапорт, имя, QTH',
      level: 'Базовый',
      description: 'Стандартный обмен: идентификация в каждой передаче, рапорт RST, имя и QTH — по одному разу.',
      phrases: [
        { text: 'UA3XYZ DE R1ABC BT GM ES TNX FER CALL', ru: 'UA3XYZ, от R1ABC: доброе утро и спасибо за вызов.' },
        { text: 'UR RST IS 599 599 NAME IS IVAN QTH IS MOSCOW', ru: 'Ваш рапорт 599, меня зовут Иван, нахожусь в Москве.' },
        { text: 'HW CPY? UA3XYZ DE R1ABC KN', ru: 'Как приняли? UA3XYZ, от R1ABC. Отвечайте только вы.' },
        { text: 'R1ABC DE UA3XYZ R FB IVAN TNX FER RPRT', ru: 'R1ABC, от UA3XYZ: принято, отлично, Иван, спасибо за рапорт.' },
        { text: 'UR RST IS 579 579 NAME IS OLEG QTH IS TULA', ru: 'Ваш рапорт 579, меня зовут Олег, нахожусь в Туле.' },
        { text: 'HW CPY? R1ABC DE UA3XYZ KN', ru: 'Как приняли? R1ABC, от UA3XYZ. Отвечайте только вы.' },
        { text: 'UA3XYZ DE R1ABC R TNX OLEG 73 ES CUL', ru: 'Принято, спасибо, Олег, 73 и до встречи.' },
        { text: 'R1ABC DE UA3XYZ R 73 SK', ru: 'Принято, 73, конец связи.' }
      ]
    },
    {
      id: 'extended',
      title: 'Расширенное QSO: аппаратура и погода',
      level: 'Средний',
      description: 'После обязательных RST, NAME и QTH добавляем RIG, ANT, PWR и WX. Эти сведения передают один раз, если о них не спросили.',
      phrases: [
        { text: 'UA3XYZ DE R1ABC BT GM ES TNX FER CALL', ru: 'UA3XYZ, от R1ABC: доброе утро и спасибо за вызов.' },
        { text: 'UR RST IS 599 599 NAME IS IVAN QTH IS MOSCOW', ru: 'Ваш рапорт 599, меня зовут Иван, нахожусь в Москве.' },
        { text: 'RIG IS IC7300 ANT IS DIPOLE PWR IS 100W WX IS SUNNY TEMP 22C', ru: 'Аппарат IC7300, антенна диполь, мощность 100 Вт, погода солнечная, 22 градуса.' },
        { text: 'HW CPY? UA3XYZ DE R1ABC KN', ru: 'Как приняли? UA3XYZ, от R1ABC. Отвечайте только вы.' },
        { text: 'R1ABC DE UA3XYZ R FB IVAN UR RST IS 579 579', ru: 'R1ABC, от UA3XYZ: принято, отлично, Иван. Ваш рапорт 579.' },
        { text: 'NAME IS OLEG QTH IS TULA RIG IS FT891 ANT IS WIRE PWR IS 50W', ru: 'Меня зовут Олег, нахожусь в Туле, аппарат FT891, антенна верёвка, мощность 50 Вт.' },
        { text: 'HW CPY? R1ABC DE UA3XYZ KN', ru: 'Как приняли? R1ABC, от UA3XYZ. Отвечайте только вы.' },
        { text: 'UA3XYZ DE R1ABC R TNX OLEG 73 ES CUL', ru: 'Принято, спасибо, Олег, 73 и до встречи.' },
        { text: 'R1ABC DE UA3XYZ R 73 SK', ru: 'Принято, 73, конец связи.' }
      ]
    },
    {
      id: 'close',
      title: 'Завершение связи',
      level: 'Базовый',
      description: 'Благодарим за связь, желаем 73 и ставим SK.',
      phrases: [
        { text: 'UA3XYZ DE R1ABC BT TNX FER NICE QSO 73 ES HPE CUAGN', ru: 'Спасибо за приятную связь, 73 и надеюсь на новую встречу.' },
        { text: 'R1ABC DE UA3XYZ BT TNX ES 73 CUL', ru: 'Спасибо и 73, до встречи.' },
        { text: 'SK', ru: 'Конец связи.' }
      ]
    },
    {
      id: 'errors',
      title: 'Помехи, повторы и ошибки',
      level: 'Средний',
      description: 'Что передавать, если мешают, не расслышали или ошиблись.',
      phrases: [
        { text: 'QRM QRM PSE QSY 14020 AR', ru: 'Мешают станции, пожалуйста, перейдите на 14020, конец передачи.' },
        { text: 'RPT RPT PSE', ru: 'Повторите, пожалуйста.' },
        { text: 'HH R1ABC R1ABC', ru: 'Ошибка: передаю позывной заново.' },
        { text: 'AS AS QRX 5', ru: 'Подождите, вызову через 5 минут.' },
        { text: 'QSB QSB UR SIGS FADING', ru: 'Ваши сигналы замирают.' }
      ]
    },
    {
      id: 'contest',
      title: 'Контест: короткий обмен',
      level: 'Продвинутый',
      description: 'Скоростной обмен рапортом и номером связи. NAME и QTH в контесте не передают.',
      phrases: [
        { text: 'CQ TEST DE R1ABC R1ABC TEST', ru: 'Общий вызов в контесте.' },
        { text: 'R1ABC DE UA3XYZ 599 042', ru: 'Ответ: от UA3XYZ, рапорт 599, номер связи 042.' },
        { text: 'UA3XYZ DE R1ABC R 599 001 TU', ru: 'Принято: рапорт 599, номер 001, спасибо.' },
        { text: 'R1ABC DE UA3XYZ TU 73 SK', ru: 'Спасибо, 73, конец связи.' }
      ]
    },
    {
      id: 'chat',
      title: 'Погода, антенна, аппаратура',
      level: 'Средний',
      description: 'Свободная беседа: погода, антенна, мощность, QSL.',
      phrases: [
        { text: 'WX IS SUNNY TEMP 22C', ru: 'Погода солнечная, температура 22 градуса.' },
        { text: 'ANT IS DIPOLE PWR 100W', ru: 'Антенна — диполь, мощность 100 Вт.' },
        { text: 'FB OM ES TNX FER INFO', ru: 'Отлично, старина, спасибо за информацию.' },
        { text: 'QSL VIA BUREAU 73', ru: 'QSL через бюро, 73.' }
      ]
    }
  ];

  /* ---------------- Диалоги QSO для режима 5 ----------------
     Шаблоны с переменными: {aCall}, {bCall}, {aName}, {bName}, {aQth},
     {bQth}, {aRst}, {bRst}, {aRig}, {bRig}, {aAnt}, {bAnt}, {aPwr},
     {bPwr}, {aWx}, {bWx}, {aSerial}, {bSerial}.
     repeat: once — один раз за QSO, over — в каждой передаче, end — только в конце. */
  const qsoTemplates = [
    {
      id: 'minimum',
      title: 'Минимальное QSO',
      level: 'Старт',
      description: 'Короткая последовательность, которой достаточно для первой связи и передачи главного.',
      defaults: {
        aCall: 'R1ABC', bCall: 'UA3XYZ', aRst: '599', bRst: '599',
        aSerial: '001', bSerial: '042'
      },
      steps: [
        { from: 'a', phase: 'Проверка частоты', repeat: 'once', text: 'QRL? QRL? DE {aCall}',
          ru: 'Частота занята? Это {aCall}.',
          note: 'Проверка частоты — один раз перед вызовом. В следующих передачах QRL? не повторяют.' },
        { from: 'a', phase: 'Вызов', repeat: 'once', text: 'CQ CQ CQ DE {aCall} {aCall} K',
          ru: 'Общий вызов: всем, от {aCall}, приём.',
          note: 'CQ звучит только до установления связи. После ответа корреспондента CQ больше не передают.' },
        { from: 'b', phase: 'Ответ', repeat: 'over', text: '{aCall} DE {bCall} {bCall} KN',
          ru: '{aCall}, вас вызывает {bCall}. Отвечайте только вы.',
          note: '«[позывной адресата] DE [ваш позывной]» — обязательная идентификация: до DE — кому отвечаете, после DE — от кого. Она повторяется в начале каждой передачи. KN ставят, когда ответ нужен только этой станции.' },
        { from: 'a', phase: 'Установление связи', repeat: 'over', text: '{bCall} DE {aCall} UR RST {aRst} {aRst} KN',
          ru: '{bCall}, от {aCall}: ваш рапорт {aRst}. Отвечайте только вы.',
          note: 'Позывные и приглашение KN повторяются в каждой передаче. Рапорт RST передают один раз — в следующих сообщениях его не дублируют без просьбы.' },
        { from: 'b', phase: 'Завершение', repeat: 'end', text: '{aCall} DE {bCall} R UR RST {bRst} {bRst} 73 SK',
          ru: 'Принято, ваш рапорт {bRst}, 73, конец связи.',
          note: '73 и SK — только в самом конце. После SK связь закрыта, новых сообщений в этом QSO нет.' }
      ]
    },
    {
      id: 'standard',
      title: 'Стандартное QSO',
      level: 'Базовый',
      description: 'Полный обмен по правилам: идентификация, RST, имя, QTH, подтверждение приёма и завершение.',
      defaults: {
        aCall: 'R1ABC', bCall: 'UA3XYZ',
        aName: 'ИВАН', bName: 'ОЛЕГ', aQth: 'МОСКВА', bQth: 'ТУЛА',
        aRst: '599', bRst: '579', aSerial: '001', bSerial: '042'
      },
      steps: [
        { from: 'a', phase: 'Проверка частоты', repeat: 'once', text: 'QRL? QRL? DE {aCall}',
          ru: 'Частота занята? Это {aCall}.',
          note: 'QRL? — один раз перед вызовом, не в каждой передаче.' },
        { from: 'a', phase: 'Вызов', repeat: 'once', text: 'CQ CQ CQ DE {aCall} {aCall} K',
          ru: 'Общий вызов: всем, от {aCall}, приём.',
          note: 'CQ — только до установления связи. После ответа он больше не нужен.' },
        { from: 'b', phase: 'Ответ', repeat: 'over', text: '{aCall} DE {bCall} {bCall} KN',
          ru: '{aCall}, вас вызывает {bCall}. Отвечайте только вы.',
          note: 'Позывные в начале каждой передачи — обязательны. Это то, что повторяют всегда.' },
        { from: 'a', phase: 'Установление связи', repeat: 'over', text: '{bCall} DE {aCall} BT GM ES TNX FER CALL',
          ru: '{bCall}, от {aCall}: доброе утро и спасибо за вызов.',
          note: 'BT отделяет вступление от данных. Приветствие и благодарность не повторяют в следующих сообщениях.' },
        { from: 'a', phase: 'Обмен информацией', repeat: 'once', text: 'UR RST IS {aRst} {aRst} NAME IS {aName} QTH IS {aQth}',
          ru: 'Ваш рапорт {aRst}. Меня зовут {aName}, нахожусь в {aQth}.',
          note: 'RST, NAME и QTH передают один раз. В следующих передачах их не повторяют, если корреспондент не попросил.' },
        { from: 'a', phase: 'Проверка приёма', repeat: 'over', text: 'HW CPY? {bCall} DE {aCall} KN',
          ru: 'Как приняли? {bCall}, от {aCall}. Отвечайте только вы.',
          note: 'HW CPY? задают один раз, пока не получат подтверждение. Позывные и KN — снова в конце передачи.' },
        { from: 'b', phase: 'Подтверждение', repeat: 'over', text: '{aCall} DE {bCall} R FB {aName} TNX FER RPRT',
          ru: '{aCall}, от {bCall}: принято, отлично, {aName}, спасибо за рапорт.',
          note: 'R и FB — подтверждение. Повторять имя {aName} в каждой передаче не нужно: оно уже прозвучало.' },
        { from: 'b', phase: 'Обмен информацией', repeat: 'once', text: 'UR RST IS {bRst} {bRst} NAME IS {bName} QTH IS {bQth}',
          ru: 'Ваш рапорт {bRst}. Меня зовут {bName}, нахожусь в {bQth}.',
          note: 'Ответные RST, NAME и QTH — тоже один раз. Это сведения для лога, а не часть каждой передачи.' },
        { from: 'b', phase: 'Проверка приёма', repeat: 'over', text: 'HW CPY? {aCall} DE {bCall} KN',
          ru: 'Как приняли? {aCall}, от {bCall}. Отвечайте только вы.',
          note: 'Последний HW CPY? перед завершением. Позывные в начале, KN в конце.' },
        { from: 'a', phase: 'Завершение', repeat: 'end', text: '{bCall} DE {aCall} R TNX {bName} 73 ES CUL',
          ru: 'Принято, спасибо, {bName}, 73 и до встречи.',
          note: '73 и CUL — только при завершении. После них остаётся поставить SK.' },
        { from: 'b', phase: 'Завершение', repeat: 'end', text: '{aCall} DE {bCall} R 73 SK',
          ru: 'Принято, 73, конец связи.',
          note: 'SK — финальная точка QSO. После него в этой связи ничего не передают.' }
      ]
    },
    {
      id: 'extended',
      title: 'Расширенное QSO',
      level: 'Средний',
      description: 'Стандартный обмен плюс аппаратура, антенна, мощность и погода. Дополнительные сведения передают один раз.',
      defaults: {
        aCall: 'R1ABC', bCall: 'UA3XYZ',
        aName: 'ИВАН', bName: 'ОЛЕГ', aQth: 'МОСКВА', bQth: 'ТУЛА',
        aRst: '599', bRst: '579',
        aRig: 'IC7300', bRig: 'FT891', aAnt: 'DIPOLE', bAnt: 'WIRE',
        aPwr: '100W', bPwr: '50W', aWx: 'SUNNY 22C', bWx: 'CLOUDY 18C',
        aSerial: '001', bSerial: '042'
      },
      steps: [
        { from: 'a', phase: 'Проверка частоты', repeat: 'once', text: 'QRL? QRL? DE {aCall}',
          ru: 'Частота занята? Это {aCall}.',
          note: 'QRL? — один раз перед вызовом.' },
        { from: 'a', phase: 'Вызов', repeat: 'once', text: 'CQ CQ CQ DE {aCall} {aCall} K',
          ru: 'Общий вызов: всем, от {aCall}, приём.',
          note: 'CQ — только до ответа корреспондента.' },
        { from: 'b', phase: 'Ответ', repeat: 'over', text: '{aCall} DE {bCall} {bCall} KN',
          ru: '{aCall}, вас вызывает {bCall}. Отвечайте только вы.',
          note: 'Позывные в начале каждой передачи повторяются всегда.' },
        { from: 'a', phase: 'Установление связи', repeat: 'over', text: '{bCall} DE {aCall} BT GM ES TNX FER CALL',
          ru: '{bCall}, от {aCall}: доброе утро и спасибо за вызов.',
          note: 'Приветствие — один раз, в начале QSO.' },
        { from: 'a', phase: 'Обмен информацией', repeat: 'once', text: 'UR RST IS {aRst} {aRst} NAME IS {aName} QTH IS {aQth}',
          ru: 'Ваш рапорт {aRst}. Меня зовут {aName}, нахожусь в {aQth}.',
          note: 'Обязательный минимум: RST, NAME, QTH. Только один раз.' },
        { from: 'a', phase: 'Дополнительно', repeat: 'once', text: 'RIG IS {aRig} ANT IS {aAnt} PWR IS {aPwr} WX IS {aWx}',
          ru: 'Аппарат {aRig}, антенна {aAnt}, мощность {aPwr}, погода {aWx}.',
          note: 'RIG, ANT, PWR и WX — необязательные сведения. Передают один раз; в следующих сообщениях не повторяют.' },
        { from: 'a', phase: 'Проверка приёма', repeat: 'over', text: 'HW CPY? {bCall} DE {aCall} KN',
          ru: 'Как приняли? {bCall}, от {aCall}. Отвечайте только вы.',
          note: 'Позывные и KN — в каждой передаче.' },
        { from: 'b', phase: 'Подтверждение', repeat: 'over', text: '{aCall} DE {bCall} R FB {aName} TNX FER RPRT',
          ru: '{aCall}, от {bCall}: принято, отлично, {aName}, спасибо за рапорт.',
          note: 'Подтверждение приёма. Имя уже прозвучало — повторять его в каждой передаче не нужно.' },
        { from: 'b', phase: 'Обмен информацией', repeat: 'once', text: 'UR RST IS {bRst} {bRst} NAME IS {bName} QTH IS {bQth}',
          ru: 'Ваш рапорт {bRst}. Меня зовут {bName}, нахожусь в {bQth}.',
          note: 'Ответные RST, NAME, QTH — один раз.' },
        { from: 'b', phase: 'Дополнительно', repeat: 'once', text: 'RIG IS {bRig} ANT IS {bAnt} PWR IS {bPwr} WX IS {bWx}',
          ru: 'Аппарат {bRig}, антенна {bAnt}, мощность {bPwr}, погода {bWx}.',
          note: 'Ответные RIG, ANT, PWR, WX — тоже один раз.' },
        { from: 'b', phase: 'Проверка приёма', repeat: 'over', text: 'HW CPY? {aCall} DE {bCall} KN',
          ru: 'Как приняли? {aCall}, от {bCall}. Отвечайте только вы.',
          note: 'Позывные в начале, KN в конце.' },
        { from: 'a', phase: 'Завершение', repeat: 'end', text: '{bCall} DE {aCall} R TNX {bName} 73 ES CUL',
          ru: 'Принято, спасибо, {bName}, 73 и до встречи.',
          note: '73 и CUL — только при завершении.' },
        { from: 'b', phase: 'Завершение', repeat: 'end', text: '{aCall} DE {bCall} R 73 SK',
          ru: 'Принято, 73, конец связи.',
          note: 'SK — финальная точка. После него связь закрыта.' }
      ]
    },
    {
      id: 'contest',
      title: 'Контест: короткий обмен',
      level: 'Продвинутый',
      description: 'Самый короткий обмен в контесте: только позывные, рапорт и номер связи. Без имени и QTH.',
      defaults: {
        aCall: 'R1ABC', bCall: 'UA3XYZ', aRst: '599', bRst: '599',
        aSerial: '001', bSerial: '042'
      },
      steps: [
        { from: 'a', phase: 'Вызов', repeat: 'once', text: 'CQ TEST DE {aCall} {aCall} TEST',
          ru: 'Общий вызов в контесте: это {aCall}.',
          note: 'В контесте CQ TEST звучит до ответа. QRL? обычно не передают: частоту занимают сразу.' },
        { from: 'b', phase: 'Ответ', repeat: 'over', text: '{aCall} DE {bCall} {bRst} {bSerial}',
          ru: '{aCall}, от {bCall}: рапорт {bRst}, номер {bSerial}.',
          note: 'Вместо RST/NAME/QTH — только рапорт и номер. Позывные — в каждой передаче.' },
        { from: 'a', phase: 'Подтверждение', repeat: 'over', text: '{bCall} DE {aCall} R {aRst} {aSerial} TU',
          ru: '{bCall}, от {aCall}: принято, рапорт {aRst}, номер {aSerial}, спасибо.',
          note: 'R и TU подтверждают обмен. Имя и QTH не передают вообще.' },
        { from: 'b', phase: 'Завершение', repeat: 'end', text: '{aCall} DE {bCall} TU 73 SK',
          ru: '{aCall}, от {bCall}: спасибо, 73, конец связи.',
          note: '73 и SK — только в конце. После SK контестный обмен завершён.' }
      ]
    }
  ];

  /* ---------------- Программа обучения ----------------
     Каждый блок (буквы, цифры, знаки, сигналы, Q-коды, сокращения)
     изучается отдельно: в урок не попадают знаки из соседних блоков.
     Внутри блока — не более 4 новых знаков за урок. */

  /* Быстрый доступ id -> запись */
  const all = [];
  letters.forEach(function (e) { e.category = 'letters'; all.push(e); });
  digits.forEach(function (e) { e.category = 'digits'; all.push(e); });
  punctuation.forEach(function (e) { e.category = 'punctuation'; all.push(e); });
  prosigns.forEach(function (e) { e.category = 'prosigns'; all.push(e); });
  qcodes.forEach(function (e) { e.category = 'qcodes'; all.push(e); });
  abbreviations.forEach(function (e) { e.category = 'abbreviations'; all.push(e); });
  all.forEach(function (e) { e.id = e.id; });

  const byId = {};
  all.forEach(function (e) {
    if (!byId[e.id]) byId[e.id] = e;
    else byId[e.category + ':' + e.id] = e;
  });

  const categories = [
    { key: 'letters', title: 'Буквы', hint: 'латиница и кириллица', count: letters.length },
    { key: 'digits', title: 'Цифры', hint: '0–9', count: digits.length },
    { key: 'punctuation', title: 'Знаки препинания', hint: '. , ? ! : ; и другие', count: punctuation.length },
    { key: 'prosigns', title: 'Процедурные сигналы', hint: 'AR, SK, BT, K…', count: prosigns.length },
    { key: 'qcodes', title: 'Q-коды', hint: 'QRL, QTH, QSY…', count: qcodes.length },
    { key: 'abbreviations', title: 'Служебные сокращения', hint: 'CQ, DE, 73…', count: abbreviations.length }
  ];

  /* ---------------- Уроки ---------------- */
  const stageTitles = {
    letters: 'Буквы',
    digits: 'Цифры',
    punctuation: 'Знаки препинания',
    prosigns: 'Процедурные сигналы',
    qcodes: 'Q-коды',
    abbreviations: 'Служебные сокращения',
    mixed: 'Смешанный блок'
  };

  const listsByCategory = {
    letters: letters, digits: digits, punctuation: punctuation,
    prosigns: prosigns, qcodes: qcodes, abbreviations: abbreviations
  };

  const lessons = [];
  const courseCategoryOrder = [
    { key: 'letters', order: ['E', 'T', 'A', 'N', 'I', 'M', 'S', 'O', 'R', 'D', 'U', 'K',
      'G', 'W', 'P', 'L', 'V', 'Z', 'B', 'H', 'C', 'J', 'F', 'Q', 'Y', 'X', 'CH', 'SH',
      'YU', 'YA', 'EH', 'HARD'] },
    { key: 'digits', order: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] },
    { key: 'punctuation', order: ['.', ',', '?', '!', ':', ';', '/', '=', '-', "'", '"', '@',
      '(', ')', '_', '+', '$', '&'] },
    { key: 'prosigns', order: ['AR', 'SK', 'BT', 'K', 'KN', 'AS', 'HH', 'SOS', 'CL',
      'KA', 'VE', 'IMI', 'BK'] },
    { key: 'qcodes', order: ['QRL', 'QRZ', 'QTH', 'QSL', 'QRM', 'QRN', 'QSB', 'QSY', 'QRT',
      'QRS', 'QRQ', 'QRO', 'QRP', 'QRX', 'QRV', 'QSK', 'QSO', 'QSP', 'QTC', 'QTR',
      'QRA', 'QRG', 'QRK', 'QRU', 'QOD'] },
    { key: 'abbreviations', order: ['CQ', 'DE', 'R', 'PSE', 'TNX', 'TU', 'RPT', 'AGN', 'ES', 'FB',
      'CUL', '73', '88', 'WX', 'NAME', 'OP', 'ANT', 'GM', 'GA', 'GE', 'DR', 'FER', 'UR',
      'RST', 'HW', 'CPY', 'CUAGN', 'HPE', 'OM', 'YL', 'XYL', 'PWR', 'RIG'] }
  ];
  courseCategoryOrder.forEach(function (group) {
    const list = group.order.map(function (id) {
      return listsByCategory[group.key].filter(function (e) { return e.id === id; })[0];
    }).filter(Boolean);
    for (let i = 0; i < list.length; i += 4) {
      const entries = list.slice(i, i + 4);
      lessons.push({
        id: 'l' + (lessons.length + 1),
        index: lessons.length,
        stage: group.key,
        stageTitle: stageTitles[group.key],
        title: 'Урок ' + (lessons.length + 1),
        newIds: entries.map(function (e) { return group.key + ':' + e.id; }),
        newEntries: entries
      });
    }
  });

  /* ---------------- Таблицы кодов ---------------- */
  const baseCode = {};
  letters.forEach(function (e) { baseCode[e.id] = e.code; });
  digits.forEach(function (e) { baseCode[e.id] = e.code; });

  function codeOf(entry, alphabet) {
    if (!entry) return '';
    if (entry.latinCode || entry.cyrCode) {
      if (alphabet === 'cyr' && entry.cyrCode) return entry.cyrCode;
      if (entry.latinCode) return entry.latinCode;
    }
    if (entry.code) return entry.code;
    // Сокращения и Q-коды складываются из кодов отдельных букв и цифр
    return String(entry.id).split('').map(function (ch) {
      return baseCode[ch] || '';
    }).join('');
  }

  function labelOf(entry, alphabet) {
    if (!entry) return '';
    if (entry.category === 'letters') {
      if (alphabet === 'cyr') return entry.cyr || entry.latin || entry.id;
      return entry.latin || entry.cyr || entry.id;
    }
    if (entry.category === 'punctuation') {
      if (alphabet === 'cyr') return entry.cyr || entry.latin || entry.label || entry.id;
      return entry.latin || entry.cyr || entry.label || entry.id;
    }
    return entry.label || entry.id;
  }

  // Отрезки для передачи: Q-коды и сокращения идут по буквам, prosigns — слитно
  function partsOf(entry, alphabet) {
    if (!entry) return [];
    if (entry.parts && entry.parts.length) return entry.parts.slice();
    if (entry.category === 'qcodes' || entry.category === 'abbreviations') {
      return String(entry.id).split('').map(function (ch) {
        return baseCode[ch] || '';
      }).filter(Boolean);
    }
    const code = codeOf(entry, alphabet);
    return code ? [code] : [];
  }

  const codeToEntry = {};
  // Порядок важен: процедурные сигналы имеют приоритет при распознавании
  [punctuation, letters, digits, abbreviations, qcodes, prosigns].forEach(function (list) {
    list.forEach(function (e) {
      if (!e.code) return;
      codeToEntry[e.code] = e;
    });
  });
  // ..--.. — это и знак «?», и процедурный IMI. В свободном тексте
  // распознаём его как «?», иначе переданный вопрос читался бы как IMI.
  punctuation.forEach(function (e) {
    if (e.code === '..--..') codeToEntry[e.code] = e;
  });

  // Кириллический вариант распознавания: те же коды, но русские знаки
  // препинания (·−·−·− = запятая, −−··−− = восклицание, ...... = точка).
  const codeToEntryCyr = Object.assign({}, codeToEntry);
  punctuation.forEach(function (e) {
    if (e.cyrCode) codeToEntryCyr[e.cyrCode] = e;
  });

  function entryByCode(code, alphabet) {
    if (!code) return null;
    const map = alphabet === 'cyr' ? codeToEntryCyr : codeToEntry;
    return map[code] || null;
  }

  const entryCode = {};
  all.forEach(function (e) { entryCode[e.id] = codeOf(e); });

  function normalizeText(text) {
    return String(text || '')
      .toUpperCase()
      .replace(/Ё/g, 'Е')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function findById(id) {
    for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function textCode(text) {
    // Код для произвольной строки (без пробелов) — посимвольно
    return String(text || '').toUpperCase().split('').map(function (ch) {
      const e = byId[ch] || (ch === 'Ё' ? byId['Е'] : null);
      return e && e.code ? e.code : null;
    });
  }

  function entryFor(id, category) {
    if (category && listsByCategory[category]) {
      const found = listsByCategory[category].filter(function (e) { return e.id === id; })[0];
      if (found) return found;
    }
    for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  window.MORSE_DATA = {
    letters: letters,
    digits: digits,
    punctuation: punctuation,
    punctuationPairs: punctuationPairs,
    prosigns: prosigns,
    referenceProsigns: referenceProsigns,
    qcodes: qcodes,
    abbreviations: abbreviations,
    scenarios: scenarios,
    qsoTemplates: qsoTemplates,
    lessons: lessons,
    categories: categories,
    all: all,
    byId: byId,
    codeToEntry: codeToEntry,
    codeToEntryCyr: codeToEntryCyr,
    entryByCode: entryByCode,
    entryCode: entryCode,
    stageTitles: stageTitles,
    codeOf: codeOf,
    labelOf: labelOf,
    partsOf: partsOf,
    entryFor: entryFor,
    findById: findById,
    normalizeText: normalizeText,
    textCode: textCode
  };
})();
