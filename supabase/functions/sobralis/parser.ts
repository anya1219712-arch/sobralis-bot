// Разбор свободного текста про удобное время: «чт после 19, пт не могу».
// Работает без нейросети: правила для частых русских формулировок.
// Результат: для каждого дня недели (1 = пн … 7 = вс) список интервалов в минутах
// от полуночи; пустой список — «в этот день не могу».

export type Interval = [number, number];
export type Availability = Record<number, Interval[]>;
export interface Parsed {
  days: Availability; // только дни, о которых человек что-то сказал
  noneThisWeek?: boolean; // «на этой неделе не смогу»
  minus?: Availability;   // «в пт в 16–17 не могу» — вычесть из уже известного времени
  timeOnly?: boolean;     // «с 14» без дня: время относится к дням, названным раньше
}

export const DAY_SHORT = ["", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const DAY_FULL = ["", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"];

export const DAY_START = 9 * 60; // «весь день» = 9:00–23:00
export const DAY_END = 23 * 60;

const DAY_WORDS: [RegExp, number[]][] = [
  [/^(пн|пнд|понед\S*|понедельн\S*)$/, [1]],
  [/^(вт|втр|вторн\S*|вторник\S*)$/, [2]],
  [/^(ср|срд|сред\S*|среду)$/, [3]],
  [/^(чт|чтв|четв\S*|четверг\S*)$/, [4]],
  [/^(пт|птн|пятн\S*|пятниц\S*)$/, [5]],
  [/^(сб|суб|субб\S*|суббот\S*)$/, [6]],
  [/^(вс|вск|воскр\S*|воскресен\S*)$/, [7]],
  [/^(будни|будням|будний|будние|буднях|рабочие|рабочим)$/, [1, 2, 3, 4, 5]],
  [/^(выходные|выходных|выходным|выхи|выхах)$/, [6, 7]],
];

const NEG = /(не\s*мог\S*|не\s*смог\S*|не\s*получ\S*|не\s*выйд\S*|не\s*буд\S*|нет|занят\S*|пас|без\s*меня|не\s*вариант)/;

function fmt(m: number) {
  const h = Math.floor(m / 60), mm = m % 60;
  return `${h}:${mm.toString().padStart(2, "0")}`;
}

/** Нормализация: нижний регистр, ё→е, тире. */
function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

// Числа словами: «в шесть», «после семи», «с десяти до двенадцати»
const NUM_WORDS: [string, number][] = [
  ["одиннадцат[ьи]", 11], ["двенадцат[ьи]", 12], ["десят[ьи]", 10], ["девят[ьи]", 9], ["восьм[иь]|восемь", 8],
  ["сем[ьи]", 7], ["шест[ьи]", 6], ["пят[ьи]", 5], ["четыр[еех]+|четырех", 4], ["тр[иех]+|трех", 3], ["дв[ау]х?|двух", 2],
  ["одного|час(?= дня| ночи)", 1], ["полдень|полудня", 12],
];
// «полвосьмого», «в половине восьмого» → 7:30
const ORD_GEN: [string, number][] = [
  ["первого", 1], ["второго", 2], ["третьего", 3], ["четвертого", 4], ["пятого", 5], ["шестого", 6],
  ["седьмого", 7], ["восьмого", 8], ["девятого", 9], ["десятого", 10], ["одиннадцатого", 11], ["двенадцатого", 12],
];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const DOW_TOKEN = ["", "пн", "вт", "ср", "чт", "пт", "сб", "вс"];

function dowOfDate(day: number, month: number, start?: Date) {
  const base = start ? new Date(start.getTime() + 3 * 3600000) : new Date();
  let year = base.getUTCFullYear();
  // если месяц уже прошёл — значит следующий год
  if (month < base.getUTCMonth() - 1) year++;
  const d = new Date(Date.UTC(year, month, day));
  const w = d.getUTCDay();
  return w === 0 ? 7 : w;
}

/** Переводит живые формулировки в форму, понятную правилам. */
export function preprocess(s: string, start?: Date) {
  let t = norm(s);
  for (const [w, n] of ORD_GEN) {
    t = t.replace(new RegExp(`(?:в )?(?:пол|половин[еау] )${w}`, "g"), `в ${n - 1 === 0 ? 12 : n - 1}:30`);
  }
  // даты: «12 декабря», «12-го декабря», «12.12»
  t = t.replace(/(\d{1,2})(?:-?го)? (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/g,
    (_m, d, mon) => DOW_TOKEN[dowOfDate(+d, MONTHS_GEN.indexOf(mon), start)]);
  const startMonth = start ? new Date(start.getTime() + 3 * 3600000).getUTCMonth() + 1 : new Date().getUTCMonth() + 1;
  t = t.replace(/(?<![\d:.])(\d{1,2})\.(\d{1,2})(?![\d:.])/g, (m, d, mon) => {
    const mm = +mon;
    if (mm >= 1 && mm <= 12 && (mm === startMonth || mm === (startMonth % 12) + 1) && +d >= 1 && +d <= 31) return DOW_TOKEN[dowOfDate(+d, mm - 1, start)];
    return m;
  });
  for (const [w, n] of NUM_WORDS) {
    t = t.replace(new RegExp(`(?<![а-я])(?:${w})(?![а-я])`, "g"), String(n));
  }
  t = t.replace(/(\d{1,2}) час(?:а|ов)?/g, "$1"); // «в 7 часов» → «в 7»
  t = t.replace(/часов (?:в|к|около) (\d)/g, "в $1");   // «часов в 7»
  return t;
}

function hourFix(h: number, ctx: string, isEnd = false) {
  // «после 7» скорее вечер; «7 утра» — утро
  if (/утр/.test(ctx)) return h === 12 ? 0 : h;
  if (/(вечер|веч|дня|ночи)/.test(ctx) && h < 12) return h + 12;
  if (h >= 1 && h <= 7) return h + 12;
  if (isEnd && h === 0) return 24;
  return h;
}

function toMin(hStr: string, mStr: string | undefined, ctx: string, isEnd = false) {
  const h = hourFix(parseInt(hStr, 10), ctx, isEnd);
  const m = mStr ? parseInt(mStr, 10) : 0;
  if (h > 24 || m > 59) return null;
  return Math.min(h * 60 + m, 24 * 60);
}

const T = String.raw`(\d{1,2})(?:[:.](\d{2}))?`;

/** Ищет время в куске текста. Возвращает интервал или null. */
export function parseTime(clause: string): Interval | null {
  let m: RegExpMatchArray | null;
  // 19-21, с 19 до 21, 19:30-21, от 10 до 14
  m = clause.match(new RegExp(String.raw`(?:с|от)?\s*${T}\s*(?:-|до|по)\s*${T}(\s*\S+)?`));
  if (m) {
    const ctx = m[5] || "";
    let a = toMin(m[1], m[2], ctx), b = toMin(m[3], m[4], ctx, true);
    if (a != null && b != null) {
      if (b <= a && b + 12 * 60 <= 24 * 60) b += 12 * 60; // «с 10 до 2» → до 14
      if (b > a) return [a, b];
    }
  }
  // после 19, с 19, от 19, начиная с 19, не раньше 19
  m = clause.match(new RegExp(String.raw`(?:после|с|от|не\s*раньше|начиная\s*с)\s*${T}(\s*\S+)?`));
  if (m) {
    const a = toMin(m[1], m[2], m[3] || "");
    if (a != null) return [a, Math.max(DAY_END, a + 60)];
  }
  // до 15, не позже 15
  m = clause.match(new RegExp(String.raw`(?:до|не\s*позже|не\s*позднее)\s*${T}(\s*\S+)?`));
  if (m) {
    const b = toMin(m[1], m[2], m[3] || "", true);
    if (b != null && b > DAY_START) return [DAY_START, b];
  }
  // в 19, к 19, на 19
  m = clause.match(new RegExp(String.raw`(?:^|\s)(?:в|к|на|около)\s*${T}(\s*\S+)?`));
  if (m) {
    const a = toMin(m[1], m[2], m[3] || "");
    if (a != null) return [a, a + 180];
  }
  if (/после обеда/.test(clause)) return [14 * 60, 18 * 60];
  if (/до обеда/.test(clause)) return [DAY_START, 13 * 60];
  if (/ближе к вечеру|под вечер/.test(clause)) return [17 * 60, DAY_END];
  if (/поздно вечером|поздн/.test(clause)) return [20 * 60, DAY_END];
  if (/утр/.test(clause)) return [9 * 60, 12 * 60];
  if (/обед/.test(clause)) return [12 * 60, 15 * 60];
  if (/(днем|днём|днeм|день\b|в течение дня)/.test(clause) && !/любой день|каждый день|весь день/.test(clause)) return [12 * 60, 18 * 60];
  if (/после работы/.test(clause)) return [19 * 60, DAY_END];
  if (/вечер/.test(clause)) return [18 * 60, DAY_END];
  if (/весь день|целый день|в любое время|любое время|когда угодно|без разницы|все равно|подстроюсь/.test(clause)) return [DAY_START, DAY_END];
  return null;
}

/** Дни, упомянутые в куске текста (с учётом диапазонов «пн-ср», «с пн по ср»). */
export function parseDays(clause: string, roundStartDow?: number): number[] {
  const words = clause.split(/[^a-zа-я0-9-]+/).flatMap((w) => w.split(/(?<=[а-я])-(?=[а-я])/));
  const found: number[] = [];
  const dayOf = (w: string): number[] | null => {
    for (const [re, d] of DAY_WORDS) if (re.test(w)) return d;
    return null;
  };
  // диапазоны
  const rangeRe = /(?:с\s+)?([а-я]+)\s*(?:-|по)\s*([а-я]+)/g;
  let r: RegExpExecArray | null;
  while ((r = rangeRe.exec(clause))) {
    const a = dayOf(r[1]), b = dayOf(r[2]);
    if (a && b && a.length === 1 && b.length === 1 && a[0] < b[0]) {
      for (let d = a[0]; d <= b[0]; d++) found.push(d);
    }
  }
  for (const w of words) {
    const d = dayOf(w);
    if (d) found.push(...d);
  }
  if (roundStartDow) {
    if (/послезавтра/.test(clause)) found.push(((roundStartDow + 1) % 7) + 1);
    else if (/завтра/.test(clause)) found.push((roundStartDow % 7) + 1);
    if (/сегодня/.test(clause)) found.push(roundStartDow);
  }
  if (/(любой|каждый|всю неделю|все дни|в любой|ежедневно|когда угодно|без разницы|все равно|любое время|когда удобно|мне норм|подстроюсь)/.test(clause)) found.push(1, 2, 3, 4, 5, 6, 7);
  return [...new Set(found)].sort();
}

/**
 * Главная функция. roundStartDow — день недели начала раунда (для «завтра»).
 * Возвращает null, если не удалось понять ни дня, ни времени.
 */
export function parseAvailability(text: string, roundStartDow?: number, roundStart?: Date): Parsed | null {
  // «я с Курской», «еду от Таганки» — это откуда едут, а не время: убираем до разбора времени
  const noStation = text.replace(/(?:^|[\s,;.])(?:я\s+|еду\s+|поеду\s+)*(?:с|со|от)\s+(?:м\.?\s*|метро\s+)?[А-ЯЁ][а-яё-]+(?:\s+[А-ЯЁ][а-яё-]+)?/g, " ");
  const s = preprocess(noStation, roundStart);
  if (!s) return null;
  if (/^(не\s*смогу|не\s*могу|пас|без меня|не получится)\.?!?$/.test(s) ||
      /(на этой неделе|всю неделю|эту неделю)\s*(не\s*мог|не\s*смог|занят|никак|пас)/.test(s) ||
      /(не\s*смогу|не\s*могу|занят\S*)\s*(на этой неделе|всю неделю|эту неделю)/.test(s)) {
    return { days: {}, noneThisWeek: true };
  }

  const days: Availability = {};
  let exceptDays: number[] = [];
  const kr = s.match(/кроме\s+([а-я ,и-]+)/);
  if (kr) exceptDays = parseDays(kr[1], roundStartDow);

  const clauses = s.replace(/кроме\s+[а-я ,и-]+/, " ").split(/[,;!?\n]|\.(?!\d)|\s(?:а|но)\s|\s(?:и|или)\s(?=(?:в |во |на )?(?:пн|вт|ср|чт|пт|сб|вс|понед|вторн|сред|четв|пятн|субб|воскр|выходн|будн))/).map((c) => c.trim()).filter(Boolean);
  let lastDays: number[] = [];
  let pending: number[] = []; // «пн, вт до 15» — дни без времени ждут время из следующего куска
  let anyTimeWithoutDay: Interval | null = null;

  let lastTime: Interval | null = null;
  let minus: Availability | undefined;
  for (const c of clauses) {
    const ds = parseDays(c, roundStartDow);
    let t = parseTime(c);
    if (!t && /(тоже|так же|также|аналогично)/.test(c) && lastTime) t = lastTime; // «пятница тоже»
    if (t) lastTime = t;
    const neg = NEG.test(c);
    const target = ds.length ? ds : lastDays;
    if (ds.length) lastDays = ds;
    if (neg && target.length && !t) {
      for (const d of target) days[d] = [];
      continue;
    }
    if (neg && t && target.length) {
      // «в пт в 16–17 не могу» → весь день, кроме 16–17; при дополнении вычитаем из прошлого ответа
      minus = minus ?? {};
      for (const d of target) {
        minus[d] = [...(minus[d] ?? []), t];
        days[d] = subtractIntervals(days[d]?.length ? days[d] : [[DAY_START, DAY_END]], [t]);
      }
      continue;
    }
    if (t && pending.length) {
      for (const d of pending) days[d] = [t];
      pending = [];
    }
    if (!target.length) {
      if (t) anyTimeWithoutDay = t;
      continue;
    }
    if (ds.length && !t && !neg) {
      pending = [...ds];
      for (const d of ds) days[d] = [[DAY_START, DAY_END]];
      continue;
    }
    pending = [];
    for (const d of target) {
      const iv: Interval = t ?? [DAY_START, DAY_END];
      if (!ds.length && days[d] && days[d].length && days[d][0][0] === DAY_START && days[d][0][1] === DAY_END) {
        days[d] = [iv]; // уточнили время для дней из прошлого куска
      } else {
        days[d] = [...(days[d] || []), iv];
      }
    }
  }

  if (anyTimeWithoutDay) {
    const known = Object.keys(days).map(Number);
    const free = [1, 2, 3, 4, 5, 6, 7].filter((d) => !known.includes(d) && !exceptDays.includes(d));
    if (!known.length || exceptDays.length) for (const d of free) days[d] = [anyTimeWithoutDay];
  }
  if (exceptDays.length) {
    const known = Object.keys(days).map(Number).filter((d) => !exceptDays.includes(d));
    if (!known.length) for (const d of [1, 2, 3, 4, 5, 6, 7]) if (!exceptDays.includes(d)) days[d] = [[DAY_START, DAY_END]];
    for (const d of exceptDays) days[d] = [];
  }

  for (const d of Object.keys(days)) days[+d] = mergeIntervals(days[+d]);
  if (!Object.keys(days).length) return null;
  const timeOnly = !!anyTimeWithoutDay && !exceptDays.length && Object.keys(days).length === 7 && !clauses.some((c) => parseDays(c, roundStartDow).length);
  const res: Parsed = minus ? { days, minus } : { days };
  if (timeOnly) res.timeOnly = true;
  return res;
}

export function mergeIntervals(list: Interval[]): Interval[] {
  const a = [...list].sort((x, y) => x[0] - y[0]);
  const out: Interval[] = [];
  for (const iv of a) {
    const last = out[out.length - 1];
    if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]);
    else out.push([iv[0], iv[1]]);
  }
  return out;
}

/** Вычитает интервалы: [[9,23]] − [[16,17]] = [[9,16],[17,23]] */
export function subtractIntervals(base: Interval[], cut: Interval[]): Interval[] {
  let out = base.map((x) => [x[0], x[1]] as Interval);
  for (const [a, b] of cut) {
    out = out.flatMap(([x, y]) => {
      if (b <= x || a >= y) return [[x, y] as Interval];
      const parts: Interval[] = [];
      if (a > x) parts.push([x, a]);
      if (b < y) parts.push([b, y]);
      return parts;
    });
  }
  return out.filter(([x, y]) => y - x >= 30);
}

/** «Чт с 19:00; Пт — не могу» */
export function describe(p: Parsed): string {
  if (p.noneThisWeek) return "на этой неделе не сможете";
  const keys = Object.keys(p.days).map(Number).sort();
  const can = keys.filter((d) => p.days[d].length);
  const cannot = keys.filter((d) => !p.days[d].length);
  const parts: string[] = [];
  const ivText = (ivs: Interval[]) =>
    ivs.map(([a, b]) => (a === DAY_START && b === DAY_END ? "весь день" : b >= DAY_END ? `с ${fmt(a)}` : a <= DAY_START ? `до ${fmt(b)}` : `${fmt(a)}–${fmt(b)}`)).join(", ");
  // объединяем дни с одинаковым временем
  const groups = new Map<string, number[]>();
  for (const d of can) {
    const k = ivText(p.days[d]);
    groups.set(k, [...(groups.get(k) || []), d]);
  }
  for (const [k, ds] of groups) {
    const dname = ds.length === 7 ? "Любой день" : ds.length === 5 && ds.join() === "1,2,3,4,5" ? "Будни" : ds.map((d) => DAY_SHORT[d]).join(", ");
    parts.push(`${dname} — ${k}`);
  }
  if (cannot.length) parts.push(`${cannot.map((d) => DAY_SHORT[d]).join(", ")} — не можете`);
  return parts.join("; ");
}

/** Как показать новое сообщение человека: для «не могу в 16–17» — «Пт — кроме 16:00–17:00» */
export function describeDelta(p: Parsed): string {
  if (!p.minus) return describe(p);
  const rest: Parsed = { days: Object.fromEntries(Object.entries(p.days).filter(([d]) => !p.minus![+d])) };
  const parts = Object.entries(p.minus).map(([d, ivs]) => `${DAY_SHORT[+d]} — не можете ${ivs.map(([a, b]) => `${fmt(a)}–${fmt(b)}`).join(", ")}`);
  const r = Object.keys(rest.days).length ? describe(rest) : "";
  return [r, ...parts].filter(Boolean).join("; ");
}

export function fmtTime(m: number) {
  return fmt(m);
}

// ---------- подбор слотов ----------

export interface Person { userId: number; name: string; parsed: Parsed }
export interface Slot { dow: number; start: number; end: number; who: number[]; total: number }

/**
 * Ищет до `limit` вариантов времени длительностью `duration` минут.
 * Сначала — где могут все ответившие, затем — где может больше всего людей.
 * Варианты стараемся брать в разные дни.
 */
export function findSlots(people: Person[], duration: number, allowedDows: number[], limit = 3): Slot[] {
  const active = people.filter((p) => !p.parsed.noneThisWeek);
  const total = active.length;
  if (!total) return [];
  const cands: Slot[] = [];
  for (const dow of allowedDows) {
    for (let start = 8 * 60; start + duration <= 24 * 60; start += 30) {
      const end = start + duration;
      const who = active
        .filter((p) => (p.parsed.days[dow] || []).some(([a, b]) => a <= start && b >= end))
        .map((p) => p.userId);
      if (who.length) cands.push({ dow, start, end, who, total });
    }
  }
  // начало общего окна: на 30 минут раньше тот же состав уже не может («я с 10», «я с 11» → с 11:00, а не 11:30)
  const key = (c: Slot) => `${c.dow}:${[...c.who].sort().join(",")}`;
  const seen = new Set(cands.map((c) => `${key(c)}@${c.start}`));
  const opens = (c: Slot) => !seen.has(`${key(c)}@${c.start - 30}`);
  // лучшие: больше людей → раньше по неделе → начало общего окна → время ближе к 19:00
  cands.sort((x, y) => y.who.length - x.who.length || allowedDows.indexOf(x.dow) - allowedDows.indexOf(y.dow) ||
    Number(opens(y)) - Number(opens(x)) || Math.abs(x.start - 19 * 60) - Math.abs(y.start - 19 * 60));
  const out: Slot[] = [];
  for (const c of cands) {
    if (out.length >= limit) break;
    if (out.some((o) => o.dow === c.dow)) continue;
    out.push(c);
  }
  for (const c of cands) {
    if (out.length >= limit) break;
    if (out.some((o) => o.dow === c.dow && Math.abs(o.start - c.start) < duration)) continue;
    // в тот же день не добавляем вариант, где может меньше людей, чем в уже предложенном — это сбивает с толку
    if (out.some((o) => o.dow === c.dow && o.who.length > c.who.length)) continue;
    if (!out.includes(c)) out.push(c);
  }
  return out.sort((x, y) => y.who.length - x.who.length || allowedDows.indexOf(x.dow) - allowedDows.indexOf(y.dow));
}

// ---------- дополнение ответа ----------

/** «ещё», «также», «тоже», «плюс» — человек дополняет, а не заменяет прошлый ответ */
export function isAdditive(text: string) {
  return /(^|[^а-яё])(ещ[её]|также|тоже|плюс|дополнительно|кроме того|а вот)([^а-яё]|$)/i.test(text);
}

/**
 * Объединяет прошлый ответ с новым. Дни из нового ответа заменяют старые
 * (или добавляются к ним, если человек пишет «ещё»); остальные дни остаются.
 */
export function mergeParsed(old: Parsed | null, neu: Parsed, additive: boolean): Parsed {
  if (!old || old.noneThisWeek || neu.noneThisWeek) return neu;
  const allDay = (iv: Interval[]) => iv.length === 1 && iv[0][0] === DAY_START && iv[0][1] === DAY_END;
  // «воскресенье» + потом «с 14» → воскресенье с 14
  if (neu.timeOnly && !old.timeOnly) {
    const t = Object.values(neu.days)[0] ?? [];
    const days: Availability = {};
    for (const [d, iv] of Object.entries(old.days)) days[+d] = iv.length && allDay(iv) ? t.map((x) => [x[0], x[1]] as Interval) : iv;
    return { days };
  }
  // «с 14» + потом «в воскресенье» → воскресенье с 14
  if (old.timeOnly && !neu.timeOnly) {
    const t = Object.values(old.days)[0] ?? [];
    const days: Availability = {};
    for (const [d, iv] of Object.entries(neu.days)) days[+d] = iv.length && allDay(iv) ? t.map((x) => [x[0], x[1]] as Interval) : iv;
    return { days };
  }
  const days: Availability = {};
  for (const [d, iv] of Object.entries(old.days)) days[+d] = iv.map((x) => [x[0], x[1]] as Interval);
  for (const [d, iv] of Object.entries(neu.days)) {
    const k = +d;
    if (neu.minus?.[k] && days[k]?.length) days[k] = subtractIntervals(days[k], neu.minus[k]); // вычитаем из прошлого
    else if (additive && iv.length && days[k]?.length) days[k] = mergeIntervals([...days[k], ...iv]);
    else days[k] = iv.map((x) => [x[0], x[1]] as Interval);
  }
  return { days };
}

/** Похоже ли сообщение из общего чата на ответ про время (а не на обычную болтовню) */
export function looksLikeAvailability(text: string) {
  const t = text.toLowerCase().replace(/ё/g, "е");
  if (t.length > 300 || t.startsWith("/")) return false;
  const cue = /(могу|можем|смогу|сможем|не могу|удобно|свобод|получится|подходит|подойд|давайте|давай|буду|занят|норм|вариант|можно|я за|не выйдет|не успеваю|успею|освобожусь|в любое|без разницы|допустим)/.test(t) ||
    /(^|[^а-я])(в |во )?(понедельник|вторник|сред[ауы]|четверг|пятниц[ауы]|суббот[ауы]|воскресень[ея]|пн|вт|ср|чт|пт|сб|вс|выходные|будни)([^а-я]|$)/.test(t) ||
    /(^|\s)(с|после|до|к|от)\s*\d{1,2}([:.]\d{2})?(\s|$|ч)/.test(t);
  const words = t.split(/\s+/).filter(Boolean).length;
  // вопрос к боту или собеседнику («а куда делась пт?») — не ответ
  if (!cue && (/\?\s*$/.test(t) || /(^|\s)(куда|почему|зачем|что|как|где|кто|разве)(\s|$)/.test(t))) return false;
  const timeish = /\d|утр|вечер|днем|обед|весь день|выходн|будн|любой|без разницы/.test(t);
  return cue || (words <= 6 && timeish);
}
