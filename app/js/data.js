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
    { id: 'AS', label: 'AS', code: '.-...', name: 'Подождите', meaning: 'Подождите около 10 секунд. Дольше — AS2 / AS5 или QRX.', mnemRu: 'э-СЕКОНД' },
    { id: 'HH', label: 'HH', code: '........', name: 'Ошибка', meaning: '8 точек: «я передал неверно, следите за исправлением».', mnemRu: 'ХЕ-ви ХЕ-дейк' },
    { id: 'SOS', label: 'SOS', code: '...---...', name: 'Сигнал бедствия', meaning: 'Только при непосредственной угрозе жизни или судну.', mnemRu: 'СЭЙВ ОУР СОЛЗ' },
    { id: 'CL', label: 'CL', code: '-.-..-..', name: 'Ухожу из эфира', meaning: 'Clear — закрываю станцию.', mnemRu: 'КЛИР' }
  ];

  /* ---------------- Процедурные сигналы для справочника ----------------
     Полная таблица по материалам ProSigns.md. CQ, DE и CL передаются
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
      meaning: '«Подождите, я отвлёкся». Например, ответили другой станции или нужна пауза. Если пауза затянется (по ITU — больше десяти минут), надо сказать причину и срок.' },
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
    { id: 'CL', label: 'CL', code: '-.-. .-..', parts: ['-.-.', '.-..'], name: 'Ухожу из эфира (Clear)',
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
    { id: 'QTR', code: '--.-.-..-.-.', question: 'Который час?', answer: 'Точное время...', name: 'Точное время', meaning: 'Time.' }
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
    { id: 'BK', code: null, name: 'Прерывание', meaning: 'Break — «разрешите вставить слово».' },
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

  /* ---------------- Сценарии радиообмена ---------------- */
  const scenarios = [
    {
      id: 'call',
      title: 'Проверка частоты и общий вызов',
      level: 'Базовый',
      description: 'Проверяем, свободна ли частота, и даём общий вызов CQ.',
      phrases: [
        { text: 'QRL? QRL?', ru: 'Частота занята?' },
        { text: 'CQ CQ CQ DE R1ABC R1ABC K', ru: 'Общий вызов: всем, от R1ABC, приём.' },
        { text: 'R1ABC DE UA3XYZ UA3XYZ K', ru: 'Ответ на вызов: R1ABC, вас вызывает UA3XYZ.' }
      ]
    },
    {
      id: 'qso',
      title: 'Классическое QSO: рапорт, имя, QTH',
      level: 'Базовый',
      description: 'Полный обмен по правилам: RST, NAME, QTH, вопрос HW CPY?.',
      phrases: [
        { text: 'UA3XYZ DE R1ABC BT GM ES TNX FER CALL', ru: 'UA3XYZ, от R1ABC: доброе утро и спасибо за вызов.' },
        { text: 'UR RST IS 599 599 NAME IS IVAN QTH IS MOSCOW', ru: 'Ваш рапорт 599, меня зовут Иван, нахожусь в Москве.' },
        { text: 'HW CPY? UA3XYZ DE R1ABC K', ru: 'Как приняли? UA3XYZ, от R1ABC, приём.' },
        { text: 'R1ABC DE UA3XYZ BT GM IVAN TNX FER RPRT', ru: 'R1ABC, от UA3XYZ: доброе утро, Иван, спасибо за рапорт.' },
        { text: 'UR RST IS 579 579 NAME IS OLEG QTH IS TULA', ru: 'Ваш рапорт 579, меня зовут Олег, нахожусь в Туле.' },
        { text: 'HW CPY? R1ABC DE UA3XYZ K', ru: 'Как приняли? R1ABC, от UA3XYZ, приём.' }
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
      description: 'Скоростной обмен рапортом и номером связи.',
      phrases: [
        { text: 'CQ TEST DE R1ABC TEST', ru: 'Общий вызов в контесте.' },
        { text: 'UA3XYZ DE R1ABC BT 599 001', ru: 'Рапорт 599, номер связи 001.' },
        { text: 'R1ABC DE UA3XYZ BT 599 042 TU', ru: 'Рапорт 599, номер 042, спасибо.' },
        { text: 'R1ABC DE UA3XYZ KN', ru: 'Только вы, UA3XYZ, отвечайте.' }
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

  /* ---------------- Программа обучения (по 4 новых знака) ----------------
     Порядок знаков задаётся одним списком и нарезается по 4 знака на урок.
     116 знаков дают ровно 29 уроков по 4 новых знака. */
  const courseOrder = [
    /* Буквы */
    'E', 'T', 'A', 'N', 'I', 'M', 'S', 'O', 'R', 'D', 'U', 'K', 'G', 'W', 'P', 'L',
    'V', 'Z', 'B', 'H', 'C', 'J', 'F', 'Q', 'Y', 'X', 'CH', 'SH', 'YU', 'YA', 'EH', 'HARD',
    /* Цифры */
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
    /* Знаки препинания */
    '.', ',', '?', '!', ':', ';', '/', '=', '-', "'", '"', '@', '(', ')', '_', '+', '$', '&',
    /* Процедурные сигналы */
    'AR', 'SK', 'BT', 'KN', 'AS', 'HH', 'SOS', 'CL',
    /* Q-коды */
    'QRL', 'QRM', 'QRN', 'QRS', 'QRQ', 'QRT', 'QRX', 'QRZ', 'QSB', 'QSL', 'QSY', 'QTH', 'QRO', 'QRP', 'QTR',
    /* Служебные сокращения */
    'CQ', 'DE', 'PSE', 'TNX', 'TU', 'RPT', 'AGN', 'ES', 'FB', 'CUL', '73', '88', 'WX', 'NAME', 'OP',
    'ANT', 'BK', 'GM', 'GA', 'GE', 'DR', 'FER', 'UR', 'RST', 'HW', 'CPY', 'CUAGN', 'HPE', 'OM', 'YL',
    'XYL', 'PWR', 'RIG'
  ];
  const lessonPlan = [];
  for (let i = 0; i < courseOrder.length; i += 4) {
    lessonPlan.push(courseOrder.slice(i, i + 4));
  }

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
  lessonPlan.forEach(function (ids, index) {
    const entries = ids.map(function (id) {
      return byId[id] || all.filter(function (e) { return e.id === id; })[0];
    }).filter(Boolean);
    const cats = {};
    entries.forEach(function (e) { cats[e.category] = true; });
    const stage = Object.keys(cats).length === 1 ? entries[0].category : 'mixed';
    lessons.push({
      id: 'l' + (index + 1),
      index: index,
      stage: stage,
      stageTitle: stageTitles[stage],
      title: 'Урок ' + (index + 1),
      newIds: entries.map(function (e) { return e.id; }),
      newEntries: entries
    });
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
