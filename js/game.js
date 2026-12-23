/* ============================================================
   ШАРАГА — игровая логика
   ============================================================ */

(function () {
  'use strict';

  /* ================= КОНСТАНТЫ ================= */

  var LOCATIONS = [
    { name: '🚬 Курилка за углом',      from: 1,  to: 15, cls: 'loc-smoke'   },
    { name: '🍲 Столовка с котлетами',  from: 16, to: 32, cls: 'loc-canteen' },
    { name: '🔧 Кабинет строгого трудовика', from: 33, to: 50, cls: 'loc-shop' },
    { name: '🎓 Деканат и Экзамен',     from: 51, to: 66, cls: 'loc-decanat' }
  ];
  var MAX_LEVEL = 66;
  var QUESTIONS_PER_LEVEL = 5;
  var PASS_THRESHOLD = 4;       // нужно правильных ответов из 5
  var DAILY_QUESTIONS = 10;
  var DAILY_PASS = 7;           // зачёт с 7 правильных из 10
  var RETRY_COST = 50;          // цена пересдачи вопроса в бесконечной сессии

  var GREETINGS = [
    'Ну что, студент, готовы хвосты сдавать?',
    'Опять с пыльных полок библиотеки? Садись, отвечать!',
    'Сегодня я добрый. Пользуйся, пока позволяю!',
    'Мобильники в сумку! Включаем мозг, он тут главный!',
    'Кто на пару не ходил — тот в моей игре отвечает дважды!',
    'Стипендию earns тот, кто мыслит! Поехали!',
    'Знаешь ответ — молчи. Не знаешь — тем более молчи… шучу, отвечай!'
  ].map(function (s) { return s.replace('earns', 'зарабатывает'); });

  var SCOLDS = [
    'Эх… Двойка! И не спорь!',
    'ВНИМАНИЕ! Отчисление маячит на горизонте!',
    'Это что за ответ? В деканат! Немедленно!',
    'Садись, два. Мама узнает первой!',
    'Кто тебя выпустил из школы?!',
    'Даже староста знает, а ты нет?!',
    'Мой кот отвечает лучше. И он спит весь день!'
  ];

  var PRAISES = [
    'Правильно! Ну надо же, способный!',
    'Точно! Ставлю «+» в зачётку!',
    'Вот это да! Препод впечатлён!',
    'Верно! Держи плюшек от старосты!',
    'Ответ принят! Так и зна, что выучишь!'
  ].map(function (s) { return s.replace('зна', 'знал'); });

  /* ---------- РЮКЗАК И СНАРЯЖЕНИЕ: каталог вещей ----------
     Слоты: costume — Костюмы (статы + вид персонажа), gadget — Смекалка (урон),
     snack — HP, weapon — урон броска. minLevel — доступно с уровня.
     mini — миниатюра для кружка слота и карточек. */
  var SLOTS = [
    { id: 'costume', label: 'Костюмы',  title: '👕 Костюмы' },
    { id: 'gadget',  label: 'Гаджеты',  title: '🧠 Смекалка' },
    { id: 'snack',   label: 'Перекус',  title: '❤️ HP' },
    { id: 'weapon',  label: 'Оружие',   title: '⚔ Урон' }
  ];
  var DEFAULTS = { costume: 'skin_1', gadget: 'gadget_shpora', snack: 'snack_chay', weapon: 'weapon_airplane' };
  var ITEMS = {
    skin_1:            { slot: 'costume', name: 'Домашний прикид',            price: 0,    minLevel: 0, mini: 'assets/skin_1_cut.png' },
    skin_2:            { slot: 'costume', name: 'Потрёпанный первокурсник',   price: 150,  sm: 1, hp: 10, minLevel: 0, mini: 'assets/skin_2_cut.png' },
    skin_3:            { slot: 'costume', name: 'Синее худи',                 price: 400,  sm: 2, hp: 20, ft: 2, minLevel: 0, mini: 'assets/skin_3_cut.png' },
    skin_4:            { slot: 'costume', name: 'Парень с района',            price: 900,  sm: 3, hp: 35, ft: 4, minLevel: 3, mini: 'assets/skin_4_cut.png' },
    skin_5:            { slot: 'costume', name: 'Стильный старшекурсник',     price: 1800, sm: 5, hp: 55, ft: 7, minLevel: 5, mini: 'assets/skin_5_cut.png' },
    skin_6:            { slot: 'costume', name: 'Элитный отличник',           price: 1400,  sm: 5, hp: 60, ft: 5, minLevel: 4, mini: 'assets/skin_6_cut.png' },
    skin_7:            { slot: 'costume', name: 'Ботаник-заучка',             price: 2000,  sm: 6, hp: 70, ft: 6, minLevel: 5, mini: 'assets/skin_7_cut.png' },
    skin_8:            { slot: 'costume', name: 'Физкультурник',              price: 2700,  sm: 7, hp: 85, ft: 7, minLevel: 6, mini: 'assets/skin_8_cut.png' },
    skin_9:            { slot: 'costume', name: 'Практикант на заводе',       price: 3500,  sm: 8, hp: 100, ft: 8, minLevel: 7, mini: 'assets/skin_9_cut.png' },
    skin_10:           { slot: 'costume', name: 'Неформал с общаги',          price: 4500,  sm: 10, hp: 115, ft: 9, minLevel: 8, mini: 'assets/skin_10_cut.png' },
    skin_11:           { slot: 'costume', name: 'Мажор-бизнесмен',            price: 5800,  sm: 12, hp: 135, ft: 11, minLevel: 9, mini: 'assets/skin_11_cut.png' },
    skin_12:           { slot: 'costume', name: 'Магистр академии',           price: 7200,  sm: 14, hp: 155, ft: 12, minLevel: 10, mini: 'assets/skin_12_cut.png' },
    skin_13:           { slot: 'costume', name: 'Дед Мороз из общаги',        price: 9000,  sm: 16, hp: 175, ft: 14, minLevel: 11, mini: 'assets/skin_13_cut.png' },
    skin_14:           { slot: 'costume', name: 'Шеф-повар столовки',         price: 11000, sm: 18, hp: 200, ft: 15, minLevel: 12, mini: 'assets/skin_14_cut.png' },
    skin_15:           { slot: 'costume', name: 'Хакер-айтишник',             price: 13500, sm: 21, hp: 225, ft: 17, minLevel: 13, mini: 'assets/skin_15_cut.png' },
    skin_16:           { slot: 'costume', name: 'Военная кафедра',            price: 16500, sm: 24, hp: 250, ft: 18, minLevel: 14, mini: 'assets/skin_16_cut.png' },
    skin_17:           { slot: 'costume', name: 'Призыватель Халявы',         price: 20000, sm: 28, hp: 280, ft: 20, minLevel: 15, mini: 'assets/skin_17_cut.png' },
    skin_18:           { slot: 'costume', name: 'Супергерой Шараги',          price: 25000, sm: 33, hp: 320, ft: 25, minLevel: 16, mini: 'assets/skin_18_cut.png' },
    gadget_shpora:     { slot: 'gadget',   name: 'Бумажная шпора-гармошка',   ico: '📝', price: 0,    sm: 1, minLevel: 0 },
    gadget_kalkulyator:{ slot: 'gadget',   name: 'Инженерный калькулятор',    ico: '🔢', price: 250,  sm: 2, minLevel: 0 },
    gadget_chasy:      { slot: 'gadget',   name: 'Умные часы для списывания', ico: '⌚', price: 800,  sm: 4, minLevel: 4 },
    gadget_naushnik:   { slot: 'gadget',   name: 'Микронаушник-невидимка',    ico: '🎧', price: 2000, sm: 7, minLevel: 6 },
    snack_chay:        { slot: 'snack',    name: 'Чай в пластиковом стакане', ico: '🍵', price: 0,    hp: 10, minLevel: 0 },
    snack_sosiska:     { slot: 'snack',    name: 'Сосиска в тесте из буфета', ico: '🌭', price: 150,  hp: 25, minLevel: 0 },
    snack_kotleta:     { slot: 'snack',    name: 'Котлета с пюрешкой',        ico: '🍛', price: 400,  hp: 45, minLevel: 4 },
    snack_shaurma:     { slot: 'snack',    name: 'Двойная шаурма от Ашота',   ico: '🌯', price: 900,  hp: 80, minLevel: 6 },
    weapon_airplane:   { slot: 'weapon',   name: 'Бумажный самолётик',         ico: '✈️', price: 0,    dmg: 1,  emoji: '✈️', minLevel: 0 },
    weapon_ogryzok:    { slot: 'weapon',   name: 'Огрызок яблока',             ico: '🍎', price: 200,  dmg: 3,  emoji: '🍎', minLevel: 0 },
    weapon_uchebnik:   { slot: 'weapon',   name: 'Учебник высшей математики',  ico: '📕', price: 600,  dmg: 5,  emoji: '📕', minLevel: 0 },
    weapon_ozhegov:    { slot: 'weapon',   name: 'Тяжёлый словарь Ожегова',    ico: '📘', price: 1500, dmg: 8,  emoji: '📘', minLevel: 4 },
    weapon_voinaimir:  { slot: 'weapon',   name: 'Том «Войны и Мира»',         ico: '📚', price: 2500, dmg: 12, emoji: '📚', minLevel: 6 }
  };

  /* ---------- Соперники для Разборок ---------- */
  var ENEMIES = [
    { name: 'Двоечник Вася', hp: 120, dmg: 30, armor: 0, reward: 250, rep: 25,
      emoji: '🧦', plate: '#7a5a3a', img: 'assets/enemy_nerd_cut.png',
      title: 'Первак-хулиган' },
    { name: 'Староста Лена', hp: 150, dmg: 30, armor: 0, reward: 320, rep: 35,
      emoji: '📏', plate: '#2a6a94', img: 'assets/enemy_nerd_cut.png',
      title: 'Гордость курса' },
    { name: 'Мажор с 3-го курса', hp: 240, dmg: 45, armor: 2, reward: 500, rep: 60,
      emoji: '📱', plate: '#a07a1a', img: 'assets/enemy_nerd_cut.png',
      title: 'Сильный соперник · Папа заедет' },
    { name: 'Физрук', hp: 360, dmg: 60, armor: 5, reward: 500, rep: 100, boss: true,
      emoji: '🏋️', plate: '#8a2b0e', img: 'assets/enemy_coach_cut.png',
      title: 'БОСС · Скала деканата' }
  ];

  /* ---------- Характеристики героя ---------- */
  function heroStats() {
    var st = { sm: 0, hp: 0, ft: 0, dmg: 0 };
    for (var slot in state.equipped) {
      var it = ITEMS[state.equipped[slot]];
      if (!it) continue;
      st.sm += it.sm || 0;
      st.hp += it.hp || 0;
      st.ft += it.ft || 0;
      st.dmg += it.dmg || 0;
    }
    return st;
  }
  function heroMaxHp() { return 50 + heroStats().hp; }
  function heroDamage() { return 6 + heroStats().sm + heroStats().dmg; }
  function coinMult() { return 1 + 0.015 * heroStats().ft; } // Фарт: +1.5% стипендии за пункт

  /* ---------- Бустеры (временные усилители на 3 боя) ---------- */
  var BOOSTERS = {
    espresso:  { kind: 'combat', name: 'Двойной эспрессо',       ico: '☕', price: 120, uses: 3, desc: '+40% к урону броска в Разборках на 3 боя' },
    shield:    { kind: 'combat', name: 'Бронезачётка',           ico: '🛡️', price: 150, uses: 3, desc: '+50 HP щита в каждой дуэли на 3 боя' },
    critspora: { kind: 'combat', name: 'Секретная шпора',        ico: '📌', price: 200, uses: 3, desc: '+25% к шансу крита в Разборках на 3 боя' },
    coinpack:  { kind: 'farm',   name: 'Пятак под пятку',        ico: '🪙', price: 140, uses: 3, desc: '×1.5 к Стипендии за бои и уровни на 3 боя' },
    energy:    { kind: 'farm',   name: 'Энергетик Ботана',       ico: '⚡', price: 180, uses: 3, desc: '+5 секунд на ответ в дуэли на 3 боя' },
    dean:      { kind: 'farm',   name: 'Благословение Декана',   ico: '📜', price: 250, uses: 3, desc: '×2 к репутации за победы на 3 боя' }
  };

  function boosterActive(kind) { return !!(state.boosters && state.boosters[kind] && BOOSTERS[state.boosters[kind].id]); }
  function boosterMult() {
    var m = 1;
    if (boosterActive('farm')) {
      var id = state.boosters.farm.id;
      if (id === 'coinpack') m *= 1.5;
      if (id === 'dean') m *= 2;
    }
    return m;
  }
  function grantReward(base) { return Math.round(base * coinMult() * boosterMult()); }
  function duelTime() { return DUEL_TIME + (boosterActive('farm') && state.boosters.farm.id === 'energy' ? 5 : 0); }

  /* Тратим 1 заряд каждого активного бустера (после дуэли или зачтённого уровня) */
  function useBoosters() {
    ['combat', 'farm'].forEach(function (kind) {
      var b = state.boosters[kind];
      if (!b) return;
      b.charges--;
      if (b.charges <= 0) state.boosters[kind] = null;
    });
  }

  /* ================= СОСТОЯНИЕ ================= */

  function defaultState() {
    return {
      v: 1,
      updatedAt: Date.now(),
      level: 1,
      prestige: 0,
      coins: 50,
      hints: { spora: 3, otlichnik: 3, starosta: 3 },
      record: 0,
      lastDaily: null,
      totalCorrect: 0,
      owned: ['skin_1', 'gadget_shpora', 'snack_chay', 'weapon_airplane'],
      equipped: { costume: 'skin_1', gadget: 'gadget_shpora', snack: 'snack_chay', weapon: 'weapon_airplane' },
      boosters: { combat: null, farm: null },
      adsSinceLevel: 0,
      rep: 0
    };
  }

  var state = defaultState();
  var quiz = null; // текущая сессия вопросов

  /* ================= ЗВУК (WebAudio) ================= */

  var audioCtx = null;
  function sound(type) {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t = audioCtx.currentTime;
      var notes = {
        click:  [[420, 'square', 0.04, 0.05]],
        correct:[[660, 'triangle', 0.09, 0], [880, 'triangle', 0.12, 0.09]],
        wrong:  [[170, 'sawtooth', 0.28, 0]],
        hit:    [[220, 'square', 0.12, 0], [110, 'square', 0.15, 0.05]],
        win:    [[523, 'triangle', 0.1, 0], [659, 'triangle', 0.1, 0.1], [784, 'triangle', 0.1, 0.2], [1046, 'triangle', 0.18, 0.3]],
        coin:   [[988, 'square', 0.06, 0], [1319, 'square', 0.1, 0.06]]
      }[type];
      if (!notes) return;
      notes.forEach(function (n) {
        var o = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        o.type = n[1]; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.08, t + n[3]);
        g.gain.exponentialRampToValueAtTime(0.001, t + n[3] + n[2]);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t + n[3]); o.stop(t + n[3] + n[2] + 0.02);
      });
    } catch (e) { /* звук не критичен */ }
  }

  /* ================= УТИЛИТЫ ================= */

  function $(id) { return document.getElementById(id); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function rankName() {
    if (state.prestige > 0) {
      var names = ['', 'Магистр', 'Аспирант', 'Профессор', 'Академик'];
      return names[Math.min(state.prestige, 4)] + (state.prestige > 4 ? ' ×' + (state.prestige - 3) : '');
    }
    if (state.level >= 66) return 'Дипломник';
    if (state.level >= 50) return 'Пятикурсник';
    if (state.level >= 35) return 'Четверокурсник';
    if (state.level >= 20) return 'Третьекурсник';
    if (state.level >= 10) return 'Второкурсник';
    return 'Первокурсник';
  }
  function prestigeMult() { return 1 + 0.5 * state.prestige; }
  function hintsTotal() { return state.hints.spora + state.hints.otlichnik + state.hints.starosta; }

  function persist() {
    state.updatedAt = Date.now();
    window.SharagaVK.save(state);
  }

  function addCoins(n) {
    state.coins += n;
    if (n > 0) sound('coin');
    persist();
  }

  /* ================= МОДАЛКИ ================= */

  function showModal(opts) {
    $('modal-title').textContent = opts.title;
    $('modal-body').innerHTML = opts.html;
    var actions = $('modal-actions');
    actions.innerHTML = '';
    (opts.actions || [{ label: 'Ок' }]).forEach(function (a) {
      var b = document.createElement('button');
      b.className = 'btn ' + (a.cls || 'btn-green');
      b.textContent = a.label;
      b.addEventListener('click', function () {
        sound('click');
        hideModal();
        if (a.onClick) a.onClick();
      });
      actions.appendChild(b);
    });
    $('modal-overlay').classList.remove('hidden');
  }
  function hideModal() { $('modal-overlay').classList.add('hidden'); }

  /* ================= ЭКРАНЫ ================= */

  function showScreen(name) {
    ['screen-home', 'screen-map', 'screen-quiz', 'screen-wardrobe', 'screen-duel'].forEach(function (id) {
      $(id).classList.add('hidden');
    });
    $('screen-' + name).classList.remove('hidden');
  }

  function renderHome() {
    $('rank-text').textContent = rankName();
    $('coins-text').textContent = state.coins;
    $('rep-text').textContent = state.rep;
    $('hints-text').textContent = hintsTotal();
    $('record-line').textContent = 'Рекорд: ' + state.record;
    var wardIco = $('ico-wardrobe');
    if (wardIco) wardIco.src = 'assets/' + (state.equipped.costume || 'skin_1') + '_cut.png';
    $('home-say').textContent = pick(GREETINGS);
    $('home-say').classList.remove('fade-in');
    void $('home-say').offsetWidth; // перезапуск анимации
    $('home-say').classList.add('fade-in');

    var canPrestige = state.level > MAX_LEVEL;
    $('btn-prestige').classList.toggle('hidden', !canPrestige);

    var dailyDone = state.lastDaily === todayStr();
    $('daily-line').textContent = dailyDone
      ? 'Уже сдан — приходи завтра!'
      : '10 вопросов · ' + DAILY_PASS + '+ на зачёт';

    // Золотой значок при престиже
    $('chip-rank').style.background = state.prestige > 0
      ? 'linear-gradient(180deg,#ffe07a,#f0a80a)'
      : '';
  }

  function renderMap() {
    showScreen('map');
    document.querySelectorAll('.map-coins').forEach(function (el) { el.textContent = state.coins; });
    var banner = $('prestige-banner');
    banner.textContent = state.prestige > 0
      ? '🎖 ' + rankName() + ' · награда ×' + prestigeMult().toFixed(1) + ' · Второе высшее №' + state.prestige
      : (state.level > MAX_LEVEL ? '🎓 Диплом получен! Жми «Второе высшее» на главном экране!' : 'Пройди все 66 уровней и получи диплом!');

    var container = $('map-locations');
    container.innerHTML = '';
    LOCATIONS.forEach(function (loc) {
      var card = document.createElement('div');
      card.className = 'location-card ' + loc.cls;
      var done = Math.max(0, Math.min(MAX_LEVEL, state.level - 1) - loc.from + 1);
      var total = loc.to - loc.from + 1;
      var title = document.createElement('div');
      title.className = 'location-title';
      title.innerHTML = '<span>' + loc.name + '</span><span class="location-range">' + loc.from + '–' + loc.to + ' · ' + done + '/' + total + '</span>';
      card.appendChild(title);

      var grid = document.createElement('div');
      grid.className = 'levels-grid';
      for (var lv = loc.from; lv <= loc.to; lv++) {
        var node = document.createElement('button');
        node.className = 'level-node';
        node.textContent = lv;
        if (lv < state.level) node.classList.add('ln-done');
        else if (lv === state.level) node.classList.add('ln-current');
        else node.classList.add('ln-locked');
        if (lv <= state.level) {
          node.title = 'Уровень ' + lv;
          (function (n) {
            node.addEventListener('click', function () { sound('click'); startLevelMode(n); });
          })(lv);
        }
        grid.appendChild(node);
      }
      card.appendChild(grid);
      container.appendChild(card);
    });
  }

  /* ================= ДВИЖОК ВИКТОРИНЫ ================= */

  var TIERS = [15, 32, 50, 66]; // границы уровней: 1-15, 16-32, 33-50, 51-66

  function tierOf(level) {
    for (var t = 0; t < TIERS.length; t++) if (level <= TIERS[t]) return t + 1;
    return 4;
  }

  function takeQuestions(count, level) {
    var pool;
    if (level) {
      var tier = tierOf(level);
      pool = window.SHARAGA_QUESTIONS.filter(function (q) { return (q.lvl || 1) === tier; });
      if (pool.length < count) pool = window.SHARAGA_QUESTIONS.slice();
    } else {
      pool = window.SHARAGA_QUESTIONS.slice();
    }
    return shuffle(pool).slice(0, Math.min(count, pool.length));
  }

  function startLevelMode(level) {
    quiz = {
      mode: 'level',
      level: level,
      questions: takeQuestions(QUESTIONS_PER_LEVEL, level),
      idx: 0, correct: 0,
      usedRetry: false
    };
    showScreen('quiz');
    sound('click');
    renderQuestion();
  }

  function startInfinite() {
    quiz = {
      mode: 'infinite',
      questions: takeQuestions(60), // перемешанный дек, дополняется по ходу
      idx: 0, correct: 0, streak: 0,
      usedRetry: false,
      failedQuestion: null
    };
    showScreen('quiz');
    sound('click');
    renderQuestion();
  }

  function startDaily() {
    var today = todayStr();
    if (state.lastDaily === today) {
      showModal({
        title: 'Зачёт уже сдан!',
        html: 'На сегодня хватит, студент.\nПриходи завтра — свежие вопросы ждут!',
        actions: [{ label: 'Ладно, завтра приду', cls: 'btn-blue' }]
      });
      return;
    }
    state.lastDaily = today;
    persist();
    quiz = {
      mode: 'daily',
      questions: takeQuestions(DAILY_QUESTIONS),
      idx: 0, correct: 0
    };
    showScreen('quiz');
    sound('click');
    renderQuestion();
  }

  function currentQuestion() {
    if (!quiz) return null;
    if (quiz.mode === 'infinite' && quiz.idx >= quiz.questions.length) {
      // дек кончился — дополняем, избегая повтора последнего вопроса
      var last = quiz.questions[quiz.questions.length - 1];
      var extra = takeQuestions(60).filter(function (q) { return q !== last; });
      extra = shuffle(extra);
      quiz.questions = quiz.questions.concat(extra);
    }
    return quiz.questions[quiz.idx];
  }

  function renderQuestion() {
    var q = currentQuestion();
    if (!q) return; // сессия уже завершена или отменена

    quiz.usedHintsThisQ = false;
    quiz.locked = false;
    var total = quiz.mode === 'level' ? QUESTIONS_PER_LEVEL
              : quiz.mode === 'daily' ? DAILY_QUESTIONS
              : '∞';
    var shown = quiz.idx + 1;
    $('quiz-progress').textContent = shown + '/' + total;
    document.querySelectorAll('.quiz-coins-num').forEach(function (el) { el.textContent = state.coins; });

    $('chalk-question').textContent = q.q;
    $('chalk-question').classList.remove('fade-in');
    void $('chalk-question').offsetWidth;
    $('chalk-question').classList.add('fade-in');

    $('quiz-say').textContent = pick([
      'Думай, студент, думай!',
      'Время пошло. Ну?',
      'Я смотрю на тебя. Ответ!',
      'Шпоры спрячь, от волнения трясёшься!'
    ]);
    $('percent-panel').classList.add('hidden');

    var answers = $('answers');
    answers.innerHTML = '';
    q.a.forEach(function (text, i) {
      var b = document.createElement('button');
      b.className = 'answer-btn';
      b.textContent = String.fromCharCode(0x0410 + i) + ') ' + text; // А) Б) В) Г)
      b.addEventListener('click', function () { onAnswer(i, b); });
      answers.appendChild(b);
    });

    updateHintButtons();
  }

  function updateHintButtons() {
    var q = currentQuestion();
    var canUse = !!q;
    [
      ['hint-spora', 'spora'],
      ['hint-otlichnik', 'otlichnik'],
      ['hint-starosta', 'starosta']
    ].forEach(function (pair) {
      var btn = $(pair[0]);
      btn.querySelector('.hint-cnt').textContent = '×' + state.hints[pair[1]];
      btn.disabled = !canUse || state.hints[pair[1]] <= 0;
    });
  }

  function disableAnswers() {
    document.querySelectorAll('.answer-btn').forEach(function (b) { b.disabled = true; });
  }

  /* ---------- Подсказки ---------- */

  $('hint-spora').addEventListener('click', function () {
    if (state.hints.spora <= 0 || !quiz || quiz.locked) return;
    state.hints.spora--;
    sound('click');
    var q = currentQuestion();
    var wrongIdx = [];
    q.a.forEach(function (_, i) { if (i !== q.c) wrongIdx.push(i); });
    shuffle(wrongIdx).slice(0, 2).forEach(function (i) {
      document.querySelectorAll('.answer-btn')[i].classList.add('removed');
    });
    $('quiz-say').textContent = 'Шпора из рукава? Ну-ну… видно всё, но ладно!';
    updateHintButtons();
    persist();
  });

  $('hint-otlichnik').addEventListener('click', function () {
    if (state.hints.otlichnik <= 0 || !quiz || quiz.locked) return;
    state.hints.otlichnik--;
    sound('click');
    var q = currentQuestion();
    // Генерируем правдоподобные проценты: у верного — самый большой вес
    var weights = q.a.map(function (_, i) { return i === q.c ? 40 + Math.random() * 25 : 4 + Math.random() * 22; });
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    var percents = weights.map(function (w) { return Math.max(2, Math.round(100 * w / sum)); });
    // Подгоняем сумму ровно к 100
    var diff = 100 - percents.reduce(function (a, b) { return a + b; }, 0);
    percents[q.c] += diff;
    var panel = $('percent-panel');
    panel.innerHTML = '<b>🤓 Голоса студентов:</b><br>' + percents.map(function (p, i) {
      return String.fromCharCode(0x0410 + i) + ') — ' + p + '%';
    }).join('<br>');
    panel.classList.remove('hidden');
    $('quiz-say').textContent = 'Отличник подсказал! Только не спиши, он тоже ошибается… иногда.';
    updateHintButtons();
    persist();
  });

  $('hint-starosta').addEventListener('click', function () {
    if (state.hints.starosta <= 0 || !quiz || quiz.locked) return;
    state.hints.starosta--;
    sound('win');
    var q = currentQuestion();
    disableAnswers();
    var btns = document.querySelectorAll('.answer-btn');
    btns[q.c].classList.add('correct');
    $('quiz-say').textContent = 'Староста всё решил за тебя! Умный парень, возьми с него пример!';
    updateHintButtons();
    persist();
    countAnswer(true, true);
  });

  /* ---------- Ответ ---------- */

  function onAnswer(i, btn) {
    if (!quiz || quiz.locked) return;
    var q = currentQuestion();
    disableAnswers();
    var isCorrect = (i === q.c);
    if (isCorrect) btn.classList.add('correct');
    else {
      btn.classList.add('wrong');
      document.querySelectorAll('.answer-btn')[q.c].classList.add('reveal');
    }
    sound(isCorrect ? 'correct' : 'wrong');
    $('quiz-say').textContent = isCorrect
      ? q.say
      : pick(SCOLDS) + ' (Верный: ' + String.fromCharCode(0x0410 + q.c) + ')';
    countAnswer(isCorrect, false);
  }

  function countAnswer(isCorrect, byStarosta) {
    var q = currentQuestion();
    quiz.locked = true; // во время паузы после ответа блокируем кнопки
    if (isCorrect) {
      state.totalCorrect++;
      quiz.correct++;
      if (quiz.mode === 'infinite') {
        quiz.streak++;
        addCoins(grantReward(5 + 2 * state.prestige));
      }
    } else if (quiz.mode === 'infinite') {
      quiz.failedQuestion = quiz.idx;
    }
    persist();

    setTimeout(function () {
      if (!quiz) return; // игрок вышел из сессии — отложенный таймер отменён
      quiz.idx++;
      if (quiz.mode === 'infinite' && !isCorrect && !byStarosta) {
        endInfinite();
      } else if (quiz.mode === 'level' && quiz.idx >= quiz.questions.length) {
        endLevel();
      } else if (quiz.mode === 'daily' && quiz.idx >= quiz.questions.length) {
        endDaily();
      } else if (quiz.mode === 'infinite' && quiz.idx >= quiz.questions.length) {
        endInfiniteAll(); // весь дек пройден без ошибок — невероятно!
      } else {
        renderQuestion();
      }
    }, isCorrect ? 1500 : 2100);
  }

  /* ---------- Завершения режимов ---------- */

  function rewardLevel(level, firstTime) {
    var base = 100 + level * 20;
    var mult = prestigeMult() * (firstTime ? 1 : 0.35);
    return Math.round(base * mult);
  }

  function endLevel() {
    var lvl = quiz.level;
    var firstTime = (lvl === state.level);
    var passed = quiz.correct >= PASS_THRESHOLD;

    if (passed) {
      var reward = grantReward(rewardLevel(lvl, firstTime));
      addCoins(reward);
      useBoosters();
      // Межстраничная реклама: не чаще одного раза в 4 пройденных уровня
      state.adsSinceLevel = (state.adsSinceLevel || 0) + 1;
      if (state.adsSinceLevel >= 4) {
        state.adsSinceLevel = 0;
        persist();
        window.SharagaVK.showInterstitial();
      }
      var bonusHint = '';
      if (firstTime && lvl <= MAX_LEVEL) {
        state.level = lvl + 1;
        var keys = ['spora', 'otlichnik', 'starosta'];
        var k = pick(keys);
        state.hints[k]++;
        bonusHint = '\nБонус: +1 подсказка (' + ({ spora: '🧷 Шпора', otlichnik: '🤓 Отличник', starosta: '📞 Староста' })[k] + ')!';
      }
      if (firstTime && lvl === MAX_LEVEL) {
        state.level = MAX_LEVEL + 1; // диплом получен
        persist();
        sound('win');
        showModal({
          title: '🎓 ДИПЛОМ ПОЛУЧЕН!',
          html: 'Ты прошёл все 66 уровней!\nТеперь ты ' + rankName() + '!\nНаграда: +' + reward + ' 🪙' + bonusHint +
                '\n\nНа главном экране доступно\n«Пойти на Второе высшее»!',
          actions: [{ label: 'Я — Дипломник!', cls: 'btn-gold', onClick: renderHome }]
        });
        return;
      }
      persist();
      sound('win');
      showModal({
        title: '✅ Зачёт!',
        html: 'Уровень ' + lvl + ' сдан!\nПравильных: ' + quiz.correct + ' из ' + QUESTIONS_PER_LEVEL +
              '\nНаграда: +' + reward + ' 🪙' + bonusHint,
        actions: [
          { label: 'Дальше ▶', cls: 'btn-green', onClick: function () { startLevelMode(Math.min(lvl + 1, MAX_LEVEL)); } },
          { label: 'На карту уровней', cls: 'btn-blue', onClick: renderMap }
        ]
      });
    } else {
      sound('wrong');
      showModal({
        title: '❌ Пересдача!',
        html: 'Уровень ' + lvl + ' не сдан…\nПравильных: ' + quiz.correct + ' из ' + QUESTIONS_PER_LEVEL +
              ' (нужно ' + PASS_THRESHOLD + '+)\nПрепод: «Приходи с конспектами!»',
        actions: [
          { label: '🔄 Пересдать уровень', cls: 'btn-orange', onClick: function () { startLevelMode(lvl); } },
          { label: 'На карту уровней', cls: 'btn-blue', onClick: renderMap }
        ]
      });
    }
    renderHome();
  }

  function endInfinite() {
    var isRecord = quiz.streak > state.record;
    if (isRecord) state.record = quiz.streak;
    persist();
    sound(isRecord ? 'win' : 'wrong');
    var canRetry = !quiz.usedRetry && state.coins >= RETRY_COST;
    var actions = [];
    if (canRetry) {
      actions.push({
        label: '📞 Пересдать вопрос (' + RETRY_COST + ' 🪙)', cls: 'btn-gold',
        onClick: retryInfinite
      });
    }
    if (!quiz.usedRetry) {
      actions.push({
        label: '📹 Пересдать за рекламу', cls: 'btn-gold',
        onClick: function () {
          window.SharagaVK.showRewarded().then(function (ok) {
            if (ok) { quiz.usedRetry = true; retryInfinite(true); }
            else { endInfinite(); } // реклама не показалась — вернём модалку
          });
        }
      });
    }
    actions.push({ label: 'В меню', cls: 'btn-blue', onClick: function () { quiz = null; showScreen('home'); renderHome(); } });
    showModal({
      title: isRecord ? '🏆 НОВЫЙ РЕКОРД!' : '❌ Отчисление!',
      html: (isRecord ? 'Прошлый рекорд: ' + (state.record - quiz.streak) + '\n' : '') +
            'Серия: ' + quiz.streak + ' вопросов подряд\n' +
            'Рекорд: ' + state.record + '\n' +
            'Заработано: +' + quiz.streak * grantReward(5 + 2 * state.prestige) + ' 🪙',
      actions: actions
    });
    renderHome();
  }

  function retryInfinite(free) {
    if (!free) addCoins(-RETRY_COST);
    quiz.usedRetry = true;
    quiz.idx = quiz.failedQuestion; // возвращаемся к проваленному вопросу
    // дадим новый вопрос вместо провального, чтобы не было нечестного повторения
    quiz.questions[quiz.idx] = pick(takeQuestions(60).filter(function (q) { return q !== quiz.questions[quiz.idx]; }));
    showScreen('quiz');
    renderQuestion();
  }

  function endInfiniteAll() {
    state.record = Math.max(state.record, quiz.streak);
    persist();
    sound('win');
    showModal({
      title: '🤯 НЕВЕРОЯТНО!',
      html: 'Ты ответил на ВСЕ ' + quiz.streak + ' вопросов без единой ошибки!\nПрепод аплодирует стоя!',
      actions: [{ label: 'В меню', cls: 'btn-gold', onClick: function () { quiz = null; showScreen('home'); renderHome(); } }]
    });
    renderHome();
  }

  function endDaily() {
    var passed = quiz.correct >= DAILY_PASS;
    if (passed) {
      var reward = grantReward(300 * prestigeMult());
      addCoins(reward);
      state.hints.spora++;
      state.hints.otlichnik++;
      state.hints.starosta++;
      persist();
      sound('win');
      showModal({
        title: '📝 Зачёт дня сдан!',
        html: 'Правильных: ' + quiz.correct + ' из ' + DAILY_QUESTIONS +
              '\nНаграда: +' + reward + ' 🪙\nБонус: +1 к каждой подсказке!',
        actions: [{ label: 'Отлично!', cls: 'btn-gold', onClick: function () { quiz = null; showScreen('home'); renderHome(); } }]
      });
    } else {
      sound('wrong');
      showModal({
        title: '😢 Зачёт не сдан',
        html: 'Правильных: ' + quiz.correct + ' из ' + DAILY_QUESTIONS +
              ' (нужно ' + DAILY_PASS + '+)\nПопробуй завтра — вопросы будут свежие!',
        actions: [{ label: 'В меню', cls: 'btn-blue', onClick: function () { quiz = null; showScreen('home'); renderHome(); } }]
      });
    }
    renderHome();
  }

  /* ---------- Выход из викторины ---------- */

  $('btn-quit-quiz').addEventListener('click', function () {
    if (!quiz) { showScreen('home'); renderHome(); return; }
    showModal({
      title: 'Выйти?',
      html: 'Прогресс текущей сессии будет потерян.\nПрепод будет запоминать. Долго.',
      actions: [
        { label: 'Остаться и отвечать', cls: 'btn-green' },
        { label: 'Выйти', cls: 'btn-orange', onClick: function () { quiz = null; showScreen('home'); renderHome(); } }
      ]
    });
  });

  /* ================= ПРЕСТИЖ ================= */

  function goPrestige() {
    if (state.level <= MAX_LEVEL) return;
    var titles = ['Магистр', 'Аспирант', 'Профессор', 'Академик'];
    var nextTitle = titles[Math.min(state.prestige, 3)];
    showModal({
      title: '🎓 Второе высшее',
      html: 'Ты получишь звание «' + nextTitle + '» и золотой значок!\n' +
            'Карта пройдётся заново, а награда вырастет до ×' + (prestigeMult() + 0.5).toFixed(1) + '.\n' +
            'Стипендия, подсказки и рекорд сохранятся!',
      actions: [
        {
          label: 'Поехали на второй круг!', cls: 'btn-gold',
          onClick: function () {
            state.prestige++;
            state.level = 1;
            addCoins(500);
            persist();
            sound('win');
            renderHome();
            renderMap();
          }
        },
        { label: 'Пока подумаю', cls: 'btn-blue' }
      ]
    });
  }

  /* ================= ПЕРСОНАЖ (скин в полный рост) =================
     Наложений нет: персонаж — цельный выбранный костюм (skin_1..6).
     Пропорции измерены tools/cut_skins.py, заданы per-skin — слой
     никогда не съезжает. */
  var SKIN_RATIOS = {
    skin_1: 0.2971, skin_2: 0.3114, skin_3: 0.3071,
    skin_4: 0.2971, skin_5: 0.3129, skin_6: 0.3
  };

  /**
   * container — DOM-элемент; рисует героя в надетом костюме.
   * (equippedItems больше не влияет на рисунок — только на статы.)
   */
  function renderHeroDoll(container) {
    var skin = (state.equipped.costume && ITEMS[state.equipped.costume]) ? state.equipped.costume : 'skin_1';
    var ratio = SKIN_RATIOS[skin] || 0.305;
    container.innerHTML =
      '<div class="doll-stage" style="aspect-ratio:' + ratio + '">' +
      '<img src="assets/' + skin + '_cut.png" alt="Студент" draggable="false"></div>';
  }

  /* ============================================================
   ВЕКТОРНЫЕ ИЛЛЮСТРАЦИИ ПРЕДМЕТОВ (viewBox 0 0 100 100)
   ============================================================ */
  var K = '#1e120a';

  /* Нарисованные иконки предметов (assets/*_cut.png) вместо SVG */
  var ITEM_IMG = {
    gadget_shpora: 'gadget_1', gadget_kalkulyator: 'gadget_2', gadget_chasy: 'gadget_3', gadget_naushnik: 'gadget_4',
    snack_chay: 'food_1', snack_sosiska: 'food_2', snack_kotleta: 'food_3', snack_shaurma: 'food_4',
    weapon_airplane: 'weapon_1', weapon_ogryzok: 'weapon_2', weapon_uchebnik: 'weapon_3',
    weapon_ozhegov: 'weapon_4', weapon_voinaimir: 'weapon_5'
  };
  var BOOSTER_IMG = { espresso: 'booster_1', shield: 'booster_2', critspora: 'booster_3', coinpack: 'booster_4', energy: 'booster_5', dean: 'booster_6' };
  function itemImgSrc(id) {
    if (ITEM_IMG[id]) return 'assets/' + ITEM_IMG[id] + '_cut.png';
    if (BOOSTER_IMG[id]) return 'assets/' + BOOSTER_IMG[id] + '_cut.png';
    return null;
  }

  function itemArt(id) {
    // Костюмы — миниатюра самого скина
    if (id.indexOf('skin_') === 0) {
      return '<img src="assets/' + id + '_cut.png" class="item-illustration-skin" alt="">';
    }
    if (itemImgSrc(id)) {
      return '<img src="' + itemImgSrc(id) + '" class="item-illustration" alt="">';
    }
    var s = '<svg viewBox="0 0 100 100" class="item-illustration">';
    switch (id) {
      // ---------- ГАДЖЕТЫ ----------
      case 'gadget_shpora':
        s += '<rect x="14" y="30" width="52" height="52" rx="5" fill="#fdf6dd" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="26" y="18" width="52" height="52" rx="5" fill="#fff8e0" stroke="' + K + '" stroke-width="3"/>';
        s += '<path d="M 33 30 h 36 M 33 40 h 30 M 33 50 h 34 M 33 60 h 22" stroke="#5a7fb0" stroke-width="2.5" fill="none"/>';
        s += '<path d="M 70 30 L 82 18 L 82 70 L 70 82" fill="#e8d9a8" stroke="' + K + '" stroke-width="2.5"/>'; // сгиб гармошки
        break;
      case 'gadget_kalkulyator':
        s += '<rect x="22" y="10" width="56" height="80" rx="8" fill="#3a4a5a" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="29" y="17" width="42" height="20" rx="3" fill="#9fe08a" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<text x="66" y="33" font-size="13" font-weight="bold" text-anchor="end" fill="#2a3a2a" font-family="monospace">2+2=5</text>';
        for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++)
          s += '<rect x="' + (30 + c * 14) + '" y="' + (45 + r * 14) + '" width="10" height="10" rx="2" fill="' + (c === 2 ? '#e0a020' : '#c9d2da') + '" stroke="' + K + '" stroke-width="1.8"/>';
        break;
      case 'gadget_chasy':
        s += '<rect x="38" y="8" width="24" height="84" rx="10" fill="#2b2f38" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="26" y="30" width="48" height="40" rx="10" fill="#4a5a6a" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="32" y="36" width="36" height="28" rx="5" fill="#8fe07a" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<text x="50" y="56" font-size="14" font-weight="bold" text-anchor="middle" fill="#1a2a1a" font-family="monospace">A+</text>';
        s += '<path d="M 44 14 q 6 6 0 12 M 56 14 q 6 6 0 12" stroke="#6a7a8a" stroke-width="2" fill="none"/>';
        break;
      case 'gadget_naushnik':
        s += '<ellipse cx="42" cy="52" rx="16" ry="20" fill="#e8e4dc" stroke="' + K + '" stroke-width="3"/>';
        s += '<ellipse cx="42" cy="52" rx="7" ry="10" fill="#4a4a52" stroke="' + K + '" stroke-width="2"/>';
        s += '<path d="M 66 34 Q 74 44 70 56 M 76 26 Q 88 44 82 64 M 86 18 Q 100 44 92 72" stroke="#5a8ac4" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.85"/>';
        s += '<line x1="42" y1="72" x2="42" y2="92" stroke="' + K + '" stroke-width="2.5"/>';
        break;
      // ---------- ПЕРЕКУС ----------
      case 'snack_chay':
        s += '<path d="M 26 26 L 74 26 L 68 88 L 32 88 Z" fill="#e8ecf0" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M 30 40 L 70 40 L 66 82 L 34 82 Z" fill="#c98a3a" opacity="0.9"/>';
        s += '<path d="M 30 40 L 70 40 L 69 46 L 31 46 Z" fill="#e0b070"/>';
        s += '<line x1="56" y1="26" x2="60" y2="6" stroke="' + K + '" stroke-width="2"/>';
        s += '<rect x="52" y="6" width="12" height="8" rx="2" fill="#e8d9a8" stroke="' + K + '" stroke-width="2"/>';
        s += '<path d="M 78 44 q 8 6 0 14 M 84 38 q 12 10 0 26" stroke="#b8c0c8" stroke-width="2.5" fill="none" opacity="0.8"/>'; // пар
        break;
      case 'snack_sosiska':
        s += '<path d="M 14 46 Q 14 24 50 22 Q 88 24 88 46 L 88 64 Q 88 78 72 82 L 28 82 Q 14 78 14 64 Z" fill="#e0a860" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M 22 40 Q 50 28 80 40 M 20 54 Q 50 42 82 54" stroke="#c07a2a" stroke-width="3" fill="none"/>';
        s += '<path d="M 26 68 Q 40 58 54 68 T 80 68" stroke="#d6a020" stroke-width="4" fill="none" stroke-linecap="round"/>'; // горчица
        break;
      case 'snack_kotleta':
        s += '<ellipse cx="50" cy="62" rx="42" ry="24" fill="#e8ecf0" stroke="' + K + '" stroke-width="3"/>';
        s += '<ellipse cx="50" cy="58" rx="34" ry="18" fill="#dfe4ea" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<ellipse cx="38" cy="46" rx="20" ry="10" fill="#f2d9b0" stroke="' + K + '" stroke-width="2.5" transform="rotate(-8 38 46)"/>'; // пюре
        s += '<ellipse cx="64" cy="42" rx="16" ry="9" fill="#b0703a" stroke="' + K + '" stroke-width="2.5" transform="rotate(6 64 42)"/>'; // котлета
        s += '<circle cx="36" cy="42" r="3" fill="#8ac05a"/><circle cx="30" cy="47" r="2.5" fill="#8ac05a"/>';
        s += '<ellipse cx="80" cy="80" rx="10" ry="4" fill="#c9d2da" stroke="' + K + '" stroke-width="2"/>'; // ложка? вилка
        break;
      case 'snack_shaurma':
        s += '<path d="M 12 44 Q 10 30 26 24 L 74 12 Q 92 10 92 28 L 90 52 Q 90 66 74 72 L 30 86 Q 10 88 12 68 Z" fill="#e8d0a0" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M 24 46 L 80 34 M 26 58 L 82 46" stroke="#b08a4a" stroke-width="2.5" fill="none"/>';
        s += '<path d="M 30 50 Q 50 42 70 38" stroke="#8ac05a" stroke-width="5" fill="none"/>'; // зелень
        s += '<path d="M 36 56 Q 56 48 74 44" stroke="#d6482a" stroke-width="4" fill="none"/>'; // соус
        s += '<path d="M 88 26 L 96 20" stroke="' + K + '" stroke-width="2.5"/>';
        break;
      // ---------- ТАЛИСМАНЫ ----------
      case 'talisman_pyatak':
        s += '<circle cx="50" cy="52" r="32" fill="#e0b020" stroke="' + K + '" stroke-width="3"/>';
        s += '<circle cx="50" cy="52" r="24" fill="#f0c840" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<text x="50" y="62" font-size="26" font-weight="bold" text-anchor="middle" fill="' + K + '" font-family="Georgia">5</text>';
        s += '<path d="M 34 30 q 8 -6 16 -2" stroke="#fff0b0" stroke-width="3" fill="none"/>';
        break;
      case 'talisman_podkova':
        s += '<path d="M 24 84 Q 14 44 34 22 Q 50 8 66 22 Q 86 44 76 84 L 62 84 Q 70 48 56 32 Q 50 26 44 32 Q 30 48 38 84 Z" fill="#b8b8c0" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"/>';
        for (var hi = 0; hi < 4; hi++)
          s += '<circle cx="' + (34 + hi * 10) + '" cy="' + (30 + hi * 13) + '" r="3" fill="#8a8a92" stroke="' + K + '" stroke-width="1.5"/>';
        break;
      case 'talisman_zachetka':
        s += '<rect x="22" y="20" width="56" height="68" rx="6" fill="#8a2b3a" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="28" y="26" width="44" height="56" rx="4" fill="#fdf6dd" stroke="' + K + '" stroke-width="2"/>';
        for (var zi = 0; zi < 4; zi++) {
          s += '<text x="' + (36 + (zi % 2) * 20) + '" y="' + (44 + Math.floor(zi / 2) * 20) + '" font-size="14" font-weight="bold" fill="#c22a2a" font-family="Georgia">5</text>';
        }
        s += '<line x1="50" y1="20" x2="50" y2="88" stroke="' + K + '" stroke-width="1.5"/>';
        break;
      case 'talisman_diplom':
        s += '<rect x="12" y="26" width="76" height="56" rx="5" fill="#a02424" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="18" y="32" width="64" height="44" rx="3" fill="#fdf6dd" stroke="' + K + '" stroke-width="2"/>';
        s += '<path d="M 24 42 h 30 M 24 50 h 24 M 24 58 h 28" stroke="#8a8a92" stroke-width="2.5" fill="none"/>';
        s += '<circle cx="68" cy="56" r="9" fill="#e0b020" stroke="' + K + '" stroke-width="2"/>';
        s += '<path d="M 64 62 l -4 14 M 72 62 l 4 14" stroke="#e0b020" stroke-width="3"/>';
        s += '<text x="68" y="60" font-size="10" font-weight="bold" text-anchor="middle" fill="' + K + '">5+</text>';
        break;
      // ---------- ОРУЖИЕ ----------
      case 'weapon_airplane':
        s += '<polygon points="6,74 96,20 40,82" fill="#eef2f8" stroke="' + K + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<polygon points="6,74 96,20 32,60" fill="#c9d6e8" stroke="' + K + '" stroke-width="2.5" stroke-linejoin="round"/>';
        s += '<line x1="40" y1="66" x2="58" y2="52" stroke="#8a9ab0" stroke-width="2.5"/>';
        break;
      case 'weapon_ogryzok':
        s += '<path d="M 22 38 Q 56 26 66 60 Q 74 92 40 98 Q 8 102 8 66 Q 8 44 22 38 Z" fill="#f2e8c0" stroke="' + K + '" stroke-width="3"/>';
        s += '<path d="M 66 62 Q 76 46 66 30" stroke="#8a6a45" stroke-width="7" fill="none" stroke-linecap="round"/>';
        s += '<ellipse cx="80" cy="26" rx="16" ry="9" fill="#5aa53c" stroke="' + K + '" stroke-width="2.5" transform="rotate(-25 80 26)"/>';
        s += '<path d="M 36 52 q 12 8 10 24" stroke="#d9c890" stroke-width="2.5" fill="none"/>';
        break;
      case 'weapon_uchebnik':
        s += '<rect x="16" y="14" width="70" height="76" rx="8" fill="#2a6a94" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="16" y="14" width="16" height="76" rx="8" fill="#1d4a68" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<text x="56" y="66" font-size="36" font-weight="bold" text-anchor="middle" fill="#ffffff" font-family="Georgia">∫</text>';
        s += '<line x1="26" y1="24" x2="26" y2="80" stroke="#63aede" stroke-width="2.5"/>';
        break;
      case 'weapon_ozhegov':
        s += '<rect x="14" y="10" width="74" height="84" rx="8" fill="#a02418" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="14" y="10" width="20" height="84" rx="8" fill="#7a1a10" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<rect x="76" y="16" width="10" height="72" fill="#f4efe2" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<text x="52" y="62" font-size="26" font-weight="bold" text-anchor="middle" fill="#ffd23c" font-family="Georgia">СЛ</text>';
        break;
      case 'weapon_voinaimir':
        s += '<rect x="10" y="6" width="82" height="90" rx="8" fill="#2f6a3a" stroke="' + K + '" stroke-width="3"/>';
        s += '<rect x="10" y="6" width="22" height="90" rx="8" fill="#1d4a28" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<rect x="72" y="12" width="12" height="78" fill="#f4efe2" stroke="' + K + '" stroke-width="2.5"/>';
        s += '<line x1="24" y1="6" x2="24" y2="96" stroke="#ffd23c" stroke-width="3"/>';
        s += '<text x="52" y="62" font-size="30" text-anchor="middle" fill="#ffd23c" font-family="Georgia">†</text>';
        break;
    }
    s += '</svg>';
    return s;
  }

  /* ================= ГАРДЕРОБ — разворот тетради ================= */

  var shopTab = 'gadget';   // открытая вкладка магазина
  var shopPage = 0;       // страница сетки 2×3
  var boosterSel = null;  // выбранный бустер в предпросмотре
  var selectedItem = null; // вещь в окне предпросмотра

  function badgesFor(it) {
    var parts = [];
    if (it.dmg) parts.push('<span class="badge badge-dmg">⚔ +' + it.dmg + ' урон</span>');
    if (it.sm) parts.push('<span class="badge badge-sm">🧠 +' + it.sm + ' Смекалка</span>');
    if (it.hp) parts.push('<span class="badge badge-avt">❤️ +' + it.hp + ' HP</span>');
    if (it.ft) parts.push('<span class="badge badge-ft">🍀 +' + it.ft + '% Фарт</span>');
    if (!parts.length) parts.push('<span class="badge badge-plain">стартовый комплект</span>');
    return parts.join('');
  }

  function renderWardrobe() {
    showScreen('wardrobe');
    document.querySelectorAll('.map-coins').forEach(function (el) { el.textContent = state.coins; });
    $('rep-text-wardrobe').textContent = state.rep;

    // Левая страница: уровень, HP, статы
    var st = heroStats();
    $('nb-level').textContent = 'Ур. ' + Math.min(state.level, MAX_LEVEL) + ' · ' + rankName();
    $('nb-hp-fill').style.width = '100%';
    $('nb-hp-text').textContent = heroMaxHp() + ' HP';
    $('nb-stats').innerHTML =
      '<span class="nb-stat">🧠 +' + st.sm + '</span>' +
      '<span class="nb-stat">❤️ +' + st.hp + '</span>' +
      '<span class="nb-stat">🍀 ' + st.ft + '%</span>' +
      '<span class="nb-stat">🪙 +' + Math.round((coinMult() - 1) * 100) + '%</span>';

    renderHeroDoll($('doll-container'), state.equipped);
    updateEqCells();
    renderShop();
  }

  function updateEqCells() {
    // 4 постоянных слота + 2 бустера
    SLOTS.forEach(function (slot) {
      var id = state.equipped[slot.id];
      var it = ITEMS[id];
      var ico = $('eq-ico-' + slot.id);
      if (itemImgSrc(id)) {
        ico.innerHTML = '<img src="' + itemImgSrc(id) + '" alt="">';
      } else if (it.mini) {
        ico.innerHTML = '<img src="' + it.mini + '" alt="">';
      } else {
        ico.textContent = it.ico || '👕';
      }
      var badge = $('eq-badge-' + slot.id);
      badge.textContent = (it.sm ? '+' + it.sm + ' СМ' : '') + (it.hp ? '+' + it.hp + ' HP' : '') +
                          (it.ft ? '+' + it.ft + '% Ф' : '') + (it.dmg ? '+' + it.dmg + ' УР' : '');
      badge.style.display = badge.textContent ? '' : 'none';
    });
    ['combat', 'farm'].forEach(function (kind) {
      var ico = $('eq-ico-' + kind);
      var badge = $('eq-badge-' + kind);
      var b = state.boosters[kind];
      if (boosterActive(kind)) {
        var bo = BOOSTERS[b.id];
        if (itemImgSrc(b.id)) {
          ico.innerHTML = '<img src="' + itemImgSrc(b.id) + '" alt="">';
        } else {
          ico.textContent = bo.ico;
        }
        ico.classList.remove('empty');
        badge.textContent = b.charges === 1 ? '1 бой' : b.charges + ' боя';
      } else {
        ico.textContent = '+';
        ico.classList.add('empty');
        badge.textContent = 'Пусто';
      }
    });
  }

  // Клик по ячейке: всплывающая карточка вещи/бустера
  function wireEqCells() {
    SLOTS.forEach(function (slot) {
      $('eq-' + slot.id).addEventListener('click', function () {
        var id = state.equipped[slot.id];
        var it = ITEMS[id];
        var isDefault = id === DEFAULTS[slot.id];
        var actions = [{ label: 'В магазин', cls: 'btn-blue', onClick: function () { shopTab = slot.id; shopPage = 0; selectedItem = null; renderShop(); } }];
        if (!isDefault) {
          actions.unshift({ label: 'Снять', cls: 'btn-orange', onClick: function () {
            state.equipped[slot.id] = DEFAULTS[slot.id];
            sound('click'); persist(); renderWardrobe();
          } });
        }
        showModal({
          title: it.name,
          html: '<div class="cell-art">' + itemArt(id) + '</div>' +
            (badgesFor(it) || '<span style="opacity:.6">Без бонусов</span>') +
                '<div class="cell-desc">Слот: ' + slot.title.replace(/^\S+\s/, '') + '</div>',
          actions: actions
        });
      });
    });
    ['combat', 'farm'].forEach(function (kind) {
      $('eq-' + kind).addEventListener('click', function () {
        var b = state.boosters[kind];
        var label = kind === 'combat' ? 'Бустер I (Боевой)' : 'Бустер II (Фарм/Удача)';
        var actions = [{ label: 'В магазин бустеров', cls: 'btn-gold', onClick: function () {
          shopTab = 'boosters'; shopPage = 0; selectedItem = null; renderShop();
        } }];
        if (boosterActive(kind)) {
          actions.unshift({ label: 'Снять бустер', cls: 'btn-orange', onClick: function () {
            state.boosters[kind] = null; sound('click'); persist(); renderWardrobe();
          } });
          var bo = BOOSTERS[b.id];
          showModal({
            title: label + ': ' + bo.name,
            html: '<div class="cell-desc">' + bo.desc + '</div><div class="cell-desc">Осталось боёв: ' + b.charges + '</div>',
            actions: actions
          });
        } else {
          showModal({
            title: label,
            html: '<div class="cell-desc">Слот пуст. Купи бустер в магазине — он даст усиление на 3 боя или уровня.</div>',
            actions: actions
          });
        }
      });
    });
  }

  function renderShop() {
    // --- Вкладка Бустеров: отдельная ветка ---
    if (shopTab === 'boosters') {
      var ids = Object.keys(BOOSTERS);
      var prev = $('shop-preview');
      var sel = boosterSel && BOOSTERS[boosterSel] ? boosterSel : ids[0];
      var bo = BOOSTERS[sel];
      prev.innerHTML =
        '<div class="sp-ico">' + (itemImgSrc(sel) ? '<img src="' + itemImgSrc(sel) + '" class="booster-img">' : '<span class="booster-ico">' + bo.ico + '</span>') + '</div>' +
        '<div class="sp-name">' + bo.name + '</div>' +
        '<div class="sp-badges"><span class="sp-badge">' + bo.desc + '</span></div>' +
        '<div class="sp-actions"><span class="sp-price">' + bo.price + ' 🪙</span>' +
        '<button class="btn btn-gold" id="sp-buy">Купить</button></div>';
      $('sp-buy').addEventListener('click', function () { buyBooster(sel); });

      var grid = $('shop-grid');
      grid.innerHTML = '';
      ids.forEach(function (id) {
        var b = BOOSTERS[id];
        var card = document.createElement('button');
        card.className = 'shop-card' + (id === sel ? ' selected' : '');
        card.innerHTML =
          '<div class="sc-ico-lg">' + (itemImgSrc(id) ? '<img src="' + itemImgSrc(id) + '" class="booster-img-sm">' : '<span class="booster-ico">' + b.ico + '</span>') + '</div>' +
          '<div class="sc-name">' + b.name + '</div>' +
          '<div class="sc-price">' + b.price + ' 🪙</div>';
        card.addEventListener('click', function () {
          boosterSel = id;
          sound('click');
          renderShop();
        });
        grid.appendChild(card);
      });
      return;
    }
    var items = Object.keys(ITEMS).filter(function (id) { return ITEMS[id].slot === shopTab; });
    var perPage = 6;
    var pages = Math.ceil(items.length / perPage);
    if (shopPage >= pages) shopPage = pages - 1;
    var pageItems = items.slice(shopPage * perPage, shopPage * perPage + perPage);
    if (!selectedItem || ITEMS[selectedItem].slot !== shopTab) {
      selectedItem = pageItems[0];
    }

    // --- Окно предпросмотра ---
    var it = ITEMS[selectedItem];
    var prev = $('shop-preview');
    var isOwned = state.owned.indexOf(selectedItem) !== -1;
    var isOn = state.equipped[shopTab] === selectedItem;
    var locked = it.minLevel > Math.min(state.level, MAX_LEVEL);
    var html =
      '<div class="sp-ico">' + itemArt(selectedItem) + '</div>' +
      '<div class="sp-name">' + it.name + '</div>' +
      '<div class="sp-badges">' + badgesFor(it) + '</div>';
    if (locked) {
      html += '<div class="sp-locked">🔒 Доступно с ' + it.minLevel + ' уровня — качай карту!</div>';
    } else if (!isOwned) {
      html += '<div class="sp-actions"><span class="sp-price">' + it.price + ' 🪙</span>' +
              '<button class="btn btn-gold sp-buy" id="sp-buy"' + (state.coins < it.price ? ' disabled' : '') + '>Купить</button></div>' +
              (state.coins < it.price ? '<div class="sp-locked">Стипендии не хватает — иди зарабатывай!</div>' : '');
    } else {
      html += '<div class="sp-actions"><button class="btn btn-green sp-buy" id="sp-wear"' + (isOn ? ' disabled' : '') + '>' +
              (isOn ? '✓ Надето' : 'Надеть') + '</button></div>';
    }
    prev.innerHTML = html;
    var buyBtn = $('sp-buy');
    if (buyBtn) buyBtn.addEventListener('click', function () { buyOrEquip(selectedItem); });
    var wearBtn = $('sp-wear');
    if (wearBtn) wearBtn.addEventListener('click', function () { buyOrEquip(selectedItem); });

    // --- Вкладки-капсулы ---
    var tabs = $('shop-tabs');
    tabs.innerHTML = '';
    SLOTS.concat([{ id: 'boosters', label: 'Бустеры' }]).forEach(function (slot) {
      var b = document.createElement('button');
      b.className = 'shop-tab' + (slot.id === shopTab ? ' active' : '');
      b.textContent = slot.label;
      b.addEventListener('click', function () {
        shopTab = slot.id;
        shopPage = 0;
        selectedItem = null;
        sound('click');
        renderShop();
      });
      tabs.appendChild(b);
    });

    // --- Сетка 2×3 ---
    var grid = $('shop-grid');
    grid.innerHTML = '';
    pageItems.forEach(function (id) {
      var item = ITEMS[id];
      var owned = state.owned.indexOf(id) !== -1;
      var worn = state.equipped[item.slot] === id;
      var lock = item.minLevel > Math.min(state.level, MAX_LEVEL);
      var card = document.createElement('button');
      card.className = 'shop-card' + (id === selectedItem ? ' selected' : '') +
                       (worn ? ' worn' : '') + (lock ? ' locked' : '');
      card.innerHTML =
        '<div class="sc-ico-lg">' + itemArt(id) + '</div>' +
        '<div class="sc-name">' + item.name + '</div>' +
        (lock ? '<div class="sc-lock">🔒 С ' + item.minLevel + ' ур.</div>'
              : '<div class="sc-price">' + (owned ? '✓ куплено' : item.price + ' 🪙') + '</div>');
      card.addEventListener('click', function () {
        selectedItem = id;
        sound('click');
        renderShop();
      });
      grid.appendChild(card);
    });

    // --- Переключатель страниц «1 2» ---
    var pager = $('shop-pages');
    pager.innerHTML = '';
    if (pages > 1) {
      for (var pg = 0; pg < pages; pg++) {
        (function (n) {
          var pb = document.createElement('button');
          pb.className = 'page-btn' + (n === shopPage ? ' current' : '');
          pb.textContent = n + 1;
          pb.addEventListener('click', function () {
            shopPage = n;
            sound('click');
            renderShop();
          });
          pager.appendChild(pb);
        })(pg);
      }
    }
  }

  function buyBooster(id) {
    var b = BOOSTERS[id];
    if (state.boosters[b.kind] && state.boosters[b.kind].id === id && state.boosters[b.kind].charges >= b.uses) {
      return; // уже заряжен по максимуму
    }
    if (state.coins < b.price) {
      showModal({
        title: 'Стипендии не хватает!',
        html: '«' + b.name + '» стоит ' + b.price + ' 🪙.\nЗарабатывай на уровнях и в Разборках!',
        actions: [{ label: 'Понял', cls: 'btn-blue' }]
      });
      return;
    }
    state.coins -= b.price;
    state.boosters[b.kind] = { id: id, charges: b.uses };
    sound('coin');
    persist();
    renderWardrobe();
  }

  function buyOrEquip(id) {
    var it = ITEMS[id];
    if (it.minLevel > Math.min(state.level, MAX_LEVEL)) {
      showModal({
        title: '🔒 Ещё рано!',
        html: '«' + it.name + '» откроется с ' + it.minLevel + ' уровня.\nИди качай карту уровней — Препод ждёт!',
        actions: [{ label: 'Учиться так учиться', cls: 'btn-green' }]
      });
      return;
    }
    if (state.owned.indexOf(id) !== -1) {
      state.equipped[it.slot] = id;
      sound('click');
    } else if (state.coins >= it.price) {
      state.coins -= it.price;
      state.owned.push(id);
      state.equipped[it.slot] = id;
      sound('coin');
    } else {
      showModal({
        title: 'Стипендии не хватает!',
        html: '«' + it.name + '» стоит ' + it.price + ' 🪙.\nЗарабатывай на уровнях,\nв Зачёте дня и в Разборках!',
        actions: [{ label: 'Понял, побегу зарабатывать', cls: 'btn-blue' }]
      });
      return;
    }
    persist();
    renderWardrobe();
  }

  /* ================= РАЗБОРКИ (ДУЭЛЬ) ================= */

  var DUEL_TIME = 12; // секунд на вопрос
  var duel = null;

  function startDuel() {
    var e = pick(ENEMIES);
    var maxHp = heroMaxHp() + (boosterActive('combat') && state.boosters.combat.id === 'shield' ? 50 : 0);
    duel = {
      enemy: e,
      combo: 0,
      pHp: maxHp, pMax: maxHp,
      eHp: e.hp, eMax: e.hp,
      questions: shuffle(window.SHARAGA_QUESTIONS.slice()),
      idx: 0, round: 0,
      locked: true, tickId: null, timeoutId: null, deadline: 0
    };
    showScreen('duel');
    sound('click');
    $('name-enemy').textContent = e.name + ' · ' + e.title;
    $('name-enemy').style.background = e.plate;
    $('img-enemy').src = e.img;
    $('doll-enemy').classList.toggle('mirror', e.img.indexOf('enemy_coach') !== -1);
    // Игрок выходит на разборки ровно в том прикиде из Гардероба
    renderHeroDoll($('fighter-doll'), state.equipped);
    updateDuelBars();
    updateComboStick();
    nextDuelQuestion();
  }

  /* Множитель серии: 1 → ×1.0, 2 → ×1.3, 3 → ×1.7, 4+ → ×2.3 */
  function comboMult(c) {
    if (c >= 4) return 2.3;
    if (c === 3) return 1.7;
    if (c === 2) return 1.3;
    return 1;
  }

  function updateComboStick() {
    var el = $('combo-stick');
    if (!el) return;
    if (duel && duel.combo >= 2) {
      el.innerHTML = '🔥 СЕРИЯ: ' + duel.combo + ' подряд · урон ×' + comboMult(duel.combo).toFixed(1);
      el.classList.remove('hidden');
      el.classList.add('pop');
      setTimeout(function () { el.classList.remove('pop'); }, 350);
    } else {
      el.classList.add('hidden');
    }
  }

  function duelCurrent() {
    if (duel.idx >= duel.questions.length) {
      var last = duel.questions[duel.questions.length - 1];
      duel.questions = duel.questions.concat(shuffle(window.SHARAGA_QUESTIONS.filter(function (q) { return q !== last; })));
    }
    return duel.questions[duel.idx];
  }

  function nextDuelQuestion() {
    var q = duelCurrent();
    duel.locked = false;
    duel.round++;
    $('duel-round').textContent = 'Раунд ' + duel.round;
    $('duel-question').textContent = q.q;
    $('duel-question').classList.remove('fade-in');
    void $('duel-question').offsetWidth;
    $('duel-question').classList.add('fade-in');
    var answers = $('duel-answers');
    answers.innerHTML = '';
    q.a.forEach(function (text, i) {
      var b = document.createElement('button');
      b.className = 'answer-btn';
      b.textContent = String.fromCharCode(0x0410 + i) + ') ' + text;
      b.addEventListener('click', function () { duelAnswer(i, b); });
      answers.appendChild(b);
    });
    startDuelTimer();
  }

  function startDuelTimer() {
    stopDuelTimer();
    var T = duelTime();
    duel.deadline = Date.now() + T * 1000;
    var fill = $('timer-fill');
    fill.classList.remove('low');
    fill.style.transition = 'none';
    fill.style.width = '100%';
    void fill.offsetWidth;
    fill.style.transition = 'width ' + T + 's linear';
    fill.style.width = '0%';
    duel.tickId = setInterval(function () {
      if (duel && duel.deadline - Date.now() < 4000) fill.classList.add('low');
    }, 200);
    duel.timeoutId = setTimeout(function () { duelAnswer(-1, null); }, T * 1000);
  }

  function stopDuelTimer() {
    if (!duel) return;
    clearInterval(duel.tickId);
    clearTimeout(duel.timeoutId);
  }

  function duelAnswer(i, btn) {
    if (!duel || duel.locked) return;
    var q = duel.questions[duel.idx];
    duel.locked = true;
    stopDuelTimer();
    var btns = document.querySelectorAll('#duel-answers .answer-btn');
    for (var k = 0; k < btns.length; k++) btns[k].disabled = true;
    var isCorrect = (i === q.c);
    if (btn) btn.classList.add(isCorrect ? 'correct' : 'wrong');
    if (!isCorrect && btns[q.c]) btns[q.c].classList.add('reveal');
    sound(isCorrect ? 'correct' : 'wrong');
    duel.idx++;

    if (isCorrect) {
      duel.combo++;
      var st = heroStats();
      var crit = Math.random() * 100 < st.ft + (boosterActive('combat') && state.boosters.combat.id === 'critspora' ? 25 : 0);
      var dmg = heroDamage() * comboMult(duel.combo) * (crit ? 2 : 1) * (0.85 + Math.random() * 0.3);
      if (boosterActive('combat') && state.boosters.combat.id === 'espresso') dmg = dmg * 1.4;
      dmg = Math.max(1, Math.round(dmg - (duel.enemy.armor || 0))); // броня босса
      throwObject('player', ITEMS[state.equipped.weapon].emoji, dmg, crit, function () {
        duel.eHp = Math.max(0, duel.eHp - dmg);
        updateDuelBars();
      }, itemImgSrc(state.equipped.weapon));
    } else {
      duel.combo = 0; // серия прервана — соперник бьёт в полную силу
      var hitDmg = duel.enemy.dmg;
      throwObject('enemy', duel.enemy.emoji, hitDmg, false, function () {
        duel.pHp = Math.max(0, duel.pHp - hitDmg);
        updateDuelBars();
      });
    }
    updateComboStick();
    setTimeout(duelTick, 1700);
  }

  function duelTick() {
    if (!duel) return;
    if (duel.eHp <= 0) { endDuel(true); return; }
    if (duel.pHp <= 0) { endDuel(false); return; }
    nextDuelQuestion();
  }

  /* Бросок предмета через арену с цифрой урона */
  function throwObject(side, emoji, dmg, crit, onHit, imgSrc) {
    var arena = $('arena');
    var aRect = arena.getBoundingClientRect();
    var fromF = $(side === 'player' ? 'fighter-player' : 'fighter-enemy');
    var toF = $(side === 'player' ? 'fighter-enemy' : 'fighter-player');
    var fRect = fromF.getBoundingClientRect();
    var tRect = toF.getBoundingClientRect();
    var p = document.createElement('div');
    p.className = 'projectile';
    if (imgSrc) {
      p.classList.add('proj-img');
      p.innerHTML = '<img src="' + imgSrc + '" alt="">';
    } else {
      p.textContent = emoji;
    }
    p.style.left = (fRect.left - aRect.left + fRect.width / 2 - 17) + 'px';
    p.style.top = (fRect.top - aRect.top + fRect.height * 0.45) + 'px';
    arena.appendChild(p);
    var dx = (tRect.left - fRect.left) + (tRect.width - fRect.width) / 2;
    var dy = (tRect.top - fRect.top) + tRect.height * 0.45 - fRect.height * 0.45;
    var spin = side === 'player' ? 720 : -720;

    function finish() {
      if (p.parentNode) p.remove();
      toF.classList.add('flinch');
      setTimeout(function () { toF.classList.remove('flinch'); }, 470);
      showDamage(toF, dmg, crit);
      sound('hit');
      if (onHit) onHit();
    }
    if (p.animate) {
      var anim = p.animate([
        { transform: 'translate(0px, 0px) rotate(0deg)' },
        { transform: 'translate(' + dx * 0.5 + 'px, ' + (dy * 0.5 - 110) + 'px) rotate(' + spin / 2 + 'deg)', offset: 0.5 },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + spin + 'deg)' }
      ], { duration: 750, easing: 'ease-in-out' });
      anim.onfinish = finish;
    } else {
      setTimeout(finish, 780);
    }
  }

  function showDamage(fighterEl, dmg, crit) {
    var d = document.createElement('div');
    d.className = 'dmg-float' + (crit ? ' crit' : '');
    d.textContent = (crit ? 'КРИТ! −' : '−') + dmg;
    fighterEl.appendChild(d);
    if (d.animate) {
      var anim = d.animate(
        [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-48px)', opacity: 0 }],
        { duration: 1100, easing: 'ease-out' }
      );
      anim.onfinish = function () { if (d.parentNode) d.remove(); };
    } else {
      setTimeout(function () { if (d.parentNode) d.remove(); }, 1100);
    }
  }

  function updateDuelBars() {
    $('hp-player').style.width = (100 * duel.pHp / duel.pMax) + '%';
    $('hp-player-num').textContent = duel.pHp + ' / ' + duel.pMax + ' HP';
    $('hp-enemy').style.width = (100 * duel.eHp / duel.eMax) + '%';
    $('hp-enemy-num').textContent = duel.eHp + ' / ' + duel.eMax + ' HP';
  }

  function endDuel(win) {
    var e = duel.enemy;
    var toHome = function () { duel = null; showScreen('home'); renderHome(); };
    if (win) {
      var reward = grantReward(e.reward || 150 + e.hp * 2);
      var repGain = (e.rep || 20) * (boosterActive('farm') && state.boosters.farm.id === 'dean' ? 2 : 1);
      state.rep += repGain;
      useBoosters();
      addCoins(reward);
      persist();
      sound('win');
      showModal({
        title: '🏆 ПОБЕДА В РАЗБОРКАХ!',
        html: 'Повержен: ' + e.name + '\nНаграда: +' + reward + ' 🪙 (Фарт учтён)\nРепутация: +' + repGain + ' 🏅',
        actions: [
          { label: 'Ещё разборки!', cls: 'btn-red', onClick: function () { duel = null; startDuel(); } },
          { label: 'В меню', cls: 'btn-blue', onClick: toHome }
        ]
      });
    } else {
      sound('wrong');
      useBoosters();
      showModal({
        title: '💥 Тебя задавили…',
        html: 'Соперник: ' + e.name + '\nТвоё HP кончилось!\nСовет: оденься в Гардеробе и качай Смекалку.',
        actions: [
          { label: '📹 Пересдать за рекламу', cls: 'btn-gold', onClick: function () {
              window.SharagaVK.showRewarded().then(function (ok) {
                if (ok && duel) {
                  duel.pHp = Math.ceil(duel.pMax * 0.6); // возвращаем 60% HP
                  updateDuelBars();
                  showScreen('duel');
                  nextDuelQuestion();
                } else if (!ok) { endDuel(false); }
              });
            } },
          { label: '🔄 Реванш', cls: 'btn-orange', onClick: function () { duel = null; startDuel(); } },
          { label: 'В меню', cls: 'btn-blue', onClick: toHome }
        ]
      });
    }
    renderHome();
  }

  /* ================= ИНИЦИАЛИЗАЦИЯ ================= */

  function wire() {
    $('btn-map').addEventListener('click', function () { sound('click'); renderMap(); });
    $('btn-back-home').addEventListener('click', function () { sound('click'); showScreen('home'); renderHome(); });
    $('btn-infinite').addEventListener('click', startInfinite);
    $('btn-daily').addEventListener('click', startDaily);
    $('btn-prestige').addEventListener('click', goPrestige);
    $('btn-wardrobe').addEventListener('click', function () { sound('click'); renderWardrobe(); });
    $('btn-ad-coins').addEventListener('click', function () {
      sound('click');
      window.SharagaVK.showRewarded().then(function (ok) {
        if (ok) {
          addCoins(150);
          showModal({
            title: '📺 Реклама просмотрена!',
            html: 'Препод уважает трудолюбие!\\nНачислено: +150 🪙 Стипендии.',
            actions: [{ label: 'Красота!', cls: 'btn-green' }]
          });
        } else {
          showModal({
            title: 'Реклама не загрузилась',
            html: 'Похоже, рекламный блок ещё не готов.\\nПопробуй чуть позже!',
            actions: [{ label: 'Ладно', cls: 'btn-blue' }]
          });
        }
      });
    });
    wireEqCells();
    $('btn-back-wardrobe').addEventListener('click', function () { sound('click'); showScreen('home'); renderHome(); });
    $('btn-duel').addEventListener('click', startDuel);
    $('btn-quit-duel').addEventListener('click', function () {
      if (!duel) { showScreen('home'); renderHome(); return; }
      stopDuelTimer(); // пауза, пока открыта модалка
      showModal({
        title: 'Свалить с разборок?',
        html: 'Прогресс дуэли пропадёт,\nно репутация останется.\nСоперник запомнит. Ой как запомнит!',
        actions: [
          { label: 'Остаться драться', cls: 'btn-red', onClick: function () { if (duel) startDuelTimer(); } },
          { label: '🏃 Свалить', cls: 'btn-orange', onClick: function () { duel = null; showScreen('home'); renderHome(); } }
        ]
      });
    });
  }

  async function boot() {
    await window.SharagaVK.init();
    var saved = null;
    try { saved = await window.SharagaVK.load(); } catch (e) { saved = null; }
    if (saved && typeof saved === 'object' && saved.v === 1) {
      state = Object.assign(defaultState(), saved);
      if (!state.hints) state.hints = defaultState().hints;
      migrateSave();
      persist(); // мигрированный сейв сразу пишем обратно
    }
    wire();
    renderHome();
    console.info('[Шарага] Готово! Режим: ' + (window.SharagaVK.isVK() ? 'VK Mini App' : 'локальный браузер (localStorage)'));
  }

  /* Миграция старых сейвов: одежда (head/top/legs/shoes) и старые id
     больше не существуют — переходим на «Рюкзак и Снаряжение». */
  function migrateSave() {
    var def = defaultState();
    var validIds = Object.keys(ITEMS);
    if (!state.owned || !state.owned.length) state.owned = def.owned.slice();
    if (!state.equipped) state.equipped = Object.assign({}, def.equipped);
    // выбрасываем id из несуществующих слотов и несуществующие вещи
    var cleaned = {};
    SLOTS.forEach(function (slot) {
      var cur = state.equipped[slot.id];
      cleaned[slot.id] = (cur && validIds.indexOf(cur) !== -1 && ITEMS[cur].slot === slot.id)
        ? cur : def.equipped[slot.id];
    });
    state.equipped = cleaned;
    state.owned = state.owned.filter(function (id) { return validIds.indexOf(id) !== -1; });
    SLOTS.forEach(function (slot) {
      if (state.owned.indexOf(def.equipped[slot.id]) === -1) state.owned.push(def.equipped[slot.id]);
    });
    // бустеры: старые сейвы без них; невалидные — выбрасываем
    if (!state.boosters || typeof state.boosters !== 'object') state.boosters = { combat: null, farm: null };
    ['combat', 'farm'].forEach(function (kind) {
      var b = state.boosters[kind];
      if (b && (!BOOSTERS[b.id] || BOOSTERS[b.id].kind !== kind)) state.boosters[kind] = null;
      else if (b && (typeof b.charges !== 'number' || b.charges < 1)) state.boosters[kind] = null;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
