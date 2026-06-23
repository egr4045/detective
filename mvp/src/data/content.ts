import type { ClueDef, GameNode, Location, Suspect, Thread } from '../types'

// ───────────────────────────────────────────────────────────────────────────
// МОК-ИСТОРИЯ «Последний гудок» (срез на 2 вывода — для обкатки набора механик).
// Цель: прогнать ВСЕ механики на минимальном контенте.
//   нить «Эксперт»: тело → токсикология(головоломка) → санитар(допрос)
//                   → ВЫВОД 1 «убийство» (стена: КОМБО с Детективом)
//                   → протокол → ВЫВОД-мост (стена: ПЕРЕДАЧА Детективу)
//   нить «Детектив»: берег, дело Веры → (после передачи) капитан → ВЫВОД 2 «мотив»
//   победа: оба вывода готовы → обвинение → назвать виновного.
// ───────────────────────────────────────────────────────────────────────────

export const THREADS: Record<string, Thread> = {
  expert: {
    id: 'expert',
    name: 'Судмедэксперт',
    subtitle: 'Доктор Райм — читает тела',
    color: '#7fb0c8',
    skills: { obs: 3, ded: 3, con: 0, prs: 1 },
    start: 'morgue',
    portrait: '/assets/characters/expert.png',
  },
  cop: {
    id: 'cop',
    name: 'Детектив',
    subtitle: 'Сержант Холл — первый на месте',
    color: '#c8a87f',
    skills: { obs: 3, ded: 1, con: 1, prs: 3 },
    start: 'scene',
    portrait: '/assets/characters/cop.png',
  },
}

export const LOCATIONS: Record<string, Location> = {
  morgue: { id: 'morgue', thread: 'expert', name: 'Городской морг' },
  scene: { id: 'scene', thread: 'cop', name: 'Маяк — место гибели' },
  precinct: { id: 'precinct', thread: 'cop', name: 'Полицейский участок' },
}

export const CLUES: Record<string, ClueDef> = {
  ligature: {
    title: 'Странгуляционная борозда',
    text: 'След на шее не соответствует падению с маяка. Её душили.',
    kind: 'plot',
  },
  chloral: {
    title: 'Хлоралгидрат в крови',
    text: '«Нокаут-капли». Веру усыпили незадолго до смерти.',
    kind: 'plot',
  },
  wet_before: {
    title: 'Мокрая до воды',
    text: 'Одежда пропиталась водой ДО того, как тело попало в море.',
    kind: 'plot',
  },
  forged: {
    title: 'Подделанная подпись',
    text: 'Подпись патологоанатома в протоколе вскрытия подделана.',
    kind: 'plot',
    image: '/assets/items/protocol.png',
  },
  staged: {
    title: 'Нет следов борьбы',
    text: 'У кромки воды нет следов борьбы — тело сюда принесли.',
    kind: 'plot',
  },
  ticket: {
    title: 'Билет в один конец',
    text: 'Вера купила билет и собрала чемодан. Она бежала из города.',
    kind: 'plot',
    image: '/assets/items/ticket.png',
  },
  book: {
    title: '«Красная книга»',
    text: 'Капитан порта искал учётную книгу Веры — компромат на контрабанду.',
    kind: 'plot',
    image: '/assets/items/redbook.png',
  },
  hunch: {
    title: 'Догадка',
    text: 'Импровизация дала зацепку вне протокола.',
    kind: 'hunch',
  },
}

