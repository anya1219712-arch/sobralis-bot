// Сгенерировано scripts/bundle.mjs из supabase/functions/sobralis/*.ts — не редактировать вручную.

// supabase/functions/sobralis/index.ts
import postgres from "npm:postgres@3.4.5";

// supabase/functions/sobralis/parser.ts
var DAY_SHORT = ["", "\u041F\u043D", "\u0412\u0442", "\u0421\u0440", "\u0427\u0442", "\u041F\u0442", "\u0421\u0431", "\u0412\u0441"];
var DAY_FULL = ["", "\u043F\u043E\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u0438\u043A", "\u0432\u0442\u043E\u0440\u043D\u0438\u043A", "\u0441\u0440\u0435\u0434\u0430", "\u0447\u0435\u0442\u0432\u0435\u0440\u0433", "\u043F\u044F\u0442\u043D\u0438\u0446\u0430", "\u0441\u0443\u0431\u0431\u043E\u0442\u0430", "\u0432\u043E\u0441\u043A\u0440\u0435\u0441\u0435\u043D\u044C\u0435"];
var DAY_START = 9 * 60;
var DAY_END = 23 * 60;
var DAY_WORDS = [
  [/^(пн|пнд|понед\S*|понедельн\S*)$/, [1]],
  [/^(вт|втр|вторн\S*|вторник\S*)$/, [2]],
  [/^(ср|срд|сред\S*|среду)$/, [3]],
  [/^(чт|чтв|четв\S*|четверг\S*)$/, [4]],
  [/^(пт|птн|пятн\S*|пятниц\S*)$/, [5]],
  [/^(сб|суб|субб\S*|суббот\S*)$/, [6]],
  [/^(вс|вск|воскр\S*|воскресен\S*)$/, [7]],
  [/^(будни|будням|будний|будние|буднях|рабочие|рабочим)$/, [1, 2, 3, 4, 5]],
  [/^(выходные|выходных|выходным|выхи|выхах)$/, [6, 7]]
];
var NEG = /(не\s*мог\S*|не\s*смог\S*|не\s*получ\S*|не\s*выйд\S*|не\s*буд\S*|нет|занят\S*|пас|без\s*меня|не\s*вариант)/;
function fmt(m) {
  const h = Math.floor(m / 60), mm = m % 60;
  return `${h}:${mm.toString().padStart(2, "0")}`;
}
function norm(s) {
  return s.toLowerCase().replace(/ё/g, "\u0435").replace(/[–—−]/g, "-").replace(/\s+/g, " ").trim();
}
var NUM_WORDS = [
  ["\u043E\u0434\u0438\u043D\u043D\u0430\u0434\u0446\u0430\u0442[\u044C\u0438]", 11],
  ["\u0434\u0432\u0435\u043D\u0430\u0434\u0446\u0430\u0442[\u044C\u0438]", 12],
  ["\u0434\u0435\u0441\u044F\u0442[\u044C\u0438]", 10],
  ["\u0434\u0435\u0432\u044F\u0442[\u044C\u0438]", 9],
  ["\u0432\u043E\u0441\u044C\u043C[\u0438\u044C]|\u0432\u043E\u0441\u0435\u043C\u044C", 8],
  ["\u0441\u0435\u043C[\u044C\u0438]", 7],
  ["\u0448\u0435\u0441\u0442[\u044C\u0438]", 6],
  ["\u043F\u044F\u0442[\u044C\u0438]", 5],
  ["\u0447\u0435\u0442\u044B\u0440[\u0435\u0435\u0445]+|\u0447\u0435\u0442\u044B\u0440\u0435\u0445", 4],
  ["\u0442\u0440[\u0438\u0435\u0445]+|\u0442\u0440\u0435\u0445", 3],
  ["\u0434\u0432[\u0430\u0443]\u0445?|\u0434\u0432\u0443\u0445", 2],
  ["\u043E\u0434\u043D\u043E\u0433\u043E|\u0447\u0430\u0441(?= \u0434\u043D\u044F| \u043D\u043E\u0447\u0438)", 1],
  ["\u043F\u043E\u043B\u0434\u0435\u043D\u044C|\u043F\u043E\u043B\u0443\u0434\u043D\u044F", 12]
];
var ORD_GEN = [
  ["\u043F\u0435\u0440\u0432\u043E\u0433\u043E", 1],
  ["\u0432\u0442\u043E\u0440\u043E\u0433\u043E", 2],
  ["\u0442\u0440\u0435\u0442\u044C\u0435\u0433\u043E", 3],
  ["\u0447\u0435\u0442\u0432\u0435\u0440\u0442\u043E\u0433\u043E", 4],
  ["\u043F\u044F\u0442\u043E\u0433\u043E", 5],
  ["\u0448\u0435\u0441\u0442\u043E\u0433\u043E", 6],
  ["\u0441\u0435\u0434\u044C\u043C\u043E\u0433\u043E", 7],
  ["\u0432\u043E\u0441\u044C\u043C\u043E\u0433\u043E", 8],
  ["\u0434\u0435\u0432\u044F\u0442\u043E\u0433\u043E", 9],
  ["\u0434\u0435\u0441\u044F\u0442\u043E\u0433\u043E", 10],
  ["\u043E\u0434\u0438\u043D\u043D\u0430\u0434\u0446\u0430\u0442\u043E\u0433\u043E", 11],
  ["\u0434\u0432\u0435\u043D\u0430\u0434\u0446\u0430\u0442\u043E\u0433\u043E", 12]
];
var MONTHS_GEN = ["\u044F\u043D\u0432\u0430\u0440\u044F", "\u0444\u0435\u0432\u0440\u0430\u043B\u044F", "\u043C\u0430\u0440\u0442\u0430", "\u0430\u043F\u0440\u0435\u043B\u044F", "\u043C\u0430\u044F", "\u0438\u044E\u043D\u044F", "\u0438\u044E\u043B\u044F", "\u0430\u0432\u0433\u0443\u0441\u0442\u0430", "\u0441\u0435\u043D\u0442\u044F\u0431\u0440\u044F", "\u043E\u043A\u0442\u044F\u0431\u0440\u044F", "\u043D\u043E\u044F\u0431\u0440\u044F", "\u0434\u0435\u043A\u0430\u0431\u0440\u044F"];
var DOW_TOKEN = ["", "\u043F\u043D", "\u0432\u0442", "\u0441\u0440", "\u0447\u0442", "\u043F\u0442", "\u0441\u0431", "\u0432\u0441"];
function dowOfDate(day, month, start) {
  const base = start ? new Date(start.getTime() + 3 * 36e5) : /* @__PURE__ */ new Date();
  let year = base.getUTCFullYear();
  if (month < base.getUTCMonth() - 1) year++;
  const d = new Date(Date.UTC(year, month, day));
  const w = d.getUTCDay();
  return w === 0 ? 7 : w;
}
function preprocess(s, start) {
  let t = norm(s);
  for (const [w, n] of ORD_GEN) {
    t = t.replace(new RegExp(`(?:\u0432 )?(?:\u043F\u043E\u043B|\u043F\u043E\u043B\u043E\u0432\u0438\u043D[\u0435\u0430\u0443] )${w}`, "g"), `\u0432 ${n - 1 === 0 ? 12 : n - 1}:30`);
  }
  t = t.replace(
    /(\d{1,2})(?:-?го)? (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/g,
    (_m, d, mon) => DOW_TOKEN[dowOfDate(+d, MONTHS_GEN.indexOf(mon), start)]
  );
  const startMonth = start ? new Date(start.getTime() + 3 * 36e5).getUTCMonth() + 1 : (/* @__PURE__ */ new Date()).getUTCMonth() + 1;
  t = t.replace(/(?<![\d:.])(\d{1,2})\.(\d{1,2})(?![\d:.])/g, (m, d, mon) => {
    const mm = +mon;
    if (mm >= 1 && mm <= 12 && (mm === startMonth || mm === startMonth % 12 + 1) && +d >= 1 && +d <= 31) return DOW_TOKEN[dowOfDate(+d, mm - 1, start)];
    return m;
  });
  for (const [w, n] of NUM_WORDS) {
    t = t.replace(new RegExp(`(?<![\u0430-\u044F])(?:${w})(?![\u0430-\u044F])`, "g"), String(n));
  }
  t = t.replace(/(\d{1,2}) час(?:а|ов)?/g, "$1");
  t = t.replace(/часов (?:в|к|около) (\d)/g, "\u0432 $1");
  return t;
}
function hourFix(h, ctx, isEnd = false) {
  if (/утр/.test(ctx)) return h === 12 ? 0 : h;
  if (/(вечер|веч|дня|ночи)/.test(ctx) && h < 12) return h + 12;
  if (h >= 1 && h <= 7) return h + 12;
  if (isEnd && h === 0) return 24;
  return h;
}
function toMin(hStr, mStr, ctx, isEnd = false) {
  const h = hourFix(parseInt(hStr, 10), ctx, isEnd);
  const m = mStr ? parseInt(mStr, 10) : 0;
  if (h > 24 || m > 59) return null;
  return Math.min(h * 60 + m, 24 * 60);
}
var T = String.raw`(\d{1,2})(?:[:.](\d{2}))?`;
function parseTime(clause) {
  let m;
  m = clause.match(new RegExp(String.raw`(?:с|от)?\s*${T}\s*(?:-|до|по)\s*${T}(\s*\S+)?`));
  if (m) {
    const ctx = m[5] || "";
    let a = toMin(m[1], m[2], ctx), b = toMin(m[3], m[4], ctx, true);
    if (a != null && b != null) {
      if (b <= a && b + 12 * 60 <= 24 * 60) b += 12 * 60;
      if (b > a) return [a, b];
    }
  }
  m = clause.match(new RegExp(String.raw`(?:после|с|от|не\s*раньше|начиная\s*с)\s*${T}(\s*\S+)?`));
  if (m) {
    const a = toMin(m[1], m[2], m[3] || "");
    if (a != null) return [a, Math.max(DAY_END, a + 60)];
  }
  m = clause.match(new RegExp(String.raw`(?:до|не\s*позже|не\s*позднее)\s*${T}(\s*\S+)?`));
  if (m) {
    const b = toMin(m[1], m[2], m[3] || "", true);
    if (b != null && b > DAY_START) return [DAY_START, b];
  }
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
function parseDays(clause, roundStartDow) {
  const words = clause.split(/[^a-zа-я0-9-]+/).flatMap((w) => w.split(/(?<=[а-я])-(?=[а-я])/));
  const found = [];
  const dayOf = (w) => {
    for (const [re, d] of DAY_WORDS) if (re.test(w)) return d;
    return null;
  };
  const rangeRe = /(?:с\s+)?([а-я]+)\s*(?:-|по)\s*([а-я]+)/g;
  let r;
  while (r = rangeRe.exec(clause)) {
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
    if (/послезавтра/.test(clause)) found.push((roundStartDow + 1) % 7 + 1);
    else if (/завтра/.test(clause)) found.push(roundStartDow % 7 + 1);
    if (/сегодня/.test(clause)) found.push(roundStartDow);
  }
  if (/(любой|каждый|всю неделю|все дни|в любой|ежедневно|когда угодно|без разницы|все равно|любое время|когда удобно|мне норм|подстроюсь)/.test(clause)) found.push(1, 2, 3, 4, 5, 6, 7);
  return [...new Set(found)].sort();
}
function parseAvailability(text, roundStartDow, roundStart) {
  const s = preprocess(text, roundStart);
  if (!s) return null;
  if (/^(не\s*смогу|не\s*могу|пас|без меня|не получится)\.?!?$/.test(s) || /(на этой неделе|всю неделю|эту неделю)\s*(не\s*мог|не\s*смог|занят|никак|пас)/.test(s) || /(не\s*смогу|не\s*могу|занят\S*)\s*(на этой неделе|всю неделю|эту неделю)/.test(s)) {
    return { days: {}, noneThisWeek: true };
  }
  const days = {};
  let exceptDays = [];
  const kr = s.match(/кроме\s+([а-я ,и-]+)/);
  if (kr) exceptDays = parseDays(kr[1], roundStartDow);
  const clauses = s.replace(/кроме\s+[а-я ,и-]+/, " ").split(/[,;!?\n]|\.(?!\d)|\s(?:а|но)\s|\s(?:и|или)\s(?=(?:в |во |на )?(?:пн|вт|ср|чт|пт|сб|вс|понед|вторн|сред|четв|пятн|субб|воскр|выходн|будн))/).map((c) => c.trim()).filter(Boolean);
  let lastDays = [];
  let pending = [];
  let anyTimeWithoutDay = null;
  let lastTime = null;
  for (const c of clauses) {
    const ds = parseDays(c, roundStartDow);
    let t = parseTime(c);
    if (!t && /(тоже|так же|также|аналогично)/.test(c) && lastTime) t = lastTime;
    if (t) lastTime = t;
    const neg = NEG.test(c);
    const target = ds.length ? ds : lastDays;
    if (ds.length) lastDays = ds;
    if (neg && target.length && !t) {
      for (const d of target) days[d] = [];
      continue;
    }
    if (neg && t && target.length) {
      for (const d of target) {
        if (t[0] <= DAY_START) days[d] = [[t[1], DAY_END]];
        else days[d] = [[DAY_START, t[0]]];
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
      const iv = t ?? [DAY_START, DAY_END];
      if (!ds.length && days[d] && days[d].length && days[d][0][0] === DAY_START && days[d][0][1] === DAY_END) {
        days[d] = [iv];
      } else {
        days[d] = [...days[d] || [], iv];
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
    if (!known.length) {
      for (const d of [1, 2, 3, 4, 5, 6, 7]) if (!exceptDays.includes(d)) days[d] = [[DAY_START, DAY_END]];
    }
    for (const d of exceptDays) days[d] = [];
  }
  for (const d of Object.keys(days)) days[+d] = mergeIntervals(days[+d]);
  if (!Object.keys(days).length) return null;
  return { days };
}
function mergeIntervals(list) {
  const a = [...list].sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const iv of a) {
    const last = out[out.length - 1];
    if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]);
    else out.push([iv[0], iv[1]]);
  }
  return out;
}
function describe(p) {
  if (p.noneThisWeek) return "\u043D\u0430 \u044D\u0442\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435 \u043D\u0435 \u0441\u043C\u043E\u0436\u0435\u0442\u0435";
  const keys = Object.keys(p.days).map(Number).sort();
  const can = keys.filter((d) => p.days[d].length);
  const cannot = keys.filter((d) => !p.days[d].length);
  const parts = [];
  const ivText = (ivs) => ivs.map(([a, b]) => a === DAY_START && b === DAY_END ? "\u0432\u0435\u0441\u044C \u0434\u0435\u043D\u044C" : b >= DAY_END ? `\u0441 ${fmt(a)}` : a <= DAY_START ? `\u0434\u043E ${fmt(b)}` : `${fmt(a)}\u2013${fmt(b)}`).join(", ");
  const groups = /* @__PURE__ */ new Map();
  for (const d of can) {
    const k = ivText(p.days[d]);
    groups.set(k, [...groups.get(k) || [], d]);
  }
  for (const [k, ds] of groups) {
    const dname = ds.length === 7 ? "\u041B\u044E\u0431\u043E\u0439 \u0434\u0435\u043D\u044C" : ds.length === 5 && ds.join() === "1,2,3,4,5" ? "\u0411\u0443\u0434\u043D\u0438" : ds.map((d) => DAY_SHORT[d]).join(", ");
    parts.push(`${dname} \u2014 ${k}`);
  }
  if (cannot.length) parts.push(`${cannot.map((d) => DAY_SHORT[d]).join(", ")} \u2014 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442\u0435`);
  return parts.join("; ");
}
function fmtTime(m) {
  return fmt(m);
}
function findSlots(people, duration, allowedDows, limit = 3) {
  const active = people.filter((p) => !p.parsed.noneThisWeek);
  const total = active.length;
  if (!total) return [];
  const cands = [];
  for (const dow of allowedDows) {
    for (let start = 8 * 60; start + duration <= 24 * 60; start += 30) {
      const end = start + duration;
      const who = active.filter((p) => (p.parsed.days[dow] || []).some(([a, b]) => a <= start && b >= end)).map((p) => p.userId);
      if (who.length) cands.push({ dow, start, end, who, total });
    }
  }
  cands.sort((x, y) => y.who.length - x.who.length || allowedDows.indexOf(x.dow) - allowedDows.indexOf(y.dow) || Math.abs(x.start - 19 * 60) - Math.abs(y.start - 19 * 60));
  const out = [];
  for (const c of cands) {
    if (out.length >= limit) break;
    if (out.some((o) => o.dow === c.dow)) continue;
    out.push(c);
  }
  for (const c of cands) {
    if (out.length >= limit) break;
    if (out.some((o) => o.dow === c.dow && Math.abs(o.start - c.start) < duration)) continue;
    if (!out.includes(c)) out.push(c);
  }
  return out.sort((x, y) => y.who.length - x.who.length || allowedDows.indexOf(x.dow) - allowedDows.indexOf(y.dow));
}
function isAdditive(text) {
  return /(^|[^а-яё])(ещ[её]|также|тоже|плюс|дополнительно|кроме того|а вот)([^а-яё]|$)/i.test(text);
}
function mergeParsed(old, neu, additive) {
  if (!old || old.noneThisWeek || neu.noneThisWeek) return neu;
  const days = {};
  for (const [d, iv] of Object.entries(old.days)) days[+d] = iv.map((x) => [x[0], x[1]]);
  for (const [d, iv] of Object.entries(neu.days)) {
    const k = +d;
    if (additive && iv.length && days[k]?.length) days[k] = mergeIntervals([...days[k], ...iv]);
    else days[k] = iv.map((x) => [x[0], x[1]]);
  }
  return { days };
}
function looksLikeAvailability(text) {
  const t = text.toLowerCase().replace(/ё/g, "\u0435");
  if (t.length > 300 || t.startsWith("/")) return false;
  const cue = /(могу|смогу|не могу|удобно|свобод|получится|подходит|подойд|давайте|давай|буду|занят|норм|вариант|можно|я за|не выйдет|не успеваю|успею|освобожусь|в любое|без разницы)/.test(t);
  const words = t.split(/\s+/).filter(Boolean).length;
  return cue || words <= 6;
}

// supabase/functions/sobralis/places.ts
var FORMATS = { work: "\u{1F4BC} \u0420\u0430\u0431\u043E\u0447\u0430\u044F", friends: "\u{1F942} \u0414\u0440\u0443\u0436\u0435\u0441\u043A\u0430\u044F", party: "\u{1F389} \u0422\u0443\u0441\u043E\u0432\u043A\u0430" };
var VIBES = { quiet: "\u{1F92B} \u0422\u0438\u0445\u043E", cozy: "\u{1F6CB} \u0423\u044E\u0442\u043D\u043E", trendy: "\u2728 \u041C\u043E\u0434\u043D\u043E, \u043D\u043E\u0432\u043E\u0435", loud: "\u{1F50A} \u0428\u0443\u043C\u043D\u043E, \u0432\u0435\u0441\u0435\u043B\u043E" };
var norm2 = (s) => s.toLowerCase().replace(/ё/g, "\u0435").replace(/[«»"'.,!?()]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
var stem = (w) => w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2));
function matchStation(text, stations) {
  const t = " " + norm2(text) + " ";
  let best = null;
  let bestLen = 0;
  for (const s of stations) {
    const inner = s.name.match(/\(([^)]+)\)/)?.[1];
    const variants = [s.name, s.name.replace(/\s*\([^)]*\)/, ""), ...inner ? [inner] : []];
    for (const variant of variants) {
      const words = norm2(variant).split(" ").filter(Boolean);
      const ok = words.length > 0 && words.every((w) => {
        const st = stem(w);
        return st.length <= 3 ? new RegExp(`(^|\\s)${st}(\\s|$)`).test(t) : t.includes(" " + st);
      });
      const len = words.join(" ").length;
      if (ok && len > bestLen) {
        best = s;
        bestLen = len;
      }
    }
  }
  return best;
}
function distanceKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
function midpoint(points) {
  if (!points.length) return { lat: 55.7558, lng: 37.6173 };
  return { lat: points.reduce((s, p) => s + p.lat, 0) / points.length, lng: points.reduce((s, p) => s + p.lng, 0) / points.length };
}
function nearestStation(p, stations) {
  let best = stations[0], d = Infinity;
  for (const s of stations) {
    const x = distanceKm(p, s);
    if (x < d) {
      d = x;
      best = s;
    }
  }
  return best;
}
function rankVenues(venues, stations, mid, format, vibe, exclude = []) {
  const byName = new Map(stations.map((s) => [norm2(s.name), s]));
  const out = [];
  for (const v of venues) {
    if (exclude.includes(v.id)) continue;
    const st = byName.get(norm2(v.metro));
    if (!st) continue;
    const km = distanceKm(mid, st);
    const fFit = !format || v.formats.includes(format);
    const vFit = !vibe || v.vibes.includes(vibe);
    out.push({ venue: v, km, score: km + (fFit ? 0 : 4) + (vFit ? 0 : 2), fits: fFit && vFit });
  }
  return out.sort((a, b) => a.score - b.score);
}
function yandexMapsUrl(v, city = "\u041C\u043E\u0441\u043A\u0432\u0430") {
  return `https://yandex.ru/maps/?text=${encodeURIComponent(`${v.name} ${v.address ?? ""} ${city}`.trim())}`;
}
var MON = ["\u044F\u043D\u0432", "\u0444\u0435\u0432", "\u043C\u0430\u0440", "\u0430\u043F\u0440", "\u043C\u0430\u044F", "\u0438\u044E\u043D", "\u0438\u044E\u043B", "\u0430\u0432\u0433", "\u0441\u0435\u043D", "\u043E\u043A\u0442", "\u043D\u043E\u044F", "\u0434\u0435\u043A"];
function sourceDate(d) {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${MON[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
}
async function fetchMoscowStations(fetcher = fetch) {
  const res = await fetcher("https://api.hh.ru/metro/1", { headers: { "User-Agent": "sobralis-bot/1.0" } });
  const j = await res.json();
  const seen = /* @__PURE__ */ new Map();
  for (const line of j.lines ?? []) for (const s of line.stations ?? []) {
    if (!seen.has(s.name)) seen.set(s.name, { name: s.name, lat: Number(s.lat), lng: Number(s.lng) });
  }
  return [...seen.values()];
}

// supabase/functions/sobralis/bot.ts
var TZ_OFFSET_MIN = 3 * 60;
var PARTS = {
  m: ["\u0443\u0442\u0440\u043E", [9 * 60, 12 * 60]],
  d: ["\u0434\u0435\u043D\u044C", [12 * 60, 18 * 60]],
  e: ["\u0432\u0435\u0447\u0435\u0440", [18 * 60, 23 * 60]]
};
var MONTHS = ["\u044F\u043D\u0432", "\u0444\u0435\u0432", "\u043C\u0430\u0440", "\u0430\u043F\u0440", "\u043C\u0430\u044F", "\u0438\u044E\u043D", "\u0438\u044E\u043B", "\u0430\u0432\u0433", "\u0441\u0435\u043D", "\u043E\u043A\u0442", "\u043D\u043E\u044F", "\u0434\u0435\u043A"];
var MONTHS_FULL = ["\u044F\u043D\u0432\u0430\u0440\u044F", "\u0444\u0435\u0432\u0440\u0430\u043B\u044F", "\u043C\u0430\u0440\u0442\u0430", "\u0430\u043F\u0440\u0435\u043B\u044F", "\u043C\u0430\u044F", "\u0438\u044E\u043D\u044F", "\u0438\u044E\u043B\u044F", "\u0430\u0432\u0433\u0443\u0441\u0442\u0430", "\u0441\u0435\u043D\u0442\u044F\u0431\u0440\u044F", "\u043E\u043A\u0442\u044F\u0431\u0440\u044F", "\u043D\u043E\u044F\u0431\u0440\u044F", "\u0434\u0435\u043A\u0430\u0431\u0440\u044F"];
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var nameOf = (u) => [u.first_name, u.last_name].filter(Boolean).join(" ") || (u.username ? "@" + u.username : "\u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A");
var mention = (id, name) => `<a href="tg://user?id=${id}">${esc(name)}</a>`;
function msk(d) {
  const t = new Date(d.getTime() + TZ_OFFSET_MIN * 6e4);
  const dow = t.getUTCDay() === 0 ? 7 : t.getUTCDay();
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), dow, minutes: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
function addDays(d, n) {
  return new Date(d.getTime() + n * 864e5);
}
function dayLabel(d) {
  const x = msk(d);
  return `${x.d} ${MONTHS[x.m]}`;
}
function windowDows(start) {
  const s = msk(start).dow;
  return Array.from({ length: 7 }, (_, i) => (s - 1 + i) % 7 + 1);
}
function dateForDow(start, dow) {
  const s = msk(start).dow;
  return addDays(start, (dow - s + 7) % 7);
}
function slotText(start, s, long = false) {
  const date = dateForDow(start, s.dow);
  const x = msk(date);
  const day = long ? `${DAY_FULL[s.dow]}, ${x.d} ${MONTHS_FULL[x.m]}` : `${DAY_SHORT[s.dow]} ${x.d} ${MONTHS[x.m]}`;
  return `${day}, ${fmtTime(s.start)}\u2013${fmtTime(s.end)}`;
}
var UserError = class extends Error {
};
var PREMIUM_EMOJI = {
  "\u{1F4C5}": "5413879192267805083",
  "\u{1F5D3}": "5413879192267805083",
  "\u23F1": "5897851045077324433",
  "\u23F0": "5413704112220949842",
  "\u2705": "5427009714745517609",
  "\u270F\uFE0F": "5334673106202010226",
  "\u{1F389}": "5436040291507247633",
  "\u{1F44B}": "5472055112702629499",
  "\u{1F44D}": "5469770542288478598",
  "\u{1F465}": "5372926953978341366",
  "\u{1F4CA}": "5431577498364158238",
  "\u{1F615}": "5373272140499918095",
  "\u{1F64C}": "5469645992531862101",
  "\u{1F914}": "5370724846936267183",
  "\u{1F9EA}": "5411512278740640309",
  "\u26A0\uFE0F": "5447644880824181073"
};
var EMOJI_RE = new RegExp(Object.keys(PREMIUM_EMOJI).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
function premiumize(html) {
  return html.replace(EMOJI_RE, (e) => `<tg-emoji emoji-id="${PREMIUM_EMOJI[e]}">${e}</tg-emoji>`);
}
var Bot = class {
  sql;
  tg;
  env;
  now;
  me = null;
  constructor(d) {
    this.sql = d.sql;
    this.tg = d.tg;
    this.env = d.env;
    this.now = d.now ?? (() => /* @__PURE__ */ new Date());
  }
  async getMe() {
    if (!this.me) this.me = await this.tg("getMe", {});
    return this.me;
  }
  // ---- отправка ----
  premium = true;
  // выключается сам, если Telegram не разрешает премиум-эмодзи
  async send(chatId, text, extra = {}) {
    const base = { chat_id: chatId, parse_mode: "HTML", disable_web_page_preview: true, ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try {
        return await this.tg("sendMessage", { ...base, text: premiumize(text) });
      } catch (e) {
        if (!/emoji|ENTIT|entit/i.test(String(e))) throw e;
        this.premium = false;
      }
    }
    return this.tg("sendMessage", { ...base, text });
  }
  async edit(chatId, messageId, text, extra = {}) {
    const base = { chat_id: chatId, message_id: messageId, parse_mode: "HTML", disable_web_page_preview: true, ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try {
        return await this.tg("editMessageText", { ...base, text: premiumize(text) });
      } catch (e) {
        if (!/emoji|ENTIT|entit/i.test(String(e))) return null;
        this.premium = false;
      }
    }
    return this.tg("editMessageText", { ...base, text }).catch(() => null);
  }
  answer(cbId, text, alert = false) {
    return this.tg("answerCallbackQuery", { callback_query_id: cbId, text, show_alert: alert }).catch(() => null);
  }
  kb(rows) {
    return { reply_markup: { inline_keyboard: rows.map((r) => r.map(([text, data]) => ({ text, callback_data: data }))) } };
  }
  async event(type, o = {}) {
    await this.sql`insert into events (type, chat_id, meeting_id, round_id, user_id, is_test, props, ts)
      values (${type}, ${o.chat ?? null}, ${o.meeting ?? null}, ${o.round ?? null}, ${o.user ?? null}, ${o.test ?? false},
              ${this.sql.json(o.props ?? {})}, ${this.now()})`;
  }
  async session(key) {
    const [r] = await this.sql`select data from sessions where key = ${key}`;
    return r?.data ?? null;
  }
  async setSession(key, data) {
    await this.sql`insert into sessions (key, data, updated_at) values (${key}, ${this.sql.json(data)}, ${this.now()})
      on conflict (key) do update set data = excluded.data, updated_at = excluded.updated_at`;
  }
  async dropSession(key) {
    await this.sql`delete from sessions where key = ${key}`;
  }
  // ---------- вход: обновление от Telegram ----------
  // deno-lint-ignore no-explicit-any
  async handleUpdate(u) {
    const chatId = u.message?.chat?.id ?? u.callback_query?.message?.chat?.id;
    try {
      if (u.callback_query) return await this.onCallback(u.callback_query);
      if (u.message) return await this.onMessage(u.message);
    } catch (e) {
      const userMsg = e instanceof UserError ? e.message : "\u26A0\uFE0F \u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C, \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u0447\u0435\u0440\u0435\u0437 \u043C\u0438\u043D\u0443\u0442\u0443.";
      if (!(e instanceof UserError)) console.error("update failed", e);
      if (u.callback_query) await this.answer(u.callback_query.id, userMsg, true);
      else if (chatId) await this.send(chatId, userMsg, u.message ? { reply_to_message_id: u.message.message_id } : {}).catch(() => null);
    }
  }
  // deno-lint-ignore no-explicit-any
  async onMessage(msg) {
    const chat = msg.chat;
    const from = msg.from;
    if (!from || from.is_bot) return;
    const text = (msg.text ?? "").trim();
    if (chat.type === "private") {
      return this.send(
        chat.id,
        `\u041F\u0440\u0438\u0432\u0435\u0442! \u042F <b>\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C</b> \u2014 \u0434\u043E\u0433\u043E\u0432\u0430\u0440\u0438\u0432\u0430\u044E\u0441\u044C \u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0435 \u0437\u0430 \u0432\u0430\u0441 \u0438 \u0441\u0430\u043C \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E \u043E\u043F\u0440\u043E\u0441 \u043A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E.

1. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043C\u0435\u043D\u044F \u0432 \u0433\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u0447\u0430\u0442 \u0438 \u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0442\u0430\u043C /new.
2. \u041F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442 \u043A\u0430\u043A \u043E\u0431\u044B\u0447\u043D\u043E: \xAB\u043C\u043E\u0433\u0443 \u0432 \u0447\u0442 \u043F\u043E\u0441\u043B\u0435 19\xBB, \xAB\u0432 \u043F\u0442 \u0432 5 \u0442\u043E\u0436\u0435 \u043D\u043E\u0440\u043C\xBB \u2014 \u044F \u0441\u0430\u043C\u0430 \u0437\u0430\u043C\u0435\u0447\u0443, \u043F\u0435\u0440\u0435\u0441\u043F\u0440\u043E\u0448\u0443 \u0438 \u0437\u0430\u043F\u0438\u0448\u0443.
3. \u041D\u0430\u043F\u043E\u043C\u043D\u044E \u0442\u0435\u043C, \u043A\u0442\u043E \u043C\u043E\u043B\u0447\u0438\u0442, \u0438 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0443 \u0432\u0440\u0435\u043C\u044F \u2014 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440\u0443 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u043D\u0430\u0436\u0430\u0442\u044C \u043A\u043D\u043E\u043F\u043A\u0443.
4. \u041F\u043E\u0442\u043E\u043C \u043F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u043E \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435 \u043C\u0435\u0436\u0434\u0443 \u0432\u0441\u0435\u043C\u0438: \u0441\u043F\u0440\u043E\u0448\u0443 \u043C\u0435\u0442\u0440\u043E, \u0444\u043E\u0440\u043C\u0430\u0442 \u0438 \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0443.

\u041A\u043E\u043C\u0430\u043D\u0434\u044B: /new, /status, /help`
      );
    }
    await this.sql`insert into chats (id, title) values (${chat.id}, ${chat.title ?? null})
      on conflict (id) do update set title = excluded.title`;
    const me = await this.getMe();
    if (msg.new_chat_members?.some((m) => m.id === me.id)) {
      return this.send(chat.id, `\u0412\u0441\u0435\u043C \u043F\u0440\u0438\u0432\u0435\u0442! \u042F \u043F\u043E\u043C\u043E\u0433\u0443 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u0442\u044C\u0441\u044F \u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0435. \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440, \u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 /new \u2014 \u0438 \u043D\u0430\u0447\u043D\u0451\u043C.`);
    }
    const cmd = text.match(/^\/([a-z_]+)(?:@(\w+))?\s*([\s\S]*)$/i);
    if (cmd) {
      if (cmd[2] && cmd[2].toLowerCase() !== me.username.toLowerCase()) return;
      return this.onCommand(cmd[1].toLowerCase(), cmd[3].trim(), msg);
    }
    const reply = msg.reply_to_message;
    if (!text) return;
    if (!reply || reply.from?.id !== me.id) return this.onAmbient(chat.id, msg);
    const prompt = await this.session(`p:${chat.id}:${reply.message_id}`);
    if (prompt?.kind === "title") {
      if (prompt.user !== from.id) return;
      await this.dropSession(`p:${chat.id}:${reply.message_id}`);
      return this.startWizard(chat.id, from, text.slice(0, 80));
    }
    let roundId = prompt?.kind === "answer" ? prompt.round : null;
    if (!roundId) {
      const [r] = await this.sql`select r.id from rounds r join meetings m on m.id = r.meeting_id
        where m.chat_id = ${chat.id} and r.invite_message_id = ${reply.message_id}`;
      roundId = r?.id ?? null;
    }
    if (roundId) return this.onAnswer(chat.id, msg, roundId);
    const [pr] = await this.sql`select r.id from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chat.id} and (r.place->>'msg_id')::bigint = ${reply.message_id}`;
    if (pr) return this.onStation(chat.id, msg, pr.id, true);
    return this.onAmbient(chat.id, msg);
  }
  /** Сообщение в общем чате без реплая: бот сам замечает станцию метро или фразу про время. */
  // deno-lint-ignore no-explicit-any
  async onAmbient(chatId, msg) {
    const text = msg.text.trim();
    if (text.split(/\s+/).length <= 7) {
      const [pr] = await this.sql`select r.id from rounds r join meetings m on m.id = r.meeting_id
        where m.chat_id = ${chatId} and m.status = 'active' and r.place->>'stage' = 'collect'
        order by r.created_at desc limit 1`;
      if (pr && await this.onStation(chatId, msg, pr.id, false)) return;
    }
    const r = await this.latestRound(chatId, "collecting");
    if (!r || !looksLikeAvailability(text)) return;
    let parsed = parseAvailability(text, msk(r.created_at).dow, r.created_at);
    let via = "text";
    if (!parsed && this.env.llm && /(могу|смогу|удобно|свобод|получится|подойд|давай|буду|занят)/i.test(text)) {
      parsed = await llmParse(text, this.env.llm, r.created_at).catch(() => null);
      via = "llm";
    }
    if (!parsed) return;
    const { m } = await this.roundCtx(r.id);
    await this.proposeUpdate(chatId, msg, r, m, parsed, via);
  }
  /**
   * Предлагает записать или дополнить ответ человека и ждёт «Да».
   * Если ответ уже был, показывает, что получится после объединения.
   */
  // deno-lint-ignore no-explicit-any
  async proposeUpdate(chatId, msg, r, m, parsed, via) {
    const from = msg.from;
    const name = nameOf(from);
    const text = msg.text.trim();
    const [existing] = await this.sql`select * from responses where round_id = ${r.id} and user_id = ${from.id} and confirmed`;
    const additive = isAdditive(text);
    const merged = existing ? mergeParsed(existing.parsed, parsed, additive) : parsed;
    const id = crypto.randomUUID();
    await this.setSession(`pu:${id}`, { round: r.id, user: from.id, name, parsed: merged, raw: text, via, isNew: !existing });
    await this.event("response_received", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via, ambient: true, additive } });
    const body = existing ? `${esc(name)}, ${additive ? "\u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C" : "\u043E\u0431\u043D\u043E\u0432\u0438\u0442\u044C"} \u0432\u0430\u0448 \u043E\u0442\u0432\u0435\u0442 \u0434\u043B\u044F \xAB${esc(m.title)}\xBB: <b>${esc(describe(parsed))}</b>?
\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u0441\u044F: <b>${esc(describe(merged))}</b>` : `${esc(name)}, \u0437\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0432\u0430\u0448 \u043E\u0442\u0432\u0435\u0442 \u0434\u043B\u044F \xAB${esc(m.title)}\xBB: <b>${esc(describe(parsed))}</b>?`;
    await this.send(chatId, body, { reply_to_message_id: msg.message_id, ...this.kb([[["\u2705 \u0414\u0430", `pu:${id}`], ["\u2716\uFE0F \u041D\u0435\u0442", `px:${id}`]]]) });
  }
  // ---------- место встречи ----------
  stationsCache = null;
  async stations() {
    if (this.stationsCache) return this.stationsCache;
    let rows = await this.sql`select name, lat, lng from stations`;
    if (!rows.length) {
      rows = await (this.env.loadStations ?? (() => fetchMoscowStations()))();
      for (const s of rows) {
        await this.sql`insert into stations (name, lat, lng) values (${s.name}, ${s.lat}, ${s.lng}) on conflict (name) do nothing`;
      }
    }
    this.stationsCache = rows;
    return rows;
  }
  /** Сохраняет станцию метро участника. Возвращает true, если станция распознана. */
  // deno-lint-ignore no-explicit-any
  async onStation(chatId, msg, roundId, direct) {
    const st = matchStation(msg.text, await this.stations());
    if (!st) {
      if (direct) await this.send(chatId, `\u041D\u0435 \u043D\u0430\u0448\u043B\u0430 \u0442\u0430\u043A\u0443\u044E \u0441\u0442\u0430\u043D\u0446\u0438\u044E \u{1F914} \u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: <i>\u041A\u0443\u0440\u0441\u043A\u0430\u044F</i>.`, { reply_to_message_id: msg.message_id });
      return false;
    }
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    place.stations = { ...place.stations ?? {}, [msg.from.id]: { name: nameOf(msg.from), station: st.name } };
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.tg("setMessageReaction", { chat_id: chatId, message_id: msg.message_id, reaction: [{ type: "emoji", emoji: "\u{1F44C}" }] }).catch(() => null);
    await this.event("station_saved", { chat: chatId, meeting: m.id, round: r.id, user: msg.from.id, test: r.is_test, props: { station: st.name } });
    await this.renderPlacePrompt(r.id);
    return true;
  }
  placeText(m, place) {
    const people = Object.values(place.stations ?? {});
    return `\u{1F4CD} <b>\u0413\u0434\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u043C\u0441\u044F?</b> \xAB${esc(m.title)}\xBB
\u0413\u043E\u0440\u043E\u0434: ${place.city === "other" ? "\u0434\u0440\u0443\u0433\u043E\u0439 (\u043F\u043E\u043A\u0430 \u043F\u043E\u0434\u0431\u0438\u0440\u0430\u044E \u043C\u0435\u0441\u0442\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E \u041C\u043E\u0441\u043A\u0432\u0435)" : "\u041C\u043E\u0441\u043A\u0432\u0430"}

\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u043E\u0442\u0432\u0435\u0442, \u043E\u0442 \u043A\u0430\u043A\u043E\u0433\u043E \u043C\u0435\u0442\u0440\u043E \u0432\u0430\u043C \u0443\u0434\u043E\u0431\u043D\u043E \u0435\u0445\u0430\u0442\u044C \u2014 \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 <i>\u041A\u0443\u0440\u0441\u043A\u0430\u044F</i>. \u042F \u043D\u0430\u0439\u0434\u0443 \u043C\u0435\u0441\u0442\u0430 \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435 \u043C\u0435\u0436\u0434\u0443 \u0432\u0441\u0435\u043C\u0438.
` + (people.length ? `
\u{1F687} ${people.map((p) => `${esc(p.name)} \u2014 ${esc(p.station)}`).join(", ")}
` : "") + `
${esc(m.organizer_name)}, \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0444\u043E\u0440\u043C\u0430\u0442 \u0438 \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0443 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u043C\u0435\u0441\u0442\u043E\xBB.`;
  }
  placeKb(roundId, place) {
    const mark = (on, t) => (on ? "\u2713 " : "") + t;
    return this.kb([
      [[mark(place.city !== "other", "\u{1F3D9} \u041C\u043E\u0441\u043A\u0432\u0430"), `pc:${roundId}:msk`], [mark(place.city === "other", "\u0414\u0440\u0443\u0433\u043E\u0439 \u0433\u043E\u0440\u043E\u0434"), `pc:${roundId}:other`]],
      Object.entries(FORMATS).map(([k, t]) => [mark(place.format === k, t), `pf:${roundId}:${k}`]),
      Object.entries(VIBES).slice(0, 2).map(([k, t]) => [mark(place.vibe === k, t), `pv:${roundId}:${k}`]),
      Object.entries(VIBES).slice(2).map(([k, t]) => [mark(place.vibe === k, t), `pv:${roundId}:${k}`]),
      [["\u{1F50E} \u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u043C\u0435\u0441\u0442\u043E", `pp:${roundId}`]]
    ]);
  }
  async renderPlacePrompt(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.place?.msg_id) await this.edit(m.chat_id, r.place.msg_id, this.placeText(m, r.place), this.placeKb(r.id, r.place));
  }
  /** После выбора времени — спрашиваем про место. Формат, атмосферу и станции берём с прошлой недели. */
  // deno-lint-ignore no-explicit-any
  async startPlace(r, m, cardId) {
    const [prev] = await this.sql`select place from rounds where meeting_id = ${m.id} and number < ${r.number} and place is not null
      order by number desc limit 1`;
    const place = {
      stage: "collect",
      card_id: cardId,
      city: prev?.place?.city ?? "msk",
      format: prev?.place?.format ?? null,
      vibe: prev?.place?.vibe ?? null,
      stations: prev?.place?.stations ?? {},
      offered: [],
      votes: {}
    };
    const sent = await this.send(m.chat_id, this.placeText(m, place), this.placeKb(r.id, place));
    place.msg_id = sent.message_id;
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
  }
  /** Подбор мест: середина между станциями участников + формат и атмосфера. */
  async proposePlaces(roundId, userId, more = false) {
    const { r, m } = await this.roundCtx(roundId);
    if (m.organizer_id !== userId) throw new UserError(`\u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u043C\u0435\u0441\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u2014 ${m.organizer_name}.`);
    const place = r.place ?? {};
    if (place.city === "other") throw new UserError("\u041F\u043E\u043A\u0430 \u044F \u0437\u043D\u0430\u044E \u043C\u0435\u0441\u0442\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u041C\u043E\u0441\u043A\u0432\u0435. \u0414\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u0442\u0435\u0441\u044C \u043E \u043C\u0435\u0441\u0442\u0435 \u0432 \u0447\u0430\u0442\u0435, \u0430 \u0432\u0440\u0435\u043C\u044F \u044F \u0443\u0436\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B\u0430 \u{1F64C}");
    const stations = await this.stations();
    const byName = new Map(stations.map((s) => [s.name, s]));
    const pts = Object.values(place.stations ?? {}).map((p) => byName.get(p.station)).filter(Boolean);
    const mid = midpoint(pts);
    const venues = await this.sql`select * from venues where is_active and city = 'Москва'`;
    const ranked = rankVenues(venues, stations, mid, place.format ?? void 0, place.vibe ?? void 0, more ? place.offered ?? [] : []);
    const top = ranked.slice(0, 3);
    if (!top.length) throw new UserError("\u0411\u043E\u043B\u044C\u0448\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432 \u0432 \u043C\u043E\u0435\u0439 \u0431\u0430\u0437\u0435 \u043D\u0435\u0442 \u{1F615}");
    place.offered = [.../* @__PURE__ */ new Set([...more ? place.offered ?? [] : [], ...top.map((t) => t.venue.id)])];
    place.last = top.map((t) => t.venue.id);
    place.stage = "proposed";
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.event("places_proposed", { chat: m.chat_id, meeting: m.id, round: r.id, user: userId, test: r.is_test, props: { count: top.length, people: pts.length } });
    const center = pts.length ? nearestStation(mid, stations).name : null;
    const lines = top.map((t, i) => {
      const v = t.venue;
      return `${i + 1}. <b>${esc(v.name)}</b> \xB7 \u043C. ${esc(v.metro)}${pts.length ? ` \xB7 ~${t.km.toFixed(1).replace(".", ",")} \u043A\u043C \u043E\u0442 \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u044B` : ""}
<i>${esc(v.description)}</i>
<a href="${yandexMapsUrl(v)}">\u042F\u043D\u0434\u0435\u043A\u0441.\u041A\u0430\u0440\u0442\u044B</a> \xB7 <a href="${esc(v.source_url)}">${esc(v.source_title)}, ${sourceDate(v.source_date)}</a>`;
    });
    const header = `\u{1F4CD} \u041C\u0435\u0441\u0442\u0430 \u0434\u043B\u044F \xAB${esc(m.title)}\xBB` + (center ? ` \xB7 \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0430 \u043C\u0435\u0436\u0434\u0443 \u0432\u0430\u043C\u0438 \u2014 \u043E\u043A\u043E\u043B\u043E \u043C. ${esc(center)}` : " \xB7 \u0441\u0442\u0430\u043D\u0446\u0438\u0438 \u043F\u043E\u043A\u0430 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u043F\u0440\u0438\u0441\u043B\u0430\u043B, \u0438\u0449\u0443 \u0432 \u0446\u0435\u043D\u0442\u0440\u0435") + (place.format ? ` \xB7 ${FORMATS[place.format]}` : "") + (place.vibe ? ` \xB7 ${VIBES[place.vibe]}` : "");
    await this.send(
      m.chat_id,
      `${header}

${lines.join("\n\n")}

${esc(m.organizer_name)}, \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043C\u0435\u0441\u0442\u043E:`,
      this.kb([top.map((t, i) => [`${i + 1}. ${t.venue.name}`.slice(0, 30), `pk:${r.id}:${t.venue.id}`]), [["\u{1F504} \u0415\u0449\u0451 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B", `pm:${r.id}`]]])
    );
  }
  // deno-lint-ignore no-explicit-any
  placeVoteText(v, place) {
    const votes = Object.values(place.votes ?? {});
    const ok = votes.filter((x) => x.ok).map((x) => esc(x.name));
    const no = votes.filter((x) => !x.ok).map((x) => esc(x.name));
    return `\u{1F4CD} \u0412\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u043C\u0441\u044F: <b>${esc(v.name)}</b>, \u043C. ${esc(v.metro)}${v.address ? `, ${esc(v.address)}` : ""}
<a href="${yandexMapsUrl(v)}">\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043D\u0430 \u042F\u043D\u0434\u0435\u043A\u0441.\u041A\u0430\u0440\u0442\u0430\u0445</a>

\u0412\u0441\u0435\u043C \u0443\u0434\u043E\u0431\u043D\u043E?` + (ok.length ? `
\u{1F44D} ${ok.join(", ")}` : "") + (no.length ? `
\u{1F645} \u041D\u0435\u0443\u0434\u043E\u0431\u043D\u043E: ${no.join(", ")}` : "");
  }
  // deno-lint-ignore no-explicit-any
  async onCommand(cmd, arg, msg) {
    const chatId = msg.chat.id;
    const from = msg.from;
    switch (cmd) {
      case "start":
      case "help":
        return this.send(
          chatId,
          `<b>\u041A\u0430\u043A \u044F \u0440\u0430\u0431\u043E\u0442\u0430\u044E</b>
/new \u2014 \u043D\u043E\u0432\u0430\u044F \u0432\u0441\u0442\u0440\u0435\u0447\u0430 (\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435, \u043A\u0430\u043A \u0447\u0430\u0441\u0442\u043E, \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C)
\u041F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442 \u043E\u0431\u044B\u0447\u043D\u044B\u043C \u0442\u0435\u043A\u0441\u0442\u043E\u043C: \xAB\u0432\u0442 \u043F\u043E\u0441\u043B\u0435 18\xBB, \xAB\u0431\u0443\u0434\u043D\u0438 \u0432\u0435\u0447\u0435\u0440\u043E\u043C, \u043F\u0442 \u043D\u0435 \u043C\u043E\u0433\u0443\xBB, \xAB\u043C\u043E\u0433\u0443 \u0435\u0449\u0451 \u0432 \u0441\u0431 \u0443\u0442\u0440\u043E\u043C\xBB \u2014 \u044F \u043F\u0435\u0440\u0435\u0441\u043F\u0440\u043E\u0448\u0443 \u0438 \u0437\u0430\u043F\u0438\u0448\u0443. \u041C\u043E\u0436\u043D\u043E \u0438 \u0440\u0435\u043F\u043B\u0430\u0435\u043C \u043D\u0430 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435.
/status \u2014 \u043A\u0442\u043E \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u0438 \u043A\u043E\u0433\u043E \u0436\u0434\u0451\u043C
/slots \u2014 \u043F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F (\u0447\u0435\u0440\u0435\u0437 \u0441\u0443\u0442\u043A\u0438 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0443 \u0441\u0430\u043C\u0430)
\u041F\u043E\u0441\u043B\u0435 \u0432\u044B\u0431\u043E\u0440\u0430 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u043F\u043E\u043C\u043E\u0433\u0443 \u0441 \u043C\u0435\u0441\u0442\u043E\u043C: \u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0441\u0432\u043E\u0451 \u043C\u0435\u0442\u0440\u043E, \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u0432\u044B\u0431\u0435\u0440\u0435\u0442 \u0444\u043E\u0440\u043C\u0430\u0442 \u0438 \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0443.
/stop \u2014 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0432\u0442\u043E\u0440
/testmode \u2014 \u0443\u0447\u0435\u0431\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C (\u0437\u0430\u043F\u0438\u0441\u0438 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0443\u0442 \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0435 \u043C\u0435\u0442\u0440\u0438\u043A\u0438)` + (this.env.dashboardUrl ? `
/metrics \u2014 \u043F\u0430\u043D\u0435\u043B\u044C \u043C\u0435\u0442\u0440\u0438\u043A` : "")
        );
      case "new":
        if (arg) return this.startWizard(chatId, from, arg.slice(0, 80));
        {
          const sent = await this.send(
            chatId,
            `${mention(from.id, nameOf(from))}, \u043A\u0430\u043A \u043D\u0430\u0437\u043E\u0432\u0451\u043C \u0432\u0441\u0442\u0440\u0435\u0447\u0443? \u041E\u0442\u0432\u0435\u0442\u044C\u0442\u0435 \u043D\u0430 \u044D\u0442\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: <i>\u0419\u043E\u0433\u0430 \u043F\u043E \u0441\u0440\u0435\u0434\u0430\u043C</i>`,
            { reply_markup: { force_reply: true, selective: true, input_field_placeholder: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438" }, reply_to_message_id: msg.message_id }
          );
          await this.setSession(`p:${chatId}:${sent.message_id}`, { kind: "title", user: from.id });
        }
        return;
      case "status":
        return this.showStatus(chatId);
      case "slots": {
        const r = await this.latestRound(chatId, "collecting");
        if (!r) throw new UserError("\u0421\u0435\u0439\u0447\u0430\u0441 \u043D\u0435\u0442 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0433\u043E \u043E\u043F\u0440\u043E\u0441\u0430. \u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0443: /new");
        return this.proposeSlots(r.id, from.id);
      }
      case "stop": {
        const [m] = await this.sql`select * from meetings where chat_id = ${chatId} and status = 'active' order by created_at desc limit 1`;
        if (!m) throw new UserError("\u041D\u0435\u0442 \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447.");
        return this.stopMeeting(m.id, from.id, chatId);
      }
      case "testmode": {
        const [c] = await this.sql`update chats set is_test = not is_test where id = ${chatId} returning is_test`;
        return this.send(chatId, c.is_test ? "\u{1F9EA} \u0423\u0447\u0435\u0431\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C \u0432\u043A\u043B\u044E\u0447\u0451\u043D: \u043D\u043E\u0432\u044B\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u044D\u0442\u043E\u0433\u043E \u0447\u0430\u0442\u0430 \u043F\u043E\u043C\u0435\u0447\u0430\u044E\u0442\u0441\u044F \u043A\u0430\u043A \u0442\u0435\u0441\u0442\u043E\u0432\u044B\u0435 \u0438 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0430\u044E\u0442 \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0435 \u043C\u0435\u0442\u0440\u0438\u043A\u0438. \u041D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u0435 \u2014 \u0447\u0435\u0440\u0435\u0437 3 \u043C\u0438\u043D\u0443\u0442\u044B, /nextweek \u2014 \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E \u0441\u0440\u0430\u0437\u0443." : "\u0423\u0447\u0435\u0431\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D: \u043D\u043E\u0432\u044B\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0441\u0447\u0438\u0442\u0430\u044E\u0442\u0441\u044F \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0438\u043C\u0438.");
      }
      case "nextweek": {
        const [c] = await this.sql`select is_test from chats where id = ${chatId}`;
        if (!c?.is_test) throw new UserError("\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u0443\u0447\u0435\u0431\u043D\u043E\u043C \u0440\u0435\u0436\u0438\u043C\u0435 (/testmode).");
        const [m] = await this.sql`select * from meetings where chat_id = ${chatId} and status = 'active' and recurrence = 'weekly' order by created_at desc limit 1`;
        if (!m) throw new UserError("\u041D\u0435\u0442 \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0439 \u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438.");
        await this.sql`update rounds set next_round_at = ${this.now()} where meeting_id = ${m.id} and next_round_at is not null`;
        await this.tick();
        return;
      }
      case "metrics":
        return this.send(chatId, this.env.dashboardUrl ? `\u{1F4CA} \u041F\u0430\u043D\u0435\u043B\u044C \u043C\u0435\u0442\u0440\u0438\u043A: ${this.env.dashboardUrl}` : "\u041F\u0430\u043D\u0435\u043B\u044C \u043C\u0435\u0442\u0440\u0438\u043A \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u0430.");
    }
  }
  // ---------- создание встречи ----------
  // deno-lint-ignore no-explicit-any
  async startWizard(chatId, from, title) {
    const [c] = await this.sql`select is_test from chats where id = ${chatId}`;
    const [m] = await this.sql`insert into meetings (chat_id, organizer_id, organizer_name, title, is_test, created_at)
      values (${chatId}, ${from.id}, ${nameOf(from)}, ${title}, ${c?.is_test ?? false}, ${this.now()}) returning id`;
    await this.send(
      chatId,
      `\xAB${esc(title)}\xBB \u2014 \u043A\u0430\u043A \u0447\u0430\u0441\u0442\u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u0442\u0435\u0441\u044C?`,
      this.kb([[["\u{1F501} \u041A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E", `w:${m.id}:weekly`], ["1\uFE0F\u20E3 \u041E\u0434\u0438\u043D \u0440\u0430\u0437", `w:${m.id}:once`]]])
    );
  }
  // ---------- раунды ----------
  async latestRound(chatId, status) {
    const rows = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chatId} and m.status = 'active' ${status ? this.sql`and r.status = ${status}` : this.sql``}
      order by r.created_at desc limit 1`;
    return rows[0] ?? null;
  }
  // deno-lint-ignore no-explicit-any
  async createRound(m, number) {
    const now = this.now();
    const delayH = m.is_test ? 0.05 : this.env.remindAfterHours ?? 12;
    const remindAt = new Date(now.getTime() + delayH * 36e5);
    const nextAt = m.recurrence === "weekly" ? addDays(now, 7) : null;
    const s = msk(now);
    const startsOn = `${s.y}-${String(s.m + 1).padStart(2, "0")}-${String(s.d).padStart(2, "0")}`;
    const [r] = await this.sql`insert into rounds (meeting_id, number, starts_on, remind_at, next_round_at, is_test, created_at)
      values (${m.id}, ${number}, ${startsOn}, ${remindAt}, ${nextAt}, ${m.is_test}, ${now}) returning *`;
    const end = addDays(now, 6);
    const text = (m.is_test ? "\u{1F9EA} <i>\u0443\u0447\u0435\u0431\u043D\u0430\u044F \u0432\u0441\u0442\u0440\u0435\u0447\u0430</i>\n" : "") + `\u{1F4C5} <b>${esc(m.title)}</b>${m.recurrence === "weekly" ? ` \xB7 \u043D\u0435\u0434\u0435\u043B\u044F ${number}` : ""}
\u041A\u043E\u0433\u0434\u0430 \u0432\u0430\u043C \u0443\u0434\u043E\u0431\u043D\u043E \u0441 ${dayLabel(now)} \u043F\u043E ${dayLabel(end)}? \u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0437\u0430\u0439\u043C\u0451\u0442 ${fmtDur(m.duration_min)}.

<b>\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442 \u043E\u0431\u044B\u0447\u043D\u044B\u043C \u0442\u0435\u043A\u0441\u0442\u043E\u043C</b>, \u043A\u043E\u0433\u0434\u0430 \u0432\u0430\u043C \u0443\u0434\u043E\u0431\u043D\u043E, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440:
<i>\u0447\u0442 \u043F\u043E\u0441\u043B\u0435 19, \u043F\u0442 \u043D\u0435 \u043C\u043E\u0433\u0443</i>
\u042F \u043F\u0435\u0440\u0435\u0441\u043F\u0440\u043E\u0448\u0443 \u0438 \u0437\u0430\u043F\u0438\u0448\u0443. \u0414\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u043F\u043E\u0442\u043E\u043C \u0442\u043E\u0436\u0435 \u043C\u043E\u0436\u043D\u043E: \xAB\u043C\u043E\u0433\u0443 \u0435\u0449\u0451 \u0432 \u0441\u0431 \u0443\u0442\u0440\u043E\u043C\xBB.` + (number > 1 ? `
\u0415\u0441\u043B\u0438 \u0432\u0441\u0451 \u043A\u0430\u043A \u043D\u0430 \u043F\u0440\u043E\u0448\u043B\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435 \u2014 \u043E\u0442\u0432\u0435\u0442\u044C\u0442\u0435 \xAB\u043A\u0430\u043A \u043E\u0431\u044B\u0447\u043D\u043E\xBB.` : "") + `

\u0418\u043B\u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0443 \u043D\u0438\u0436\u0435.`;
    try {
      const sent = await this.send(m.chat_id, text, this.kb([[["\u{1F5D3} \u0412\u044B\u0431\u0440\u0430\u0442\u044C \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438", `g:${r.id}`], ["\u{1F645} \u041D\u0435 \u0441\u043C\u043E\u0433\u0443", `n:${r.id}`]]]));
      await this.sql`update rounds set invite_message_id = ${sent.message_id} where id = ${r.id}`;
      r.invite_message_id = sent.message_id;
    } catch (e) {
      await this.sql`delete from rounds where id = ${r.id}`;
      throw e;
    }
    await this.event(number === 1 ? "invite_sent" : "round_repeated", { chat: m.chat_id, meeting: m.id, round: r.id, test: m.is_test, props: { number } });
    return r;
  }
  // deno-lint-ignore no-explicit-any
  async roundCtx(roundId) {
    const [r] = await this.sql`select * from rounds where id = ${roundId}`;
    if (!r) throw new UserError("\u042D\u0442\u043E\u0442 \u043E\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D.");
    const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
    return { r, m };
  }
  /** Участники встречи: все, кто хоть раз отвечал в этом или прошлых раундах */
  async participants(meetingId, upToNumber) {
    return await this.sql`select distinct on (x.user_id) x.user_id, x.user_name from responses x join rounds r on r.id = x.round_id
      where r.meeting_id = ${meetingId} and r.number <= ${upToNumber} and x.confirmed
      order by x.user_id, x.updated_at desc`;
  }
  // ---------- ответ участника ----------
  // deno-lint-ignore no-explicit-any
  async onAnswer(chatId, msg, roundId) {
    const from = msg.from;
    const text = msg.text.trim();
    const { r, m } = await this.roundCtx(roundId);
    if (r.status !== "collecting") {
      const when = r.confirmed_slot ? slotText(r.created_at, r.confirmed_slot, true) : null;
      throw new UserError(when ? `\u0412\u0440\u0435\u043C\u044F \u0443\u0436\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043E: ${when}. \u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u043E\u043F\u0440\u043E\u0441 \u043F\u0440\u0438\u0434\u0451\u0442 \u0441\u0430\u043C.` : "\u042D\u0442\u043E\u0442 \u043E\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442.");
    }
    const name = nameOf(from);
    let parsed = null;
    let via = "text";
    if (/^(как обычно|как в прошлый раз|так же|также|как раньше|как всегда)\.?!?$/i.test(text) && r.number > 1) {
      const [prev] = await this.sql`select x.parsed from responses x join rounds rr on rr.id = x.round_id
        where rr.meeting_id = ${m.id} and rr.number < ${r.number} and x.user_id = ${from.id} and x.confirmed
        order by rr.number desc limit 1`;
      if (prev) {
        parsed = prev.parsed;
        via = "repeat";
      }
    }
    if (!parsed) parsed = parseAvailability(text, msk(r.created_at).dow, r.created_at);
    if (!parsed && this.env.llm) {
      parsed = await llmParse(text, this.env.llm, r.created_at).catch(() => null);
      if (parsed) via = "llm";
    }
    const [existing] = await this.sql`select * from responses where round_id = ${r.id} and user_id = ${from.id}`;
    if (parsed && existing?.confirmed && via !== "repeat") return this.proposeUpdate(chatId, msg, r, m, parsed, via);
    if (!parsed) {
      if (existing) await this.sql`update responses set attempts = attempts + 1, updated_at = ${this.now()} where id = ${existing.id}`;
      else await this.sql`insert into responses (round_id, user_id, user_name, raw_text, confirmed, is_test, created_at, updated_at)
        values (${r.id}, ${from.id}, ${name}, ${text}, false, ${r.is_test}, ${this.now()}, ${this.now()})`;
      await this.event("parse_failed", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { text } });
      const sent = await this.send(
        chatId,
        `\u041D\u0435 \u043F\u043E\u043D\u044F\u043B\u0430 \u0434\u0435\u043D\u044C \u0438 \u0432\u0440\u0435\u043C\u044F \u{1F914} \u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: <i>\u0432\u0442 \u043F\u043E\u0441\u043B\u0435 18</i>, <i>\u0441\u0440 12\u201315</i> \u0438\u043B\u0438 <i>\u0431\u0443\u0434\u043D\u0438 \u0432\u0435\u0447\u0435\u0440\u043E\u043C, \u043F\u0442 \u043D\u0435 \u043C\u043E\u0433\u0443</i>.
\u041E\u0442\u0432\u0435\u0442\u044C\u0442\u0435 \u043D\u0430 \u044D\u0442\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0438\u043B\u0438 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438.`,
        { reply_to_message_id: msg.message_id, ...this.kb([[["\u{1F5D3} \u0412\u044B\u0431\u0440\u0430\u0442\u044C \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438", `g:${r.id}`]]]) }
      );
      await this.setSession(`p:${chatId}:${sent.message_id}`, { kind: "answer", round: r.id });
      return;
    }
    const [resp] = existing ? await this.sql`update responses set raw_text = ${text}, parsed = ${this.sql.json(parsed)}, via = ${via},
          attempts = attempts + 1, confirmed = false, user_name = ${name}, updated_at = ${this.now()}
          where id = ${existing.id} returning *` : await this.sql`insert into responses (round_id, user_id, user_name, raw_text, parsed, via, is_test, created_at, updated_at)
          values (${r.id}, ${from.id}, ${name}, ${text}, ${this.sql.json(parsed)}, ${via}, ${r.is_test}, ${this.now()}, ${this.now()}) returning *`;
    await this.event("response_received", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via } });
    const prefix = via === "repeat" ? "\u041A\u0430\u043A \u043D\u0430 \u043F\u0440\u043E\u0448\u043B\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435" : "\u041F\u043E\u043D\u044F\u043B\u0430 \u0442\u0430\u043A";
    await this.send(
      chatId,
      `${esc(name)}, ${prefix.toLowerCase()}: <b>${esc(describe(parsed))}</b>. \u0412\u0435\u0440\u043D\u043E?`,
      { reply_to_message_id: msg.message_id, ...this.kb([[["\u2705 \u0414\u0430", `y:${resp.id}`], ["\u270F\uFE0F \u0418\u0441\u043F\u0440\u0430\u0432\u0438\u0442\u044C", `e:${resp.id}`]]]) }
    );
  }
  // ---------- кнопки ----------
  // deno-lint-ignore no-explicit-any
  async onCallback(cb) {
    const data = cb.data ?? "";
    const from = cb.from;
    const chatId = cb.message?.chat?.id;
    const msgId = cb.message?.message_id;
    const [kind, a, b, c] = data.split(":");
    switch (kind) {
      case "w": {
        const [m] = await this.sql`select * from meetings where id = ${a}`;
        if (!m) return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
        if (m.organizer_id !== from.id) return this.answer(cb.id, "\u041D\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0435\u0442 \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440", true);
        if (m.status !== "draft") return this.answer(cb.id, "\u0423\u0436\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u043E \u{1F44D}");
        await this.sql`update meetings set recurrence = ${b} where id = ${a}`;
        await this.edit(
          chatId,
          msgId,
          `\xAB${esc(m.title)}\xBB \u2014 ${b === "weekly" ? "\u043A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E" : "\u043E\u0434\u0438\u043D \u0440\u0430\u0437"}. \u0421\u043A\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u0438\u0442\u0441\u044F \u0432\u0441\u0442\u0440\u0435\u0447\u0430?`,
          this.kb([[["1 \u0447\u0430\u0441", `dur:${a}:60`], ["1,5 \u0447\u0430\u0441\u0430", `dur:${a}:90`], ["2 \u0447\u0430\u0441\u0430", `dur:${a}:120`], ["3 \u0447\u0430\u0441\u0430", `dur:${a}:180`]]])
        );
        return this.answer(cb.id);
      }
      case "dur": {
        const [m] = await this.sql`select * from meetings where id = ${a}`;
        if (!m) return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
        if (m.organizer_id !== from.id) return this.answer(cb.id, "\u041D\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0435\u0442 \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440", true);
        if (m.status !== "draft") return this.answer(cb.id, "\u0423\u0436\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u043E \u{1F44D}");
        const [upd] = await this.sql`update meetings set duration_min = ${Number(b)}, status = 'active' where id = ${a} and status = 'draft' returning *`;
        if (!upd) return this.answer(cb.id, "\u0423\u0436\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u043E \u{1F44D}");
        await this.edit(chatId, msgId, `\u2705 \u0412\u0441\u0442\u0440\u0435\u0447\u0430 \xAB${esc(m.title)}\xBB \u0441\u043E\u0437\u0434\u0430\u043D\u0430: ${m.recurrence === "weekly" ? "\u043A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E" : "\u043E\u0434\u0438\u043D \u0440\u0430\u0437"}, ${fmtDur(Number(b))}. \u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u2014 ${esc(m.organizer_name)}.`);
        await this.event("meeting_created", { chat: chatId, meeting: m.id, user: from.id, test: m.is_test, props: { recurrence: m.recurrence, duration: Number(b) } });
        await this.createRound(upd, 1);
        return this.answer(cb.id);
      }
      case "y": {
        const [resp] = await this.sql`select * from responses where id = ${a}`;
        if (!resp) return this.answer(cb.id, "\u041E\u0442\u0432\u0435\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
        if (resp.user_id !== from.id) return this.answer(cb.id, "\u042D\u0442\u043E \u043E\u0442\u0432\u0435\u0442 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u{1F642}", true);
        if (resp.confirmed) return this.answer(cb.id, "\u0423\u0436\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E \u{1F44D}");
        const { r, m } = await this.roundCtx(resp.round_id);
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0440\u0435\u043C\u044F \u0443\u0436\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043E, \u043E\u043F\u0440\u043E\u0441 \u0437\u0430\u043A\u0440\u044B\u0442", true);
        await this.sql`update responses set confirmed = true, updated_at = ${this.now()} where id = ${a} and not confirmed`;
        await this.event("parse_confirmed", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via: resp.via, attempts: resp.attempts } });
        await this.edit(chatId, msgId, `\u2705 ${esc(resp.user_name)}: ${esc(describe(resp.parsed))} \u2014 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E.`);
        await this.answer(cb.id, "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E");
        return this.checkAllAnswered(r, m);
      }
      case "e": {
        const [resp] = await this.sql`select * from responses where id = ${a}`;
        if (!resp) return this.answer(cb.id, "\u041E\u0442\u0432\u0435\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
        if (resp.user_id !== from.id) return this.answer(cb.id, "\u042D\u0442\u043E \u043E\u0442\u0432\u0435\u0442 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u{1F642}", true);
        const { r } = await this.roundCtx(resp.round_id);
        await this.sql`update responses set confirmed = false, updated_at = ${this.now()} where id = ${a}`;
        await this.event("parse_corrected", { chat: chatId, round: r.id, meeting: r.meeting_id, user: from.id, test: r.is_test });
        await this.edit(chatId, msgId, `\u270F\uFE0F ${esc(resp.user_name)} \u0438\u0441\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442 \u043E\u0442\u0432\u0435\u0442.`);
        const sent = await this.send(
          chatId,
          `${mention(from.id, resp.user_name)}, \u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0437\u0430\u043D\u043E\u0432\u043E, \u043A\u043E\u0433\u0434\u0430 \u0443\u0434\u043E\u0431\u043D\u043E \u2014 \u043E\u0442\u0432\u0435\u0442\u043E\u043C \u043D\u0430 \u044D\u0442\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.`,
          { reply_markup: { force_reply: true, selective: true, input_field_placeholder: "\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: \u0441\u0440 \u043F\u043E\u0441\u043B\u0435 18" }, ...{} }
        );
        await this.setSession(`p:${chatId}:${sent.message_id}`, { kind: "answer", round: r.id });
        return this.answer(cb.id);
      }
      case "n": {
        const { r, m } = await this.roundCtx(a);
        if (r.status !== "collecting") return this.answer(cb.id, "\u041E\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442", true);
        await this.saveDirect(r, m, from, { days: {}, noneThisWeek: true }, "buttons", "\u043D\u0435 \u0441\u043C\u043E\u0433\u0443");
        return this.answer(cb.id, "\u0417\u0430\u043F\u0438\u0441\u0430\u043B\u0430: \u043D\u0430 \u044D\u0442\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435 \u043D\u0435 \u0441\u043C\u043E\u0436\u0435\u0442\u0435");
      }
      case "g": {
        const { r } = await this.roundCtx(a);
        if (r.status !== "collecting") return this.answer(cb.id, "\u041E\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442", true);
        const key = `grid:${r.id}:${from.id}`;
        await this.setSession(key, { sel: [] });
        await this.send(chatId, `${mention(from.id, nameOf(from))}, \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435, \u043A\u043E\u0433\u0434\u0430 \u0443\u0434\u043E\u0431\u043D\u043E, \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u0413\u043E\u0442\u043E\u0432\u043E\xBB:`, this.gridKb(r, from.id, []));
        return this.answer(cb.id);
      }
      case "t": {
        const uid = Number(b);
        if (uid !== from.id) return this.answer(cb.id, "\u042D\u0442\u043E \u0432\u044B\u0431\u043E\u0440 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u2014 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438\xBB \u0443 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F", true);
        const { r } = await this.roundCtx(a);
        const key = `grid:${r.id}:${uid}`;
        const s = await this.session(key) ?? { sel: [] };
        s.sel = s.sel.includes(c) ? s.sel.filter((x) => x !== c) : [...s.sel, c];
        await this.setSession(key, s);
        await this.tg("editMessageReplyMarkup", { chat_id: chatId, message_id: msgId, ...this.gridKb(r, uid, s.sel) }).catch(() => null);
        return this.answer(cb.id);
      }
      case "td": {
        const uid = Number(b);
        if (uid !== from.id) return this.answer(cb.id, "\u042D\u0442\u043E \u0432\u044B\u0431\u043E\u0440 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430", true);
        const { r, m } = await this.roundCtx(a);
        if (r.status !== "collecting") return this.answer(cb.id, "\u041E\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442", true);
        const s = await this.session(`grid:${r.id}:${uid}`) ?? { sel: [] };
        if (!s.sel.length) return this.answer(cb.id, "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u043E. \u0415\u0441\u043B\u0438 \u043D\u0435 \u0441\u043C\u043E\u0436\u0435\u0442\u0435 \u2014 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041D\u0435 \u0441\u043C\u043E\u0433\u0443\xBB \u043F\u043E\u0434 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435\u043C.", true);
        const days = {};
        for (const cell of s.sel) {
          const d = Number(cell[0]);
          const p = PARTS[cell[1]];
          days[d] = mergeIntervals([...days[d] || [], [p[1][0], p[1][1]]]);
        }
        const parsed = { days };
        await this.saveDirect(r, m, from, parsed, "buttons", s.sel.join(","));
        await this.dropSession(`grid:${r.id}:${uid}`);
        await this.edit(chatId, msgId, `\u2705 ${esc(nameOf(from))}: ${esc(describe(parsed))} \u2014 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E.`);
        return this.answer(cb.id, "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E");
      }
      case "s":
        await this.answer(cb.id);
        return this.proposeSlots(a, from.id);
      case "c": {
        const { r, m } = await this.roundCtx(a);
        if (m.organizer_id !== from.id) return this.answer(cb.id, "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440", true);
        if (r.status === "confirmed") return this.answer(cb.id, "\u0412\u0440\u0435\u043C\u044F \u0443\u0436\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E \u{1F44D}");
        if (r.status !== "collecting") return this.answer(cb.id, "\u041E\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442", true);
        const slot = r.proposed_slots?.[Number(b)];
        if (!slot) return this.answer(cb.id, "\u0412\u0430\u0440\u0438\u0430\u043D\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D, \u043F\u043E\u0434\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0440\u0435\u043C\u044F \u0437\u0430\u043D\u043E\u0432\u043E", true);
        const [upd] = await this.sql`update rounds set status = 'confirmed', confirmed_slot = ${this.sql.json(slot)}, confirmed_at = ${this.now()}
          where id = ${r.id} and status = 'collecting' returning *`;
        if (!upd) return this.answer(cb.id, "\u0412\u0440\u0435\u043C\u044F \u0443\u0436\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E \u{1F44D}");
        await this.event("slot_confirmed", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { slot } });
        await this.edit(chatId, msgId, `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u0432\u044B\u0431\u0440\u0430\u043B: <b>${slotText(r.created_at, slot)}</b>`);
        await this.answer(cb.id, "\u0413\u043E\u0442\u043E\u0432\u043E!");
        return this.postCard(upd, m);
      }
      case "pu": {
        const s = await this.session(`pu:${a}`);
        if (!s) return this.answer(cb.id, "\u0423\u0436\u0435 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u0430\u043D\u043E \u{1F44D}");
        if (s.user !== from.id) return this.answer(cb.id, "\u042D\u0442\u043E \u043E\u0442\u0432\u0435\u0442 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u{1F642}", true);
        const { r, m } = await this.roundCtx(s.round);
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0440\u0435\u043C\u044F \u0443\u0436\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043E, \u043E\u043F\u0440\u043E\u0441 \u0437\u0430\u043A\u0440\u044B\u0442", true);
        await this.sql`insert into responses (round_id, user_id, user_name, raw_text, parsed, via, confirmed, is_test, created_at, updated_at)
          values (${r.id}, ${from.id}, ${s.name}, ${s.raw}, ${this.sql.json(s.parsed)}, ${s.via}, true, ${r.is_test}, ${this.now()}, ${this.now()})
          on conflict (round_id, user_id) do update set parsed = excluded.parsed, raw_text = excluded.raw_text,
            confirmed = true, user_name = excluded.user_name, updated_at = excluded.updated_at`;
        await this.dropSession(`pu:${a}`);
        await this.event("parse_confirmed", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via: s.via, ambient: true } });
        await this.edit(chatId, msgId, `\u2705 ${esc(s.name)}: ${esc(describe(s.parsed))} \u2014 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E.`);
        await this.answer(cb.id, "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E");
        return this.checkAllAnswered(r, m);
      }
      case "px": {
        const s = await this.session(`pu:${a}`);
        if (s && s.user !== from.id) return this.answer(cb.id, "\u042D\u0442\u043E \u043E\u0442\u0432\u0435\u0442 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u{1F642}", true);
        await this.dropSession(`pu:${a}`);
        if (s) await this.event("parse_rejected", { chat: chatId, round: s.round, user: from.id });
        await this.edit(chatId, msgId, "\u0425\u043E\u0440\u043E\u0448\u043E, \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u044B\u0432\u0430\u044E \u{1F44C}");
        return this.answer(cb.id);
      }
      case "pc":
      case "pf":
      case "pv": {
        const { r, m } = await this.roundCtx(a);
        if (m.organizer_id !== from.id) return this.answer(cb.id, "\u042D\u0442\u043E \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440, \u0430 \u0432\u044B \u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0441\u0432\u043E\u0451 \u043C\u0435\u0442\u0440\u043E \u{1F642}", true);
        const place = r.place ?? {};
        if (kind === "pc") place.city = b;
        if (kind === "pf") place.format = place.format === b ? null : b;
        if (kind === "pv") place.vibe = place.vibe === b ? null : b;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.renderPlacePrompt(r.id);
        return this.answer(cb.id);
      }
      case "pp":
      case "pm":
        await this.answer(cb.id);
        return this.proposePlaces(a, from.id, kind === "pm");
      case "pk": {
        const { r, m } = await this.roundCtx(a);
        if (m.organizer_id !== from.id) return this.answer(cb.id, "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u043C\u0435\u0441\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440", true);
        const [v] = await this.sql`select * from venues where id = ${Number(b)}`;
        if (!v) return this.answer(cb.id, "\u041C\u0435\u0441\u0442\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", true);
        const place = r.place ?? {};
        place.chosen = v.id;
        place.stage = "chosen";
        place.votes = {};
        const sent = await this.send(m.chat_id, this.placeVoteText(v, place), this.kb([[["\u{1F44D} \u0423\u0434\u043E\u0431\u043D\u043E", `vy:${r.id}`], ["\u{1F645} \u041D\u0435\u0443\u0434\u043E\u0431\u043D\u043E", `vn:${r.id}`]]]));
        place.vote_msg = sent.message_id;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.event("place_confirmed", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { venue: v.name } });
        if (place.card_id) {
          const slot = r.confirmed_slot;
          await this.edit(m.chat_id, place.card_id, this.cardText(r, m, slot, await this.cardPeople(r, slot)) + `
\u{1F4CD} ${esc(v.name)}, \u043C. ${esc(v.metro)}`);
        }
        await this.edit(chatId, msgId, `\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u0432\u044B\u0431\u0440\u0430\u043B \u043C\u0435\u0441\u0442\u043E: <b>${esc(v.name)}</b>`);
        return this.answer(cb.id, "\u0413\u043E\u0442\u043E\u0432\u043E!");
      }
      case "vy":
      case "vn": {
        const { r, m } = await this.roundCtx(a);
        const place = r.place ?? {};
        if (!place.chosen) return this.answer(cb.id);
        place.votes = { ...place.votes ?? {}, [from.id]: { name: nameOf(from), ok: kind === "vy" } };
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        const [v] = await this.sql`select * from venues where id = ${place.chosen}`;
        const anyNo = Object.values(place.votes).some((x) => !x.ok);
        const rows = [[["\u{1F44D} \u0423\u0434\u043E\u0431\u043D\u043E", `vy:${r.id}`], ["\u{1F645} \u041D\u0435\u0443\u0434\u043E\u0431\u043D\u043E", `vn:${r.id}`]]];
        if (anyNo) rows.push([["\u{1F504} \u0414\u0440\u0443\u0433\u043E\u0435 \u043C\u0435\u0441\u0442\u043E (\u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440)", `pm:${r.id}`]]);
        await this.edit(chatId, msgId, this.placeVoteText(v, place), this.kb(rows));
        await this.event(kind === "vy" ? "place_vote_ok" : "place_vote_no", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test });
        return this.answer(cb.id, kind === "vy" ? "\u041E\u0442\u043B\u0438\u0447\u043D\u043E!" : "\u0417\u0430\u043F\u0438\u0441\u0430\u043B\u0430 \u2014 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u043C\u043E\u0436\u0435\u0442 \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u0434\u0440\u0443\u0433\u043E\u0435 \u043C\u0435\u0441\u0442\u043E");
      }
      case "x":
        await this.answer(cb.id);
        return this.stopMeeting(a, from.id, chatId);
    }
    return this.answer(cb.id);
  }
  gridKb(r, uid, sel) {
    const rows = windowDows(r.created_at).map((d) => {
      const date = dateForDow(r.created_at, d);
      return Object.entries(PARTS).map(([p, [label]]) => {
        const on = sel.includes(`${d}${p}`);
        return [`${on ? "\u2705 " : ""}${DAY_SHORT[d]} ${msk(date).d} ${label}`, `t:${r.id}:${uid}:${d}${p}`];
      });
    });
    rows.push([["\u0413\u043E\u0442\u043E\u0432\u043E", `td:${r.id}:${uid}`]]);
    return this.kb(rows);
  }
  // deno-lint-ignore no-explicit-any
  async saveDirect(r, m, from, parsed, via, raw) {
    const name = nameOf(from);
    await this.sql`insert into responses (round_id, user_id, user_name, raw_text, parsed, via, confirmed, is_test, created_at, updated_at)
      values (${r.id}, ${from.id}, ${name}, ${raw}, ${this.sql.json(parsed)}, ${via}, true, ${r.is_test}, ${this.now()}, ${this.now()})
      on conflict (round_id, user_id) do update set parsed = excluded.parsed, via = excluded.via, raw_text = excluded.raw_text,
        confirmed = true, attempts = responses.attempts + 1, user_name = excluded.user_name, updated_at = excluded.updated_at`;
    await this.event("response_received", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via } });
    await this.event("parse_confirmed", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via } });
    await this.checkAllAnswered(r, m);
  }
  /** Если ответили все известные участники (а их хотя бы двое) — подсказываем организатору */
  // deno-lint-ignore no-explicit-any
  async checkAllAnswered(r, m) {
    const people = await this.participants(m.id, r.number);
    const [{ n }] = await this.sql`select count(*)::int as n from responses where round_id = ${r.id} and confirmed`;
    if (people.length >= 2 && n >= people.length && r.number > 1) {
      await this.send(
        m.chat_id,
        `\u0412\u0441\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0438 \u{1F64C} ${mention(m.organizer_id, m.organizer_name)}, \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0434\u0431\u0438\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F.`,
        this.kb([[["\u23F1 \u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F", `s:${r.id}`]]])
      );
    }
  }
  // ---------- статус, слоты, карточка ----------
  async showStatus(chatId) {
    const meetings = await this.sql`select * from meetings where chat_id = ${chatId} and status = 'active' order by created_at desc limit 3`;
    if (!meetings.length) return this.send(chatId, "\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447 \u043D\u0435\u0442. \u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435: /new");
    for (const m of meetings) {
      const [r] = await this.sql`select * from rounds where meeting_id = ${m.id} order by number desc limit 1`;
      if (!r) continue;
      const answered = await this.sql`select user_id, user_name, parsed from responses where round_id = ${r.id} and confirmed order by updated_at`;
      const people = await this.participants(m.id, r.number);
      const waiting = people.filter((p) => !answered.some((a) => a.user_id === p.user_id));
      const lines = answered.map((a) => `\u2022 ${esc(a.user_name)}: ${esc(describe(a.parsed))}`);
      let text = `\u{1F4CB} <b>${esc(m.title)}</b>${m.recurrence === "weekly" ? ` \xB7 \u043D\u0435\u0434\u0435\u043B\u044F ${r.number}` : ""} \xB7 ` + (r.status === "confirmed" ? `\u2705 ${slotText(r.created_at, r.confirmed_slot)}` : r.status === "closed" ? "\u043E\u043F\u0440\u043E\u0441 \u0437\u0430\u043A\u0440\u044B\u0442" : "\u0438\u0434\u0451\u0442 \u043E\u043F\u0440\u043E\u0441") + `
\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440: ${esc(m.organizer_name)}

` + (lines.length ? `\u041E\u0442\u0432\u0435\u0442\u0438\u043B\u0438 (${lines.length}):
${lines.join("\n")}` : "\u041F\u043E\u043A\u0430 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B.") + (waiting.length ? `

\u0415\u0449\u0451 \u0436\u0434\u0451\u043C: ${waiting.map((w) => esc(w.user_name)).join(", ")}` : "");
      if (m.recurrence === "weekly" && r.next_round_at) text += `

\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u043E\u043F\u0440\u043E\u0441: ${dayLabel(r.next_round_at)}`;
      const buttons = [];
      if (r.status === "collecting") buttons.push(["\u23F1 \u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F", `s:${r.id}`]);
      if (m.recurrence === "weekly") buttons.push(["\u23F9 \u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u043E\u0432\u0442\u043E\u0440", `x:${m.id}`]);
      await this.send(chatId, text, buttons.length ? this.kb([buttons]) : {});
    }
  }
  async proposeSlots(roundId, userId, auto = false) {
    const { r, m } = await this.roundCtx(roundId);
    if (m.organizer_id !== userId) throw new UserError(`\u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F \u043C\u043E\u0436\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u2014 ${m.organizer_name}.`);
    if (r.status !== "collecting") throw new UserError("\u0412\u0440\u0435\u043C\u044F \u043F\u043E \u044D\u0442\u043E\u043C\u0443 \u043E\u043F\u0440\u043E\u0441\u0443 \u0443\u0436\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043E.");
    const rows = await this.sql`select user_id, user_name, parsed from responses where round_id = ${r.id} and confirmed`;
    if (!rows.length) throw new UserError("\u041F\u043E\u043A\u0430 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u2014 \u043F\u043E\u0434\u0431\u0438\u0440\u0430\u0442\u044C \u043D\u0435 \u0438\u0437 \u0447\u0435\u0433\u043E.");
    const people = rows.map((x) => ({ userId: x.user_id, name: x.user_name, parsed: x.parsed }));
    let dows = windowDows(r.created_at);
    if (msk(this.now()).dow === dows[0] && msk(this.now()).minutes > 17 * 60 && sameDay(this.now(), r.created_at)) dows = dows.slice(1);
    const slots = findSlots(people, m.duration_min, dows, 3);
    if (!slots.length) {
      return this.send(m.chat_id, `\u041D\u0435 \u043D\u0430\u0448\u043B\u0430 \u043E\u0431\u0449\u0435\u0433\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u043D\u0430 ${fmtDur(m.duration_min)} \u{1F615} \u041F\u043E\u043F\u0440\u043E\u0441\u0438\u0442\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u043D\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0431\u043E\u043B\u044C\u0448\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432 \u0438\u043B\u0438 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0440\u0443\u0433\u0443\u044E \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C.`);
    }
    await this.sql`update rounds set proposed_slots = ${this.sql.json(slots)} where id = ${r.id}`;
    await this.event("slots_proposed", { chat: m.chat_id, meeting: m.id, round: r.id, user: userId, test: r.is_test, props: { count: slots.length } });
    const nameById = new Map(people.map((p) => [p.userId, p.name]));
    const lines = slots.map((s, i) => {
      const who = s.who.length === s.total ? "\u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u0432\u0441\u0435\u043C" : `\u043C\u043E\u0433\u0443\u0442 ${s.who.length} \u0438\u0437 ${s.total}: ${s.who.map((id) => esc(nameById.get(id))).join(", ")}`;
      return `${i + 1}. <b>${slotText(r.created_at, s)}</b> \u2014 ${who}`;
    });
    const intro = auto ? `\u041E\u0442\u0432\u0435\u0442\u0438\u043B\u0438 \u0443\u0436\u0435 ${rows.length} \u2014 \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u044E \u0432\u0440\u0435\u043C\u044F, \u043D\u0435 \u0434\u043E\u0436\u0438\u0434\u0430\u044F\u0441\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0445 \u{1F64C}
` : "";
    await this.send(
      m.chat_id,
      `${intro}\u23F1 \u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u0434\u043B\u044F \xAB${esc(m.title)}\xBB (\u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0438 ${rows.length}):

${lines.join("\n")}

${mention(m.organizer_id, m.organizer_name)}, \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043E\u0434\u0438\u043D \u2014 \u0438\u043B\u0438 \u043F\u043E\u0434\u043E\u0436\u0434\u0438\u0442\u0435 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0445 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 /slots \u043F\u043E\u0437\u0436\u0435.`,
      this.kb([slots.map((s, i) => [`${i + 1}. ${DAY_SHORT[s.dow]} ${fmtTime(s.start)}`, `c:${r.id}:${i}`])])
    );
  }
  // deno-lint-ignore no-explicit-any
  async cardPeople(r, slot) {
    const rows = await this.sql`select user_id, user_name from responses where round_id = ${r.id} and confirmed`;
    return {
      going: rows.filter((x) => slot.who.includes(x.user_id)).map((x) => x.user_name),
      notGoing: rows.filter((x) => !slot.who.includes(x.user_id)).map((x) => x.user_name)
    };
  }
  // deno-lint-ignore no-explicit-any
  cardText(r, m, slot, p) {
    return `\u{1F389} <b>${esc(m.title)}</b> \u2014 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u043B\u0438\u0441\u044C!
\u{1F5D3} ${slotText(r.created_at, slot, true)}
\u{1F465} \u0418\u0434\u0443\u0442: ${p.going.map(esc).join(", ") || "\u2014"}` + (p.notGoing.length ? `
\u{1F645} \u041D\u0435 \u0441\u043C\u043E\u0433\u0443\u0442: ${p.notGoing.map(esc).join(", ")}` : "") + (m.recurrence === "weekly" && r.next_round_at ? `
\u{1F501} \u041D\u043E\u0432\u044B\u0439 \u043E\u043F\u0440\u043E\u0441 \u043F\u0440\u0438\u0448\u043B\u044E ${dayLabel(r.next_round_at)} \u0441\u0430\u043C.` : "");
  }
  // deno-lint-ignore no-explicit-any
  async postCard(r, m) {
    const slot = r.confirmed_slot;
    const sent = await this.send(m.chat_id, this.cardText(r, m, slot, await this.cardPeople(r, slot)));
    await this.tg("pinChatMessage", { chat_id: m.chat_id, message_id: sent.message_id, disable_notification: true }).catch(() => null);
    await this.startPlace(r, m, sent.message_id);
  }
  async stopMeeting(meetingId, userId, chatId) {
    const [m] = await this.sql`select * from meetings where id = ${meetingId}`;
    if (!m) throw new UserError("\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430.");
    if (m.organizer_id !== userId) throw new UserError(`\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u043E\u0432\u0442\u043E\u0440 \u043C\u043E\u0436\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u2014 ${m.organizer_name}.`);
    if (m.status === "stopped") throw new UserError("\u041F\u043E\u0432\u0442\u043E\u0440 \u0443\u0436\u0435 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D.");
    await this.sql`update meetings set status = 'stopped' where id = ${meetingId}`;
    await this.sql`update rounds set next_round_at = null where meeting_id = ${meetingId}`;
    await this.event("meeting_stopped", { chat: chatId, meeting: meetingId, user: userId, test: m.is_test });
    await this.send(chatId, `\u23F9 \xAB${esc(m.title)}\xBB \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u0435\u0442\u0441\u044F. \u041D\u043E\u0432\u0443\u044E \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u043C\u043E\u0436\u043D\u043E \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0447\u0435\u0440\u0435\u0437 /new.`);
  }
  // ---------- по расписанию (каждые 10 минут) ----------
  async tick() {
    const now = this.now();
    const done = { reminders: 0, rounds: 0 };
    const due = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where r.status = 'collecting' and m.status = 'active' and r.remind_at <= ${now} and r.reminded_at is null`;
    for (const r of due) {
      const [claimed] = await this.sql`update rounds set reminded_at = ${now} where id = ${r.id} and reminded_at is null returning id`;
      if (!claimed) continue;
      const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
      const answered = await this.sql`select user_id from responses where round_id = ${r.id} and confirmed`;
      const people = await this.participants(m.id, r.number - 1);
      const silent = people.filter((p) => !answered.some((a) => a.user_id === p.user_id));
      const text = silent.length ? `\u23F0 \u041D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u044E \u043F\u0440\u043E \xAB${esc(m.title)}\xBB: \u0436\u0434\u0451\u043C \u043E\u0442\u0432\u0435\u0442\u0430 \u043E\u0442 ${silent.map((s) => mention(s.user_id, s.user_name)).join(", ")}. \u041E\u0442\u0432\u0435\u0442\u044C\u0442\u0435 \u043D\u0430 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0432\u044B\u0448\u0435 \u{1F64C}` : `\u23F0 \u041D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u044E \u043F\u0440\u043E \xAB${esc(m.title)}\xBB: \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0438 ${answered.length}. \u041A\u0442\u043E \u0435\u0449\u0451 \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u2014 \u043E\u0442\u0432\u0435\u0442\u044C\u0442\u0435 \u043D\u0430 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u0432\u044B\u0448\u0435 \u{1F64C}`;
      await this.send(m.chat_id, text, r.invite_message_id ? { reply_to_message_id: r.invite_message_id, allow_sending_without_reply: true } : {}).catch(() => null);
      await this.event("reminder_sent", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { silent: silent.length, answered: answered.length } });
      done.reminders++;
    }
    const autoH = this.env.autoSlotsAfterHours ?? 24;
    const stale = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where r.status = 'collecting' and m.status = 'active' and r.proposed_slots is null`;
    for (const r of stale) {
      const hours = r.is_test ? 0.15 : autoH;
      if (now.getTime() - new Date(r.created_at).getTime() < hours * 36e5) continue;
      const [{ n }] = await this.sql`select count(*)::int as n from responses where round_id = ${r.id} and confirmed`;
      if (n < 2) continue;
      const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
      await this.proposeSlots(r.id, m.organizer_id, true).catch(() => null);
      done.autoSlots = (done.autoSlots ?? 0) + 1;
    }
    const repeat = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.status = 'active' and m.recurrence = 'weekly' and r.next_round_at <= ${now}
        and not exists (select 1 from rounds r2 where r2.meeting_id = r.meeting_id and r2.number = r.number + 1)`;
    for (const r of repeat) {
      const [claimed] = await this.sql`update rounds set next_round_at = null,
          status = case when status = 'collecting' then 'closed' else status end
        where id = ${r.id} and next_round_at is not null returning id`;
      if (!claimed) continue;
      const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
      await this.createRound(m, r.number + 1);
      done.rounds++;
    }
    return done;
  }
};
function fmtDur(min) {
  if (min % 60 === 0) return `${min / 60} \u0447`;
  return `${Math.floor(min / 60)},${min % 60 / 6} \u0447`.replace(/^0,/, "0,");
}
function sameDay(a, b) {
  const x = msk(a), y = msk(b);
  return x.y === y.y && x.m === y.m && x.d === y.d;
}
async function llmParse(text, llm, start) {
  const ctx = start ? (() => {
    const x = msk(start);
    return `\u041E\u043F\u0440\u043E\u0441 \u043D\u0430\u0447\u0430\u0442: ${DAY_FULL[x.dow]}, ${x.d} ${MONTHS_FULL[x.m]}; \u043E\u043A\u043D\u043E \u2014 7 \u0434\u043D\u0435\u0439 \u0441 \u044D\u0442\u043E\u0439 \u0434\u0430\u0442\u044B. \u0412\u0440\u0435\u043C\u044F \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435.`;
  })() : "";
  const res = await fetch(`${llm.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta/openai"}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(8e3),
    body: JSON.stringify({
      model: llm.model ?? "gemini-3.5-flash-lite",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: '\u0422\u044B \u043F\u043E\u043C\u043E\u0433\u0430\u0435\u0448\u044C \u0431\u043E\u0442\u0443 \u043F\u043E\u043D\u044F\u0442\u044C, \u043A\u043E\u0433\u0434\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0443 \u0443\u0434\u043E\u0431\u043D\u043E \u0432\u0441\u0442\u0440\u0435\u0442\u0438\u0442\u044C\u0441\u044F. \u0418\u0437\u0432\u043B\u0435\u043A\u0438 \u0434\u043D\u0438 \u043D\u0435\u0434\u0435\u043B\u0438 (1=\u043F\u043D \u2026 7=\u0432\u0441) \u0438 \u0447\u0430\u0441\u044B. \u0412\u043A\u043B\u044E\u0447\u0430\u0439 \u0422\u041E\u041B\u042C\u041A\u041E \u0434\u043D\u0438, \u043E \u043A\u043E\u0442\u043E\u0440\u044B\u0445 \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0441\u043A\u0430\u0437\u0430\u043B \u044F\u0432\u043D\u043E; \xAB\u0437\u0430\u0432\u0442\u0440\u0430\xBB, \xAB\u0432 \u044D\u0442\u0438 \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u0435\xBB, \u0434\u0430\u0442\u044B \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0438 \u0432 \u0434\u043D\u0438 \u043D\u0435\u0434\u0435\u043B\u0438 \u043F\u043E \u0434\u0430\u0442\u0435 \u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u043F\u0440\u043E\u0441\u0430. \u041F\u0443\u0441\u0442\u043E\u0439 \u0441\u043F\u0438\u0441\u043E\u043A \u0443 \u0434\u043D\u044F \u2014 \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0441\u043A\u0430\u0437\u0430\u043B, \u0447\u0442\u043E \u0432 \u044D\u0442\u043E\u0442 \u0434\u0435\u043D\u044C \u043D\u0435 \u043C\u043E\u0436\u0435\u0442. \u0415\u0441\u043B\u0438 \u0432\u0440\u0435\u043C\u044F \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u043E \u2014 ["09:00","23:00"]. \u041E\u0442\u0432\u0435\u0442 \u0441\u0442\u0440\u043E\u0433\u043E JSON \u0431\u0435\u0437 \u043F\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u0439: {"days":{"4":[["19:00","23:00"]]},"none":false}. "none":true \u2014 \u043D\u0435 \u0441\u043C\u043E\u0436\u0435\u0442 \u0432\u0441\u044E \u043D\u0435\u0434\u0435\u043B\u044E. \u0415\u0441\u043B\u0438 \u0432 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0438 \u043D\u0435\u0442 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u0438 \u043E \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u2014 {"unknown":true}.' },
        { role: "user", content: (ctx ? ctx + "\n\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435: " : "") + text }
      ]
    })
  });
  if (!res.ok) return null;
  const j = await res.json();
  const out = JSON.parse(j.choices?.[0]?.message?.content ?? "{}");
  if (out.unknown) return null;
  if (out.none) return { days: {}, noneThisWeek: true };
  const toM = (s) => {
    const [h, m] = s.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  const days = {};
  for (const [d, ivs] of Object.entries(out.days ?? {})) {
    const n = Number(d);
    if (!(n >= 1 && n <= 7)) continue;
    days[n] = ivs.map(([a, b]) => [toM(a), Math.min(toM(b) >= 23 * 60 + 30 ? 24 * 60 : toM(b), 24 * 60)]).filter(([a, b]) => b > a);
  }
  return Object.keys(days).length ? { days } : null;
}
async function handleRequest(req, bot2) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" };
  const json = (o, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors } });
  const key = url.searchParams.get("key");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (path.endsWith("/metrics")) {
    const includeTest = url.searchParams.get("test") === "1";
    const [row] = await bot2.sql`select sobralis_metrics(${includeTest}) as m`;
    return json(row.m);
  }
  if (path.endsWith("/tick")) {
    if (key !== bot2.env.webhookSecret) return json({ error: "forbidden" }, 403);
    return json(await bot2.tick());
  }
  if (path.endsWith("/setup")) {
    if (key !== bot2.env.webhookSecret) return json({ error: "forbidden" }, 403);
    const hook = await bot2.tg("setWebhook", {
      url: bot2.env.functionUrl,
      secret_token: bot2.env.webhookSecret,
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: true
    });
    const commands = [
      { command: "new", description: "\u041D\u043E\u0432\u0430\u044F \u0432\u0441\u0442\u0440\u0435\u0447\u0430" },
      { command: "status", description: "\u041A\u0442\u043E \u043E\u0442\u0432\u0435\u0442\u0438\u043B, \u043A\u043E\u0433\u043E \u0436\u0434\u0451\u043C" },
      { command: "slots", description: "\u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0440\u0435\u043C\u044F (\u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440)" },
      { command: "stop", description: "\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0435\u0436\u0435\u043D\u0435\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0432\u0442\u043E\u0440" },
      { command: "testmode", description: "\u0423\u0447\u0435\u0431\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C \u0447\u0430\u0442\u0430" },
      { command: "help", description: "\u041A\u0430\u043A \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C\u0441\u044F" }
    ];
    await bot2.tg("setMyCommands", { commands });
    await bot2.tg("setMyDescription", { description: "\u041F\u043E\u043C\u043E\u0433\u0430\u044E \u0433\u0440\u0443\u043F\u043F\u0435 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u0442\u044C\u0441\u044F \u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0435: \u043A\u0430\u0436\u0434\u044B\u0439 \u043E\u0442\u0432\u0435\u0447\u0430\u0435\u0442 \u043E\u0431\u044B\u0447\u043D\u044B\u043C \u0442\u0435\u043A\u0441\u0442\u043E\u043C, \u044F \u043F\u043E\u0434\u0431\u0438\u0440\u0430\u044E \u0432\u0440\u0435\u043C\u044F \u0438 \u0441\u0430\u043C \u043F\u043E\u0432\u0442\u043E\u0440\u044F\u044E \u043E\u043F\u0440\u043E\u0441 \u043A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E." }).catch(() => null);
    return json({ ok: true, webhook: hook, me: await bot2.getMe() });
  }
  if (req.method === "POST") {
    if (req.headers.get("x-telegram-bot-api-secret-token") !== bot2.env.webhookSecret) return json({ error: "forbidden" }, 403);
    const update = await req.json();
    await bot2.handleUpdate(update);
    return json({ ok: true });
  }
  return json({ ok: true, name: "\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C", endpoints: ["/metrics", "/setup?key=\u2026", "/tick?key=\u2026"] });
}

// supabase/functions/sobralis/index.ts
var env = (k) => Deno.env.get(k) ?? "";
var sql = postgres(env("SUPABASE_DB_URL"), {
  prepare: false,
  // нужно для пула соединений Supabase
  max: 3,
  types: { bigint: { to: 20, from: [20], serialize: (x) => String(x), parse: (x) => Number(x) } }
});
var token = env("TELEGRAM_BOT_TOKEN");
var tg = async (method, params) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params)
  });
  const j = await res.json();
  if (!j.ok) throw new Error(`Telegram ${method}: ${j.description}`);
  return j.result;
};
var bot = new Bot({
  sql,
  tg,
  env: {
    webhookSecret: env("WEBHOOK_SECRET"),
    functionUrl: `${env("SUPABASE_URL")}/functions/v1/sobralis`,
    dashboardUrl: env("DASHBOARD_URL") || void 0,
    remindAfterHours: Number(env("REMIND_AFTER_HOURS") || 12),
    llm: env("LLM_API_KEY") ? { apiKey: env("LLM_API_KEY"), baseUrl: env("LLM_BASE_URL") || void 0, model: env("LLM_MODEL") || void 0 } : null
  }
});
Deno.serve((req) => handleRequest(req, bot).catch((e) => {
  console.error(e);
  return new Response(JSON.stringify({ error: "internal" }), { status: 500, headers: { "Content-Type": "application/json" } });
}));