export const NODES: Record<string, GameNode> = {
  // ── НИТЬ «ЭКСПЕРТ» / МОРГ ───────────────────────────────────────────────
  e_body: {
    id: 'e_body',
    thread: 'expert',
    loc: 'morgue',
    type: 'evidence',
    name: 'Осмотреть тело',
    desc: 'Утопленница с маяка. Официально — суицид. Что скажет тело?',
    check: { skill: 'obs', dc: 10 },
    gives: ['ligature'],
  },
  e_tox: {
    id: 'e_tox',
    thread: 'expert',
    loc: 'morgue',
    type: 'puzzle',
    name: 'Токсикологический анализ',
    desc: 'Хроматограмма крови. Найдите аномальный пик.',
    puzzle: {
      prompt: 'Кликните по аномально высокому пику в «запретной» (красной) зоне спектра.',
      hint: 'Нормальные пики — слева и невысокие. Ищите одинокий высокий столбец справа, на красном фоне.',
    },
    gives: ['chloral'],
  },
  e_orderly: {
    id: 'e_orderly',
    thread: 'expert',
    loc: 'morgue',
    type: 'npc',
    name: 'Санитар Дойл',
    desc: 'Принимал тело ночью. Нервничает.',
    portrait: '/assets/characters/doyle.png',
    dialogue: [
      { q: '«Что скажете о теле?»', a: '«Обычная утопленница, как в протоколе. Чего ещё?»' },
      { q: '«Кто привёз её?»', a: '«Портовые. Ночью. Я только расписался.»' },
    ],
    press: {
      label: 'Надавить: «Почему одежда была мокрой ещё в каталке, до прозекторской?»',
      skill: 'prs',
      dc: 11,
      gives: ['wet_before'],
    },
  },
  e_concl_murder: {
    id: 'e_concl_murder',
    thread: 'expert',
    loc: 'morgue',
    type: 'conclusion',
    name: 'Сформулировать вывод',
    desc: 'Связать борозду, токсикологию и «мокрую до воды».',
    requires: ['ligature', 'chloral', 'wet_before'],
    conclusion: { id: 'c_murder', title: 'Это убийство, инсценированное под утопление' },
    // СТЕНА: комбо — доступ к месту/протоколу у Детектива (его Наблюдательность).
    wall: { type: 'combo', partner: 'cop', skill: 'obs', dc: 12, opens: ['e_report'] },
  },
  e_report: {
    id: 'e_report',
    thread: 'expert',
    loc: 'morgue',
    type: 'evidence',
    name: 'Протокол вскрытия',
    desc: 'Детектив достал оригинал из участка. Что-то не так с подписью.',
    hidden: true,
    check: { skill: 'ded', dc: 10 },
    gives: ['forged'],
  },
  e_concl_forged: {
    id: 'e_concl_forged',
    thread: 'expert',
    loc: 'morgue',
    type: 'conclusion',
    name: 'Вывод по протоколу',
    desc: 'Подпись подделана — значит, дело прикрывают сверху.',
    requires: ['forged'],
    conclusion: { id: 'c_forged', title: 'Протокол подменили — дело прикрывают сверху' },
    // СТЕНА: передача — «кто давит сверху» это тема Детектива.
    wall: { type: 'handoff', to: 'cop', opens: ['c_captain'] },
  },

  // ── НИТЬ «ДЕТЕКТИВ» / БЕРЕГ + УЧАСТОК ───────────────────────────────────
  c_photos: {
    id: 'c_photos',
    thread: 'cop',
    loc: 'scene',
    type: 'evidence',
    name: 'Осмотреть берег у маяка',
    desc: 'Место, где нашли тело на рассвете.',
    check: { skill: 'obs', dc: 8 },
    gives: ['staged'],
  },
  c_records: {
    id: 'c_records',
    thread: 'cop',
    loc: 'precinct',
    type: 'evidence',
    name: 'Поднять дело Веры Лэнг',
    desc: 'Личное дело и опись изъятого.',
    check: { skill: 'con', dc: 9 },
    gives: ['ticket'],
  },
  c_captain: {
    id: 'c_captain',
    thread: 'cop',
    loc: 'precinct',
    type: 'npc',
    name: 'Капитан порта Морл',
    desc: 'Пришёл «дать показания». Слишком спокоен.',
    portrait: '/assets/characters/captain.png',
    hidden: true,
    dialogue: [
      { q: '«Знали Веру Лэнг?»', a: '«Пела в «Синем попугае». Трагедия. Чем могу помочь?»' },
      { q: '«Где вы были той ночью?»', a: '«В порту. Дюжина людей подтвердит.»' },
    ],
    press: {
      label: 'Надавить: «Зачем ваши люди перерыли её гримёрку в поисках красной книги?»',
      skill: 'prs',
      dc: 11,
      gives: ['book'],
    },
  },
  c_concl_motive: {
    id: 'c_concl_motive',
    thread: 'cop',
    loc: 'precinct',
    type: 'conclusion',
    name: 'Сформулировать мотив',
    desc: 'Связать переданный вывод эксперта с «красной книгой».',
    requires: ['book'],
    conclusion: { id: 'c_motive', title: 'Мотив — компромат: учётная книга контрабанды' },
    wall: null,
  },
}

// Финал: для обвинения нужны оба вывода — c_murder (через комбо) и c_motive.
export const FINAL = {
  needConclusions: ['c_murder', 'c_motive'],
  suspects: [
    { id: 'morl', name: 'Капитан порта Морл', note: 'Искал «красную книгу», крышует контрабанду.' },
    { id: 'lora', name: 'Сестра Веры — Лора', note: 'Наняла расследование. Наследство?' },
    { id: 'barman', name: 'Бармен «Синего попугая»', note: 'Видел Веру последним в клубе.' },
  ] as Suspect[],
  culprit: 'morl',
  reveal:
    'Капитан порта Морл усыпил Веру нокаут-каплями, задушил и сбросил у маяка, ' +
    'инсценировав суицид, чтобы вернуть учётную книгу о контрабанде. Подпись в протоколе ' +
    'подделали, чтобы закрыть дело. Нити эксперта и детектива сошлись — дело раскрыто.',
}
