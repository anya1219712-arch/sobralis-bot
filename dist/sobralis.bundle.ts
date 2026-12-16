// Сгенерировано scripts/bundle.mjs из supabase/functions/sobralis/*.ts — не редактировать вручную.

// supabase/functions/sobralis/index.ts
import postgres from "npm:postgres@3.4.5";

// supabase/functions/sobralis/venue-menu.ts
var CUISINES = { italian: "\u0418\u0442\u0430\u043B\u044C\u044F\u043D\u0441\u043A\u0430\u044F", european: "\u0415\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u0430\u044F", bbq: "\u041C\u044F\u0441\u043D\u0430\u044F / \u0431\u0430\u0440\u0431\u0435\u043A\u044E", georgian: "\u0413\u0440\u0443\u0437\u0438\u043D\u0441\u043A\u0430\u044F", mexican: "\u041C\u0435\u043A\u0441\u0438\u043A\u0430\u043D\u0441\u043A\u0430\u044F", chinese: "\u041A\u0438\u0442\u0430\u0439\u0441\u043A\u0430\u044F" };
var isCuisineKey = (key) => typeof key === "string" && Object.hasOwn(CUISINES, key);
var supportsCuisineFilter = (kind) => kind === "restaurant" || kind === "bar";
var selectedCuisine = (place) => supportsCuisineFilter(place.kind) && isCuisineKey(place.cuisine) ? place.cuisine : null;
var MENU_PROFILES = [
  { cuisine_keys: [], aliases: ["Surf Coffee"], surf: true, label: "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F", cuisine: "\u043A\u043E\u0444\u0435 \u0438 \u043D\u0430\u043F\u0438\u0442\u043A\u0438", highlights: "\u043A\u043E\u0444\u0435, \u0447\u0430\u0439, \u0444\u0440\u0443\u043A\u0442\u043E\u0432\u044B\u0435 \u0438 \u043C\u043E\u043B\u043E\u0447\u043D\u044B\u0435 \u043D\u0430\u043F\u0438\u0442\u043A\u0438", url: "https://surfmenu.ru/", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: [], aliases: ["Skuratov Coffee", "Skuratov \u043D\u0430 \u0423\u0441\u0438\u0435\u0432\u0438\u0447\u0430", "\u0421\u043A\u0443\u0440\u0430\u0442\u043E\u0432", "\u0421\u043A\u0443\u0440\u0430\u0442\u043E\u0432 \u043A\u043E\u0444\u0435"], label: "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F", cuisine: "\u043A\u043E\u0444\u0435 \u0438 \u043D\u0430\u043F\u0438\u0442\u043A\u0438", highlights: "\u043A\u043E\u0444\u0435, \u0430\u0432\u0442\u043E\u0440\u0441\u043A\u0438\u0435 \u0440\u0430\u0444\u044B, \u043C\u0430\u0442\u0447\u0430 \u0438 \u043A\u0430\u043A\u0430\u043E", url: "https://skuratovcoffee.ru/msk/menu", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["italian", "european"], aliases: ["Villa Pasta", "\u0412\u0438\u043B\u043B\u0430 \u041F\u0430\u0441\u0442\u0430"], label: "\u041A\u0443\u0445\u043D\u044F", cuisine: "\u0438\u0442\u0430\u043B\u044C\u044F\u043D\u0441\u043A\u0430\u044F \u0438 \u0435\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u0430\u044F", highlights: "\u043F\u0430\u0441\u0442\u0430, \u043F\u0438\u0446\u0446\u0430, \u0433\u043E\u0440\u044F\u0447\u0438\u0435 \u0431\u043B\u044E\u0434\u0430", url: "https://villa-pasta.ru/menu", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["bbq"], aliases: ["Frank by \u0411\u0430\u0441\u0442\u0430", "FRANK by BASTA", "\u0424\u0440\u044D\u043D\u043A \u0431\u0430\u0439 \u0411\u0430\u0441\u0442\u0430"], label: "\u041A\u0443\u0445\u043D\u044F", cuisine: "\u043C\u044F\u0441\u043D\u0430\u044F, \u0431\u0430\u0440\u0431\u0435\u043A\u044E", highlights: "\u0440\u0451\u0431\u0440\u0430, \u0431\u0443\u0440\u0433\u0435\u0440\u044B, \u043A\u0443\u0440\u0438\u043D\u044B\u0435 \u043A\u0440\u044B\u043B\u044C\u044F", url: "https://frankmeat.ru/menu", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["georgian"], aliases: ["\u0414\u0436\u043E\u043D\u0434\u0436\u043E\u043B\u0438"], label: "\u041A\u0443\u0445\u043D\u044F", cuisine: "\u0433\u0440\u0443\u0437\u0438\u043D\u0441\u043A\u0430\u044F", highlights: "\u0445\u0438\u043D\u043A\u0430\u043B\u0438, \u0445\u0430\u0447\u0430\u043F\u0443\u0440\u0438, \u0431\u043B\u044E\u0434\u0430 \u043D\u0430 \u043C\u0430\u043D\u0433\u0430\u043B\u0435", url: "https://ch1ef.ru/restaurants", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["mexican"], aliases: ["Casa Agave", "\u041A\u0430\u0441\u0430 \u0410\u0433\u0430\u0432\u0430"], label: "\u041A\u0443\u0445\u043D\u044F", cuisine: "\u043C\u0435\u043A\u0441\u0438\u043A\u0430\u043D\u0441\u043A\u0430\u044F", highlights: "\u0442\u0430\u043A\u043E, \u0431\u0443\u0440\u0440\u0438\u0442\u043E, \u043D\u0430\u0447\u043E\u0441", url: "https://casa-agave.ru/menu/", checked_on: "2026-12-17", scope: "venue" },
  { cuisine_keys: ["chinese"], aliases: ["\u0427\u0438\u0445\u043E", "Chiho"], label: "\u041A\u0443\u0445\u043D\u044F", cuisine: "\u043A\u0438\u0442\u0430\u0439\u0441\u043A\u0430\u044F", highlights: "\u043B\u0430\u043F\u0448\u0430, \u0440\u0438\u0441, \u0441\u0443\u043F\u044B \u0438 \u0437\u0430\u043A\u0443\u0441\u043A\u0438", url: "https://chiho.ru/", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: [], aliases: ["\u041A\u043E\u0444\u0435\u043C\u0430\u043D\u0438\u044F", "Coffeemania"], label: "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F", cuisine: "\u043A\u043E\u0444\u0435\u0439\u043D\u044F-\u0440\u0435\u0441\u0442\u043E\u0440\u0430\u043D", highlights: "\u043A\u043E\u0444\u0435, \u0437\u0430\u0432\u0442\u0440\u0430\u043A\u0438, \u0434\u0435\u0441\u0435\u0440\u0442\u044B", url: "https://coffeemania.ru/menu", checked_on: "2026-12-17", scope: "network" }
];
var norm = (value) => value.normalize("NFKC").toLowerCase().replace(/ё/g, "\u0435").replace(/[®™«»“”"']/g, "").replace(/\s+/g, " ").trim();
var escape2 = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function venueMenu(venue) {
  if (typeof venue?.name !== "string" || venue.city != null && venue.city !== "\u041C\u043E\u0441\u043A\u0432\u0430") return null;
  const name = norm(venue.name);
  const profile = MENU_PROFILES.find((p) => p.aliases.some((alias) => norm(alias) === name) || p.surf && /^surf coffee [xх×] .+$/u.test(name));
  if (!profile) return null;
  const { aliases: _aliases, surf: _surf, ...menu } = profile;
  return { ...menu, cuisine_keys: [...menu.cuisine_keys] };
}
function matchesCuisine(venue, key) {
  return venueMenu(venue)?.cuisine_keys.includes(key) ?? false;
}
function menuLines(menu) {
  if (!menu) return "";
  return `${menu.label}: <b>${escape2(menu.cuisine)}</b>
${menu.scope === "network" ? "\u0412 \u043C\u0435\u043D\u044E \u0441\u0435\u0442\u0438" : "\u0412 \u043C\u0435\u043D\u044E"}: ${escape2(menu.highlights)}
`;
}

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
function norm2(s) {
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
  let t = norm2(s);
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
  const noStation = text.replace(/(?:^|[\s,;.])(?:я\s+|еду\s+|поеду\s+)*(?:с|со|от)\s+(?:м\.?\s*|метро\s+)?[А-ЯЁ][а-яё-]+(?:\s+[А-ЯЁ][а-яё-]+)?/g, " ");
  const s = preprocess(noStation, roundStart);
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
  let minus;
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
      minus = minus ?? {};
      for (const d of target) {
        minus[d] = [...minus[d] ?? [], t];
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
  const timeOnly = !!anyTimeWithoutDay && !exceptDays.length && Object.keys(days).length === 7 && !clauses.some((c) => parseDays(c, roundStartDow).length);
  const res = minus ? { days, minus } : { days };
  if (timeOnly) res.timeOnly = true;
  return res;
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
function subtractIntervals(base, cut) {
  let out = base.map((x) => [x[0], x[1]]);
  for (const [a, b] of cut) {
    out = out.flatMap(([x, y]) => {
      if (b <= x || a >= y) return [[x, y]];
      const parts = [];
      if (a > x) parts.push([x, a]);
      if (b < y) parts.push([b, y]);
      return parts;
    });
  }
  return out.filter(([x, y]) => y - x >= 30);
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
  const key = (c) => `${c.dow}:${[...c.who].sort().join(",")}`;
  const seen = new Set(cands.map((c) => `${key(c)}@${c.start}`));
  const opens = (c) => !seen.has(`${key(c)}@${c.start - 30}`);
  cands.sort((x, y) => y.who.length - x.who.length || allowedDows.indexOf(x.dow) - allowedDows.indexOf(y.dow) || Number(opens(y)) - Number(opens(x)) || Math.abs(x.start - 19 * 60) - Math.abs(y.start - 19 * 60));
  const out = [];
  for (const c of cands) {
    if (out.length >= limit) break;
    if (out.some((o) => o.dow === c.dow)) continue;
    out.push(c);
  }
  for (const c of cands) {
    if (out.length >= limit) break;
    if (out.some((o) => o.dow === c.dow && Math.abs(o.start - c.start) < duration)) continue;
    if (out.some((o) => o.dow === c.dow && o.who.length > c.who.length)) continue;
    if (!out.includes(c)) out.push(c);
  }
  return out.sort((x, y) => y.who.length - x.who.length || allowedDows.indexOf(x.dow) - allowedDows.indexOf(y.dow));
}
function isAdditive(text) {
  return /(^|[^а-яё])(ещ[её]|также|тоже|плюс|дополнительно|кроме того|а вот)([^а-яё]|$)/i.test(text);
}
function mergeParsed(old, neu, additive) {
  if (!old || old.noneThisWeek || neu.noneThisWeek) return neu;
  const allDay = (iv) => iv.length === 1 && iv[0][0] === DAY_START && iv[0][1] === DAY_END;
  if (neu.timeOnly && !old.timeOnly) {
    const t = Object.values(neu.days)[0] ?? [];
    const days2 = {};
    for (const [d, iv] of Object.entries(old.days)) days2[+d] = iv.length && allDay(iv) ? t.map((x) => [x[0], x[1]]) : iv;
    return { days: days2 };
  }
  if (old.timeOnly && !neu.timeOnly) {
    const t = Object.values(old.days)[0] ?? [];
    const days2 = {};
    for (const [d, iv] of Object.entries(neu.days)) days2[+d] = iv.length && allDay(iv) ? t.map((x) => [x[0], x[1]]) : iv;
    return { days: days2 };
  }
  const days = {};
  for (const [d, iv] of Object.entries(old.days)) days[+d] = iv.map((x) => [x[0], x[1]]);
  for (const [d, iv] of Object.entries(neu.days)) {
    const k = +d;
    if (neu.minus?.[k] && days[k]?.length) days[k] = subtractIntervals(days[k], neu.minus[k]);
    else if (additive && iv.length && days[k]?.length) days[k] = mergeIntervals([...days[k], ...iv]);
    else days[k] = iv.map((x) => [x[0], x[1]]);
  }
  return { days };
}
function looksLikeAvailability(text) {
  const t = text.toLowerCase().replace(/ё/g, "\u0435");
  if (t.length > 300 || t.startsWith("/")) return false;
  const cue = /(могу|можем|смогу|сможем|не могу|удобно|свобод|получится|подходит|подойд|давайте|давай|буду|занят|норм|вариант|можно|я за|не выйдет|не успеваю|успею|освобожусь|в любое|без разницы|допустим)/.test(t) || /(^|[^а-я])(в |во )?(понедельник|вторник|сред[ауы]|четверг|пятниц[ауы]|суббот[ауы]|воскресень[ея]|пн|вт|ср|чт|пт|сб|вс|выходные|будни)([^а-я]|$)/.test(t) || /(^|\s)(с|после|до|к|от)\s*\d{1,2}([:.]\d{2})?(\s|$|ч)/.test(t);
  const words = t.split(/\s+/).filter(Boolean).length;
  if (!cue && (/\?\s*$/.test(t) || /(^|\s)(куда|почему|зачем|что|как|где|кто|разве)(\s|$)/.test(t))) return false;
  const timeish = /\d|утр|вечер|днем|обед|весь день|выходн|будн|любой|без разницы/.test(t);
  return cue || words <= 6 && timeish;
}

// supabase/functions/sobralis/places.ts
var KINDS = { coffee: "\u2615 \u041A\u043E\u0444\u0435\u0439\u043D\u0438 \u0438 \u043A\u0430\u0444\u0435", restaurant: "\u{1F37D} \u0420\u0435\u0441\u0442\u043E\u0440\u0430\u043D\u044B", bar: "\u{1F378} \u0411\u0430\u0440\u044B" };
var PRICES = { "1": "\u{1F4B8} \u041D\u0435\u0434\u043E\u0440\u043E\u0433\u043E", "2": "\u{1F4B0} \u0421\u0440\u0435\u0434\u043D\u0435", "3": "\u{1F48E} \u0414\u043E\u0440\u043E\u0433\u043E" };
var PRICE_HINT = { "1": "\u0434\u043E 1000 \u20BD", "2": "1000\u20132500 \u20BD", "3": "\u043E\u0442 2500 \u20BD" };
function priceLevel(avg) {
  if (!avg) return null;
  const nums = (avg.replace(/[\s\u00a0\u202f]/g, "").match(/\d+/g) ?? []).map(Number).filter((n) => n >= 100);
  if (!nums.length) return null;
  const top = Math.max(...nums);
  return top <= 1e3 ? 1 : top <= 2500 ? 2 : 3;
}
var FORMATS = { work: "\u{1F4BC} \u0420\u0430\u0431\u043E\u0447\u0430\u044F", friends: "\u{1F942} \u0414\u0440\u0443\u0436\u0435\u0441\u043A\u0430\u044F", party: "\u{1F389} \u0422\u0443\u0441\u043E\u0432\u043A\u0430" };
var VIBES = { quiet: "\u{1F92B} \u0422\u0438\u0445\u043E", cozy: "\u{1F6CB} \u0423\u044E\u0442\u043D\u043E", trendy: "\u2728 \u041C\u043E\u0434\u043D\u043E, \u043D\u043E\u0432\u043E\u0435", loud: "\u{1F50A} \u0428\u0443\u043C\u043D\u043E, \u0432\u0435\u0441\u0435\u043B\u043E" };
var GOALS = {
  laptops: { label: "\u041F\u043E\u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C \u0441 \u043D\u043E\u0443\u0442\u0431\u0443\u043A\u0430\u043C\u0438", format: "work", kind: "coffee", vibe: "quiet" },
  meeting: { label: "\u0414\u0435\u043B\u043E\u0432\u0430\u044F \u0432\u0441\u0442\u0440\u0435\u0447\u0430", format: "work", kind: null, vibe: "quiet" },
  dinner: { label: "\u041F\u043E\u0443\u0436\u0438\u043D\u0430\u0442\u044C \u0438 \u043F\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u0442\u044C", format: "friends", kind: "restaurant", vibe: "cozy" },
  drinks: { label: "\u041F\u043E\u0441\u0438\u0434\u0435\u0442\u044C \u0432 \u0431\u0430\u0440\u0435", format: "friends", kind: "bar", vibe: null },
  party: { label: "\u041F\u043E\u0442\u0430\u043D\u0446\u0435\u0432\u0430\u0442\u044C, \u043F\u043E\u0442\u0443\u0441\u043E\u0432\u0430\u0442\u044C\u0441\u044F", format: "party", kind: "bar", vibe: "loud" }
};
var norm3 = (s) => s.toLowerCase().replace(/ё/g, "\u0435").replace(/[«»"'.,!?()]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
var stem = (w) => w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2));
function matchStation(text, stations) {
  const t = " " + norm3(text) + " ";
  let best = null;
  let bestLen = 0;
  for (const s of stations) {
    const inner = s.name.match(/\(([^)]+)\)/)?.[1];
    const variants = [s.name, s.name.replace(/\s*\([^)]*\)/, ""), ...inner ? [inner] : []];
    for (const variant of variants) {
      const words = norm3(variant).split(" ").filter(Boolean);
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
  const byName = new Map(stations.map((s) => [norm3(s.name), s]));
  const out = [];
  for (const v of venues) {
    if (exclude.includes(v.id)) continue;
    const st = v.lat && v.lng ? { lat: v.lat, lng: v.lng } : byName.get(norm3(v.metro));
    if (!st) continue;
    const km = distanceKm(mid, st);
    const fFit = !format || v.formats.includes(format);
    const vFit = !vibe || v.vibes.includes(vibe);
    out.push({ venue: v, km, score: km + (fFit ? 0 : 4) + (vFit ? 0 : 2), fits: fFit && vFit });
  }
  return out.sort((a, b) => a.score - b.score);
}
function yandexMapsUrl(v, city = "\u041C\u043E\u0441\u043A\u0432\u0430") {
  if (v.maps_url) return v.maps_url;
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

// supabase/functions/sobralis/booking.ts
var esc = (x) => String(x ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var sameTime = (a, b) => new Date(a).getTime() === new Date(b).getTime();
var venueId = (r) => /^\d+$/.test(String(r.place?.chosen ?? "")) ? Number(r.place.chosen) : null;
var eligible = (ctx, id) => id === ctx.m.organizer_id || ctx.ps.some((p) => p.user_id === id && p.status === "going");
function bookingUrl(value) {
  if (typeof value !== "string" || value.length > 2048 || /[\s\u0000-\u001f]/.test(value)) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".") || /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname) || u.hostname.startsWith("[") || u.hostname.endsWith(".local")) return null;
    return u.href;
  } catch {
    return null;
  }
}
function bookingPhone(value) {
  if (typeof value !== "string" || !/^\+?[\d\s()\-]+$/.test(value)) return null;
  const phone = value.replace(/[\s()\-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? phone : null;
}
async function bookingLine(host, r) {
  if (!host.env.bookingEnabled || !venueId(r)) return "";
  const [task] = await host.sql`select * from booking_tasks where round_id = ${r.id}`;
  if (!task) return "\n\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435: \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D.\n";
  if (!sameTime(task.confirmed_at, r.confirmed_at) || task.venue_id !== venueId(r))
    return "\n\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435: \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0430, \u043F\u0440\u0435\u0436\u043D\u044E\u044E \u0431\u0440\u043E\u043D\u044C \u043D\u0443\u0436\u043D\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0443 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F.\n";
  const name = esc(task.assignee_name);
  const status = task.state === "proposed" ? `\u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D(\u0430) ${name}, \u0436\u0434\u0451\u043C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F` : task.state === "assigned" ? `${name}; \u0431\u0440\u043E\u043D\u044C \u0435\u0449\u0451 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0430` : task.state === "booked" ? `${name} \u043E\u0442\u043C\u0435\u0442\u0438\u043B(\u0430): \u0437\u0430\u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043E` : "\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D";
  return `
\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435: ${status}.
`;
}
async function handleBooking(host, cb, ctx) {
  if (!host.env.bookingEnabled) return host.answer(cb.id, "\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E", true);
  const [kind, , action, revision] = String(cb.data).split(":");
  if (cb.message?.chat?.id !== ctx.m.chat_id) return host.answer(cb.id, "\u042D\u0442\u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0447\u0430\u0442\u0430", true);
  if (!Number.isSafeInteger(cb.from?.id) || cb.from.id <= 0 || cb.from.is_bot || !eligible(ctx, cb.from.id))
    return host.answer(cb.id, "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C \u0432\u0441\u0442\u0440\u0435\u0447\u0438", true);
  const user = cb.from.id, organizer = user === ctx.m.organizer_id;
  const mutating = kind === "bn" || !["open", "choose"].includes(action), expected = Number(revision);
  if (kind !== "br" && kind !== "bn" || kind === "br" && !["open", "choose", "claim", "accept", "release", "book"].includes(action) || mutating && (!/^\d+$/.test(revision ?? "") || !Number.isSafeInteger(expected)))
    return host.answer(cb.id, "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u043A\u043D\u043E\u043F\u043A\u0430", true);
  let task, notice = "", chooser = false;
  try {
    const result = await host.sql.begin(async (sql2) => {
      const [r] = await sql2`select r.*, m.status as meeting_status from rounds r join meetings m on m.id = r.meeting_id
        where r.id = ${ctx.r.id} and m.chat_id = ${ctx.m.chat_id} for update of r`;
      if (!r || r.status !== "confirmed" || r.meeting_status === "stopped" || !r.event_at || new Date(r.event_at) <= host.now() || !venueId(r))
        return { error: "\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0434\u043B\u044F \u0431\u0443\u0434\u0443\u0449\u0435\u0439 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u043D\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0441 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u043C \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u0435\u043C" };
      if (!sameTime(r.confirmed_at, ctx.r.confirmed_at) || venueId(r) !== venueId(ctx.r))
        return { error: "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u0443\u044E \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443" };
      const members = await sql2`select user_id, name, status from participants where round_id = ${r.id}`;
      if (user !== ctx.m.organizer_id && !members.some((p) => p.user_id === user && p.status === "going"))
        return { error: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u0443\u0447\u0430\u0441\u0442\u0438\u0435 \u0432\u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0435" };
      await sql2`insert into booking_tasks (round_id, venue_id, confirmed_at) values (${r.id}, ${venueId(r)}, ${r.confirmed_at})
        on conflict (round_id) do update set venue_id = excluded.venue_id, confirmed_at = excluded.confirmed_at,
          revision = booking_tasks.revision + 1, state = 'open', assignee_id = null, assignee_name = null,
          needs_review = true, updated_at = ${host.now()}
        where booking_tasks.confirmed_at is distinct from excluded.confirmed_at or booking_tasks.venue_id <> excluded.venue_id`;
      const [state] = await sql2`select * from booking_tasks where round_id = ${r.id} for update`;
      if (!mutating) {
        if (action === "choose" && !organizer) return { error: "\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0438\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0433\u043E \u043C\u043E\u0436\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440" };
        return { task: state, chooser: action === "choose" && state.state === "open" };
      }
      if (expected !== state.revision) return { error: "\u0421\u0442\u0430\u0442\u0443\u0441 \u0443\u0436\u0435 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435\xBB \u0437\u0430\u043D\u043E\u0432\u043E" };
      let next = state.state, assignee = state.assignee_id, name = state.assignee_name, event = "", message = "";
      const mine = state.assignee_id === user, me = members.find((p) => p.user_id === user);
      if (kind === "bn") {
        if (!organizer || state.state !== "open" || !/^\d+$/.test(action)) return { error: "\u0421\u0435\u0439\u0447\u0430\u0441 \u043D\u0435\u043B\u044C\u0437\u044F \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430" };
        const candidate = members.find((p) => p.user_id === Number(action) && p.status === "going");
        if (!candidate) return { error: "\u042D\u0442\u043E\u0442 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B \u0443\u0447\u0430\u0441\u0442\u0438\u0435" };
        next = "proposed";
        assignee = candidate.user_id;
        name = candidate.name ?? "\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u0432\u0441\u0442\u0440\u0435\u0447\u0438";
        event = "booking_proposed";
        message = "\u0416\u0434\u0451\u043C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430";
      } else if (action === "claim") {
        if (state.state !== "open") return { error: "\u041E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0443\u0436\u0435 \u0432\u044B\u0431\u0440\u0430\u043D \u0438\u043B\u0438 \u0436\u0434\u0451\u043C \u0435\u0433\u043E \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F" };
        next = "assigned";
        assignee = user;
        name = me?.name ?? ctx.m.organizer_name ?? "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440";
        event = "booking_claimed";
        message = "\u0412\u044B \u043E\u0442\u0432\u0435\u0447\u0430\u0435\u0442\u0435 \u0437\u0430 \u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435";
      } else if (action === "accept") {
        if (state.state !== "proposed" || !mine) return { error: "\u041F\u0440\u0438\u043D\u044F\u0442\u044C \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A" };
        next = "assigned";
        event = "booking_accepted";
        message = "\u041E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0441\u0442\u044C \u043F\u0440\u0438\u043D\u044F\u0442\u0430";
      } else if (action === "release") {
        if (state.state === "open" || !mine && !organizer) return { error: "\u041E\u0442\u043A\u0430\u0437\u0430\u0442\u044C\u0441\u044F \u043C\u043E\u0436\u0435\u0442 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0439 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u0438\u043B\u0438 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440" };
        next = "open";
        assignee = null;
        name = null;
        event = "booking_released";
        message = state.state === "booked" ? "\u041E\u0442\u043C\u0435\u0442\u043A\u0430 \u0441\u043D\u044F\u0442\u0430. \u041E\u0442\u043C\u0435\u043D\u0438\u0442\u0435 \u0440\u0435\u0430\u043B\u044C\u043D\u0443\u044E \u0431\u0440\u043E\u043D\u044C \u0443 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F \u0441\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u043E" : "\u0417\u0430\u0434\u0430\u0447\u0430 \u0441\u043D\u043E\u0432\u0430 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u0430";
      } else if (action === "book") {
        if (state.state !== "assigned" || !mine) return { error: "\u041E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u0431\u0440\u043E\u043D\u044C \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439" };
        next = "booked";
        event = "booking_marked_booked";
        message = "\u0417\u0430\u043F\u0438\u0441\u0430\u043D\u043E \u0441 \u0432\u0430\u0448\u0438\u0445 \u0441\u043B\u043E\u0432. \u0411\u043E\u0442 \u0431\u0440\u043E\u043D\u044C \u043D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442";
      }
      const [updated] = await sql2`update booking_tasks set state = ${next}, assignee_id = ${assignee}, assignee_name = ${name},
        revision = revision + 1, needs_review = ${state.needs_review || state.state === "booked" && action === "release"}, updated_at = ${host.now()}
        where round_id = ${r.id} and revision = ${expected} returning *`;
      if (!updated) return { error: "\u0421\u0442\u0430\u0442\u0443\u0441 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0441\u044F. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043F\u0430\u043D\u0435\u043B\u044C \u0437\u0430\u043D\u043E\u0432\u043E" };
      await sql2`insert into events (type, chat_id, meeting_id, round_id, user_id, is_test, props, ts)
        values (${event}, ${ctx.m.chat_id}, ${ctx.m.id}, ${r.id}, ${user}, ${r.is_test},
        ${sql2.json({ revision: updated.revision, venue_id: venueId(r), assignee_id: assignee })}, ${host.now()})`;
      return { task: updated, notice: message };
    });
    if (result.error) return host.answer(cb.id, result.error, true);
    task = result.task;
    notice = result.notice ?? "";
    chooser = result.chooser ?? false;
  } catch (e) {
    console.error("booking update failed", e);
    return host.answer(cb.id, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043F\u043E\u0437\u0436\u0435", true);
  }
  try {
    const [contact] = await host.sql`select * from venue_booking_contacts where venue_id = ${task.venue_id}`;
    const valid = contact && contact.verified_on && new Date(contact.verified_on) <= host.now() && bookingUrl(contact.source_url);
    const phone = valid ? bookingPhone(contact.phone) : null, link = valid ? bookingUrl(contact.booking_url) : null;
    const maps = bookingUrl(ctx.r.place?.chosen_url);
    const status = task.state === "open" ? "\u041E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D" : task.state === "proposed" ? `\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D(\u0430): <b>${esc(task.assignee_name)}</b>. \u0416\u0434\u0451\u043C \u043B\u0438\u0447\u043D\u043E\u0433\u043E \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F.` : task.state === "assigned" ? `\u041E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439: <b>${esc(task.assignee_name)}</b>. \u0411\u0440\u043E\u043D\u044C \u0435\u0449\u0451 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0430.` : `<b>${esc(task.assignee_name)}</b> \u043E\u0442\u043C\u0435\u0442\u0438\u043B(\u0430): \u0437\u0430\u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043E. \u042D\u0442\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430, \u0430 \u043D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0431\u043E\u0442\u043E\u043C.`;
    const text = `<b>\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \xB7 \xAB${esc(ctx.m.title)}\xBB</b>
${esc(ctx.r.place?.chosen_title ?? ctx.r.place?.chosen_name)}
${esc(ctx.r.place?.chosen_addr)}

${status}` + (task.needs_review ? "\n<i>\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0438\u043B\u0438 \u043E\u0442\u043C\u0435\u0442\u043A\u0430 \u043C\u0435\u043D\u044F\u043B\u0430\u0441\u044C. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043F\u0440\u0435\u0436\u043D\u044E\u044E \u0431\u0440\u043E\u043D\u044C \u0443 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F; \u0431\u043E\u0442 \u0435\u0451 \u043D\u0435 \u043E\u0442\u043C\u0435\u043D\u044F\u0435\u0442.</i>" : "") + (phone ? `
\u0422\u0435\u043B\u0435\u0444\u043E\u043D: <code>${esc(phone)}</code>` : "") + (valid && (phone || link) ? `
<i>\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A: ${esc(contact.source_url)}; \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043E ${new Date(contact.verified_on).toISOString().slice(0, 10)}.</i>` : "\n\u041F\u0440\u044F\u043C\u043E\u0439 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \u0434\u043B\u044F \u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F \u043D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D. \u0423\u0442\u043E\u0447\u043D\u0438\u0442\u0435 \u0435\u0433\u043E \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F.") + "\n\n<i>\u041E\u0442\u043A\u0440\u044B\u0442\u0438\u0435 \u0441\u0430\u0439\u0442\u0430 \u0438\u043B\u0438 \u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u0451\u0442 \u0431\u0440\u043E\u043D\u044C. \u041F\u043E\u0441\u043B\u0435 \u043E\u0442\u0432\u0435\u0442\u0430 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u043C\u043E\u0436\u0435\u0442 \u043E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442.</i>";
    const rows = [], button = (text2, action2) => ({ text: text2, callback_data: `br:${ctx.r.id}:${action2}:${task.revision}` });
    if (task.state === "open") rows.push([button("\u042F \u0437\u0430\u0431\u0440\u043E\u043D\u0438\u0440\u0443\u044E", "claim"), button("\u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0433\u043E", "choose")]);
    if (chooser) for (const p of ctx.ps.filter((p2) => p2.status === "going").slice(0, 20))
      rows.push([{ text: `\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0438\u0442\u044C: ${String(p.name ?? "\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u0432\u0441\u0442\u0440\u0435\u0447\u0438").slice(0, 40)}`, callback_data: `bn:${ctx.r.id}:${p.user_id}:${task.revision}` }]);
    if (task.state === "proposed") rows.push([button("\u041F\u0440\u0438\u043D\u044F\u0442\u044C \u0437\u0430\u0434\u0430\u0447\u0443", "accept"), button("\u041E\u0442\u043A\u0430\u0437\u0430\u0442\u044C\u0441\u044F / \u043E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u0442\u044C", "release")]);
    if (task.state === "assigned") rows.push([button("\u0417\u0430\u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043E", "book"), button("\u041E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u0442\u044C \u0437\u0430\u0434\u0430\u0447\u0443", "release")]);
    if (task.state === "booked") rows.push([button("\u0421\u043D\u044F\u0442\u044C \u043E\u0442\u043C\u0435\u0442\u043A\u0443 \u0438 \u043E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u0442\u044C", "release")]);
    if (link) rows.push([{ text: new URL(link).hostname === "t.me" ? "\u0411\u043E\u0442 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F \u0434\u043B\u044F \u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F" : "\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435", url: link }]);
    if (phone) rows.push([{ text: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u0435\u043B\u0435\u0444\u043E\u043D", copy_text: { text: phone } }]);
    if (!link && maps) rows.push([{ text: "\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u044B \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F", url: maps }]);
    const key = `bookingpanel:${ctx.r.id}`, prior = await host.session(key), extra = { reply_markup: { inline_keyboard: rows } };
    const edited = prior?.id ? await host.edit(ctx.m.chat_id, prior.id, text, extra) : null;
    if (!edited) {
      const sent = await host.sendTemp(ctx.m.chat_id, ctx.r.id, text, extra);
      if (sent?.message_id) await host.setSession(key, { id: sent.message_id });
    }
    if (mutating) await host.refreshCard(ctx.r.id);
  } catch {
    return host.answer(cb.id, "\u0421\u0442\u0430\u0442\u0443\u0441 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D. \u041F\u0430\u043D\u0435\u043B\u044C \u043D\u0435 \u043E\u0431\u043D\u043E\u0432\u0438\u043B\u0430\u0441\u044C \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435\xBB \u0437\u0430\u043D\u043E\u0432\u043E", true);
  }
  return host.answer(cb.id, notice || (action === "open" ? "\u0421\u0442\u0430\u0442\u0443\u0441 \u0430\u043A\u0442\u0443\u0430\u043B\u0435\u043D" : void 0));
}

// supabase/functions/sobralis/calendar.ts
var SCOPES = "openid profile https://www.googleapis.com/auth/calendar.events";
var b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var unb64url = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256Hex(data) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
var linkSig = async (secret, roundId) => (await hmacHex(secret, `gcal:${roundId}`)).slice(0, 16);
var eventIdFor = async (roundId, subHash) => "sob" + (await sha256Hex(`${roundId}:${subHash}`)).slice(0, 40);
function mskLocal(d) {
  const x = new Date(d.getTime() + 3 * 36e5);
  const p = (n) => String(n).padStart(2, "0");
  return `${x.getUTCFullYear()}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}T${p(x.getUTCHours())}:${p(x.getUTCMinutes())}:00`;
}
async function log(d, row) {
  await d.sql`insert into calendar_log (round_id, step, status, event_id, error, sub_hash, ms, is_test, created_at)
    values (${row.round_id ?? null}, ${row.step}, ${row.status}, ${row.event_id ?? null}, ${row.error ?? null}, ${row.sub_hash ?? null},
            ${row.ms ?? null}, ${row.is_test ?? false}, ${d.now()})`;
}
var redirect = (to) => new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "no-store" } });
async function leaderSlot(d, r) {
  const vs = await d.sql`select option from votes where round_id = ${r.id} and kind = 'time'`;
  const n = (s) => vs.filter((v) => v.option === `${s.dow}-${s.start}`).length;
  return [...r.proposed_slots].sort((a, b) => n(b) - n(a))[0];
}
function slotStart(r, slot) {
  const ws2 = new Date(new Date(r.place?.window_start ?? r.created_at).getTime() + 180 * 6e4);
  const dow = ws2.getUTCDay() || 7;
  const days = (slot.dow - dow + 7) % 7;
  return new Date(Date.UTC(ws2.getUTCFullYear(), ws2.getUTCMonth(), ws2.getUTCDate() + days) + (slot.start - 180) * 6e4);
}
function humanReason(msg) {
  if (msg.startsWith("\u0443\u0447\u0435\u0431\u043D\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430")) return "Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B, \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u043E. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C\xBB \u2014 \u0434\u0443\u0431\u043B\u044F \u043D\u0435 \u0431\u0443\u0434\u0435\u0442.";
  if (msg.startsWith("\u0432\u0445\u043E\u0434 \u0447\u0435\u0440\u0435\u0437 Google")) return "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0432\u0445\u043E\u0434 \u0432 Google, \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u043E. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C\xBB.";
  return "Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \u0441\u0435\u0439\u0447\u0430\u0441 \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B, \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u043E. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C\xBB \u2014 \u0434\u0443\u0431\u043B\u044F \u043D\u0435 \u0431\u0443\u0434\u0435\u0442.";
}
function resultLink(d, q) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v != null && v !== "") u.set(k, v);
  return `${d.google.resultUrl}?${u.toString()}`;
}
async function gcalStart(d, url) {
  const roundId = url.searchParams.get("r") ?? "";
  const sig = url.searchParams.get("s") ?? "";
  const fail = url.searchParams.get("fail") === "1";
  const [r] = /^[0-9a-f-]{36}$/.test(roundId) ? await d.sql`select id, status, is_test, proposed_slots from rounds where id = ${roundId}` : [];
  if (!r || sig !== await linkSig(d.secret, roundId)) {
    await log(d, { round_id: r?.id ?? null, step: "start", status: "error", error: "\u043D\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430" });
    return redirect(resultLink(d, { status: "error", reason: "\u0421\u0441\u044B\u043B\u043A\u0430 \u0443\u0441\u0442\u0430\u0440\u0435\u043B\u0430 \u0438\u043B\u0438 \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0435\u043D\u0430. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0443 \u0438\u0437 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0432 Telegram." }));
  }
  if (r.status !== "confirmed" && !(r.status === "collecting" && r.proposed_slots?.length)) {
    await log(d, { round_id: r.id, step: "start", status: "error", error: "\u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430", is_test: r.is_test });
    return redirect(resultLink(d, { status: "error", reason: "\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0435\u0449\u0451 \u043D\u0435 \u0441\u043E\u0431\u0440\u0430\u043D\u044B. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C\xBB \u0432 \u0441\u0432\u043E\u0434\u043A\u0435, \u0438 \u043A\u043D\u043E\u043F\u043A\u0430 \u0437\u0430\u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442." }));
  }
  await log(d, { round_id: r.id, step: "start", status: "ok", is_test: r.is_test });
  const payload = JSON.stringify({ r: roundId, f: fail && r.is_test ? 1 : 0, e: d.now().getTime() + 15 * 6e4 });
  const state = `${b64url(payload)}.${(await hmacHex(d.secret, payload)).slice(0, 32)}`;
  const q = new URLSearchParams({
    client_id: d.google.clientId,
    redirect_uri: `${d.functionUrl}/gcal/callback`,
    response_type: "code",
    scope: SCOPES,
    state,
    prompt: "select_account",
    access_type: "online",
    include_granted_scopes: "true"
  });
  return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
}
async function gcalCallback(d, url) {
  const t0 = Date.now();
  const f = d.google.fetch ?? fetch;
  const [p64, sig] = (url.searchParams.get("state") ?? "").split(".");
  let st = null;
  try {
    const payload = unb64url(p64);
    if (sig && sig === (await hmacHex(d.secret, payload)).slice(0, 32)) st = JSON.parse(payload);
  } catch {
  }
  if (!st || st.e < d.now().getTime()) {
    await log(d, { step: "callback", status: "error", error: "state \u0443\u0441\u0442\u0430\u0440\u0435\u043B \u0438\u043B\u0438 \u043F\u043E\u0434\u0434\u0435\u043B\u0430\u043D" });
    return redirect(resultLink(d, { status: "error", reason: "\u0412\u0440\u0435\u043C\u044F \u0432\u0445\u043E\u0434\u0430 \u0438\u0441\u0442\u0435\u043A\u043B\u043E. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0443 \u0432 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437." }));
  }
  const retry = `${d.functionUrl}/gcal?r=${st.r}&s=${await linkSig(d.secret, st.r)}`;
  const [r] = await d.sql`select * from rounds where id = ${st.r}`;
  const [m] = r ? await d.sql`select * from meetings where id = ${r.meeting_id}` : [];
  const confirmed = r?.status === "confirmed" && !!r.event_at;
  const tentative = r?.status === "collecting" && (r.proposed_slots?.length ?? 0) > 0;
  if (!r || !m || !confirmed && !tentative) {
    await log(d, { round_id: st.r, step: "callback", status: "error", error: "\u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430", is_test: r?.is_test });
    return redirect(resultLink(d, { status: "error", reason: "\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0435\u0449\u0451 \u043D\u0435 \u0441\u043E\u0431\u0440\u0430\u043D\u044B. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C\xBB \u0432 \u0441\u0432\u043E\u0434\u043A\u0435.", retry }));
  }
  if (url.searchParams.get("error")) {
    await log(d, { round_id: r.id, step: "auth", status: "error", error: `Google: ${url.searchParams.get("error")}`, is_test: r.is_test });
    return redirect(resultLink(d, { status: "error", reason: "\u0412\u0445\u043E\u0434 \u0432 Google \u043D\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D, \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u043E. \u041C\u043E\u0436\u043D\u043E \u043F\u043E\u043F\u0440\u043E\u0431\u043E\u0432\u0430\u0442\u044C \u0435\u0449\u0451 \u0440\u0430\u0437.", retry }));
  }
  let subHash = null;
  try {
    const tr = await f("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: url.searchParams.get("code") ?? "",
        client_id: d.google.clientId,
        client_secret: d.google.clientSecret,
        redirect_uri: `${d.functionUrl}/gcal/callback`,
        grant_type: "authorization_code"
      }).toString()
    });
    const tj = await tr.json();
    if (!tr.ok || !tj.access_token) throw new Error(`\u0432\u0445\u043E\u0434 \u0447\u0435\u0440\u0435\u0437 Google: ${tj.error_description ?? tj.error ?? tr.status}`);
    const idt = JSON.parse(unb64url(String(tj.id_token ?? "").split(".")[1] ?? "e30"));
    subHash = (await sha256Hex(`${d.secret}:${idt.sub ?? tj.access_token}`)).slice(0, 24);
    const name = String(idt.given_name ?? idt.name ?? "\u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A").slice(0, 40);
    if (st.f) throw new Error("\u0443\u0447\u0435\u0431\u043D\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430: Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B (\u0432\u044B\u0437\u0432\u0430\u043D\u0430 \u043D\u0430\u0440\u043E\u0447\u043D\u043E \u0432 /testmode)");
    const place = r.place ?? {};
    const slot = confirmed ? r.confirmed_slot : r.picked_slot ?? await leaderSlot(d, r);
    const start = confirmed ? new Date(r.event_at) : slotStart(r, slot);
    const end = new Date(start.getTime() + Math.max(30, (slot?.end ?? 0) - (slot?.start ?? 0) || m.duration_min || 90) * 6e4);
    const [v] = place.chosen && place.chosen !== "none" ? await d.sql`select name, address, metro from venues where id = ${Number(place.chosen)}` : [];
    const ps = await d.sql`select name from participants where round_id = ${r.id} and status = 'going' order by updated_at`;
    const eventId = await eventIdFor(r.id, subHash);
    const body = {
      id: eventId,
      summary: confirmed ? m.title : `${m.title} \xB7 \u043F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E`,
      status: confirmed ? "confirmed" : "tentative",
      location: v ? [v.name, v.address, v.metro ? `\u043C. ${v.metro}` : ""].filter(Boolean).join(", ") : place.chosen === "none" && place.own ? String(place.own) : void 0,
      description: [
        confirmed ? "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430 \u0432 Telegram-\u0431\u043E\u0442\u0435 \xAB\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C\xBB." : "\u041F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E: \u044D\u0442\u043E \u0432\u0440\u0435\u043C\u044F \u0441\u0435\u0439\u0447\u0430\u0441 \u043B\u0438\u0434\u0438\u0440\u0443\u0435\u0442 \u0432 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043D\u0438\u0438 \u0432 Telegram-\u0431\u043E\u0442\u0435 \xAB\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C\xBB. \u041A\u043E\u0433\u0434\u0430 \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u043D\u0430\u0437\u043D\u0430\u0447\u0430\u0442, \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F4C5} \u0412 Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C\xBB \u0432 \u0438\u0442\u043E\u0433\u043E\u0432\u043E\u0439 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435 \u2014 \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F, \u0434\u0443\u0431\u043B\u044F \u043D\u0435 \u0431\u0443\u0434\u0435\u0442.",
        ps.length ? `\u0418\u0434\u0443\u0442: ${ps.map((x) => x.name).join(", ")}.` : "",
        place.chosen_url ? `\u041C\u0430\u0440\u0448\u0440\u0443\u0442: ${place.chosen_url}` : place.chosen === "none" ? place.own ? `\u041C\u0435\u0441\u0442\u043E: ${place.own}` : "\u041C\u0435\u0441\u0442\u043E \u2014 \u0440\u0435\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442\u0435." : confirmed ? "" : "\u041C\u0435\u0441\u0442\u043E \u043F\u043E\u043A\u0430 \u0432\u044B\u0431\u0438\u0440\u0430\u044E\u0442 \u0432 \u0447\u0430\u0442\u0435."
      ].filter(Boolean).join("\n"),
      start: { dateTime: mskLocal(start), timeZone: "Europe/Moscow" },
      end: { dateTime: mskLocal(end), timeZone: "Europe/Moscow" },
      reminders: { useDefault: true },
      source: { title: "\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C", url: "https://t.me/sobralis_meet_bot" }
    };
    const auth = { Authorization: `Bearer ${tj.access_token}`, "Content-Type": "application/json" };
    const base = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
    let ev = await f(base, { method: "POST", headers: auth, body: JSON.stringify(body) });
    let step = confirmed ? "inserted" : "tentative";
    if (ev.status === 409) {
      const got = await f(`${base}/${eventId}`, { headers: auth });
      const gj = await got.json();
      const same = got.ok && gj.status !== "cancelled" && String(gj.start?.dateTime ?? "").startsWith(body.start.dateTime.slice(0, 16)) && gj.summary === body.summary && (gj.location ?? "") === (body.location ?? "");
      if (same) {
        ev = new Response(JSON.stringify(gj), { status: 200 });
        step = "existing";
      } else {
        ev = await f(`${base}/${eventId}`, { method: "PUT", headers: auth, body: JSON.stringify(body) });
        step = got.ok && gj.status !== "cancelled" ? "updated" : "restored";
      }
    }
    const ej = await ev.json();
    if (!ev.ok || !ej.htmlLink) throw new Error(`Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C: ${ej.error?.message ?? ev.status}`);
    await d.sql`insert into calendar_events (round_id, sub_hash, event_id, html_link, name, is_test, created_at)
      values (${r.id}, ${subHash}, ${eventId}, ${ej.htmlLink}, ${name}, ${r.is_test}, ${d.now()})
      on conflict (round_id, sub_hash) do update set html_link = excluded.html_link, name = excluded.name, created_at = excluded.created_at`;
    await log(d, { round_id: r.id, step, status: "ok", event_id: eventId, sub_hash: subHash, ms: Date.now() - t0, is_test: r.is_test });
    if (step !== "existing") await d.onAdded?.(r.id).catch(() => null);
    return redirect(resultLink(d, {
      status: step === "existing" ? "existing" : "ok",
      link: ej.htmlLink,
      title: m.title,
      when: `${start.toISOString()}`,
      place: v ? [v.name, v.metro ? `\u043C. ${v.metro}` : ""].filter(Boolean).join(", ") : place.chosen === "none" ? place.own ? String(place.own) : "\u043C\u0435\u0441\u0442\u043E \u0440\u0435\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442\u0435" : place.own ? String(place.own) : "",
      id: eventId.slice(0, 11),
      pre: confirmed ? void 0 : "1"
    }));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await log(d, { round_id: r.id, step: "insert", status: "error", error: msg.slice(0, 300), sub_hash: subHash, ms: Date.now() - t0, is_test: r.is_test });
    return redirect(resultLink(d, { status: "error", reason: humanReason(msg), retry, title: m.title }));
  }
}
async function calendarLog(d, includeTest) {
  return await d.sql`select to_char(l.created_at at time zone 'Europe/Moscow', 'YYYY-MM-DD HH24:MI:SS') as at_msk,
      left(l.round_id::text, 8) as meeting, l.step, l.status, left(l.event_id, 14) as event_id, l.error, l.ms, l.is_test,
      left(l.sub_hash, 6) as account
    from calendar_log l where ${includeTest} or not l.is_test order by l.id desc limit 100`;
}

// supabase/functions/sobralis/bot.ts
var KIND_ONE = { coffee: "\u043A\u043E\u0444\u0435\u0439\u043D\u044F", restaurant: "\u0440\u0435\u0441\u0442\u043E\u0440\u0430\u043D", bar: "\u0431\u0430\u0440" };
var INTENT = /(заплан|давайте\s+(встрет|собер|увид|сход)|собер[её]мся|встретимся|увидимся|когда\s+(встреча|встречаемся|увидимся|собираемся)|организ\w*\s+встреч|свидани)/i;
var BUDGET_LEVELS = { "1": "\u0434\u043E 1000 \u20BD", "2": "\u0434\u043E 2500 \u20BD", "3": "\u043E\u0442 2500 \u20BD", "0": "\u0411\u0435\u0437 \u0440\u0430\u0437\u043D\u0438\u0446\u044B" };
var TZ_OFFSET_MIN = 3 * 60;
var PARTS = {
  m: ["\u0443\u0442\u0440\u043E", [9 * 60, 12 * 60]],
  d: ["\u0434\u0435\u043D\u044C", [12 * 60, 18 * 60]],
  e: ["\u0432\u0435\u0447\u0435\u0440", [18 * 60, 23 * 60]]
};
var MONTHS = ["\u044F\u043D\u0432", "\u0444\u0435\u0432", "\u043C\u0430\u0440", "\u0430\u043F\u0440", "\u043C\u0430\u044F", "\u0438\u044E\u043D", "\u0438\u044E\u043B", "\u0430\u0432\u0433", "\u0441\u0435\u043D", "\u043E\u043A\u0442", "\u043D\u043E\u044F", "\u0434\u0435\u043A"];
var MONTHS_FULL = ["\u044F\u043D\u0432\u0430\u0440\u044F", "\u0444\u0435\u0432\u0440\u0430\u043B\u044F", "\u043C\u0430\u0440\u0442\u0430", "\u0430\u043F\u0440\u0435\u043B\u044F", "\u043C\u0430\u044F", "\u0438\u044E\u043D\u044F", "\u0438\u044E\u043B\u044F", "\u0430\u0432\u0433\u0443\u0441\u0442\u0430", "\u0441\u0435\u043D\u0442\u044F\u0431\u0440\u044F", "\u043E\u043A\u0442\u044F\u0431\u0440\u044F", "\u043D\u043E\u044F\u0431\u0440\u044F", "\u0434\u0435\u043A\u0430\u0431\u0440\u044F"];
var esc2 = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var nameOf = (u) => [u.first_name, u.last_name].filter(Boolean).join(" ") || (u.username ? "@" + u.username : "\u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A");
var mention = (id, name) => `<a href="tg://user?id=${id}">${esc2(name)}</a>`;
function msk(d) {
  const t = new Date(d.getTime() + TZ_OFFSET_MIN * 6e4);
  const dow = t.getUTCDay() === 0 ? 7 : t.getUTCDay();
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), dow, minutes: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
function addDays(d, n) {
  return new Date(d.getTime() + n * 864e5);
}
function ws(r) {
  return new Date(r.place?.window_start ?? r.created_at);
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
  // набор «Editor by @weddywood_ru»
  "\u{1F4CB}": "5906878465038096232",
  "\u{1F5D3}": "5906800373942719982",
  "\u{1F4CD}": "5908815967734995549",
  "\u2705": "5823716593833613465",
  "\u{1F914}": "5823495372953098399",
  "\u{1F645}": "5836694271310173727",
  "\u2B50": "5821223923664033664",
  "2\uFE0F\u20E3": "5821152399573654090",
  "3\uFE0F\u20E3": "5821066113680676555",
  "\u{1F389}": "5911384499911923592",
  "\u{1F514}": "5836672482941080791",
  "\u23F0": "5836672482941080791",
  "\u{1F465}": "5821109063353637050",
  "\u{1F501}": "5836718907242584157",
  "\u{1F4AC}": "5820975760453671604",
  "\u{1F9EA}": "5823511212792485610",
  "\u27A1\uFE0F": "5821250616885778476",
  "\u26A0\uFE0F": "5837189841816656129",
  "\u{1F3AF}": "5821223923664033664",
  "\u270F\uFE0F": "5821048615983912642",
  "\u{1F91D}": "5821054933880805271",
  "\u{1F504}": "5836718907242584157"
};
var EMOJI_RE = new RegExp(Object.keys(PREMIUM_EMOJI).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
var BUTTON_ICONS = {
  "\u{1F4CD}": "5908815967734995549",
  "\u{1F3AF}": "5821223923664033664",
  "\u2B50": "5821223923664033664",
  "\u{1F91D}": "5821054933880805271",
  "\u2705": "5823716593833613465",
  "\u{1F504}": "5836718907242584157",
  "\u{1F501}": "5836718907242584157",
  "\u{1F514}": "5836672482941080791",
  "\u{1F44D}": "5820910678814235213",
  "\u2795": "5821042263727281841",
  "\u{1F50E}": "5821216489075644810",
  "\u{1F4CB}": "5906878465038096232",
  "\u270F\uFE0F": "5821048615983912642",
  "\u{1F5D3}": "5906800373942719982",
  "\u{1F4C5}": "5906800373942719982",
  "\u{1F4AC}": "5820975760453671604",
  "\u2728": "5909151456220419904",
  "\u27A1\uFE0F": "5821250616885778476"
};
var ANY_EMOJI = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*\s?/gu;
var KEEP_EMOJI = /* @__PURE__ */ new Set(["\u25C0\uFE0F", "\u25B6\uFE0F", "\u25C0", "\u25B6", "\u25AB\uFE0F", "\u25AB", "\u2197", "\u2197\uFE0F", "\xA9", "\xAE", "\u2122", "\u203C\uFE0F", "\u2049\uFE0F"]);
function dropForeign(s, allowed) {
  return s.replace(ANY_EMOJI, (e) => {
    const k = e.trim();
    return allowed[k] || allowed[k.replace(/\uFE0F/g, "")] || KEEP_EMOJI.has(k) ? e : "";
  });
}
function premiumize(html) {
  return dropForeign(html, PREMIUM_EMOJI).replace(EMOJI_RE, (e) => `<tg-emoji emoji-id="${PREMIUM_EMOJI[e]}">${e}</tg-emoji>`);
}
var slotKey = (s) => `${s.dow}-${s.start}`;
function tally(vs, kind) {
  const m = /* @__PURE__ */ new Map();
  for (const v of vs) if (v.kind === kind) m.set(v.option, [...m.get(v.option) ?? [], v.name]);
  return m;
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
    const base = { chat_id: chatId, parse_mode: "HTML", ...extra.link_preview_options ? {} : { disable_web_page_preview: true }, ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try {
        return await this.tg("sendMessage", { ...this.iconize(base), text: premiumize(text) });
      } catch (e) {
        if (!/emoji|ENTIT|entit|BUTTON|icon/i.test(String(e))) throw e;
        this.premium = false;
      }
    }
    return this.tg("sendMessage", { ...base, text });
  }
  async edit(chatId, messageId, text, extra = {}) {
    const base = { chat_id: chatId, message_id: messageId, parse_mode: "HTML", ...extra.link_preview_options ? {} : { disable_web_page_preview: true }, ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try {
        return await this.tg("editMessageText", { ...this.iconize(base), text: premiumize(text) });
      } catch (e) {
        if (/message is not modified/i.test(String(e))) return { message_id: messageId };
        if (!/emoji|ENTIT|entit|BUTTON|icon/i.test(String(e))) return null;
        this.premium = false;
      }
    }
    return this.tg("editMessageText", { ...base, text }).catch((e) => /message is not modified/i.test(String(e)) ? { message_id: messageId } : null);
  }
  /** Премиум-эмодзи из набора на кнопках: эмодзи в начале подписи становится анимированной иконкой. */
  // deno-lint-ignore no-explicit-any
  iconize(o) {
    if (this.env.buttonIcons === false || !this.premium || !o.reply_markup?.inline_keyboard) return o;
    const rows = o.reply_markup.inline_keyboard.map((row) => row.map((b) => {
      const m = String(b.text).match(/^(✓ )?(\S+)\s+([\s\S]+)$/);
      const id = m && BUTTON_ICONS[m[2]];
      return id ? { ...b, text: (m[1] ?? "") + m[3], icon_custom_emoji_id: id } : { ...b, text: dropForeign(String(b.text), BUTTON_ICONS).trim() || b.text };
    }));
    return { ...o, reply_markup: { ...o.reply_markup, inline_keyboard: rows } };
  }
  /** Опрос шага: кнопки под ним — с иконками из набора, как у сообщений. */
  // deno-lint-ignore no-explicit-any
  async sendPoll(p) {
    if (this.premium && this.env.premiumEmoji !== false) {
      try {
        return await this.tg("sendPoll", this.iconize(p));
      } catch (e) {
        if (!/emoji|ENTIT|entit|BUTTON|icon/i.test(String(e))) throw e;
        this.premium = false;
      }
    }
    return this.tg("sendPoll", p);
  }
  async setMarkup(chatId, messageId, kb) {
    return this.tg("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, ...this.iconize(kb) }).catch(() => this.tg("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, ...kb }).catch(() => null));
  }
  answer(cbId, text, alert = false, url) {
    return this.tg("answerCallbackQuery", { callback_query_id: cbId, text, show_alert: alert, ...url ? { url } : {} }).catch(() => null);
  }
  // ---- чистый чат: служебные сообщения бота удаляются, когда больше не нужны ----
  async trash(chatId, roundId, messageId) {
    const key = `trash:${chatId}`;
    const list = await this.session(key) ?? [];
    list.push({ r: roundId, id: messageId });
    await this.setSession(key, list.slice(-200));
  }
  async sendTemp(chatId, roundId, text, extra = {}) {
    const sent = await this.send(chatId, text, extra);
    if (sent?.message_id) await this.trash(chatId, roundId, sent.message_id);
    return sent;
  }
  del(chatId, messageId) {
    return this.tg("deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => null);
  }
  /** Удаляет служебные сообщения раунда (и общие — ошибки, подсказки). */
  async cleanup(chatId, roundId) {
    const key = `trash:${chatId}`;
    const list = await this.session(key) ?? [];
    const go = list.filter((x) => x.r === roundId || x.r === null);
    for (const x of go) await this.del(chatId, x.id);
    await this.setSession(key, list.filter((x) => !go.includes(x)));
  }
  /** Сообщения участников, которые можно убрать после записи ответа (режим /tidy). */
  async userTrash(chatId, roundId, userId, messageId) {
    const key = `ut:${roundId}:${userId}`;
    const list = await this.session(key) ?? [];
    list.push(messageId);
    await this.setSession(key, list.slice(-30));
  }
  async flushUser(chatId, roundId, userId) {
    const key = `ut:${roundId}:${userId}`;
    const list = await this.session(key) ?? [];
    await this.dropSession(key);
    if (!await this.isTidy(chatId)) return;
    for (const id of list) await this.del(chatId, id);
  }
  async isTidy(chatId) {
    try {
      const [c] = await this.sql`select tidy from chats where id = ${chatId}`;
      return !!c?.tidy;
    } catch {
      return false;
    }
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
      if (u.poll_answer) return await this.onPollAnswer(u.poll_answer);
      if (u.callback_query) return await this.onCallback(u.callback_query);
      if (u.message) return await this.onMessage(u.message);
    } catch (e) {
      const userMsg = e instanceof UserError ? e.message : "\u26A0\uFE0F \u041D\u0435 \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0447\u0435\u0440\u0435\u0437 \u043C\u0438\u043D\u0443\u0442\u0443.";
      if (!(e instanceof UserError)) console.error("update failed", e);
      if (u.callback_query) await this.answer(u.callback_query.id, userMsg, true);
      else if (chatId) await this.sendTemp(chatId, null, userMsg, u.message ? { reply_to_message_id: u.message.message_id } : {}).catch(() => null);
    }
  }
  welcomeText() {
    return `\u{1F5D3} \u0417\u0434\u0440\u0430\u0432\u0441\u0442\u0432\u0443\u0439\u0442\u0435! \u042F <b>\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C</b> \u2014 \u043F\u043E\u043C\u043E\u0433\u0443 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u0442\u044C\u0441\u044F \u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0435 \u0431\u0435\u0437 \u0434\u043B\u0438\u043D\u043D\u043E\u0439 \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0438.

\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F5D3} \u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0443\xBB \u2014 \u044F \u0441\u043F\u0440\u043E\u0448\u0443, \u043A\u0442\u043E \u0438\u0434\u0451\u0442, \u0441\u043E\u0431\u0435\u0440\u0443, \u043A\u043E\u0433\u0434\u0430 \u0432\u0441\u0435\u043C \u0443\u0434\u043E\u0431\u043D\u043E \u0438 \u043E\u0442\u043A\u0443\u0434\u0430 \u0435\u0434\u0443\u0442, \u0438 \u043F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u043E \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435. \u041E\u0431\u0441\u0443\u0436\u0434\u0430\u0435\u0442\u0435 \u043A\u0430\u043A \u043E\u0431\u044B\u0447\u043D\u043E, \u044F \u043D\u0435 \u0432\u043C\u0435\u0448\u0438\u0432\u0430\u044E\u0441\u044C.

<i>\u0421\u0430\u043C \u043F\u043E \u0441\u0435\u0431\u0435 \u044F \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0441\u043E\u0431\u0438\u0440\u0430\u044E \u2014 \u043D\u0430\u0447\u0438\u043D\u0430\u044E, \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u0433\u0434\u0430 \u043A\u0442\u043E-\u0442\u043E \u043D\u0430\u0436\u043C\u0451\u0442 \u043A\u043D\u043E\u043F\u043A\u0443 \u043D\u0438\u0436\u0435.</i>

<i>\u041A\u043E\u043C\u0430\u043D\u0434\u044B \u0435\u0441\u0442\u044C \u0438 \u0432 \u043C\u0435\u043D\u044E \xAB/\xBB: /plan \u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u2014 \u043D\u0430\u0447\u0430\u0442\u044C, /collect \u2014 \u0441\u0432\u043E\u0434\u043A\u0430.</i>`;
  }
  startKb(withHelp = true) {
    return this.kb([[["\u{1F5D3} \u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0443", "np:start"]], ...withHelp ? [[["\u2753 \u041A\u0430\u043A \u044D\u0442\u043E \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442", "np:help"]]] : []]);
  }
  /** Ближайшая назначенная встреча чата */
  async upcoming(chatId) {
    const [r] = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chatId} and r.status = 'confirmed' and r.event_at > ${this.now()} order by r.event_at limit 1`;
    return r ?? null;
  }
  /** Что ответить, если планирования сейчас нет: напомнить о назначенной встрече, если она есть */
  async noActive(chatId) {
    const up = await this.upcoming(chatId);
    if (!up) return "\u0421\u0435\u0439\u0447\u0430\u0441 \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043F\u043B\u0430\u043D\u0438\u0440\u0443\u0435\u0442\u0441\u044F. \u041D\u0430\u0447\u0430\u0442\u044C: /plan \u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435";
    const { m } = await this.roundCtx(up.id);
    return `\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \xAB${m.title}\xBB \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430: ${slotText(ws(up), up.confirmed_slot, true)}. \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u2014 /status. \u041D\u043E\u0432\u043E\u0435 \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435: /plan \u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435`;
  }
  /** Текущее планирование в чате (если есть) */
  async activeRound(chatId) {
    const [r] = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chatId} and m.status = 'active' and r.status = 'collecting'
      order by r.created_at desc limit 1`;
    return r ?? null;
  }
  // deno-lint-ignore no-explicit-any
  async onMessage(msg) {
    const chat = msg.chat;
    const from = msg.from;
    if (!from || from.is_bot) return;
    const text = (msg.text ?? msg.caption ?? "").trim();
    if (chat.type === "private") {
      const dl = text.match(/^\/start\s+bud_([0-9a-f]{32})$/i);
      if (dl) {
        const h = dl[1].toLowerCase();
        const rid = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
        const ctx = await this.roundCtx(rid).catch(() => null);
        if (!ctx || ctx.r.status !== "collecting") return this.send(chat.id, "\u042D\u0442\u0430 \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430 \u0438\u043B\u0438 \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430.");
        if (from.id !== ctx.m.organizer_id) return this.send(chat.id, "\u0411\u044E\u0434\u0436\u0435\u0442 \u044D\u0442\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0437\u0430\u0434\u0430\u0451\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440.");
        const place = ctx.r.place ?? {};
        if (place.payer !== "org") {
          place.payer = "org";
          await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${rid}`;
          await this.renderSummary(rid);
        }
        return this.send(chat.id, await this.orgBudgetText(rid), this.orgBudgetKb(rid, place));
      }
      return this.send(
        chat.id,
        `<b>\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C</b> \xB7 \u0441\u0435\u0440\u0432\u0438\u0441 \u0434\u043B\u044F \u0433\u0440\u0443\u043F\u043F\u043E\u0432\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447
<i>\u0412\u0440\u0435\u043C\u044F \u0438 \u043C\u0435\u0441\u0442\u043E \u2014 \u0431\u0435\u0437 \u0434\u043B\u0438\u043D\u043D\u043E\u0439 \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0438.</i>

\u27A1\uFE0F <b>/plan</b> \u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u2014 \u043E\u043F\u0440\u043E\u0441 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB
\u{1F4AC} \u041E\u0431\u0441\u0443\u0436\u0434\u0430\u0435\u0442\u0435 \u043A\u0430\u043A \u043E\u0431\u044B\u0447\u043D\u043E \u2014 \u044F \u0443\u0447\u0438\u0442\u044B\u0432\u0430\u044E, \u043A\u0442\u043E \u043A\u043E\u0433\u0434\u0430 \u043C\u043E\u0436\u0435\u0442
\u{1F4CB} <b>/collect</b> \u2014 \u043E\u0434\u043D\u0430 \u0441\u0432\u043E\u0434\u043A\u0430: \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438, \u0432\u0440\u0435\u043C\u044F, \u043C\u0435\u0441\u0442\u043E
\u2705 \u0412\u044B\u0431\u043E\u0440 \u0444\u0438\u043A\u0441\u0438\u0440\u0443\u044E, \u0437\u0430\u043A\u0440\u0435\u043F\u043B\u044F\u044E \u0438 \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u044E

<i>\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043C\u0435\u043D\u044F \u0432 \u0440\u0430\u0431\u043E\u0447\u0438\u0439 \u0447\u0430\u0442, \u0447\u0442\u043E\u0431\u044B \u043D\u0430\u0447\u0430\u0442\u044C.</i>`
      );
    }
    await this.sql`insert into chats (id, title) values (${chat.id}, ${chat.title ?? null})
      on conflict (id) do update set title = excluded.title`;
    const me = await this.getMe();
    if (msg.new_chat_members?.some((m) => m.id === me.id)) {
      return this.send(chat.id, this.welcomeText(), this.startKb());
    }
    const cmd = text.match(/^\/([a-z_]+)(?:@(\w+))?\s*([\s\S]*)$/i);
    if (cmd) {
      if (cmd[2] && cmd[2].toLowerCase() !== me.username.toLowerCase()) return;
      return this.onCommand(cmd[1].toLowerCase(), cmd[3].trim(), msg);
    }
    if (msg.reply_to_message?.from?.id === me.id && text) {
      const [rr] = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
        where m.chat_id = ${chat.id} and r.review_message_id = ${msg.reply_to_message.message_id}`;
      if (rr) return this.saveComment(rr, from, text, msg.message_id);
    }
    const own = await this.session(`ownplace:${chat.id}`);
    if (own && msg.reply_to_message?.message_id === own.id && text) {
      const [ro] = await this.sql`select * from rounds where id = ${own.round}`;
      await this.del(chat.id, own.id);
      await this.sql`delete from sessions where key = ${`ownplace:${chat.id}`}`;
      if (!ro) return;
      const place = { ...ro.place ?? {}, own: text.replace(/\s+/g, " ").trim().slice(0, 120), own_by: nameOf(from) };
      await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${ro.id}`;
      await this.event("own_place", { chat: chat.id, round: ro.id, user: from.id, test: ro.is_test });
      if (ro.status === "confirmed" && place.card_id) {
        const [fresh] = await this.sql`select * from rounds where id = ${ro.id}`;
        return this.edit(chat.id, place.card_id, await this.cardText(ro.id), this.cardKb(fresh));
      }
      return this.renderSummary(ro.id);
    }
    const ask = await this.session(`askplan:${chat.id}`);
    if (ask && msg.reply_to_message?.message_id === ask.id && text) {
      await this.del(chat.id, ask.id);
      await this.sql`delete from sessions where key = ${`askplan:${chat.id}`}`;
      return this.startPlan(chat.id, from, text.slice(0, 80));
    }
    const mentioned = text.toLowerCase().includes("@" + me.username.toLowerCase()) || msg.reply_to_message?.from?.id === me.id;
    if (mentioned && /(собер|сводк|предлож|итог|подбер|что получ)/i.test(text)) return this.collect(chat.id, from);
    if ((mentioned || INTENT.test(text)) && !await this.activeRound(chat.id)) {
      const h = await this.session(`hint:${chat.id}`);
      if (!h || this.now().getTime() - new Date(h.at).getTime() > 6 * 36e5) {
        await this.setSession(`hint:${chat.id}`, { at: this.now().toISOString() });
        return this.sendTemp(
          chat.id,
          null,
          `\u{1F5D3} \u041F\u043E\u0445\u043E\u0436\u0435, \u0432\u044B \u0445\u043E\u0442\u0438\u0442\u0435 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u0442\u044C\u0441\u044F \u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0435. \u042F \u0441\u043E\u0431\u0435\u0440\u0443, \u043A\u0442\u043E \u0438\u0434\u0451\u0442, \u043A\u043E\u0433\u0434\u0430 \u0432\u0441\u0435\u043C \u0443\u0434\u043E\u0431\u043D\u043E \u0438 \u0433\u0434\u0435 \u0432\u0441\u0442\u0440\u0435\u0442\u0438\u0442\u044C\u0441\u044F \u2014 \u0431\u0435\u0437 \u0434\u043B\u0438\u043D\u043D\u043E\u0439 \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0438.`,
          this.kb([[["\u{1F5D3} \u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0443", "np:start"], ["\u041D\u0435 \u0441\u0435\u0439\u0447\u0430\u0441", "np:later"]]])
        );
      }
    }
    if (!text || text.length > 1500) return;
    const r = await this.activeRound(chat.id);
    if (!r) return;
    await this.sql`insert into chat_log (round_id, user_id, name, text, ts)
      values (${r.id}, ${from.id}, ${nameOf(from)}, ${text}, ${this.now()})`;
    const pl = r.place ?? {};
    const autoOpen = !pl.step || pl.step === "time" && pl.auto && !(await this.votes(r.id)).some((v) => v.kind === "time");
    if (r.status === "collecting" && autoOpen && !r.summary_message_id) {
      const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
      if (ps.length >= 2 && ps.some((p) => p.user_id === from.id)) {
        const log2 = await this.sql`select user_id, name, text from chat_log where round_id = ${r.id} order by ts, id`;
        const rules = await this.analyzeRules(r, ps, log2);
        const key = JSON.stringify(ps.map((p) => rules.people[p.user_id] ?? null));
        if (ps.every((p) => rules.people[p.user_id]) && key !== pl.auto) {
          await this.event("auto_collect", { chat: chat.id, meeting: r.meeting_id, round: r.id, test: r.is_test, props: { participants: ps.length } });
          await this.collect(chat.id, null);
          const [nr] = await this.sql`select place from rounds where id = ${r.id}`;
          await this.sql`update rounds set place = ${this.sql.json({ ...nr.place ?? {}, auto: key })} where id = ${r.id}`;
        }
      }
    }
  }
  // deno-lint-ignore no-explicit-any
  async onCommand(cmd, arg, msg) {
    const chatId = msg.chat.id;
    const from = msg.from;
    switch (cmd) {
      case "start":
      case "help":
        return this.sendTemp(
          chatId,
          null,
          `<b>\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C</b> \xB7 \u043A\u0430\u043A \u044D\u0442\u043E \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442

\u27A1\uFE0F <b>/plan</b> \u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u2014 \u043E\u043F\u0440\u043E\u0441 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB
<i>\u0414\u0430\u043B\u044C\u0448\u0435 \u2014 \u043E\u0431\u044B\u0447\u043D\u0430\u044F \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430, \u044F \u043D\u0435 \u0432\u043C\u0435\u0448\u0438\u0432\u0430\u044E\u0441\u044C.</i>
\u{1F4CB} <b>/collect</b> \u2014 \u0441\u0432\u043E\u0434\u043A\u0430: \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438, \u0432\u0440\u0435\u043C\u044F, \u043C\u0435\u0441\u0442\u043E
<i>\u0438\u043B\u0438 \xAB@${(await this.getMe()).username} \u0441\u043E\u0431\u0435\u0440\u0438\xBB</i>

<blockquote expandable><b>\u0415\u0449\u0451</b>
/places \u2014 \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0430 \u043C\u0435\u0441\u0442
/top \u2014 \u0442\u043E\u043F \u043C\u0435\u0441\u0442 \u043E\u0442 \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439
/remind \u2014 \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u044F
/status \u2014 \u0442\u0435\u043A\u0443\u0449\u0438\u0439 \u0441\u0442\u0430\u0442\u0443\u0441
/stop \u2014 \u043E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435
/testmode \u2014 \u0443\u0447\u0435\u0431\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C, \u0431\u0435\u0437 \u0437\u0430\u043F\u0438\u0441\u0438 \u0432 \u043C\u0435\u0442\u0440\u0438\u043A\u0438
/budgetmode \u2014 \u0432 \u0443\u0447\u0435\u0431\u043D\u043E\u043C \u0440\u0435\u0436\u0438\u043C\u0435: \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0438\u043B\u0438 \u0432\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0431\u044E\u0434\u0436\u0435\u0442 \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 (\u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u0435 \xAB\u0434\u043E / \u043F\u043E\u0441\u043B\u0435\xBB)` + (this.env.dashboardUrl ? `
/metrics \u2014 \u043F\u0430\u043D\u0435\u043B\u044C \u043C\u0435\u0442\u0440\u0438\u043A` : "") + `</blockquote>`,
          this.startKb(false)
        );
      case "plan":
      case "new": {
        const exists = await this.activeRound(chatId);
        if (exists) {
          const [m] = await this.sql`select title from meetings where id = ${exists.meeting_id}`;
          throw new UserError(`\u0423\u0436\u0435 \u0438\u0434\u0451\u0442 \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \xAB${m.title}\xBB. \u0421\u0432\u043E\u0434\u043A\u0430 \u2014 /collect, \u043E\u0442\u043C\u0435\u043D\u0430 \u2014 /stop.`);
        }
        return this.startPlan(chatId, from, arg);
      }
      case "collect":
      case "slots":
        return this.collect(chatId, from);
      case "top": {
        const top = await this.sql`
          select v.name, v.metro, vr.place::float as place, vr.n, v.maps_url from venues v join venue_ratings vr on vr.venue_id = v.id
          where v.is_active and vr.n > 0 order by vr.place desc, vr.n desc limit 10`;
        if (!top.length) return this.sendTemp(chatId, null, `\u2B50 <b>\u0422\u043E\u043F \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439</b>
<i>\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043E\u0446\u0435\u043D\u043E\u043A. \u041F\u043E\u0441\u043B\u0435 \u043A\u0430\u0436\u0434\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u044F \u0441\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u044E, \u043A\u0430\u043A \u043F\u0440\u043E\u0448\u043B\u043E, \u2014 \u0440\u0435\u0439\u0442\u0438\u043D\u0433 \u0441\u043E\u0431\u0435\u0440\u0451\u0442\u0441\u044F \u0438\u0437 \u0432\u0430\u0448\u0438\u0445 \u043E\u0442\u0437\u044B\u0432\u043E\u0432.</i>`);
        return this.sendTemp(chatId, null, `\u2B50 <b>\u0422\u043E\u043F \u043C\u0435\u0441\u0442 \u043E\u0442 \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439</b>

` + top.map((x, i) => `${i + 1}. <b>${esc2(x.name)}</b> \xB7 \u043C. ${esc2(x.metro)} \u2014 ${String(x.place).replace(".", ",")} \u2605 <i>(${x.n})</i>`).join("\n") + (this.env.placesUrl ? `

<a href="${this.env.placesUrl}">\u0412\u0441\u0435 \u043C\u0435\u0441\u0442\u0430 \u0441 \u043E\u0442\u0437\u044B\u0432\u0430\u043C\u0438</a>` : ""));
      }
      case "places": {
        const r = await this.activeRound(chatId);
        if (!r) throw new UserError(await this.noActive(chatId));
        return this.showCarousel(r.id, 0, null);
      }
      case "remind": {
        const r = await this.activeRound(chatId) ?? (await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
          where m.chat_id = ${chatId} and r.status = 'confirmed' and r.event_at > ${this.now()} order by r.event_at limit 1`)[0];
        if (!r) throw new UserError(await this.noActive(chatId));
        return this.sendTemp(chatId, r.id, this.remindText(r), this.remindKb(r));
      }
      case "status": {
        const r = await this.activeRound(chatId);
        if (!r) {
          const up = await this.upcoming(chatId);
          if (up) return this.send(chatId, await this.cardText(up.id), this.cardKb(up));
          throw new UserError(await this.noActive(chatId));
        }
        const { m } = await this.roundCtx(r.id);
        const ps = await this.participants(r.id);
        const [{ n }] = await this.sql`select count(*)::int as n from chat_log where round_id = ${r.id}`;
        return this.sendTemp(chatId, r.id, `\u{1F4CB} <b>\xAB${esc2(m.title)}\xBB</b> \xB7 \u0432 \u0440\u0430\u0431\u043E\u0442\u0435

${this.peopleLine(ps)}

<i>\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 \u0432 \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0438: ${n}. \u0421\u0432\u043E\u0434\u043A\u0430 \u2014 /collect</i>`);
      }
      case "stop": {
        const r = await this.activeRound(chatId);
        if (!r) throw new UserError("\u0410\u043A\u0442\u0438\u0432\u043D\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u043D\u0435\u0442.");
        const { m } = await this.roundCtx(r.id);
        await this.sql`update rounds set status = 'closed', next_round_at = null where id = ${r.id}`;
        await this.sql`update meetings set status = 'stopped' where id = ${m.id}`;
        await this.sql`delete from chat_log where round_id = ${r.id}`;
        if (r.poll_message_id) await this.tg("stopPoll", { chat_id: chatId, message_id: r.poll_message_id }).catch(() => null);
        if (r.pin_message_id) await this.del(chatId, r.pin_message_id);
        if (r.summary_message_id) await this.del(chatId, r.summary_message_id);
        await this.cleanup(chatId, r.id);
        await this.event("plan_stopped", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test });
        return this.sendTemp(chatId, null, `\u041F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \xAB${esc2(m.title)}\xBB \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u043E. <i>\u041F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0430 \u0443\u0434\u0430\u043B\u0435\u043D\u0430 \u0438\u0437 \u043F\u0430\u043C\u044F\u0442\u0438.</i>`);
      }
      case "testmode": {
        const [c] = await this.sql`update chats set is_test = not is_test where id = ${chatId} returning is_test`;
        return this.sendTemp(chatId, null, c.is_test ? "\u{1F9EA} <b>\u0423\u0447\u0435\u0431\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C \u0432\u043A\u043B\u044E\u0447\u0451\u043D</b>\n<i>\u041D\u043E\u0432\u044B\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0443\u0442 \u0432 \u043C\u0435\u0442\u0440\u0438\u043A\u0438, \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u044F \u043F\u0440\u0438\u0445\u043E\u0434\u044F\u0442 \u0447\u0430\u0449\u0435. /nextweek \u2014 \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E.</i>" : "\u0423\u0447\u0435\u0431\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D.");
      }
      case "budgetmode": {
        const [c0] = await this.sql`select is_test from chats where id = ${chatId}`;
        if (!c0?.is_test) throw new UserError("\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0432 \u0443\u0447\u0435\u0431\u043D\u043E\u043C \u0440\u0435\u0436\u0438\u043C\u0435 (/testmode).");
        const [c] = await this.sql`update chats set budget_v2 = not budget_v2 where id = ${chatId} returning budget_v2`;
        return this.sendTemp(chatId, null, c.budget_v2 ? "\u{1F4B0} <b>\u0411\u044E\u0434\u0436\u0435\u0442 \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u2014 \u0432\u043A\u043B\u044E\u0447\u0451\u043D</b>\n<i>\u041D\u043E\u0432\u0430\u044F \u0432\u0435\u0440\u0441\u0438\u044F: \u0442\u0438\u0445\u0438\u0439 \u043B\u0438\u0447\u043D\u044B\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0434\u0440\u0443\u0436\u0435\u0441\u043A\u0438\u0445 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0445, \u0431\u044E\u0434\u0436\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440\u0430 \u043D\u0430 \u0440\u0430\u0431\u043E\u0447\u0438\u0445.</i>" : "\u{1F4B0} <b>\u0411\u044E\u0434\u0436\u0435\u0442 \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u2014 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D</b>\n<i>\u0412\u0435\u0440\u0441\u0438\u044F \xAB\u0434\u043E\xBB: \u043E\u0434\u0438\u043D \u043E\u0431\u0449\u0438\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0447\u0430\u0442, \u0435\u0433\u043E \u0437\u0430\u0434\u0430\u0451\u0442 \u043B\u044E\u0431\u043E\u0439.</i>");
      }
      case "budget": {
        const r = await this.activeRound(chatId);
        if (!r) throw new UserError(await this.noActive(chatId));
        const { m } = await this.roundCtx(r.id);
        if ((r.place ?? {}).payer === "org") {
          if (from.id !== m.organizer_id) throw new UserError("\u042D\u0442\u0438\u043C \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442\u0441\u044F \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u0432\u0441\u0442\u0440\u0435\u0447\u0438.");
          return this.sendTemp(chatId, r.id, "\u0411\u044E\u0434\u0436\u0435\u0442 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \u2014 \u0432 \u043B\u0438\u0447\u043D\u043E\u043C \u0447\u0430\u0442\u0435 \u0441 \u0431\u043E\u0442\u043E\u043C.", { reply_markup: { inline_keyboard: [[{ text: "\u270F\uFE0F \u041E\u0442\u043A\u0440\u044B\u0442\u044C", url: await this.budgetLink(r.id) }]] } });
        }
        return this.sendTemp(chatId, r.id, this.budgetMenuText(), this.budgetMenuKb(r.id, r.place ?? {}));
      }
      case "nextweek": {
        const [c] = await this.sql`select is_test from chats where id = ${chatId}`;
        if (!c?.is_test) throw new UserError("\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0432 \u0443\u0447\u0435\u0431\u043D\u043E\u043C \u0440\u0435\u0436\u0438\u043C\u0435 (/testmode).");
        await this.sql`update rounds set next_round_at = ${this.now()} where next_round_at is not null
          and meeting_id in (select id from meetings where chat_id = ${chatId})`;
        await this.tick();
        return;
      }
      case "metrics":
        return this.sendTemp(chatId, null, this.env.dashboardUrl ? `<b>\u041F\u0430\u043D\u0435\u043B\u044C \u043C\u0435\u0442\u0440\u0438\u043A</b>
${this.env.dashboardUrl}` : "\u041F\u0430\u043D\u0435\u043B\u044C \u043C\u0435\u0442\u0440\u0438\u043A \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u0430.");
    }
  }
  // ---------- планирование: опрос и плашка ----------
  // deno-lint-ignore no-explicit-any
  async startPlan(chatId, from, arg, meeting) {
    const [c] = await this.sql`select is_test, remind_every_days, day_reminder from chats where id = ${chatId}`;
    let m = meeting;
    if (!m) {
      let title = arg.trim() || "\u0412\u0441\u0442\u0440\u0435\u0447\u0430";
      let duration = 90;
      const d = title.match(/(\d+(?:[.,]\d)?)\s*(?:ч|час)/i);
      if (d) {
        duration = Math.round(parseFloat(d[1].replace(",", ".")) * 60);
        title = title.replace(d[0], "").replace(/\s+на\s*$/, "").trim() || "\u0412\u0441\u0442\u0440\u0435\u0447\u0430";
      }
      [m] = await this.sql`insert into meetings (chat_id, organizer_id, organizer_name, title, duration_min, recurrence, status, is_test, created_at)
        values (${chatId}, ${from.id}, ${nameOf(from)}, ${title.slice(0, 80)}, ${Math.min(Math.max(duration, 30), 600)}, 'once', 'active', ${c?.is_test ?? false}, ${this.now()})
        returning *`;
    }
    const [{ n }] = await this.sql`select coalesce(max(number), 0)::int as n from rounds where meeting_id = ${m.id}`;
    const now = this.now();
    const s = msk(now);
    const [r] = await this.sql`insert into rounds (meeting_id, number, starts_on, is_test, created_at, remind_every_days, day_reminder)
      values (${m.id}, ${n + 1}, ${`${s.y}-${String(s.m + 1).padStart(2, "0")}-${String(s.d).padStart(2, "0")}`}, ${m.is_test}, ${now},
              ${c?.remind_every_days ?? 1}, ${c?.day_reminder ?? "morning"}) returning *`;
    const members = await this.tg("getChatMemberCount", { chat_id: chatId }).catch(() => null);
    const poll = await this.tg("sendPoll", {
      chat_id: chatId,
      question: `\u041A\u0442\u043E \u0438\u0434\u0451\u0442 \u043D\u0430 \xAB${m.title}\xBB?`.slice(0, 300),
      is_anonymous: false,
      options: [{ text: "\u0418\u0434\u0443" }, { text: "\u041F\u043E\u043A\u0430 \u043D\u0435 \u0437\u043D\u0430\u044E" }, { text: "\u041D\u0435 \u0441\u043C\u043E\u0433\u0443" }]
    });
    await this.sql`update rounds set poll_id = ${poll.poll.id}, poll_message_id = ${poll.message_id},
      members_count = ${typeof members === "number" ? members : null} where id = ${r.id}`;
    const pin = await this.send(chatId, await this.plashkaText(r.id), await this.plashkaKb(r.id));
    await this.sql`update rounds set pin_message_id = ${pin.message_id} where id = ${r.id}`;
    await this.tg("pinChatMessage", { chat_id: chatId, message_id: pin.message_id, disable_notification: true }).catch(() => null);
    await this.cleanup(chatId, null);
    await this.event(n === 0 ? "plan_started" : "round_repeated", { chat: chatId, meeting: m.id, round: r.id, user: from?.id, test: m.is_test, props: { number: n + 1 } });
    return r;
  }
  async participants(roundId) {
    return await this.sql`select user_id, name, status from participants where round_id = ${roundId} order by updated_at`;
  }
  peopleLine(ps) {
    const by = (s) => ps.filter((p) => p.status === s).map((p) => esc2(p.name));
    const go = by("going"), maybe = by("maybe"), no = by("no");
    if (!ps.length) return "<i>\u0412 \u043E\u043F\u0440\u043E\u0441\u0435 \u043F\u043E\u043A\u0430 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u043E\u0442\u043C\u0435\u0442\u0438\u043B\u0441\u044F.</i>";
    return [go.length ? `\u2705 <b>\u0418\u0434\u0443\u0442</b> \xB7 ${go.join(", ")}` : "", maybe.length ? `\u{1F914} <b>\u0414\u0443\u043C\u0430\u044E\u0442</b> \xB7 ${maybe.join(", ")}` : "", no.length ? `\u{1F645} <b>\u041D\u0435 \u0441\u043C\u043E\u0433\u0443\u0442</b> \xB7 ${no.join(", ")}` : ""].filter(Boolean).join("\n");
  }
  /** Закреплённая плашка: всегда один текущий шаг — сначала время, потом место */
  async plashkaText(roundId, collected = false) {
    const { r, m } = await this.roundCtx(roundId);
    const ps = await this.participants(r.id);
    const going = ps.filter((p) => p.status !== "no").length;
    const place = r.place ?? {};
    const stage = !going ? 0 : place.step === "place" ? 2 : 1;
    const pts = [
      ["\u041A\u0442\u043E \u0438\u0434\u0451\u0442", going ? `${going}` : ""],
      ["\u041A\u043E\u0433\u0434\u0430", place.step === "place" && r.picked_slot ? slotText(ws(r), r.picked_slot) : ""],
      ["\u0413\u0434\u0435", ""],
      ["\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u{1F389}", ""]
    ];
    const map = pts.map(([name, val], i) => i < stage ? `\u2705 <s>${name}</s>${val ? ` \xB7 ${esc2(val)}` : ""}` : i === stage ? `\u27A1\uFE0F <b>${name}</b> \xB7 <i>\u0432\u044B \u0437\u0434\u0435\u0441\u044C</i>` : `\u25AB\uFE0F ${name}`).join("\n   \u250A\n");
    const left = 3 - stage;
    const head = (m.is_test ? "\u{1F9EA} <i>\u0443\u0447\u0435\u0431\u043D\u0430\u044F \u0432\u0441\u0442\u0440\u0435\u0447\u0430</i>\n" : "") + `\u{1F5D3} <b>\xAB${esc2(m.title)}\xBB</b>${r.number > 1 ? ` \xB7 \u043D\u0435\u0434\u0435\u043B\u044F ${r.number}` : ""} \xB7 <i>\u0434\u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0438 ${left} ${plural(left, "\u0448\u0430\u0433", "\u0448\u0430\u0433\u0430", "\u0448\u0430\u0433\u043E\u0432")}</i>

<blockquote>${map}</blockquote>

${this.peopleLine(ps)}

`;
    const vs = await this.votes(r.id);
    const votedOf = (k) => {
      const s = new Set(vs.filter((v) => v.kind === k).map((v) => v.user_id));
      return ps.filter((p) => p.status !== "no" && s.has(p.user_id)).length;
    };
    const an = await this.session(`an:${r.id}`) ?? {};
    const step = place.step === "place" ? `<b>\u0428\u0430\u0433 3 \u0438\u0437 3 \xB7 \u043C\u0435\u0441\u0442\u043E</b>
` + (place.ppoll ? `\u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u043C\u0435\u0441\u0442\u0430 \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \u043D\u0438\u0436\u0435 \u2014 \u0433\u043E\u043B\u043E\u0441 \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u043C\u0435\u043D\u044F\u0442\u044C. \u041F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043B\u0438: ${votedOf("place")} \u0438\u0437 ${going}.
\u041A\u043E\u0433\u0434\u0430 \u0433\u043E\u0442\u043E\u0432\u044B \u2014 \xAB\u2705 \u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0443\xBB \u043F\u043E\u0434 \u043E\u043F\u0440\u043E\u0441\u043E\u043C.` : `\u041F\u043E \u0436\u0435\u043B\u0430\u043D\u0438\u044E \u2014 \u0431\u044E\u0434\u0436\u0435\u0442 \u0438 \u0446\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438, \u043F\u043E\u0442\u043E\u043C \xAB\u{1F4CD} \u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B\xBB.`) : place.step === "time" ? `<b>\u0428\u0430\u0433 2 \u0438\u0437 3 \xB7 \u0432\u0440\u0435\u043C\u044F</b>
` + (place.tpoll ? `\u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \u043D\u0438\u0436\u0435 \u0432\u0441\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u2014 \u0433\u043E\u043B\u043E\u0441 \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u043C\u0435\u043D\u044F\u0442\u044C. \u041F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043B\u0438: ${votedOf("time")} \u0438\u0437 ${going}.` + (an.noData?.length ? `
<i>\u0415\u0449\u0451 \u043D\u0435 \u043D\u0430\u043F\u0438\u0441\u0430\u043B\u0438, \u043A\u043E\u0433\u0434\u0430 \u043C\u043E\u0433\u0443\u0442: ${an.noData.map(esc2).join(", ")}.</i>` : "") + (an.via === "llm" ? `
<i>\u0412\u0430\u0440\u0438\u0430\u043D\u0442\u044B \u0441\u043E\u0431\u0440\u0430\u043B \u0418\u0418 \u043F\u043E \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0435 \u2014 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435.</i>` : "") + `

<i>\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442? \u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442, \u043A\u043E\u0433\u0434\u0430 \u043C\u043E\u0436\u0435\u0442\u0435, \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B\xBB.</i>` : `\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442, \u043A\u043E\u0433\u0434\u0430 \u0432\u0430\u043C \u0443\u0434\u043E\u0431\u043D\u043E, \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C\xBB.`) : collected || r.summary_message_id ? `\u27A1\uFE0F <b>\u0428\u0430\u0433 3 \u0438\u0437 3 \xB7 \u0433\u043E\u043B\u043E\u0441\u0443\u0435\u043C</b>
\u0412\u0440\u0435\u043C\u044F \u0438 \u043C\u0435\u0441\u0442\u043E \u2014 \u0432 \u0441\u0432\u043E\u0434\u043A\u0435, \u0433\u043E\u043B\u043E\u0441\u0443\u0439\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438 \u0432 \u043D\u0435\u0439.` : !going ? `<b>\u0428\u0430\u0433 1 \u0438\u0437 3 \xB7 \u043A\u0442\u043E \u0438\u0434\u0451\u0442</b>
\u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435\u0441\u044C \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \u0432\u044B\u0448\u0435 \u2014 \u0432\u0440\u0435\u043C\u044F \u0438 \u043F\u043E\u0436\u0435\u043B\u0430\u043D\u0438\u044F \u0443\u0447\u0438\u0442\u044B\u0432\u0430\u044E \u0442\u043E\u043B\u044C\u043A\u043E \u0443 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432.` : `<b>\u0428\u0430\u0433 2 \u0438\u0437 3 \xB7 \u0432\u0440\u0435\u043C\u044F</b>
\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442 \u043E\u0431\u044B\u0447\u043D\u044B\u043C\u0438 \u0441\u043B\u043E\u0432\u0430\u043C\u0438, \u043A\u043E\u0433\u0434\u0430 \u0432\u0430\u043C \u0443\u0434\u043E\u0431\u043D\u043E \u0438 \u043E\u0442\u043A\u0443\u0434\u0430 \u043F\u043E\u0435\u0434\u0435\u0442\u0435 \u2014 \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 <i>\xAB\u0447\u0442 \u043F\u043E\u0441\u043B\u0435 19, \u044F \u0441 \u041A\u0443\u0440\u0441\u043A\u043E\u0439\xBB</i>.

<i>\u041C\u0435\u0441\u0442\u043E \u043F\u043E\u043A\u0430 \u043D\u0435 \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u043C: \u043F\u043E\u0434\u0431\u0435\u0440\u0443 \u0435\u0433\u043E \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435, \u043A\u043E\u0433\u0434\u0430 \u0431\u0443\u0434\u0435\u0442 \u043F\u043E\u043D\u044F\u0442\u043D\u043E \u0432\u0440\u0435\u043C\u044F.</i>

\u041A\u0430\u043A \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430\u043F\u0438\u0448\u0443\u0442 \u0432\u0441\u0435 \u2014 \u0441\u0430\u043C \u0441\u043E\u0431\u0435\u0440\u0443 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B. \u041C\u043E\u0436\u043D\u043E \u0438 \u0440\u0430\u043D\u044C\u0448\u0435: \xAB\u{1F4CB} \u0421\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B\xBB.`;
    return head + step;
  }
  async plashkaKb(roundId, collected = false) {
    const { r } = await this.roundCtx(roundId);
    if ((r.place ?? {}).step) return { reply_markup: { inline_keyboard: [] } };
    return this.kb([[collected || r.summary_message_id ? ["\u{1F4CB} \u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0443", `sv:${r.id}`] : ["\u{1F4CB} \u0421\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B", `co:${r.id}`]]]);
  }
  // deno-lint-ignore no-explicit-any
  async onPollAnswer(pa) {
    const [r] = await this.sql`select * from rounds where poll_id = ${pa.poll_id}`;
    if (!r) return this.onStepPoll(pa);
    const user = pa.user;
    if (!pa.option_ids?.length) {
      await this.sql`delete from participants where round_id = ${r.id} and user_id = ${user.id}`;
    } else {
      const status = ["going", "maybe", "no"][pa.option_ids[0]] ?? "maybe";
      await this.sql`insert into participants (round_id, user_id, name, status, is_test, updated_at, via)
        values (${r.id}, ${user.id}, ${nameOf(user)}, ${status}, ${r.is_test}, ${this.now()}, 'poll')
        on conflict (round_id, user_id) do update set status = excluded.status, name = excluded.name, updated_at = excluded.updated_at, via = 'poll'`;
    }
    await this.event("poll_vote", { round: r.id, meeting: r.meeting_id, user: user.id, test: r.is_test, props: { options: pa.option_ids } });
    const { m } = await this.roundCtx(r.id);
    if (r.pin_message_id && r.status === "collecting") await this.edit(m.chat_id, r.pin_message_id, await this.plashkaText(r.id), await this.plashkaKb(r.id));
  }
  // ---------- сводка по команде ----------
  // deno-lint-ignore no-explicit-any
  async collect(chatId, from) {
    const r = await this.activeRound(chatId);
    if (!r) throw new UserError(await this.noActive(chatId));
    const { m } = await this.roundCtx(r.id);
    const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
    if (!ps.length) throw new UserError("\u0412 \u043E\u043F\u0440\u043E\u0441\u0435 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043E\u0442\u043C\u0435\u0442\u043E\u043A \u2014 \u0441\u0432\u043E\u0434\u043A\u0443 \u0441\u043E\u0431\u0435\u0440\u0443 \u043F\u043E\u0441\u043B\u0435 \u043D\u0438\u0445.");
    const log2 = await this.sql`select user_id, name, text from chat_log where round_id = ${r.id} order by ts, id`;
    await this.sql`update rounds set collects = collects + 1 where id = ${r.id}`;
    if (!sameDay(this.now(), ws(r)) && ws(r) < this.now()) {
      r.place = { ...r.place ?? {}, window_start: this.now().toISOString() };
      await this.sql`update rounds set place = ${this.sql.json(r.place)} where id = ${r.id}`;
    }
    const an = await this.analyze(r, m, ps, log2);
    for (const p of ps) {
      const parsed = an.people[p.user_id];
      if (!parsed) continue;
      await this.sql`insert into responses (round_id, user_id, user_name, raw_text, parsed, via, confirmed, is_test, created_at, updated_at)
        values (${r.id}, ${p.user_id}, ${p.name}, ${an.evidence[p.user_id] ?? null}, ${this.sql.json(parsed)}, ${an.via}, true, ${r.is_test}, ${this.now()}, ${this.now()})
        on conflict (round_id, user_id) do update set parsed = excluded.parsed, raw_text = excluded.raw_text, via = excluded.via,
          confirmed = true, user_name = excluded.user_name, updated_at = excluded.updated_at`;
    }
    const people = ps.filter((p) => an.people[p.user_id]).map((p) => ({ userId: p.user_id, name: p.name, parsed: an.people[p.user_id] }));
    let dows = windowDows(ws(r));
    if (msk(this.now()).minutes > 17 * 60 && sameDay(this.now(), ws(r))) dows = dows.slice(1);
    const slots = people.length ? findSlots(people, m.duration_min, dows, 3).map((s) => ({ ...s, total: ps.length })) : [];
    const place = r.place ?? {};
    const stations = await this.stations();
    const byName = new Map(stations.map((s) => [s.name.toLowerCase().replace(/ё/g, "\u0435"), s]));
    const st = { ...place.stations ?? {} };
    for (const x of an.stations) {
      const s = byName.get(x.name.toLowerCase().replace(/ё/g, "\u0435")) ?? matchStation(x.name, stations);
      const who = ps.find((p) => p.user_id === x.user) ?? (await this.sql`select name from chat_log where round_id = ${r.id} and user_id = ${x.user} limit 1`)[0];
      if (s && who) st[x.user] = { name: who.name, station: s.name };
    }
    if (an.format) place.format = an.format;
    if (an.vibe) place.vibe = an.vibe;
    const venues = await this.sql`select * from venues where is_active and city = 'Москва'`;
    const mentioned = [];
    for (const v of an.venues) {
      const hit = venues.find((x) => x.name.toLowerCase() === v.name.toLowerCase() || v.name.toLowerCase().includes(x.name.toLowerCase()));
      if (!mentioned.some((mm) => mm.name.toLowerCase() === (hit?.name ?? v.name).toLowerCase())) mentioned.push({ id: hit?.id, name: hit?.name ?? v.name, by: v.by });
    }
    const pts = Object.values(st).map((x) => stations.find((s) => s.name === x.station)).filter(Boolean);
    const mid = midpoint(pts);
    const ranked = await this.withRatings(rankVenues(venues, stations, mid, place.format ?? void 0, place.vibe ?? void 0));
    const mentionedIds = mentioned.filter((x) => x.id).map((x) => x.id);
    place.stations = st;
    place.mentioned = mentioned;
    place.ranked = [...mentionedIds, ...ranked.map((x) => x.venue.id).filter((id) => !mentionedIds.includes(id))].slice(0, 12);
    place.km = Object.fromEntries(ranked.map((x) => [x.venue.id, Math.round(x.km * 10) / 10]));
    place.center = pts.length ? nearestStation(mid, stations).name : null;
    place.mid = pts.length ? mid : null;
    place.limit = 12;
    await this.sql`update rounds set proposed_slots = ${this.sql.json(slots)}, place = ${this.sql.json(place)} where id = ${r.id}`;
    const keys = slots.map(slotKey);
    await this.sql`delete from votes where round_id = ${r.id} and kind = 'time' and not (option = any(${keys}::text[]))`;
    await this.event("collect_requested", {
      chat: chatId,
      meeting: m.id,
      round: r.id,
      user: from?.id,
      test: r.is_test,
      props: { via: an.via, participants: ps.length, with_time: people.length, slots: slots.length, stations: pts.length, mentioned: mentioned.length, log: log2.length }
    });
    await this.setSession(`an:${r.id}`, { noData: ps.filter((p) => !an.people[p.user_id]).map((p) => p.name), noneWeek: people.filter((p) => p.parsed.noneThisWeek).map((p) => p.name), via: an.via });
    if (r.summary_message_id) {
      await this.del(chatId, r.summary_message_id);
      await this.sql`update rounds set summary_message_id = null where id = ${r.id}`;
    }
    await this.cleanup(chatId, r.id);
    await this.timeStep(r.id);
  }
  // ---------- пошаговый сценарий: время → место → итог (опросы Telegram) ----------
  // deno-lint-ignore no-explicit-any
  async dropStep(chatId, place) {
    for (const k of ["tpoll", "ppoll"]) if (place[k]?.msg) await this.del(chatId, place[k].msg);
    if (place.stepmsg) await this.del(chatId, place.stepmsg);
    delete place.tpoll;
    delete place.ppoll;
    delete place.stepmsg;
  }
  /** Шаг «время»: опрос с вариантами (можно несколько, голос можно поменять) или просьба написать, когда удобно. */
  async timeStep(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    await this.dropStep(m.chat_id, place);
    place.step = "time";
    await this.sql`delete from votes where round_id = ${r.id} and kind in ('time', 'place')`;
    await this.sql`update rounds set picked_slot = null where id = ${r.id}`;
    const slots = r.proposed_slots ?? [];
    const an = await this.session(`an:${r.id}`) ?? {};
    if (!slots.length) {
      const sent = await this.send(
        m.chat_id,
        `\u{1F5D3} <b>\u0428\u0430\u0433 2 \xB7 \u0432\u0440\u0435\u043C\u044F</b>

\u041F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0448\u0451\u043B \u0432\u0440\u0435\u043C\u0435\u043D\u0438, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u0432\u0441\u0435\u043C.` + (an.noData?.length ? `
\u0415\u0449\u0451 \u043D\u0435 \u043D\u0430\u043F\u0438\u0441\u0430\u043B\u0438, \u043A\u043E\u0433\u0434\u0430 \u043C\u043E\u0433\u0443\u0442: <b>${an.noData.map(esc2).join(", ")}</b>.` : "") + `

\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442 \u043E\u0431\u044B\u0447\u043D\u044B\u043C\u0438 \u0441\u043B\u043E\u0432\u0430\u043C\u0438, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 <i>\xAB\u0432\u0441 \u0441 14\xBB</i>, \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C\xBB.`,
        this.kb([[["\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C", `co:${r.id}`]]])
      );
      place.stepmsg = sent?.message_id;
    } else {
      const opt = (s) => `${slotText(ws(r), s)} \xB7 ${s.who.length >= s.total ? "\u043C\u043E\u0433\u0443\u0442 \u0432\u0441\u0435" : `\u043C\u043E\u0433\u0443\u0442 ${s.who.length} \u0438\u0437 ${s.total}`}`.slice(0, 100);
      const poll = await this.sendPoll({
        chat_id: m.chat_id,
        question: `\xAB${m.title}\xBB: \u043A\u043E\u0433\u0434\u0430 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u043C\u0441\u044F? \u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u0432\u0441\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B`.slice(0, 300),
        is_anonymous: false,
        allows_multiple_answers: true,
        options: slots.map((s) => ({ text: opt(s) })),
        reply_markup: this.kb([
          [["\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B", `co:${r.id}`], ["\u27A1\uFE0F \u0414\u0430\u043B\u044C\u0448\u0435: \u043C\u0435\u0441\u0442\u043E", `nx:${r.id}`]],
          ...await this.budgetRow(r)
        ]).reply_markup
      });
      place.tpoll = { id: poll.poll.id, msg: poll.message_id, opts: slots.map(slotKey) };
    }
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.refreshPlashka(r.id);
  }
  /** Тихий бюджет — рядом с выбором времени, пока люди и так в опросе; ценность — прямо на кнопке. */
  // deno-lint-ignore no-explicit-any
  async budgetRow(r) {
    const place = r.place ?? {};
    if (place.payer === "org" || !(await this.priceRule(r.id, place)).v2) return [];
    return [[["\u270F\uFE0F \u041C\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u0442\u0430\u0439\u043D\u043E \xB7 \u0447\u0442\u043E\u0431\u044B \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u043F\u0435\u0440\u0435\u043F\u043B\u0430\u0442\u0438\u043B", `bm:${r.id}`]]];
  }
  async refreshPlashka(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.pin_message_id && r.status === "collecting") await this.edit(m.chat_id, r.pin_message_id, await this.plashkaText(r.id), await this.plashkaKb(r.id)).catch(() => null);
  }
  /** Время выбрано: вариант с наибольшим числом голосов (при равенстве — тот, что выше). */
  // deno-lint-ignore no-explicit-any
  async pickTime(roundId, from) {
    const { r, m } = await this.roundCtx(roundId);
    const slots = r.proposed_slots ?? [];
    const vt = tally(await this.votes(r.id), "time");
    const best = slots.map((s, i) => ({ s, i, n: vt.get(slotKey(s))?.length ?? 0 })).sort((a, b) => b.n - a.n || a.i - b.i)[0];
    if (!best?.n) return false;
    await this.sql`update rounds set picked_slot = ${this.sql.json(best.s)} where id = ${r.id}`;
    await this.event("slot_picked", { chat: m.chat_id, meeting: m.id, round: r.id, user: from?.id, test: r.is_test, props: { option: slotKey(best.s), step: true } });
    await this.placePoll(r.id);
    return true;
  }
  /** Шаг «место»: сначала по желанию бюджет и цель, потом — опрос с местами. */
  async placeStep(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    await this.dropStep(m.chat_id, place);
    place.step = "place";
    await this.sql`delete from votes where round_id = ${r.id} and kind = 'place'`;
    const v2 = (await this.priceRule(r.id, place)).v2;
    const text = `\u{1F4CD} <b>\u0428\u0430\u0433 3 \xB7 \u043C\u0435\u0441\u0442\u043E</b>

\u{1F5D3} \u0412\u0440\u0435\u043C\u044F: <b>${slotText(ws(r), r.picked_slot, true)}</b>

` + (place.center ? `\u041F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u0430 \u043E\u043A\u043E\u043B\u043E <b>\u043C. ${esc2(place.center)}</b> \u2014 \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435 \u0434\u043B\u044F \u0432\u0441\u0435\u0445.` : `\u041F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u0430 \u0432 \u0446\u0435\u043D\u0442\u0440\u0435. \u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442, \u043E\u0442\u043A\u0443\u0434\u0430 \u043F\u043E\u0435\u0434\u0435\u0442\u0435, \u2014 \u0443\u0447\u0442\u0443.`) + (v2 && place.payer !== "org" ? `

\u041F\u043E \u0436\u0435\u043B\u0430\u043D\u0438\u044E: \u270F\uFE0F \u0441\u0432\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 (\u0435\u0433\u043E \u0432\u0438\u0434\u0438\u0442\u0435 \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u044B) \u0438 \u2B50 \u0446\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438.` : `

\u041F\u043E \u0436\u0435\u043B\u0430\u043D\u0438\u044E: \u2B50 \u0446\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438.`) + `

\u0414\u0430\u043B\u044C\u0448\u0435 \u2014 \xAB\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B\xBB, \u043F\u0440\u0438\u0448\u043B\u044E \u043E\u043F\u0440\u043E\u0441.`;
    const rows = [[["\u{1F4CD} \u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B", `pp:${r.id}`]]];
    if (v2) rows.push(place.payer === "org" ? [["\u2B50 \u0426\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438", `pd:${r.id}`]] : [["\u270F\uFE0F \u041C\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442", `bm:${r.id}`], ["\u2B50 \u0426\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438", `pd:${r.id}`]]);
    else rows.push([["\u{1F3AF} \u0424\u043E\u0440\u043C\u0430\u0442 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442", `pd:${r.id}`]]);
    rows.push([["\u21A9\uFE0F \u041D\u0430\u0437\u0430\u0434: \u0432\u0440\u0435\u043C\u044F", `bk:${r.id}`]]);
    const sent = await this.send(m.chat_id, text, this.kb(rows));
    place.stepmsg = sent?.message_id;
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.refreshPlashka(r.id);
  }
  /** Опрос «Где встречаемся?»: 4 лучших места под всех + «решим сами / своё место». */
  async placePoll(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const rule = await this.priceRule(r.id, place);
    const ids = (await this.candidates(r.id, place)).slice(0, 4);
    if (selectedCuisine(place) && !ids.length) {
      await this.dropStep(m.chat_id, place);
      await this.sql`delete from votes where round_id = ${r.id} and kind = 'place'`;
      place.step = "place";
      const sent = await this.send(
        m.chat_id,
        "\u041F\u043E \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0439 \u043A\u0443\u0445\u043D\u0435 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442\u0443 \u043C\u0435\u0441\u0442 \u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C. \u0421\u0431\u0440\u043E\u0441\u044C\u0442\u0435 \u043A\u0443\u0445\u043D\u044E \u0438\u043B\u0438 \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u0435 \u0431\u044E\u0434\u0436\u0435\u0442.",
        this.kb([[["\u041B\u044E\u0431\u0430\u044F \u043A\u0443\u0445\u043D\u044F", `cu:${r.id}:all`]], [["\u21A9\uFE0F \u041D\u0430\u0437\u0430\u0434: \u0432\u0440\u0435\u043C\u044F", `bk:${r.id}`]]])
      );
      place.stepmsg = sent.message_id;
      await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
      return;
    }
    const vs = ids.length ? await this.sql`select * from venues where id in ${this.sql(ids)}` : [];
    const ordered = ids.map((id) => vs.find((v) => v.id === id)).filter(Boolean);
    const showCheck = rule.v2 && place.payer !== "org";
    const options = ordered.map((v) => `${v.name} \xB7 \u043C. ${v.metro}${showCheck && v.avg_check ? ` \xB7 ~${String(v.avg_check).replace(/^~\s*/, "")}` : ""}`.slice(0, 100));
    options.push((place.own ? `\u0421\u0432\u043E\u0451 \u043C\u0435\u0441\u0442\u043E: ${place.own}` : "\u0420\u0435\u0448\u0438\u043C \u0441\u0430\u043C\u0438 / \u0441\u0432\u043E\u0451 \u043C\u0435\u0441\u0442\u043E").slice(0, 100));
    await this.dropStep(m.chat_id, place);
    place.step = "place";
    await this.sql`delete from votes where round_id = ${r.id} and kind = 'place'`;
    const prefs = rule.v2 ? [...place.payer === "org" ? [] : [["\u270F\uFE0F \u041C\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u0442\u0430\u0439\u043D\u043E", `bm:${r.id}`]], ["\u2B50 \u0426\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438", `pd:${r.id}`]] : [["\u{1F3AF} \u0424\u043E\u0440\u043C\u0430\u0442 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442", `pd:${r.id}`]];
    if ((await this.cuisineChoices(r.id, place)).length) prefs.push([`\u041A\u0443\u0445\u043D\u044F: ${selectedCuisine(place) ? CUISINES[selectedCuisine(place)] : "\u043B\u044E\u0431\u0430\u044F"}`, `cu:${r.id}:open`]);
    const poll = await this.sendPoll({
      chat_id: m.chat_id,
      question: `${slotText(ws(r), r.picked_slot)} \xB7 \u0433\u0434\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u043C\u0441\u044F? \u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u0432\u0441\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043C\u0435\u0441\u0442\u0430`.slice(0, 300),
      is_anonymous: false,
      allows_multiple_answers: true,
      options: options.map((text) => ({ text })),
      reply_markup: this.kb([[["\u{1F50E} \u041B\u0438\u0441\u0442\u0430\u0442\u044C \u043C\u0435\u0441\u0442\u0430", `vc:${r.id}:0`]], prefs, [["\u2705 \u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0443", `fx:${r.id}`]], [["\u21A9\uFE0F \u041D\u0430\u0437\u0430\u0434: \u0432\u0440\u0435\u043C\u044F", `bk:${r.id}`]]]).reply_markup
    });
    place.ppoll = { id: poll.poll.id, msg: poll.message_id, opts: [...ordered.map((v) => String(v.id)), "none"], key: ordered.map((v) => v.id).join(",") + "|" + (place.payer ?? "") };
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.refreshPlashka(r.id);
  }
  /** Голос в опросе «когда» или «где»: голос можно поменять или снять — Telegram пришлёт новый ответ. */
  // deno-lint-ignore no-explicit-any
  async onStepPoll(pa) {
    const [r] = await this.sql`select * from rounds where status = 'collecting' and (place->'tpoll'->>'id' = ${pa.poll_id} or place->'ppoll'->>'id' = ${pa.poll_id})`;
    if (!r) return;
    const place = r.place ?? {};
    const kind = place.tpoll?.id === pa.poll_id ? "time" : "place";
    const opts = (kind === "time" ? place.tpoll : place.ppoll).opts ?? [];
    const user = pa.user;
    await this.sql`insert into participants (round_id, user_id, name, status, is_test, updated_at, via)
      values (${r.id}, ${user.id}, ${nameOf(user)}, 'going', ${r.is_test}, ${this.now()}, 'vote')
      on conflict (round_id, user_id) do update set status = case when participants.status = 'no' then 'going' else participants.status end, updated_at = excluded.updated_at`;
    await this.sql`delete from votes where round_id = ${r.id} and user_id = ${user.id} and kind = ${kind}`;
    for (const i of pa.option_ids ?? []) if (opts[i]) {
      await this.sql`insert into votes (round_id, user_id, name, kind, option, is_test) values (${r.id}, ${user.id}, ${nameOf(user)}, ${kind}, ${opts[i]}, ${r.is_test}) on conflict do nothing`;
    }
    await this.event(kind === "time" ? "slot_picked" : "place_confirmed", { meeting: r.meeting_id, round: r.id, user: user.id, test: r.is_test, props: { options: pa.option_ids, poll: true } });
    const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
    const voted = new Set((await this.votes(r.id)).filter((v) => v.kind === kind).map((v) => v.user_id));
    const all = ps.length > 0 && ps.every((p) => voted.has(p.user_id));
    if (kind === "place" && (pa.option_ids ?? []).some((i) => opts[i] === "none") && !place.own) {
      const { m } = await this.roundCtx(r.id);
      await this.askOwnPlace(m.chat_id, r.id);
    }
    if (all && kind === "time") return void await this.pickTime(r.id, user);
    if (all && kind === "place") return void await this.finalizeByVotes(r.id, null);
    await this.refreshPlashka(r.id);
  }
  /** «Назад»: из опроса мест — к настройкам места, из места — к выбору времени. */
  async stepBack(roundId) {
    const { r } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    void place;
    return this.timeStep(r.id);
  }
  /** Разбор переписки: нейросеть, а без неё — правила. */
  // deno-lint-ignore no-explicit-any
  async analyze(r, m, ps, log2) {
    const rules = await this.analyzeRules(r, ps, log2);
    if (this.env.llm && log2.length) {
      try {
        const res = await llmCollect(this.env.llm, m.title, ws(r), ps, log2);
        if (res) {
          for (const p of ps) if (!res.people[p.user_id] && rules.people[p.user_id]) {
            res.people[p.user_id] = rules.people[p.user_id];
            res.evidence[p.user_id] = rules.evidence[p.user_id];
          }
          if (!res.stations.length) res.stations = rules.stations;
          return { ...res, via: "llm" };
        }
      } catch (e) {
        console.error("llm collect failed", e);
      }
    }
    return rules;
  }
  // deno-lint-ignore no-explicit-any
  async analyzeRules(r, ps, log2) {
    const people = {};
    const evidence = {};
    for (const p of ps) {
      let acc = null;
      const used = [];
      for (const l of log2.filter((x) => x.user_id === p.user_id)) {
        if (!strongAvailability(l.text)) continue;
        const parsed = parseAvailability(l.text, msk(ws(r)).dow, ws(r));
        if (!parsed) continue;
        acc = acc ? mergeParsed(acc, parsed, isAdditive(l.text)) : parsed;
        used.push(l.text);
      }
      if (acc) {
        people[p.user_id] = acc;
        evidence[p.user_id] = used.join(" | ").slice(0, 500);
      }
    }
    const stations = [];
    const list = await this.stations();
    for (const l of log2) {
      if (l.text.split(/\s+/).length > 10) continue;
      const s = matchStation(l.text, list);
      if (s) stations.push({ user: l.user_id, name: s.name });
    }
    const venues = [];
    const all = await this.sql`select name from venues where is_active`;
    for (const l of log2) for (const v of all) if (v.name.length >= 4 && l.text.toLowerCase().includes(v.name.toLowerCase())) venues.push({ name: v.name, by: l.name });
    return { people, evidence, stations, venues, format: null, vibe: null, via: "text" };
  }
  /** Сводка: путь (пройденные шаги зачёркнуты) → участники → время → место; служебное — в свёрнутой цитате */
  async summaryText(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const an = await this.session(`an:${r.id}`) ?? {};
    const ps = await this.participants(r.id);
    const slots = r.proposed_slots ?? [];
    const place = r.place ?? {};
    const names = new Map(ps.map((p) => [p.user_id, p.name]));
    const vs = await this.votes(r.id);
    const vt = tally(vs, "time"), vpl = tally(vs, "place");
    const collecting = r.status === "collecting";
    const bud = await this.budgetInfo(r);
    let t = `\u{1F4CB} <b>\xAB${esc2(m.title)}\xBB \xB7 \u0441\u0432\u043E\u0434\u043A\u0430</b>

`;
    if (collecting) t += this.checklist(ps, slots, place, vs, bud) + "\n\n";
    t += `\u{1F465} <b>\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438</b>
${this.peopleLine(ps)}
`;
    if (an.noData?.length) t += `<i>\u041F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u043F\u0438\u0441\u0430\u043B\u0438, \u043A\u043E\u0433\u0434\u0430 \u043C\u043E\u0433\u0443\u0442: ${an.noData.map(esc2).join(", ")}.</i>
`;
    if (an.noneWeek?.length) t += `<i>\u041D\u0430 \u044D\u0442\u043E\u0439 \u043D\u0435\u0434\u0435\u043B\u0435 \u043D\u0435 \u0441\u043C\u043E\u0433\u0443\u0442: ${an.noneWeek.map(esc2).join(", ")}.</i>
`;
    t += `
\u{1F5D3} <b>\u0412\u0440\u0435\u043C\u044F</b>${r.picked_slot ? "" : ` \xB7 ${fmtDur(m.duration_min)}`}
`;
    if (r.picked_slot) t += `\u2705 <b>${slotText(ws(r), r.picked_slot, true)}</b>
`;
    else if (!slots.length) t += `<i>\u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432</i>
`;
    else t += slots.map((s, i) => {
      const who = s.who.length === s.total ? "<i>\u043C\u043E\u0433\u0443\u0442 \u0432\u0441\u0435</i>" : `<i>\u043C\u043E\u0433\u0443\u0442 ${s.who.length} \u0438\u0437 ${s.total}: ${s.who.map((id) => esc2(names.get(id) ?? "")).join(", ")}</i>`;
      const v = vt.get(slotKey(s)) ?? [];
      return `${["\u2B50", "2\uFE0F\u20E3", "3\uFE0F\u20E3"][i] ?? `${i + 1}.`} ${i === 0 ? `<b>${slotText(ws(r), s)}</b>` : slotText(ws(r), s)}
      ${who}` + (v.length ? `
      \u2705 <b>${v.length}</b> \xB7 ${v.map(esc2).join(", ")}` : "");
    }).join("\n\n") + "\n";
    t += `
\u{1F4CD} <b>\u041C\u0435\u0441\u0442\u043E</b>
`;
    const st = Object.values(place.stations ?? {});
    if (place.chosen && place.chosen !== "none") t += `\u2705 <b>${esc2(place.chosen_name ?? "")}</b>
`;
    else if (place.chosen === "none") t += place.own ? `\u2705 <b>${esc2(place.own)}</b>
` : `<i>\u0412\u044B\u0431\u0438\u0440\u0430\u0435\u0442\u0435 \u0441\u0430\u043C\u0438.</i>
`;
    else {
      if (place.center) t += `\u0423\u0434\u043E\u0431\u043D\u0435\u0435 \u0432\u0441\u0435\u0433\u043E \u2014 \u043E\u043A\u043E\u043B\u043E <b>\u043C. ${esc2(place.center)}</b>
`;
      if (place.goal && GOALS[place.goal]) t += `\u0426\u0435\u043B\u044C \xB7 ${GOALS[place.goal].label}
`;
      if (place.own) t += `
\u270F\uFE0F <b>\u0421\u0432\u043E\u0451 \u043C\u0435\u0441\u0442\u043E</b> \xB7 ${esc2(place.own)}${place.own_by ? ` <i>\u2014 ${esc2(place.own_by)}</i>` : ""}
`;
      if (vpl.size) {
        const ids = [...vpl.keys()].filter((k) => k !== "none").map(Number);
        const vn = ids.length ? await this.sql`select id, name from venues where id in ${this.sql(ids)}` : [];
        t += "\n" + [...vpl.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, who]) => `\u2705 <b>${k === "none" ? "\u0420\u0435\u0448\u0438\u043C \u0441\u0430\u043C\u0438" : esc2(vn.find((x) => String(x.id) === k)?.name ?? "\u043C\u0435\u0441\u0442\u043E")}</b> \xB7 ${who.length} \u2014 ${who.map(esc2).join(", ")}`).join("\n\n") + "\n";
      } else if (!place.center) t += `<i>\u043F\u043E\u043A\u0430 \u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043B\u0438 \u2014 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u{1F4CD} \u041C\u0435\u0441\u0442\u0430\xBB</i>
`;
    }
    const det = [];
    if (collecting && !place.chosen) {
      if (st.length) det.push(`<b>\u041E\u0442\u043A\u0443\u0434\u0430 \u0435\u0434\u0443\u0442</b>
${st.map((x) => `${esc2(x.name)} \u2014 ${esc2(x.station)}`).join("\n")}`);
      if (place.mentioned?.length) det.push(`<b>\u041F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u043B\u0438 \u0432 \u0447\u0430\u0442\u0435</b>
${place.mentioned.map((x) => `${esc2(x.name)}${x.by ? ` \xB7 ${esc2(x.by)}` : ""}`).join("\n")}`);
      if (!bud.v2 && (place.format || place.vibe || place.price)) det.push(`<b>\u0424\u043E\u0440\u043C\u0430\u0442</b> \xB7 ${[place.format && FORMATS[place.format], place.vibe && VIBES[place.vibe], place.price && `${PRICES[place.price]} (${PRICE_HINT[place.price]})`].filter(Boolean).join(" \xB7 ")}`);
      if (!place.mentioned?.length) det.push(`<b>\u0421\u0432\u043E\u0451 \u043C\u0435\u0441\u0442\u043E</b>
\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0432 \u0447\u0430\u0442 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C\xBB \u2014 \u043F\u043E\u0441\u0442\u0430\u0432\u043B\u044E \u0435\u0433\u043E \u043F\u0435\u0440\u0432\u044B\u043C \u0432 \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0435.`);
    }
    if (collecting && slots.length) {
      const st2 = await this.voteState(r.id);
      det.push(`<b>\u041A\u0430\u043A \u0433\u043E\u043B\u043E\u0441\u0443\u0435\u043C</b>
\u041C\u043E\u0436\u043D\u043E \u0437\u0430 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432. \u041F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043B\u0438: ${st2.votedBoth} \u0438\u0437 ${st2.active}. \u041D\u0430\u0437\u043D\u0430\u0447\u0443 \u0432\u0441\u0442\u0440\u0435\u0447\u0443, \u043A\u043E\u0433\u0434\u0430 \u043F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u0443\u044E\u0442 \u0432\u0441\u0435${st2.canFix ? " \u2014 \u0438\u043B\u0438 \u043F\u043E \u0431\u043E\u043B\u044C\u0448\u0438\u043D\u0441\u0442\u0432\u0443 \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \xAB\u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u043F\u043E \u0433\u043E\u043B\u043E\u0441\u0430\u043C\xBB" : ""}.`);
      if (this.env.google) {
        const cal = await this.sql`select name from calendar_events where round_id = ${r.id} order by created_at`;
        if (cal.length) det.push(`<b>Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C</b>
\u041F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u0443: ${cal.map((x) => esc2(x.name)).join(", ")}. \u041F\u043E\u0441\u043B\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0443 \u0432 \u0438\u0442\u043E\u0433\u043E\u0432\u043E\u0439 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435 \u2014 \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F.`);
      }
    }
    if (an.via === "llm") det.push(`<i>\u0421\u043E\u0431\u0440\u0430\u043D\u043E \u0441 \u043F\u043E\u043C\u043E\u0449\u044C\u044E \u0418\u0418 \u2014 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0434\u0435\u0442\u0430\u043B\u0438.</i>`);
    if (det.length) t += `
<blockquote expandable><b>\u041F\u043E\u0434\u0440\u043E\u0431\u043D\u0435\u0435</b>

${det.join("\n\n")}</blockquote>`;
    return t;
  }
  /** Путь договорённости: пройденные шаги зачёркнуты, текущий — со стрелкой и подсказкой, что сделать */
  // deno-lint-ignore no-explicit-any
  checklist(ps, slots, place, vs, bud) {
    const act = ps.filter((p) => p.status !== "no");
    const st = Object.keys(place.stations ?? {}).length;
    const votedT = new Set(vs.filter((v) => v.kind === "time").map((v) => v.user_id));
    const votedP = new Set(vs.filter((v) => v.kind === "place").map((v) => v.user_id));
    const both = act.filter((p) => votedT.has(p.user_id) && votedP.has(p.user_id)).length;
    const steps = [
      [act.length > 0, "\u041A\u0442\u043E \u0438\u0434\u0451\u0442", "\u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435\u0441\u044C \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB \u0432\u044B\u0448\u0435"],
      [slots.length > 0, "\u0412\u0440\u0435\u043C\u044F", "\u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442, \u043A\u043E\u0433\u0434\u0430 \u0443\u0434\u043E\u0431\u043D\u043E (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 \xAB\u0447\u0442 \u043F\u043E\u0441\u043B\u0435 19\xBB), \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C\xBB"],
      [st > 0 || (place.mentioned ?? []).length > 0, "\u041E\u0442\u043A\u0443\u0434\u0430 \u0435\u0434\u0443\u0442", "\u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442, \u0441 \u043A\u0430\u043A\u043E\u0433\u043E \u043C\u0435\u0442\u0440\u043E \u0443\u0434\u043E\u0431\u043D\u043E, \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C\xBB \u2014 \u043F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u0430 \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435"],
      [act.length > 0 && both === act.length, "\u0413\u043E\u043B\u043E\u0441\u0443\u0435\u043C", `\u043F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043B\u0438 ${both} \u0438\u0437 ${act.length}, \u043A\u043D\u043E\u043F\u043A\u0438 \u043D\u0438\u0436\u0435`]
    ];
    const cur = steps.findIndex(([ok]) => !ok);
    const lines = steps.map(([ok, name, hint], i) => ok ? `\u2705 <s>${name}</s>` : i === cur ? `\u27A1\uFE0F <b>${name}</b> \u2014 ${hint}` : `\u25AB\uFE0F ${name}`);
    const opt = bud?.v2 ? [!place.goal && "\xAB\u2B50 \u0426\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438\xBB", !bud.work && !bud.any && "\xAB\u270F\uFE0F \u0411\u044E\u0434\u0436\u0435\u0442\xBB"].filter(Boolean).join(" \u0438 ").replace(/^(.+)$/, "\u043F\u043E \u0436\u0435\u043B\u0430\u043D\u0438\u044E \u2014 $1") : !place.format && !place.price ? "\u043F\u043E \u0436\u0435\u043B\u0430\u043D\u0438\u044E \u2014 \xAB\u{1F3AF} \u0424\u043E\u0440\u043C\u0430\u0442 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442\xBB" : "";
    return `<blockquote>${lines.join("\n")}${opt ? `
<i>${opt}</i>` : ""}</blockquote>` + (cur < 0 ? `
\u2705 <b>\u0412\u0441\u0451 \u0433\u043E\u0442\u043E\u0432\u043E \u2014 \u043D\u0430\u0437\u043D\u0430\u0447\u0430\u044E \u0432\u0441\u0442\u0440\u0435\u0447\u0443</b>` : "");
  }
  async summaryKb(roundId) {
    const { r } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const slots = r.proposed_slots ?? [];
    const rows = [];
    const vs = await this.votes(r.id);
    const vt = tally(vs, "time"), vpl = tally(vs, "place");
    const n = (x) => x?.length ? ` \xB7 ${x.length}` : "";
    if (!r.picked_slot && slots.length) rows.push(slots.map((s, i) => [`${i === 0 ? "\u2B50 " : ""}${DAY_SHORT[s.dow]} ${fmtTime(s.start)}${n(vt.get(slotKey(s)))}`, `ts:${r.id}:${i}`]));
    if (!place.chosen) {
      const has = Object.keys(place.stations ?? {}).length || place.mentioned?.length;
      void has;
      if ((await this.priceRule(r.id, place)).v2) {
        rows.push([[`\u{1F4CD} \u041C\u0435\u0441\u0442\u0430`, `vc:${r.id}:0`], ["\u2B50 \u0426\u0435\u043B\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438", `pd:${r.id}`]]);
        rows.push(place.payer === "org" ? [[`\u{1F91D} \u041C\u0435\u0441\u0442\u043E \u0440\u0435\u0448\u0438\u043C \u0441\u0430\u043C\u0438${n(vpl.get("none"))}`, `pn:${r.id}`]] : [["\u270F\uFE0F \u0411\u044E\u0434\u0436\u0435\u0442", `bm:${r.id}`], [`\u{1F91D} \u041C\u0435\u0441\u0442\u043E \u0440\u0435\u0448\u0438\u043C \u0441\u0430\u043C\u0438${n(vpl.get("none"))}`, `pn:${r.id}`]]);
      } else {
        rows.push([[`\u{1F4CD} \u041C\u0435\u0441\u0442\u0430`, `vc:${r.id}:0`], ["\u{1F3AF} \u0424\u043E\u0440\u043C\u0430\u0442 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442", `pd:${r.id}`]]);
        rows.push([[`\u{1F91D} \u041C\u0435\u0441\u0442\u043E \u0440\u0435\u0448\u0438\u043C \u0441\u0430\u043C\u0438${n(vpl.get("none"))}`, `pn:${r.id}`]]);
      }
    }
    if (r.status === "collecting" && (await this.voteState(r.id)).canFix) rows.push([["\u2705 \u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u043F\u043E \u0433\u043E\u043B\u043E\u0441\u0430\u043C", `fx:${r.id}`]]);
    rows.push([["\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C", `co:${r.id}`], ["\u{1F514} \u041D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u044F", `rs:${r.id}`]]);
    const kb = this.kb(rows);
    if (this.env.google && this.env.functionUrl && r.status === "collecting" && slots.length) {
      kb.reply_markup.inline_keyboard.splice(
        kb.reply_markup.inline_keyboard.length - 1,
        0,
        [{ text: "\u{1F4C5} \u0412 Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \xB7 \u043F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E", url: `${this.env.functionUrl}/gcal?r=${r.id}&s=${await linkSig(this.env.webhookSecret, r.id)}` }]
      );
    }
    return kb;
  }
  async renderSummary(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const pl = r.place ?? {};
    if (r.status === "collecting" && pl.step === "place" && pl.ppoll) {
      const key = (await this.candidates(r.id, pl)).slice(0, 4).join(",") + "|" + (pl.payer ?? "");
      if (key !== pl.ppoll.key) await this.placePoll(r.id);
      return;
    }
    if (r.summary_message_id) await this.edit(m.chat_id, r.summary_message_id, await this.summaryText(r.id), await this.summaryKb(r.id));
  }
  // ---------- места: карусель ----------
  stationsCache = null;
  async stations() {
    if (this.stationsCache) return this.stationsCache;
    let rows = await this.sql`select name, lat, lng from stations`;
    if (!rows.length) {
      rows = await (this.env.loadStations ?? (() => fetchMoscowStations()))();
      for (const s of rows) await this.sql`insert into stations (name, lat, lng) values (${s.name}, ${s.lat}, ${s.lng}) on conflict (name) do nothing`;
    }
    this.stationsCache = rows;
    return rows;
  }
  async showCarousel(roundId, index, messageId) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const all = await this.candidates(r.id, place);
    const rule = await this.priceRule(r.id, place);
    if (!all.length && selectedCuisine(place)) return this.cuisinePanel(
      r.id,
      messageId,
      "\u041F\u043E \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0439 \u043A\u0443\u0445\u043D\u0435 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442\u0443 \u043C\u0435\u0441\u0442 \u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C. \u041C\u043E\u0436\u043D\u043E \u0441\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043A\u0443\u0445\u043D\u044E \u0438 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C \u0432\u044B\u0431\u043E\u0440.",
      [[["\u041B\u044E\u0431\u0430\u044F \u043A\u0443\u0445\u043D\u044F", `cu:${r.id}:all`]], [["\u041A \u0432\u044B\u0431\u043E\u0440\u0443 \u043A\u0443\u0445\u043D\u0438", `cu:${r.id}:open`]]]
    );
    if (!all.length) throw new UserError(place.kind === "top" ? "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043E\u0446\u0435\u043D\u043E\u043A \u043E\u0442 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439 \u2014 \u0440\u0435\u0439\u0442\u0438\u043D\u0433 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0432\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447." : rule.cap ? place.payer === "org" ? "\u0420\u044F\u0434\u043E\u043C \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0434\u0440\u0443\u0433\u043E\u0439 \u0442\u0438\u043F \u043C\u0435\u0441\u0442\u0430 \u0438\u043B\u0438 \xAB\u041C\u0435\u0441\u0442\u043E \u0440\u0435\u0448\u0438\u043C \u0441\u0430\u043C\u0438\xBB." : "\u041F\u043E\u0434 \u0431\u044E\u0434\u0436\u0435\u0442\u044B \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0440\u044F\u0434\u043E\u043C \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C. \u0415\u0441\u043B\u0438 \u0433\u043E\u0442\u043E\u0432\u044B \u043D\u0430 \u0431\u043E\u043B\u044C\u0448\u0435\u0435 \u2014 \u043F\u043E\u043C\u0435\u043D\u044F\u0439\u0442\u0435 \u0441\u0432\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \xAB\u270F\uFE0F \u0411\u044E\u0434\u0436\u0435\u0442\xBB, \u044D\u0442\u043E \u0432\u0438\u0434\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u0430\u043C." : place.price ? "\u0412 \u044D\u0442\u043E\u043C \u0446\u0435\u043D\u043E\u0432\u043E\u043C \u0441\u0435\u0433\u043C\u0435\u043D\u0442\u0435 \u0440\u044F\u0434\u043E\u043C \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C \u2014 \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0434\u0440\u0443\u0433\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442." : "\u041F\u043E\u0434\u0431\u043E\u0440\u043A\u0430 \u043C\u0435\u0441\u0442 \u043F\u043E\u043A\u0430 \u043F\u0443\u0441\u0442\u0430.");
    const limit = Math.max(12, place.limit ?? 12);
    const ids = all.slice(0, limit);
    if (!ids.length) throw new UserError("\u041F\u043E\u0434\u0431\u043E\u0440\u043A\u0430 \u043C\u0435\u0441\u0442 \u043F\u043E\u043A\u0430 \u043F\u0443\u0441\u0442\u0430.");
    const i = (index % ids.length + ids.length) % ids.length;
    const [v] = await this.sql`select * from venues where id = ${ids[i]}`;
    const by = (place.mentioned ?? []).find((x) => x.id === v.id)?.by;
    const km = place.km?.[v.id] ?? (place.mid && v.lat ? Math.round(distanceKm(place.mid, { lat: v.lat, lng: v.lng }) * 10) / 10 : null);
    const voters = tally(await this.votes(r.id), "place").get(String(v.id)) ?? [];
    const [rt] = await this.sql`select * from venue_ratings where venue_id = ${v.id}`;
    const fresh = await this.sql`select name, comment, summary, created_at from reviews where venue_id = ${v.id} and comment is not null and not is_test order by created_at desc limit 3`;
    const menu = venueMenu(v);
    const text = `\u{1F4CD} <b>${esc2(v.name)}</b>${v.category || v.kind ? ` \xB7 <i>${esc2(v.category ?? KIND_ONE[v.kind] ?? "")}</i>` : ""}
\u043C. ${esc2(v.metro)}${v.address ? `, ${esc2(v.address)}` : ""}` + (km != null && place.center ? ` \xB7 <i>~${String(km).replace(".", ",")} \u043A\u043C \u043E\u0442 \u0446\u0435\u043D\u0442\u0440\u0430 \u0432\u0441\u0442\u0440\u0435\u0447\u0438</i>` : "") + `
` + (by ? `\u{1F4AC} <i>\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0438\u043B(\u0430) \u0432 \u0447\u0430\u0442\u0435: ${esc2(by)}</i>
` : "") + (voters.length ? `\u2705 <b>\u0417\u0430 \u044D\u0442\u043E \u043C\u0435\u0441\u0442\u043E \xB7 ${voters.length}</b> \u2014 ${voters.map(esc2).join(", ")}
` : "") + // после доработки: чек — коротко, «~» значит «примерно»; число отзывов не показываем, чтобы новые места не проигрывали
    (rule.v2 && place.payer !== "org" ? `\u{1F4B0} ${v.avg_check ? `\u0421\u0440\u0435\u0434\u043D\u0438\u0439 \u0447\u0435\u043A ~${esc2(String(v.avg_check).replace(/^~\s*/, ""))}` : "<i>\u0421\u0440\u0435\u0434\u043D\u0438\u0439 \u0447\u0435\u043A \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u0435\u043D</i>"}${v.ya_rating ? ` \xB7 \u2B50 ${String(Math.round(v.ya_rating * 10) / 10).replace(".", ",")} \u043D\u0430 \u041A\u0430\u0440\u0442\u0430\u0445` : ""}
` : "") + // платит организатор — гости не видят ни лимита, ни чеков, только рейтинг
    (rule.v2 && place.payer === "org" && v.ya_rating ? `\u2B50 ${String(Math.round(v.ya_rating * 10) / 10).replace(".", ",")} \u043D\u0430 \u041A\u0430\u0440\u0442\u0430\u0445
` : "") + (!rule.v2 && (v.avg_check || v.ya_rating) ? `${v.avg_check ? `\u{1F4B0} ${esc2(v.avg_check)}` : ""}${v.avg_check && v.ya_rating ? " \xB7 " : ""}${v.ya_rating ? `\u042F\u043D\u0434\u0435\u043A\u0441 ${String(Math.round(v.ya_rating * 10) / 10).replace(".", ",")}${v.ya_reviews ? ` (${v.ya_reviews})` : ""}` : ""}
` : "") + (rt?.n ? `\u2B50 <b>${String(rt.place).replace(".", ",")}</b> \u0438\u0437 5 \xB7 ${rt.n} ${plural(rt.n, "\u043E\u0446\u0435\u043D\u043A\u0430", "\u043E\u0446\u0435\u043D\u043A\u0438", "\u043E\u0446\u0435\u043D\u043E\u043A")} \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439${rt.vibe ? ` \xB7 \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430 ${String(rt.vibe).replace(".", ",")}` : ""}
` : "") + (v.moderation === "watch" ? `\u26A0\uFE0F <i>\u041D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0435: \u0431\u044B\u043B\u0438 \u0436\u0430\u043B\u043E\u0431\u044B \u043E\u0442 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439</i>
` : "") + menuLines(menu) + `<blockquote>${esc2(v.description)}</blockquote>
` + (fresh.length ? `<blockquote expandable><b>\u041E\u0442\u0437\u044B\u0432\u044B</b>
${fresh.map((x) => `\xAB${esc2((x.summary || x.comment).slice(0, 160))}\xBB \u2014 ${esc2(x.name)}, ${MONTHS[new Date(x.created_at).getUTCMonth()]}`).join("\n")}</blockquote>
` : "") + `${[v.formats.map((f) => FORMATS[f]).filter(Boolean).join(" "), v.vibes.map((x) => VIBES[x]).filter(Boolean).join(" ")].filter(Boolean).join(" \xB7 ")}

<a href="${yandexMapsUrl(v)}">\u041C\u0430\u0440\u0448\u0440\u0443\u0442</a>` + (menu ? ` \xB7 <a href="${esc2(menu.url)}">${menu.scope === "network" ? "\u041C\u0435\u043D\u044E \u0441\u0435\u0442\u0438" : "\u041F\u043E\u043B\u043D\u043E\u0435 \u043C\u0435\u043D\u044E"}</a>` : rule.v2 && /\/maps\/org\//.test(v.maps_url ?? "") ? ` \xB7 <a href="${esc2(String(v.maps_url).split("?")[0].replace(/\/?$/, "/"))}menu/">\u041C\u0435\u043D\u044E \u043D\u0430 \u041A\u0430\u0440\u0442\u0430\u0445</a>` : "") + (v.origin === "yandex" ? "" : ` \xB7 <i>\u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A: <a href="${esc2(v.source_url)}">${esc2(v.source_title)}, ${sourceDate(v.source_date)}</a></i>`);
    const more = all.length > ids.length;
    const fullUrl = this.env.placesUrl ? this.placesLink(place, rule.cap) : null;
    const cuisines = await this.cuisineChoices(r.id, place);
    const kb = { reply_markup: { inline_keyboard: [
      [{ text: "\u25C0\uFE0F", callback_data: `vc:${r.id}:${i - 1}` }, { text: `${i + 1} / ${ids.length}`, callback_data: `noop` }, { text: "\u25B6\uFE0F", callback_data: `vc:${r.id}:${i + 1}` }],
      ...place.step ? [] : [[{ text: `\u{1F44D} \u0413\u043E\u043B\u043E\u0441\u0443\u044E \u0437\u0430 \u044D\u0442\u043E \u043C\u0435\u0441\u0442\u043E${voters.length ? ` \xB7 ${voters.length}` : ""}`, callback_data: `vp:${r.id}:${v.id}:${i}` }]],
      Object.entries({ "": "\u0412\u0441\u0435", ...KINDS }).map(([k, t]) => ({ text: (place.kind ?? "") === k ? `\u2713 ${t.replace(/ и кафе/, "")}` : t.replace(/ и кафе/, ""), callback_data: `vk:${r.id}:${k || "all"}` })),
      ...cuisines.length || selectedCuisine(place) ? [[{ text: `\u041A\u0443\u0445\u043D\u044F: ${selectedCuisine(place) ? CUISINES[selectedCuisine(place)] : "\u043B\u044E\u0431\u0430\u044F"}`, callback_data: `cu:${r.id}:open` }]] : [],
      rule.v2 ? place.payer === "org" ? [] : [{ text: "\u270F\uFE0F \u041C\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \xB7 \u0432\u0438\u0434\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u043C\u043D\u0435", callback_data: `bm:${r.id}` }] : Object.entries({ "": "\u041B\u044E\u0431\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442", ...PRICES }).map(([k, t]) => ({ text: String(place.price ?? "") === k ? `\u2713 ${t}` : t, callback_data: `pq:${r.id}:${k || "all"}:c` })),
      [
        { text: place.kind === "top" ? "\u2713 \u2B50 \u0422\u043E\u043F \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439" : "\u2B50 \u0422\u043E\u043F \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439", callback_data: `vk:${r.id}:top` },
        ...more ? [{ text: `\u2795 \u0415\u0449\u0451 ${Math.min(12, all.length - ids.length)}`, callback_data: `vm:${r.id}` }] : []
      ],
      ...fullUrl ? [[{ text: `\u{1F50E} \u0418\u0437\u0443\u0447\u0438\u0442\u044C \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u0435\u0435 \xB7 ${all.length} ${plural(all.length, "\u043C\u0435\u0441\u0442\u043E", "\u043C\u0435\u0441\u0442\u0430", "\u043C\u0435\u0441\u0442")}`, url: fullUrl }]] : [],
      ...place.step ? [[{ text: "\u2716\uFE0F \u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0443", callback_data: `sv:${r.id}` }]] : rule.v2 ? [[{ text: "\u{1F4CB} \u041A \u0441\u0432\u043E\u0434\u043A\u0435 \xB7 \u0432\u0440\u0435\u043C\u044F \u0438 \u0433\u043E\u043B\u043E\u0441\u0430", callback_data: `sv:${r.id}` }]] : []
    ] }, ...v.photo_url ? { link_preview_options: { url: v.photo_url, prefer_large_media: true, show_above_text: true } } : {} };
    if (messageId) return this.edit(m.chat_id, messageId, text, kb);
    const prev = await this.session(`car:${r.id}`);
    if (prev?.id) await this.del(m.chat_id, prev.id);
    const sent = await this.sendTemp(m.chat_id, r.id, text, kb);
    await this.setSession(`car:${r.id}`, { id: sent.message_id });
    return sent;
  }
  // deno-lint-ignore no-explicit-any
  async importVenues(items) {
    const FORM = { coffee: ["work", "friends"], restaurant: ["friends"], bar: ["friends", "party"] };
    let added = 0, updated = 0;
    const today = this.now().toISOString().slice(0, 10);
    for (const x of items) {
      if (!x?.ya_id || !x.name || !["coffee", "restaurant", "bar"].includes(x.kind)) continue;
      const pl = priceLevel(x.avg_check);
      const [ex] = await this.sql`select id from venues where ya_id = ${String(x.ya_id)}`;
      if (ex) {
        await this.sql`update venues set avg_check = coalesce(${x.avg_check ?? null}, avg_check), price_level = coalesce(${pl}, price_level),
          ya_rating = ${x.rating ?? null}, ya_reviews = ${x.reviews ?? null}, lat = coalesce(lat, ${x.lat ?? null}), lng = coalesce(lng, ${x.lng ?? null}),
          photo_url = coalesce(photo_url, ${x.photo_url ?? null}), category = coalesce(category, ${x.category ?? null}) where id = ${ex.id}`;
        updated++;
        continue;
      }
      await this.sql`insert into venues (city, name, address, metro, formats, vibes, description, source_title, source_url, source_date,
          kind, category, photo_url, maps_url, lat, lng, avg_check, price_level, ya_id, ya_rating, ya_reviews, origin)
        values ('Москва', ${String(x.name).slice(0, 120)}, ${x.address ?? null}, ${x.metro ?? "\u2014"}, ${FORM[x.kind]}, '{}'::text[],
          ${String(x.snippet || `${x.category ?? ""} \u0443 \u043C. ${x.metro ?? ""}`).slice(0, 300)}, 'Яндекс Карты', ${x.maps_url ?? `https://yandex.ru/maps/org/${x.ya_id}/`}, ${today},
          ${x.kind}, ${x.category ?? null}, ${x.photo_url ?? null}, ${x.maps_url ?? null}, ${x.lat ?? null}, ${x.lng ?? null}, ${x.avg_check ?? null}, ${pl},
          ${String(x.ya_id)}, ${x.rating ?? null}, ${x.reviews ?? null}, 'yandex')`;
      added++;
    }
    await this.event("venues_imported", { props: { added, updated } });
    return { added, updated };
  }
  /** Все подходящие места по порядку: сначала предложенные в чате, дальше ближайшие к центру встречи с учётом оценок. */
  // deno-lint-ignore no-explicit-any
  async candidates(roundId, place) {
    const { exact, cap } = await this.priceRule(roundId, place);
    if (place.kind === "top") {
      return (await this.sql`select v.id from venues v join venue_ratings vr on vr.venue_id = v.id
        where v.is_active and v.city = 'Москва' and vr.n > 0 and (${exact}::int is null or v.price_level = ${exact})
        and (${cap}::int is null or v.price_level is null or v.price_level <= ${cap})
        order by vr.place desc, vr.n desc limit 100`).map((x) => x.id);
    }
    const rows = await this.sql`select * from venues where is_active and city = 'Москва'
      and (${place.kind ?? null}::text is null or kind = ${place.kind ?? null})
      and (${exact}::int is null or price_level = ${exact})
      and (${cap}::int is null or price_level is null or price_level <= ${cap})`;
    const cuisine = selectedCuisine(place);
    const all = cuisine ? rows.filter((v) => matchesCuisine(v, cuisine)) : rows;
    const ranked0 = (await this.withRatings(rankVenues(all, await this.stations(), place.mid ?? midpoint([]), place.format ?? void 0, place.vibe ?? void 0))).filter((x) => !place.mid || x.km <= 8).slice(0, 150);
    const ranked = (cap ? [...ranked0.filter((x) => x.venue.price_level != null), ...ranked0.filter((x) => x.venue.price_level == null)] : ranked0).map((x) => x.venue.id);
    const mentioned = (place.mentioned ?? []).map((x) => x.id).filter((id) => !!id && ranked.includes(id));
    return [...mentioned, ...ranked.filter((id) => !mentioned.includes(id))];
  }
  // deno-lint-ignore no-explicit-any
  placesLink(place, cap) {
    const q = new URLSearchParams();
    if (place.mid) {
      q.set("lat", String(place.mid.lat.toFixed(5)));
      q.set("lng", String(place.mid.lng.toFixed(5)));
    }
    if (place.center) q.set("near", place.center);
    if (place.kind) q.set("kind", place.kind);
    const cuisine = selectedCuisine(place);
    if (cuisine) q.set("cuisine", cuisine);
    if (cap) q.set("maxprice", String(cap));
    else if (place.price) q.set("price", String(place.price));
    const s = q.toString();
    return `${this.env.placesUrl}${s ? `?${s}` : ""}`;
  }
  /** Кухни только из подтверждённых данных в текущей подборке, с учётом бюджета и района. */
  async cuisineChoices(roundId, place) {
    if (!supportsCuisineFilter(place.kind)) return [];
    const ids = await this.candidates(roundId, { ...place, cuisine: null });
    if (!ids.length) return [];
    const rows = await this.sql`select name from venues where id in ${this.sql(ids)}`;
    return Object.entries(CUISINES).map(([key, title]) => [key, title, rows.filter((v) => matchesCuisine(v, key)).length]).filter((x) => x[2] > 0);
  }
  /** Панель занимает то же сообщение карусели; опрос Telegram никогда не редактируется как текст. */
  async cuisinePanel(roundId, messageId, text, rows) {
    const { r, m } = await this.roundCtx(roundId);
    const kb = this.kb(rows);
    if (messageId) return this.edit(m.chat_id, messageId, text, kb);
    const prev = await this.session(`car:${r.id}`);
    if (prev?.id) await this.del(m.chat_id, prev.id);
    const sent = await this.sendTemp(m.chat_id, r.id, text, kb);
    await this.setSession(`car:${r.id}`, { id: sent.message_id });
    return sent;
  }
  async cuisineMenu(roundId, messageId) {
    const { r } = await this.roundCtx(roundId);
    const place = r.place ?? {}, choices = await this.cuisineChoices(r.id, place);
    const rows = choices.map(([key, title, n]) => [[`${selectedCuisine(place) === key ? "\u2713 " : ""}${title} \xB7 ${n}`, `cu:${r.id}:${key}`]]);
    rows.push([[`${selectedCuisine(place) ? "" : "\u2713 "}\u041B\u044E\u0431\u0430\u044F \u043A\u0443\u0445\u043D\u044F`, `cu:${r.id}:all`]], [["\u21A9\uFE0F \u041A \u043C\u0435\u0441\u0442\u0430\u043C", `cu:${r.id}:back`]]);
    return this.cuisinePanel(r.id, messageId, "\u041A\u0443\u0445\u043D\u044F\n\n\u0424\u0438\u043B\u044C\u0442\u0440 \u0443\u0447\u0438\u0442\u044B\u0432\u0430\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043C\u0435\u0441\u0442\u0430 \u0441 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u043C\u0438 \u0441\u0432\u0435\u0434\u0435\u043D\u0438\u044F\u043C\u0438 \u043E \u043A\u0443\u0445\u043D\u0435. \xAB\u041B\u044E\u0431\u0430\u044F \u043A\u0443\u0445\u043D\u044F\xBB \u0432\u0435\u0440\u043D\u0451\u0442 \u0432\u0441\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B.", rows);
  }
  // ---------- кнопки ----------
  // deno-lint-ignore no-explicit-any
  async onCallback(cb) {
    const data = cb.data ?? "";
    const from = cb.from;
    const chatId = cb.message?.chat?.id;
    const msgId = cb.message?.message_id;
    const [kind, a, b, c] = data.split(":");
    if (kind === "noop") return this.answer(cb.id);
    if (kind === "np") {
      if (a === "later") {
        await this.answer(cb.id);
        return this.del(chatId, msgId);
      }
      if (a === "help") {
        await this.answer(cb.id);
        return this.onCommand("help", "", { chat: cb.message.chat, from });
      }
      const exists = await this.activeRound(chatId);
      if (exists) {
        await this.answer(cb.id);
        return this.collect(chatId, from);
      }
      if (a === "quick") {
        await this.answer(cb.id);
        await this.del(chatId, msgId);
        await this.sql`delete from sessions where key = ${`askplan:${chatId}`}`;
        return this.startPlan(chatId, from, "");
      }
      await this.answer(cb.id);
      if (cb.message?.text?.startsWith("\u{1F5D3} \u041F\u043E\u0445\u043E\u0436\u0435")) await this.del(chatId, msgId);
      const q = await this.send(
        chatId,
        `\u270F\uFE0F <b>\u041A\u0430\u043A \u043D\u0430\u0437\u043E\u0432\u0451\u043C \u0432\u0441\u0442\u0440\u0435\u0447\u0443?</b>
\u041E\u0442\u0432\u0435\u0442\u044C\u0442\u0435 \u043D\u0430 \u044D\u0442\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u2014 \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 \xAB\u0423\u0436\u0438\u043D \u0432 \u043F\u044F\u0442\u043D\u0438\u0446\u0443\xBB. \u0414\u0430\u043B\u044C\u0448\u0435 \u044F \u043F\u0440\u0438\u0448\u043B\u044E \u043E\u043F\u0440\u043E\u0441 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB.`,
        this.kb([[["\u0411\u0435\u0437 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u2014 \u043D\u0430\u0447\u0430\u0442\u044C", "np:quick"]]])
      );
      if (q?.message_id) await this.setSession(`askplan:${chatId}`, { id: q.message_id });
      return;
    }
    const ctx = a && a.length === 36 ? await this.roundCtx(a).catch(() => null) : null;
    if (!ctx) return this.answer(cb.id, "\u042D\u0442\u043E \u0443\u0436\u0435 \u043D\u0435\u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E", false);
    const { r, m } = ctx;
    const ps = await this.participants(r.id);
    const isMember = from.id === m.organizer_id || ps.some((p) => p.user_id === from.id && p.status !== "no");
    if (kind === "br" || kind === "bn") return handleBooking(this, cb, { r, m, ps });
    switch (kind) {
      case "co":
        await this.answer(cb.id, "\u0421\u043E\u0431\u0438\u0440\u0430\u044E\u2026");
        return this.collect(chatId, from);
      case "nx": {
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430", true);
        if (!(await this.votes(r.id)).some((v) => v.kind === "time")) return this.answer(cb.id, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0435\u0435 \u0432\u0440\u0435\u043C\u044F \u0432 \u043E\u043F\u0440\u043E\u0441\u0435", true);
        await this.answer(cb.id);
        return this.pickTime(r.id, from);
      }
      case "pp": {
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430", true);
        await this.answer(cb.id);
        return this.placePoll(r.id);
      }
      case "bk": {
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430 \u2014 \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043C\u043E\u0436\u043D\u043E \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \u0432 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435", true);
        await this.answer(cb.id, "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u044E \u043D\u0430 \u0448\u0430\u0433 \u043D\u0430\u0437\u0430\u0434");
        return this.stepBack(r.id);
      }
      case "vc": {
        if (c === "s") await this.setSession(`bskip:${r.id}:${from.id}`, { at: this.now().toISOString() });
        const car = await this.session(`car:${r.id}`);
        if (Number(b) === 0 && c !== "s" && msgId !== car?.id && r.status === "collecting" && (await this.priceRule(r.id, r.place ?? {})).v2) {
          const place = r.place ?? {};
          if (place.payer === "org") {
          } else if (!(await this.sql`select 1 from budgets where round_id = ${r.id} and user_id = ${from.id}`).length && !await this.session(`bskip:${r.id}:${from.id}`)) {
            await this.answer(cb.id);
            const going = ps.filter((p) => p.status === "going").length;
            const [prev] = await this.sql`select level from budgets where user_id = ${from.id} and round_id <> ${r.id} order by updated_at desc limit 1`;
            return this.sendTemp(chatId, r.id, this.quietBudgetText(true, going), this.quietBudgetKb(r.id, true, !!prev));
          }
        }
        await this.answer(cb.id);
        return this.showCarousel(r.id, Number(b), car?.id && msgId === car.id ? msgId : null);
      }
      case "bm": {
        const place = r.place ?? {};
        if (place.payer === "org") {
          if (from.id !== m.organizer_id) return this.answer(cb.id, `\u0411\u044E\u0434\u0436\u0435\u0442 \u044D\u0442\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0437\u0430\u0434\u0430\u0451\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440${m.organizer_name ? ` \u2014 ${m.organizer_name}` : ""}`, true);
          return this.openOrgBudget(cb.id, r.id, from.id, chatId);
        }
        await this.answer(cb.id);
        return this.sendTemp(chatId, r.id, this.budgetMenuText(), this.budgetMenuKb(r.id, place));
      }
      case "bp": {
        if (from.id !== m.organizer_id) return this.answer(cb.id, `\u041A\u0442\u043E \u043F\u043B\u0430\u0442\u0438\u0442 \u2014 \u0440\u0435\u0448\u0430\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u0432\u0441\u0442\u0440\u0435\u0447\u0438${m.organizer_name ? ` (${m.organizer_name})` : ""}`, true);
        const place = r.place ?? {};
        place.payer = b === "org" ? "org" : "each";
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.event("budget_payer", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { payer: place.payer } });
        await this.renderSummary(r.id);
        if (place.payer === "org") {
          if (chatId === m.chat_id) await this.del(chatId, msgId);
          else await this.edit(chatId, msgId, await this.orgBudgetText(r.id), this.orgBudgetKb(r.id, place));
          if (chatId === m.chat_id) await this.openOrgBudget(cb.id, r.id, from.id, chatId);
          else await this.answer(cb.id);
          if (c === "go") return this.showCarousel(r.id, 0, null);
          return;
        }
        await this.answer(cb.id, "\u041A\u0430\u0436\u0434\u044B\u0439 \u0437\u0430 \u0441\u0435\u0431\u044F: \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u043B\u0438\u0447\u043D\u043E \u043E\u0442\u043C\u0435\u0447\u0430\u044E\u0442 \u0441\u0432\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442", chatId !== m.chat_id);
        if (chatId !== m.chat_id) return this.edit(chatId, msgId, "\u0413\u043E\u0442\u043E\u0432\u043E: \u043A\u0430\u0436\u0434\u044B\u0439 \u043F\u043B\u0430\u0442\u0438\u0442 \u0437\u0430 \u0441\u0435\u0431\u044F. \u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u043E\u0442\u043C\u0435\u0447\u0430\u044E\u0442 \u0441\u0432\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u0432 \u0447\u0430\u0442\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \xAB\u041C\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442\xBB, \u0441\u0443\u043C\u043C\u0443 \u0432\u0438\u0434\u0438\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0430\u0432\u0442\u043E\u0440.");
        return this.setMarkup(chatId, msgId, this.budgetMenuKb(r.id, place));
      }
      case "bl": {
        const [prev] = await this.sql`select level from budgets where user_id = ${from.id} and round_id <> ${r.id} order by updated_at desc limit 1`;
        if (!prev) return this.answer(cb.id, "\u0412 \u043F\u0440\u043E\u0448\u043B\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0445 \u0432\u044B \u0431\u044E\u0434\u0436\u0435\u0442 \u043D\u0435 \u043E\u0442\u043C\u0435\u0447\u0430\u043B\u0438 \u2014 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \u0432\u044B\u0448\u0435", true);
        return this.onCallback({ ...cb, data: `bq:${r.id}:${prev.level}${b === "go" ? ":go" : ""}` });
      }
      case "sv": {
        await this.answer(cb.id);
        if ((r.place ?? {}).step) {
          const car = await this.session(`car:${r.id}`);
          await this.del(chatId, msgId);
          if (car?.id === msgId) await this.dropSession(`car:${r.id}`);
          return;
        }
        if (r.summary_message_id) await this.del(m.chat_id, r.summary_message_id);
        const sent = await this.send(m.chat_id, await this.summaryText(r.id), await this.summaryKb(r.id));
        await this.sql`update rounds set summary_message_id = ${sent.message_id} where id = ${r.id}`;
        return;
      }
      case "bq": {
        if (!isMember) return this.answer(cb.id, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435\u0441\u044C \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB \u2014 \u0442\u043E\u0433\u0434\u0430 \u0443\u0447\u0442\u0443 \u0432\u0430\u0448 \u0431\u044E\u0434\u0436\u0435\u0442", true);
        if ((r.place ?? {}).payer === "org") return this.answer(cb.id, "\u0417\u0430 \u044D\u0442\u0443 \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u043F\u043B\u0430\u0442\u0438\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u2014 \u0431\u044E\u0434\u0436\u0435\u0442 \u0443\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043D\u0435 \u043D\u0443\u0436\u043D\u043E", true);
        const lv = Math.max(0, Math.min(3, Number(b) || 0));
        await this.sql`insert into budgets (round_id, user_id, level, is_test, updated_at) values (${r.id}, ${from.id}, ${lv}, ${r.is_test}, ${this.now()})
          on conflict (round_id, user_id) do update set level = excluded.level, updated_at = excluded.updated_at`;
        await this.event("budget_quiet", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { format: (r.place ?? {}).format ?? null } });
        await this.answer(cb.id, `\u0423\u0447\u0442\u0443 \u043F\u0440\u0438 \u043F\u043E\u0434\u0431\u043E\u0440\u0435 \u043C\u0435\u0441\u0442: ${BUDGET_LEVELS[lv]}. \u042D\u0442\u043E \u0432\u0438\u0434\u0438\u0442\u0435 \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u044B \u2014 \u0432 \u0447\u0430\u0442\u0435 \u0432\u0430\u0448 \u0432\u044B\u0431\u043E\u0440 \u043D\u0435 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F. \u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043C\u043E\u0436\u043D\u043E \u0432 \u043B\u044E\u0431\u043E\u0439 \u043C\u043E\u043C\u0435\u043D\u0442.`, true);
        await this.renderSummary(r.id);
        if (c === "go") return this.showCarousel(r.id, 0, null);
        return;
      }
      case "bo": {
        if (from.id !== m.organizer_id) return this.answer(cb.id, "\u0411\u044E\u0434\u0436\u0435\u0442 \u044D\u0442\u043E\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0437\u0430\u0434\u0430\u0451\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440", true);
        const place = r.place ?? {};
        place.payer = "org";
        place.org_budget = Math.max(0, Math.min(3, Number(b) || 0));
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.event("budget_org", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { level: place.org_budget } });
        await this.answer(cb.id, place.org_budget ? `\u0411\u044E\u0434\u0436\u0435\u0442 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F: ${BUDGET_LEVELS[place.org_budget]} \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430` : "\u0411\u0435\u0437 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0439 \u043F\u043E \u0431\u044E\u0434\u0436\u0435\u0442\u0443");
        await this.edit(chatId, msgId, await this.orgBudgetText(r.id), this.orgBudgetKb(r.id, place));
        return this.renderSummary(r.id);
      }
      case "rv": {
        const voted = (await this.votes(r.id)).some((v) => v.user_id === from.id);
        if (!voted && !ps.some((p) => p.user_id === from.id && p.status !== "no")) return this.answer(cb.id, "\u041E\u0446\u0435\u043D\u0438\u0432\u0430\u0442\u044C \u043C\u043E\u0433\u0443\u0442 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0432\u0441\u0442\u0440\u0435\u0447\u0438", true);
        const venueId2 = Number((r.place ?? {}).chosen);
        if (!venueId2) return this.answer(cb.id, "\u042D\u0442\u043E \u0443\u0436\u0435 \u043D\u0435\u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E", false);
        const score = Math.max(1, Math.min(5, Number(c)));
        const col = b === "p" ? "place_score" : "vibe_score";
        await this.sql`insert into reviews (round_id, venue_id, chat_id, user_id, name, ${this.sql(col)}, is_test, created_at, updated_at)
          values (${r.id}, ${venueId2}, ${m.chat_id}, ${from.id}, ${nameOf(from)}, ${score}, ${r.is_test}, ${this.now()}, ${this.now()})
          on conflict (round_id, user_id) do update set ${this.sql(col)} = excluded.${this.sql(col)}, name = excluded.name, updated_at = excluded.updated_at`;
        await this.event("review_score", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { venue: venueId2, kind: b, score } });
        await this.moderate(venueId2);
        await this.edit(chatId, msgId, await this.reviewText(r.id), this.reviewKb(r.id));
        return this.answer(cb.id, `\u0421\u043F\u0430\u0441\u0438\u0431\u043E! ${b === "p" ? "\u041C\u0435\u0441\u0442\u043E" : "\u0410\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430"}: ${"\u2605".repeat(score)}${"\u2606".repeat(5 - score)}. \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u2014 \u043E\u0442\u0432\u0435\u0442\u043E\u043C \u043D\u0430 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435`);
      }
      case "vm": {
        const place = r.place ?? {};
        const from0 = Math.max(12, place.limit ?? 12);
        place.limit = from0 + 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.answer(cb.id, "\u0415\u0449\u0451 12 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u043E\u0432");
        return this.showCarousel(r.id, from0, msgId === r.summary_message_id ? null : msgId);
      }
      case "pq": {
        const place = r.place ?? {};
        const lv = b === "all" ? null : Number(b);
        place.price = c === "c" ? lv : place.price === lv ? null : lv;
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.answer(cb.id, place.price ? `${PRICES[place.price]} \xB7 ${PRICE_HINT[place.price]}` : "\u041B\u044E\u0431\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442");
        if (c === "c") return this.showCarousel(r.id, 0, msgId === r.summary_message_id ? null : msgId);
        await this.setMarkup(chatId, msgId, this.formatKb(r.id, place, (await this.priceRule(r.id, place)).v2));
        return this.renderSummary(r.id);
      }
      case "cu":
      case "ca": {
        if (chatId !== m.chat_id || !isMember) return this.answer(cb.id, "\u0424\u0438\u043B\u044C\u0442\u0440 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C \u0432 \u0447\u0430\u0442\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438", true);
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430. \u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438", true);
        const place = r.place ?? {};
        if (!supportsCuisineFilter(place.kind) && b !== "all") return this.answer(cb.id, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0440\u0435\u0441\u0442\u043E\u0440\u0430\u043D\u044B \u0438\u043B\u0438 \u0431\u0430\u0440\u044B. \u0414\u043B\u044F \u043A\u043E\u0444\u0435\u0435\u043D \u0444\u0438\u043B\u044C\u0442\u0440\u0430 \u043F\u043E \u043A\u0443\u0445\u043D\u0435 \u043D\u0435\u0442", true);
        const car = await this.session(`car:${r.id}`);
        const cardId = car?.id === msgId ? msgId : null;
        if (b === "open") {
          await this.answer(cb.id);
          return this.cuisineMenu(r.id, cardId);
        }
        if (b === "back") {
          await this.answer(cb.id);
          return this.showCarousel(r.id, 0, cardId);
        }
        if (b !== "all" && !isCuisineKey(b)) return this.answer(cb.id, "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u043A\u0443\u0445\u043D\u044F", true);
        const value = b === "all" ? null : b;
        if (value && !(await this.candidates(r.id, { ...place, cuisine: value })).length)
          return this.answer(cb.id, "\u041F\u043E \u044D\u0442\u043E\u0439 \u043A\u0443\u0445\u043D\u0435 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442\u0443 \u043C\u0435\u0441\u0442 \u043D\u0435 \u043D\u0430\u0448\u043B\u043E\u0441\u044C. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0440\u0443\u0433\u0443\u044E \u043A\u0443\u0445\u043D\u044E \u0438\u043B\u0438 \xAB\u041B\u044E\u0431\u0430\u044F \u043A\u0443\u0445\u043D\u044F\xBB", true);
        if (selectedCuisine(place) === value) {
          await this.answer(cb.id);
          return this.showCarousel(r.id, 0, cardId);
        }
        if (kind === "cu" && place.ppoll) {
          await this.answer(cb.id);
          return this.cuisinePanel(
            r.id,
            cardId,
            "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u043E\u0431\u0449\u0443\u044E \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0443?\n\n\u041E\u043F\u0440\u043E\u0441 \u043C\u0435\u0441\u0442 \u0431\u0443\u0434\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u043D \u0437\u0430\u043D\u043E\u0432\u043E: \u0437\u0430 \u043C\u0435\u0441\u0442\u043E \u043D\u0443\u0436\u043D\u043E \u0431\u0443\u0434\u0435\u0442 \u043F\u0435\u0440\u0435\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u0442\u044C. \u0412\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F.",
            [[["\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u043E\u043F\u0440\u043E\u0441 \u043C\u0435\u0441\u0442", `ca:${r.id}:${b}`]], [["\u041E\u0442\u043C\u0435\u043D\u0430", `cu:${r.id}:open`]]]
          );
        }
        place.cuisine = value;
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.answer(cb.id, value ? `\u041A\u0443\u0445\u043D\u044F: ${CUISINES[value]}` : "\u041B\u044E\u0431\u0430\u044F \u043A\u0443\u0445\u043D\u044F");
        if (place.step === "place") await this.placePoll(r.id);
        return this.showCarousel(r.id, 0, cardId);
      }
      case "vk": {
        const place = r.place ?? {};
        const hadCuisine = !!selectedCuisine(place);
        place.kind = b === "all" ? null : b;
        if (!supportsCuisineFilter(place.kind)) delete place.cuisine;
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.answer(cb.id);
        if (hadCuisine && !selectedCuisine(place)) await this.renderSummary(r.id);
        return this.showCarousel(r.id, 0, msgId === r.summary_message_id ? null : msgId);
      }
      case "pd": {
        await this.answer(cb.id);
        const place = r.place ?? {};
        const v2 = (await this.priceRule(r.id, place)).v2;
        return this.sendTemp(
          chatId,
          r.id,
          (v2 ? `\u2B50 <b>\u0417\u0430\u0447\u0435\u043C \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u043C\u0441\u044F?</b>
<i>\u041F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u0430 \u043F\u043E\u0434 \u0446\u0435\u043B\u044C: \u0434\u043B\u044F \u043D\u043E\u0443\u0442\u0431\u0443\u043A\u043E\u0432 \u2014 \u043A\u043E\u0444\u0435\u0439\u043D\u0438 \u043F\u043E\u0442\u0438\u0448\u0435, \u043F\u043E\u0442\u0443\u0441\u043E\u0432\u0430\u0442\u044C\u0441\u044F \u2014 \u0431\u0430\u0440\u044B \u043F\u043E\u0448\u0443\u043C\u043D\u0435\u0435. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043E\u0434\u043D\u043E \u2014 \u0441\u0432\u043E\u0434\u043A\u0430 \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u0441\u0440\u0430\u0437\u0443.</i>

` : `\u{1F3AF} <b>\u0424\u043E\u0440\u043C\u0430\u0442, \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430 \u0438 \u0431\u044E\u0434\u0436\u0435\u0442</b>
<i>\u041E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438, \u0447\u0442\u043E \u0432\u0430\u043C \u0431\u043B\u0438\u0436\u0435 \u2014 \u0441\u0432\u043E\u0434\u043A\u0430 \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u0441\u0440\u0430\u0437\u0443.</i>

`) + `\u{1F4CD} <b>\u041E\u0442\u043A\u0443\u0434\u0430 \u0435\u0434\u0435\u0442\u0435?</b> \u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442, \u0441 \u043A\u0430\u043A\u043E\u0433\u043E \u043C\u0435\u0442\u0440\u043E \u0443\u0434\u043E\u0431\u043D\u043E, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 \xAB\u044F \u0441 \u041A\u0443\u0440\u0441\u043A\u043E\u0439\xBB. \u0417\u0430\u0442\u0435\u043C \xAB\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0443\xBB \u2014 \u043F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u0430 \u043F\u043E\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435.` + (v2 ? "" : `

\u{1F4B0} \u0411\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430: \u{1F4B8} ${PRICE_HINT[1]} \xB7 \u{1F4B0} ${PRICE_HINT[2]} \xB7 \u{1F48E} ${PRICE_HINT[3]}`),
          this.formatKb(r.id, place, v2)
        );
      }
      case "pg": {
        if (!isMember) return this.answer(cb.id, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435\u0441\u044C \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB", true);
        const place = r.place ?? {};
        const g = GOALS[b];
        if (!g || place.goal === b) {
          delete place.goal;
          place.format = null;
          place.vibe = null;
          place.kind = null;
        } else {
          place.goal = b;
          place.format = g.format;
          place.vibe = g.vibe;
          place.kind = g.kind;
        }
        if (!supportsCuisineFilter(place.kind)) delete place.cuisine;
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.setMarkup(chatId, msgId, this.formatKb(r.id, place, true));
        await this.answer(cb.id, place.goal ? `\u0426\u0435\u043B\u044C: ${g.label}` : void 0);
        return this.renderSummary(r.id);
      }
      case "pf":
      case "pv": {
        if (!isMember) return this.answer(cb.id, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435\u0441\u044C \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB", true);
        const place = r.place ?? {};
        if (kind === "pf") place.format = place.format === b ? null : b;
        else place.vibe = place.vibe === b ? null : b;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.setMarkup(chatId, msgId, this.formatKb(r.id, place, (await this.priceRule(r.id, place)).v2));
        await this.answer(cb.id);
        return this.renderSummary(r.id);
      }
      case "ts":
      case "vp":
      case "pn": {
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430 \u2014 \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043C\u043E\u0436\u043D\u043E \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \u0432 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435", true);
        const denied = await this.joinByVote(r, from, ps);
        if (denied) return this.answer(cb.id, denied, true);
        let option;
        if (kind === "ts") {
          const slot = r.proposed_slots?.[Number(b)];
          if (!slot) return this.answer(cb.id, "\u0412\u0430\u0440\u0438\u0430\u043D\u0442 \u0443\u0441\u0442\u0430\u0440\u0435\u043B \u2014 \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0435 \u0441\u0432\u043E\u0434\u043A\u0443", true);
          option = slotKey(slot);
        } else if (kind === "pn") option = "none";
        else {
          const [v] = await this.sql`select id from venues where id = ${Number(b)}`;
          if (!v) return this.answer(cb.id, "\u041C\u0435\u0441\u0442\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E", true);
          option = String(v.id);
        }
        const k = kind === "ts" ? "time" : "place";
        const on = await this.toggleVote(r, from, k, option);
        await this.event(kind === "ts" ? "slot_picked" : "place_confirmed", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { option, on } });
        if (kind === "pn" && on && !(r.place ?? {}).own) await this.askOwnPlace(chatId, r.id);
        if (await this.autoFinalize(r.id, from)) return this.answer(cb.id, "\u0412\u0441\u0435 \u043F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043B\u0438 \u2014 \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430");
        if (kind === "vp" && msgId !== r.summary_message_id) await this.showCarousel(r.id, Number(c ?? 0), msgId);
        await this.renderSummary(r.id);
        return this.answer(cb.id, on ? "\u0413\u043E\u043B\u043E\u0441 \u0443\u0447\u0442\u0451\u043D. \u041C\u043E\u0436\u043D\u043E \u043E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u0438 \u0434\u0440\u0443\u0433\u0438\u0435 \u0432\u0430\u0440\u0438\u0430\u043D\u0442\u044B" : "\u0413\u043E\u043B\u043E\u0441 \u0441\u043D\u044F\u0442");
      }
      case "fx": {
        if (r.status !== "collecting") return this.answer(cb.id, "\u0412\u0441\u0442\u0440\u0435\u0447\u0430 \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430", true);
        if (!isMember) return this.answer(cb.id, "\u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u043C\u043E\u0433\u0443\u0442 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u043E\u043F\u0440\u043E\u0441\u0430", true);
        if (r.picked_slot && (r.place ?? {}).step === "place") {
          if (!(await this.votes(r.id)).some((v) => v.kind === "place")) return this.answer(cb.id, "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u043C\u0435\u0441\u0442\u043E \u0432 \u043E\u043F\u0440\u043E\u0441\u0435 \u2014 \u0438\u043B\u0438 \xAB\u0420\u0435\u0448\u0438\u043C \u0441\u0430\u043C\u0438\xBB", true);
          await this.answer(cb.id, "\u041D\u0430\u0437\u043D\u0430\u0447\u0430\u044E \u0432\u0441\u0442\u0440\u0435\u0447\u0443");
          return this.finalizeByVotes(r.id, from);
        }
        const st = await this.voteState(r.id);
        if (!st.canFix) return this.answer(cb.id, "\u041D\u0443\u0436\u043D\u044B \u0433\u043E\u043B\u043E\u0441\u0430 \u0431\u043E\u043B\u044C\u0448\u0435 \u043F\u043E\u043B\u043E\u0432\u0438\u043D\u044B \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432", true);
        await this.answer(cb.id, "\u041D\u0430\u0437\u043D\u0430\u0447\u0430\u044E \u043F\u043E \u0433\u043E\u043B\u043E\u0441\u0430\u043C");
        return this.finalizeByVotes(r.id, from);
      }
      case "ed": {
        if (r.status !== "confirmed") return this.answer(cb.id, "\u042D\u0442\u043E \u0443\u0436\u0435 \u043D\u0435\u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E", true);
        if (!isMember) return this.answer(cb.id, "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u043C\u043E\u0433\u0443\u0442 \u0435\u0451 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438", true);
        await this.answer(cb.id, "\u0413\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043D\u0438\u0435 \u0441\u043D\u043E\u0432\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u043E");
        return this.reopen(r.id, from);
      }
      case "rs":
        await this.answer(cb.id);
        return this.sendTemp(chatId, r.id, this.remindText(r), this.remindKb(r));
      case "rn": {
        const days = Number(b);
        await this.sql`update rounds set remind_every_days = ${days} where id = ${r.id}`;
        await this.sql`update chats set remind_every_days = ${days} where id = ${m.chat_id}`;
        const [nr] = await this.sql`select * from rounds where id = ${r.id}`;
        await this.edit(chatId, msgId, this.remindText(nr), this.remindKb(nr));
        return this.answer(cb.id, "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E");
      }
      case "rd": {
        await this.sql`update rounds set day_reminder = ${b}, day_reminded_at = null where id = ${r.id}`;
        await this.sql`update chats set day_reminder = ${b} where id = ${m.chat_id}`;
        const [nr] = await this.sql`select * from rounds where id = ${r.id}`;
        if (msgId === nr.place?.card_id) await this.edit(chatId, msgId, await this.cardText(nr.id), this.cardKb(nr));
        else await this.edit(chatId, msgId, this.remindText(nr), this.remindKb(nr));
        return this.answer(cb.id, "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E");
      }
      case "rw": {
        const weekly = m.recurrence !== "weekly";
        await this.sql`update meetings set recurrence = ${weekly ? "weekly" : "once"}, status = ${weekly ? "active" : "done"} where id = ${m.id}`;
        await this.sql`update rounds set next_round_at = ${weekly && r.event_at ? addDays(new Date(r.event_at), 1) : null} where id = ${r.id}`;
        const [nr] = await this.sql`select * from rounds where id = ${r.id}`;
        await this.edit(chatId, msgId, await this.cardText(nr.id), this.cardKb(nr));
        return this.answer(cb.id, weekly ? "\u0427\u0435\u0440\u0435\u0437 \u043D\u0435\u0434\u0435\u043B\u044E \u0437\u0430\u043F\u0443\u0449\u0443 \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438" : "\u041F\u043E\u0432\u0442\u043E\u0440 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D");
      }
    }
    return this.answer(cb.id);
  }
  // ---------- отзывы о местах ----------
  async reviewText(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
    const rv = await this.sql`select name, place_score, vibe_score, comment from reviews where round_id = ${r.id} order by created_at`;
    const done = rv.filter((x) => x.place_score);
    return `\u{1F5D3} <b>\u041A\u0430\u043A \u043F\u0440\u043E\u0448\u043B\u0430 \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \xAB${esc2(m.title)}\xBB?</b>
\u{1F4CD} <b>${esc2(place.chosen_name ?? "")}</b>${r.confirmed_slot ? ` \xB7 ${slotText(ws(r), r.confirmed_slot, true)}` : ""}

<i>\u041E\u0446\u0435\u043D\u0438\u0442\u0435 \u043C\u0435\u0441\u0442\u043E \u0438 \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0443 \u2014 \u0442\u0430\u043A \u043C\u044B \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u043C \u0440\u0435\u0439\u0442\u0438\u043D\u0433 \u043E\u0442 \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439 \u0438 \u0442\u043E\u0447\u043D\u0435\u0435 \u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0443\u0435\u043C \u043C\u0435\u0441\u0442\u0430. \u0427\u0442\u043E \u043F\u043E\u043D\u0440\u0430\u0432\u0438\u043B\u043E\u0441\u044C \u0438\u043B\u0438 \u043D\u0435\u0442 \u2014 \u043D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u043E\u0442\u0432\u0435\u0442\u043E\u043C \u043D\u0430 \u044D\u0442\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435.</i>

\u041E\u0446\u0435\u043D\u0438\u043B\u0438: <b>${done.length} \u0438\u0437 ${ps.length}</b>${done.length ? ` \xB7 ${done.map((x) => esc2(x.name)).join(", ")}` : ""}` + (rv.some((x) => x.comment) ? `
\u{1F4AC} \u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0435\u0432: ${rv.filter((x) => x.comment).length}` : "");
  }
  reviewKb(roundId) {
    const row = (k) => [1, 2, 3, 4, 5].map((n) => ({ text: `${n} \u2605`, callback_data: `rv:${roundId}:${k}:${n}` }));
    return { reply_markup: { inline_keyboard: [
      [{ text: "\u{1F4CD} \u041C\u0435\u0441\u0442\u043E", callback_data: "noop" }],
      row("p"),
      [{ text: "\u2728 \u0410\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430", callback_data: "noop" }],
      row("a")
    ] } };
  }
  // deno-lint-ignore no-explicit-any
  async saveComment(r, from, text, messageId) {
    const venueId2 = Number((r.place ?? {}).chosen);
    if (!venueId2) return;
    const ps = await this.participants(r.id);
    const voted = (await this.votes(r.id)).some((v2) => v2.user_id === from.id);
    if (!voted && !ps.some((p) => p.user_id === from.id && p.status !== "no")) return;
    const [prev] = await this.sql`select comment, place_score from reviews where round_id = ${r.id} and user_id = ${from.id}`;
    const comment = [prev?.comment, text.trim()].filter(Boolean).join("\n").slice(0, 2e3);
    const [v] = await this.sql`select name from venues where id = ${venueId2}`;
    const an = await this.classifyReview(v?.name ?? "", comment, prev?.place_score ?? null);
    await this.sql`insert into reviews (round_id, venue_id, chat_id, user_id, name, comment, sentiment, issue, tags, summary, via, is_test, created_at, updated_at)
      values (${r.id}, ${venueId2}, ${(await this.roundCtx(r.id)).m.chat_id}, ${from.id}, ${nameOf(from)}, ${comment}, ${an.sentiment}, ${an.issue}, ${an.tags}, ${an.summary}, ${an.via}, ${r.is_test}, ${this.now()}, ${this.now()})
      on conflict (round_id, user_id) do update set comment = excluded.comment, sentiment = excluded.sentiment, issue = excluded.issue,
        tags = excluded.tags, summary = excluded.summary, via = excluded.via, updated_at = excluded.updated_at`;
    await this.event("review_comment", { round: r.id, meeting: r.meeting_id, user: from.id, test: r.is_test, props: { venue: venueId2, issue: an.issue, sentiment: an.sentiment, via: an.via } });
    const { m } = await this.roundCtx(r.id);
    await this.tg("setMessageReaction", { chat_id: m.chat_id, message_id: messageId, reaction: [{ type: "emoji", emoji: "\u{1F64F}" }] }).catch(() => null);
    await this.moderate(venueId2);
    if (r.review_message_id) await this.edit(m.chat_id, r.review_message_id, await this.reviewText(r.id), this.reviewKb(r.id));
  }
  /** Разбор комментария: тон, разовый ли это случай или системная проблема места, короткая выжимка. */
  async classifyReview(venue, comment, score) {
    if (this.env.llm) {
      try {
        const x = await llmReview(this.env.llm, venue, comment, score);
        if (x) return { ...x, via: "llm" };
      } catch (e) {
        console.error("llm review failed", e);
      }
    }
    const t = comment.toLowerCase().replace(/ё/g, "\u0435");
    const neg = /(не понрав|ужас|плохо|грязн|шумн|тесн|дорог|невкусн|душн|долго|хамил|грубо|не советую|не рекоменд|разочар|холодн)/.test(t) || score != null && score <= 2;
    const pos = !neg && /(понрав|отлично|классн|супер|уютн|вкусн|рекоменд|хорош|прекрасн|атмосферн)/.test(t);
    const oneOff = /(официант|в этот (раз|день)|сегодня|вчера|случайно|не повезло|сломал|забыли|перепутали|отключили|разово|форс-мажор|чп)/.test(t);
    const systemic = /(всегда|постоянно|в принципе|в целом|шумно|тесно|грязно|дорого|невкусно|душно|не для|не подходит|не рекоменд|не советую)/.test(t);
    const tags = ["\u0448\u0443\u043C\u043D\u043E", "\u0442\u0435\u0441\u043D\u043E", "\u0434\u043E\u0440\u043E\u0433\u043E", "\u0432\u043A\u0443\u0441\u043D\u043E", "\u0443\u044E\u0442\u043D\u043E", "\u043E\u0431\u0441\u043B\u0443\u0436\u0438\u0432\u0430\u043D\u0438\u0435", "\u0447\u0438\u0441\u0442\u043E"].filter((k) => k === "\u043E\u0431\u0441\u043B\u0443\u0436\u0438\u0432\u0430\u043D\u0438\u0435" ? /(официант|обслуж|персонал|бариста)/.test(t) : t.includes(k.slice(0, 5)));
    return {
      sentiment: neg ? "negative" : pos ? "positive" : "neutral",
      issue: !neg ? "none" : oneOff && !systemic ? "one_off" : "systemic",
      tags,
      summary: comment.replace(/\s+/g, " ").slice(0, 140),
      via: "text"
    };
  }
  /**
   * Модерация места по отзывам. Жалоба — оценка 1–2. Разовые случаи (официант, ЧП) в счёт не идут.
   * Жалобы от 1–2 компаний → «на проверке» (ниже в выдаче). От 3 разных компаний или 5 жалоб от 2+ компаний → место скрыто.
   */
  async moderate(venueId2) {
    const [rt] = await this.sql`select * from venue_ratings where venue_id = ${venueId2}`;
    const [v] = await this.sql`select id, name, moderation from venues where id = ${venueId2}`;
    if (!v || v.moderation === "hidden") return;
    const cg = rt?.complaint_groups ?? 0, all = rt?.complaints ?? 0;
    let next = "ok", note = null;
    if (cg >= 3 || all >= 5 && cg >= 2) {
      next = "hidden";
      const tags = (await this.sql`select distinct unnest(tags) t from reviews where venue_id = ${venueId2} and place_score <= 2 and coalesce(issue, 'systemic') <> 'one_off'`).map((x) => x.t);
      note = `\u0421\u043A\u0440\u044B\u0442\u043E \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438: \u0441\u0438\u0441\u0442\u0435\u043C\u043D\u044B\u0435 \u0436\u0430\u043B\u043E\u0431\u044B \u043E\u0442 ${cg} ${plural(cg, "\u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438", "\u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0439", "\u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0439")}${tags.length ? ` (${tags.join(", ")})` : ""}`;
    } else if (cg >= 1) {
      next = "watch";
      note = `\u041D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0435: \u0436\u0430\u043B\u043E\u0431\u044B \u043E\u0442 ${cg} ${plural(cg, "\u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0438", "\u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0439", "\u043A\u043E\u043C\u043F\u0430\u043D\u0438\u0439")}`;
    }
    if (next === v.moderation && next === "ok") return;
    await this.sql`update venues set moderation = ${next}, moderation_note = ${note}, is_active = ${next !== "hidden"} where id = ${venueId2}`;
    if (next !== v.moderation) await this.event(next === "hidden" ? "venue_hidden" : "venue_moderation", { props: { venue: venueId2, name: v.name, to: next, note } });
  }
  /** Учитываем оценки наших пользователей: хорошие места выше, места «на проверке» ниже. */
  async withRatings(ranked) {
    if (!ranked.length) return ranked;
    const rt = await this.sql`select venue_id, n, place from venue_ratings`;
    const mod = await this.sql`select id, moderation from venues where moderation <> 'ok'`;
    const by = new Map(rt.map((x) => [x.venue_id, x]));
    const watch = new Set(mod.filter((x) => x.moderation === "watch").map((x) => x.id));
    const adj = (x) => {
      const q = by.get(x.venue.id);
      const bonus = q?.n ? (Number(q.place) - 3) * 1.5 * Math.min(1, q.n / 3) : 0;
      return x.score - bonus + (watch.has(x.venue.id) ? 3 : 0);
    };
    return [...ranked].sort((a, b) => adj(a) - adj(b));
  }
  // ---------- голосование за время и место ----------
  async votes(roundId) {
    return await this.sql`select user_id, name, kind, option from votes where round_id = ${roundId} order by created_at`;
  }
  /** Голосовать может любой в чате: кто не отмечался в опросе — становится участником («Иду»). */
  // deno-lint-ignore no-explicit-any
  async joinByVote(r, from, ps) {
    const me = ps.find((p) => p.user_id === from.id);
    if (me?.status === "no") return "\u0412\u044B \u043E\u0442\u043C\u0435\u0442\u0438\u043B\u0438 \xAB\u041D\u0435 \u0441\u043C\u043E\u0433\u0443\xBB. \u041F\u0435\u0440\u0435\u0433\u043E\u043B\u043E\u0441\u0443\u0439\u0442\u0435 \u0432 \u043E\u043F\u0440\u043E\u0441\u0435, \u0435\u0441\u043B\u0438 \u043F\u043B\u0430\u043D\u044B \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438\u0441\u044C";
    if (me) return null;
    await this.sql`insert into participants (round_id, user_id, name, status, is_test, updated_at, via)
      values (${r.id}, ${from.id}, ${nameOf(from)}, 'going', ${r.is_test}, ${this.now()}, 'vote') on conflict (round_id, user_id) do nothing`;
    const { m } = await this.roundCtx(r.id);
    if (r.pin_message_id) await this.edit(m.chat_id, r.pin_message_id, await this.plashkaText(r.id)).catch(() => null);
    return null;
  }
  /** Нажал — голос учтён, нажал ещё раз — снят. Атомарно: параллельные нажатия не мешают друг другу. */
  // deno-lint-ignore no-explicit-any
  async toggleVote(r, from, kind, option) {
    const del = await this.sql`delete from votes where round_id = ${r.id} and user_id = ${from.id} and kind = ${kind} and option = ${option} returning 1`;
    if (del.length) return false;
    await this.sql`insert into votes (round_id, user_id, name, kind, option, is_test) values (${r.id}, ${from.id}, ${nameOf(from)}, ${kind}, ${option}, ${r.is_test})
      on conflict do nothing`;
    return true;
  }
  async voteState(roundId) {
    const ps = (await this.participants(roundId)).filter((p) => p.status !== "no");
    const vs = await this.votes(roundId);
    const [rr] = await this.sql`select proposed_slots from rounds where id = ${roundId}`;
    const keys = new Set((rr?.proposed_slots ?? []).map(slotKey));
    const t = new Set(vs.filter((v) => v.kind === "time" && keys.has(v.option)).map((v) => v.user_id));
    const pl = new Set(vs.filter((v) => v.kind === "place").map((v) => v.user_id));
    const active = ps.length;
    const votedTime = ps.filter((p) => t.has(p.user_id)).length;
    const votedBoth = ps.filter((p) => t.has(p.user_id) && pl.has(p.user_id)).length;
    return { active, votedTime, votedBoth, all: active > 0 && votedBoth === active, canFix: active > 0 && votedTime * 2 > active };
  }
  async autoFinalize(roundId, from) {
    const st = await this.voteState(roundId);
    if (!st.all) return false;
    return await this.finalizeByVotes(roundId, from);
  }
  /** Победитель — вариант с наибольшим числом голосов; при равенстве — тот, что выше в сводке. */
  // deno-lint-ignore no-explicit-any
  async finalizeByVotes(roundId, from) {
    const { r } = await this.roundCtx(roundId);
    const slots = r.proposed_slots ?? [];
    const vs = await this.votes(r.id);
    const vt = tally(vs, "time"), vpl = tally(vs, "place");
    const slot = r.picked_slot && (r.place ?? {}).step === "place" ? { s: r.picked_slot, i: 0, n: 1 } : [...slots].map((s, i) => ({ s, i, n: vt.get(slotKey(s))?.length ?? 0 })).sort((a, b) => b.n - a.n || a.i - b.i)[0];
    if (!slot || !slot.n) return false;
    const place = r.place ?? {};
    const order = [...(place.ranked ?? []).map(String), "none"];
    const top = [...vpl.entries()].sort((a, b) => b[1].length - a[1].length || (order.indexOf(a[0]) + 999) % 999 - (order.indexOf(b[0]) + 999) % 999)[0];
    if (top && top[0] !== "none") {
      const [v] = await this.sql`select * from venues where id = ${Number(top[0])}`;
      if (v) {
        place.chosen = v.id;
        place.chosen_name = `${v.name}, \u043C. ${v.metro}`;
        place.chosen_url = yandexMapsUrl(v);
        place.chosen_title = v.name;
        place.chosen_addr = [v.address, v.metro ? `\u043C. ${v.metro}` : ""].filter(Boolean).join(" \xB7 ");
        place.chosen_route = v.lat && v.lng ? `https://yandex.ru/maps/?rtext=~${v.lat},${v.lng}&rtt=mt` : yandexMapsUrl(v);
      }
    } else {
      place.chosen = "none";
      place.chosen_name = null;
      place.chosen_url = null;
      place.chosen_title = null;
      place.chosen_addr = null;
      place.chosen_route = null;
    }
    const st = await this.voteState(r.id);
    if (place.step === "place") {
      const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
      const pv = new Set(vs.filter((v) => v.kind === "place").map((v) => v.user_id));
      const n = ps.filter((p) => pv.has(p.user_id)).length;
      place.decided = n === ps.length ? `\u0420\u0435\u0448\u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043D\u0438\u0435\u043C: \u043F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043B\u0438 \u0432\u0441\u0435 ${n}.` : `\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u043E \u043F\u043E \u0433\u043E\u043B\u043E\u0441\u0430\u043C: ${n} \u0438\u0437 ${ps.length}${from ? ` \xB7 \u043D\u0430\u0436\u0430\u043B(\u0430) ${nameOf(from)}` : ""}.`;
    } else place.decided = st.all ? `\u0420\u0435\u0448\u0438\u043B\u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043D\u0438\u0435\u043C: \u043F\u0440\u043E\u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043B\u0438 \u0432\u0441\u0435 ${st.active}.` : `\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u043E \u043F\u043E \u0433\u043E\u043B\u043E\u0441\u0430\u043C: ${st.votedTime} \u0438\u0437 ${st.active}${from ? ` \xB7 \u043D\u0430\u0436\u0430\u043B(\u0430) ${nameOf(from)}` : ""}.`;
    await this.sql`update rounds set picked_slot = ${this.sql.json(slot.s)}, place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.finalize(r.id, from);
    return true;
  }
  /** Пересобрать назначенную встречу: голоса сохраняются, их можно поменять. */
  // deno-lint-ignore no-explicit-any
  async reopen(roundId, from) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const cardId = place.card_id;
    for (const k of ["chosen", "chosen_name", "chosen_url", "chosen_title", "chosen_addr", "chosen_route", "card_id", "decided"]) delete place[k];
    const [upd] = await this.sql`update rounds set status = 'collecting', confirmed_slot = null, confirmed_at = null, event_at = null, picked_slot = null,
      day_reminded_at = null, next_round_at = null, place = ${this.sql.json(place)} where id = ${r.id} and status = 'confirmed' returning id`;
    if (!upd) return;
    await this.sql`update meetings set status = 'active' where id = ${m.id}`;
    if (cardId) {
      await this.tg("unpinChatMessage", { chat_id: m.chat_id, message_id: cardId }).catch(() => null);
      await this.del(m.chat_id, cardId);
    }
    await this.event("meeting_reopened", { chat: m.chat_id, meeting: m.id, round: r.id, user: from?.id, test: r.is_test });
    await this.sendTemp(m.chat_id, r.id, `\u270F\uFE0F <b>${esc2(nameOf(from))}</b> \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0435\u0442 \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u2014 \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u043C \u0437\u0430\u043D\u043E\u0432\u043E, \u043D\u0430\u0447\u0438\u043D\u0430\u044F \u0441\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u0438.`);
    const pin = await this.send(m.chat_id, await this.plashkaText(r.id));
    await this.sql`update rounds set pin_message_id = ${pin.message_id}, summary_message_id = null where id = ${r.id}`;
    await this.tg("pinChatMessage", { chat_id: m.chat_id, message_id: pin.message_id, disable_notification: true }).catch(() => null);
    await this.timeStep(r.id);
  }
  // ---------- бюджет каждого участника (индивидуальный проект — Анна) ----------
  /** Версия с доработкой включена? В учебном чате её можно выключить (/budgetmode), чтобы показать «как было». */
  // deno-lint-ignore no-explicit-any
  async priceRule(roundId, place) {
    const [x] = await this.sql`select c.budget_v2 from rounds r join meetings m on m.id = r.meeting_id join chats c on c.id = m.chat_id where r.id = ${roundId}`;
    if (x && x.budget_v2 === false) return { v2: false, exact: place.price ?? null, cap: null };
    return { v2: true, exact: null, cap: await this.effectiveBudget(roundId, place) };
  }
  /** Верхняя граница цены: платит организатор — бюджет мероприятия; каждый за себя — самый осторожный из личных бюджетов. null — без ограничения. */
  // deno-lint-ignore no-explicit-any
  async effectiveBudget(roundId, place) {
    if (place.payer === "org") return place.org_budget ? Number(place.org_budget) : null;
    const [x] = await this.sql`select min(level) filter (where level > 0) as lv from budgets where round_id = ${roundId}`;
    return x?.lv ? Number(x.lv) : null;
  }
  // deno-lint-ignore no-explicit-any
  async budgetInfo(r) {
    const place = r.place ?? {};
    const { v2 } = await this.priceRule(r.id, place);
    const [n] = await this.sql`select count(*)::int as n from budgets where round_id = ${r.id}`;
    return { v2, work: place.payer === "org", any: (n?.n ?? 0) > 0, org: place.org_budget ?? null };
  }
  /** Бюджет мероприятия — организатору в личный чат. Сначала пишем ему сами (работает, если он уже запускал бота);
   *  если нельзя — в группе короткая кнопка-ссылка без сумм (ссылка в ответе на кнопку открывается не во всех клиентах). */
  async openOrgBudget(cbId, roundId, userId, groupChatId) {
    const { r } = await this.roundCtx(roundId);
    const dm = await this.send(userId, await this.orgBudgetText(roundId), this.orgBudgetKb(roundId, r.place ?? {})).catch(() => null);
    if (dm?.message_id) return this.answer(cbId, "\u0411\u044E\u0434\u0436\u0435\u0442 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \u2014 \u0432 \u043B\u0438\u0447\u043D\u043E\u043C \u0447\u0430\u0442\u0435 \u0441 \u0431\u043E\u0442\u043E\u043C. \u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0435\u0433\u043E \u043D\u0435 \u0432\u0438\u0434\u044F\u0442.", true);
    await this.answer(cbId);
    return this.sendTemp(
      groupChatId,
      roundId,
      "\u{1F465} \u0411\u044E\u0434\u0436\u0435\u0442 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \u0437\u0430\u0434\u0430\u0451\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u2014 \u0432 \u043B\u0438\u0447\u043D\u043E\u043C \u0447\u0430\u0442\u0435 \u0441 \u0431\u043E\u0442\u043E\u043C.",
      { reply_markup: { inline_keyboard: [[{ text: "\u270F\uFE0F \u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043B\u0438\u0447\u043D\u044B\u0439 \u0447\u0430\u0442", url: await this.budgetLink(roundId) }]] } }
    );
  }
  /** Ссылка в личный чат с ботом: там организатор задаёт бюджет мероприятия, участники этого не видят */
  async budgetLink(roundId) {
    return `https://t.me/${(await this.getMe()).username}?start=bud_${roundId.replace(/-/g, "")}`;
  }
  budgetMenuText() {
    return `\u270F\uFE0F <b>\u0411\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430</b>
<i>\u041A\u0442\u043E \u043F\u043B\u0430\u0442\u0438\u0442 \u2014 \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440 \u0432\u0441\u0442\u0440\u0435\u0447\u0438.</i>

\u041A\u0430\u0436\u0434\u044B\u0439 \u0437\u0430 \u0441\u0435\u0431\u044F: \u043E\u0442\u043C\u0435\u0442\u044C\u0442\u0435 \u0441\u0432\u043E\u0439 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u044B\u0439 \u0431\u044E\u0434\u0436\u0435\u0442. \u0412\u044B\u0431\u043E\u0440 \u0432\u0438\u0434\u0438\u0442\u0435 \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u044B, \u0432 \u0447\u0430\u0442\u0435 \u043E\u043D \u043D\u0435 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F. \u041F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u043E\u0434\u043E\u0439\u0434\u0443\u0442 \u0432\u0441\u0435\u043C.`;
  }
  // deno-lint-ignore no-explicit-any
  budgetMenuKb(roundId, place) {
    return this.kb([
      [["\u2713 \u041A\u0430\u0436\u0434\u044B\u0439 \u0437\u0430 \u0441\u0435\u0431\u044F", `bp:${roundId}:each`], ["\u041F\u043B\u0430\u0442\u0438\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440", `bp:${roundId}:org`]],
      [["\u2014 \u043C\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \xB7 \u0432\u0438\u0434\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u043C\u043D\u0435 \u2014", "noop"]],
      [["\u0434\u043E 1000 \u20BD", `bq:${roundId}:1`], ["\u0434\u043E 2500 \u20BD", `bq:${roundId}:2`]],
      [["\u043E\u0442 2500 \u20BD", `bq:${roundId}:3`], ["\u0411\u0435\u0437 \u0440\u0430\u0437\u043D\u0438\u0446\u044B", `bq:${roundId}:0`]]
    ]);
    void place;
  }
  /** Личный чат организатора: бюджет мероприятия на человека и пересчёт на всех, кто идёт */
  async orgBudgetText(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const going = (await this.participants(r.id)).filter((p) => p.status === "going").length;
    const per = { 1: 1e3, 2: 2500, 3: 2500 };
    const lv = place.org_budget;
    const now = lv == null ? "\u043D\u0435 \u0437\u0430\u0434\u0430\u043D" : lv === 0 ? "\u0431\u0435\u0437 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0439" : `${BUDGET_LEVELS[lv]} \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430` + (going ? ` \xB7 \u0438\u0434\u0443\u0442 ${going} \xB7 ${lv === 3 ? "\u043E\u0442" : "\u0434\u043E"} ~${(per[lv] * going).toLocaleString("ru-RU")} \u20BD \u043D\u0430 \u0432\u0441\u0435\u0445` : "");
    return `\u{1F465} <b>\u0411\u044E\u0434\u0436\u0435\u0442 \u043C\u0435\u0440\u043E\u043F\u0440\u0438\u044F\u0442\u0438\u044F \xB7 \xAB${esc2(m.title)}\xBB</b>
<i>\u041F\u043B\u0430\u0442\u0438\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440. \u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0432 \u0447\u0430\u0442\u0435 \u044D\u0442\u0443 \u0441\u0443\u043C\u043C\u0443 \u043D\u0435 \u0432\u0438\u0434\u044F\u0442 \u2014 \u0432 \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0435 \u0431\u0443\u0434\u0443\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0435 \u043C\u0435\u0441\u0442\u0430.</i>

\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0431\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 \u2014 \u044F \u043F\u0435\u0440\u0435\u0441\u0447\u0438\u0442\u0430\u044E \u0435\u0433\u043E \u043D\u0430 \u0432\u0441\u0435\u0445, \u043A\u0442\u043E \u0438\u0434\u0451\u0442.

\u0421\u0435\u0439\u0447\u0430\u0441: <b>${now}</b>`;
  }
  // deno-lint-ignore no-explicit-any
  orgBudgetKb(roundId, place) {
    const mark = (on, t) => (on ? "\u2713 " : "") + t;
    return this.kb([
      [[mark(place.org_budget === 1, "\u0434\u043E 1000 \u20BD \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430"), `bo:${roundId}:1`]],
      [[mark(place.org_budget === 2, "\u0434\u043E 2500 \u20BD \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430"), `bo:${roundId}:2`]],
      [[mark(place.org_budget === 3, "\u043E\u0442 2500 \u20BD \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430"), `bo:${roundId}:3`]],
      [[mark(place.org_budget === 0, "\u0411\u0435\u0437 \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u0439"), `bo:${roundId}:0`]],
      [["\u041D\u0435\u0442, \u043A\u0430\u0436\u0434\u044B\u0439 \u043F\u043B\u0430\u0442\u0438\u0442 \u0437\u0430 \u0441\u0435\u0431\u044F", `bp:${roundId}:each`]]
    ]);
  }
  quietBudgetText(beforePlaces, going = 0) {
    return `\u270F\uFE0F <b>${beforePlaces ? "\u041F\u0435\u0440\u0435\u0434 \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u043E\u0439: \u043A\u0430\u043A\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430 \u0432\u0430\u043C \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u0435\u043D?" : "\u0412\u0430\u0448 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u044B\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0447\u0435\u043B\u043E\u0432\u0435\u043A\u0430"}</b>
<i>\u0412\u044B\u0431\u043E\u0440 \u0432\u0438\u0434\u0438\u0442\u0435 \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u044B \u2014 \u0432 \u0447\u0430\u0442\u0435 \u043E\u043D \u043D\u0435 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F. \u041F\u043E\u0434\u0431\u0435\u0440\u0443 \u043C\u0435\u0441\u0442\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u043E\u0434\u043E\u0439\u0434\u0443\u0442 \u0432\u0441\u0435\u043C.</i>` + (going > 0 && going <= 3 ? `

<i>\u0412\u0430\u0441 \u043F\u043E\u043A\u0430 ${going} \u2014 \u043F\u043E \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0435 \u043C\u043E\u0433\u0443\u0442 \u0434\u043E\u0433\u0430\u0434\u0430\u0442\u044C\u0441\u044F, \u0447\u0435\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u0441\u043A\u0440\u043E\u043C\u043D\u0435\u0435. \u041D\u0435 \u0445\u043E\u0442\u0438\u0442\u0435 \u2014 \xAB\u0411\u0435\u0437 \u0440\u0430\u0437\u043D\u0438\u0446\u044B\xBB.</i>` : "");
  }
  quietBudgetKb(roundId, beforePlaces, hasPrev = false) {
    const go = beforePlaces ? ":go" : "";
    return this.kb([
      [["\u0434\u043E 1000 \u20BD", `bq:${roundId}:1${go}`], ["\u0434\u043E 2500 \u20BD", `bq:${roundId}:2${go}`]],
      [["\u043E\u0442 2500 \u20BD", `bq:${roundId}:3${go}`], ["\u0411\u0435\u0437 \u0440\u0430\u0437\u043D\u0438\u0446\u044B", `bq:${roundId}:0${go}`]],
      ...hasPrev ? [[["\u041A\u0430\u043A \u0432 \u043F\u0440\u043E\u0448\u043B\u044B\u0439 \u0440\u0430\u0437", `bl:${roundId}${go}`]]] : [],
      ...beforePlaces ? [[["\u041F\u043B\u0430\u0447\u0443 \u0437\u0430 \u0432\u0441\u0435\u0445 \xB7 \u0434\u043B\u044F \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0442\u043E\u0440\u0430", `bp:${roundId}:org:go`]], [["\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043C\u0435\u0441\u0442\u0430 \u0431\u0435\u0437 \u044D\u0442\u043E\u0433\u043E", `vc:${roundId}:0:s`]]] : []
    ]);
  }
  formatKb(roundId, place, v2 = false) {
    const mark = (on, t) => (on ? "\u2713 " : "") + t;
    if (v2) return this.kb([
      ...Object.entries(GOALS).map(([k, g]) => [[mark(place.goal === k, g.label), `pg:${roundId}:${k}`]]),
      [["\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0443", `co:${roundId}`], ["\u{1F4CD} \u0421\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u043C\u0435\u0441\u0442\u0430", `vc:${roundId}:0`]]
    ]);
    const bare = (t) => v2 ? t.replace(/^\S+\s+/, "") : t;
    return this.kb([
      ...v2 ? [[["\u2014 \u0444\u043E\u0440\u043C\u0430\u0442 \u2014", "noop"]]] : [],
      Object.entries(FORMATS).map(([k, t]) => [mark(place.format === k, bare(t)), `pf:${roundId}:${k}`]),
      ...v2 ? [[["\u2014 \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430 \u2014", "noop"]]] : [],
      Object.entries(VIBES).slice(0, 2).map(([k, t]) => [mark(place.vibe === k, bare(t)), `pv:${roundId}:${k}`]),
      Object.entries(VIBES).slice(2).map(([k, t]) => [mark(place.vibe === k, bare(t)), `pv:${roundId}:${k}`]),
      ...v2 ? [] : [Object.entries(PRICES).map(([k, t]) => [mark(String(place.price ?? "") === k, t), `pq:${roundId}:${k}`])],
      [["\u{1F504} \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0443", `co:${roundId}`], ["\u{1F4CD} \u0421\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u043C\u0435\u0441\u0442\u0430", `vc:${roundId}:0`]]
    ]);
  }
  // ---------- напоминания ----------
  // deno-lint-ignore no-explicit-any
  remindText(r) {
    const every = r.remind_every_days === 0 ? "\u043D\u0435 \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u044E" : r.remind_every_days === 1 ? "\u0440\u0430\u0437 \u0432 \u0434\u0435\u043D\u044C" : `\u0440\u0430\u0437 \u0432 ${r.remind_every_days} \u0434\u043D\u044F`;
    const day = { morning: "\u0443\u0442\u0440\u043E\u043C \u0432 \u0434\u0435\u043D\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438", day_before: "\u0437\u0430 \u0434\u0435\u043D\u044C, \u0432\u0435\u0447\u0435\u0440\u043E\u043C", "2h": "\u0437\u0430 2 \u0447\u0430\u0441\u0430", off: "\u043D\u0435 \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u044E" }[r.day_reminder];
    return `\u{1F514} <b>\u041D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u044F</b>
<i>\u0414\u043E \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0451\u043D\u043D\u043E\u0441\u0442\u0438:</i> <b>${every}</b>${r.remind_every_days === 0 ? "" : ` \xB7 \u0432 ${r.remind_hour ?? 12}:00`}
<i>\u041E \u0432\u0441\u0442\u0440\u0435\u0447\u0435:</i> <b>${day}</b>`;
  }
  // deno-lint-ignore no-explicit-any
  remindKb(r) {
    const mk = (on, t) => (on ? "\u2713 " : "") + t;
    return this.kb([
      [[mk(r.remind_every_days === 1, "\u041A\u0430\u0436\u0434\u044B\u0439 \u0434\u0435\u043D\u044C"), `rn:${r.id}:1`], [mk(r.remind_every_days === 2, "\u0420\u0430\u0437 \u0432 2 \u0434\u043D\u044F"), `rn:${r.id}:2`], [mk(r.remind_every_days === 0, "\u041D\u0435 \u043D\u0430\u0434\u043E"), `rn:${r.id}:0`]],
      [[mk(r.day_reminder === "morning", "\u0423\u0442\u0440\u043E\u043C \u0432 \u0434\u0435\u043D\u044C"), `rd:${r.id}:morning`], [mk(r.day_reminder === "day_before", "\u0417\u0430 \u0434\u0435\u043D\u044C"), `rd:${r.id}:day_before`]],
      [[mk(r.day_reminder === "2h", "\u0417\u0430 2 \u0447\u0430\u0441\u0430"), `rd:${r.id}:2h`], [mk(r.day_reminder === "off", "\u041E \u0432\u0441\u0442\u0440\u0435\u0447\u0435 \u043D\u0435 \u043D\u0430\u0434\u043E"), `rd:${r.id}:off`]]
    ]);
  }
  // ---------- фиксация ----------
  // deno-lint-ignore no-explicit-any
  async finalize(roundId, from) {
    const { r, m } = await this.roundCtx(roundId);
    const slot = r.picked_slot;
    const date = dateForDow(ws(r), slot.dow);
    const x = msk(date);
    const eventAt = new Date(Date.UTC(x.y, x.m, x.d, 0, 0) + (slot.start - TZ_OFFSET_MIN) * 6e4);
    const [upd] = await this.sql`update rounds set status = 'confirmed', confirmed_slot = ${this.sql.json(slot)}, confirmed_at = ${this.now()},
      event_at = ${eventAt} where id = ${r.id} and status = 'collecting' returning *`;
    if (!upd) return;
    if (m.recurrence !== "weekly") await this.sql`update meetings set status = 'done' where id = ${m.id}`;
    else await this.sql`update rounds set next_round_at = ${addDays(eventAt, 1)} where id = ${r.id}`;
    await this.event("slot_confirmed", { chat: m.chat_id, meeting: m.id, round: r.id, user: from?.id, test: r.is_test, props: { slot, place: r.place?.chosen_name ?? null } });
    {
      const pl = r.place ?? {};
      await this.dropStep(m.chat_id, pl);
      delete pl.step;
      await this.sql`update rounds set place = ${this.sql.json(pl)} where id = ${r.id}`;
      const car = await this.session(`car:${r.id}`);
      if (car?.id) {
        await this.del(m.chat_id, car.id);
        await this.dropSession(`car:${r.id}`);
      }
    }
    if (r.summary_message_id) await this.del(m.chat_id, r.summary_message_id);
    if (r.pin_message_id) {
      await this.tg("unpinChatMessage", { chat_id: m.chat_id, message_id: r.pin_message_id }).catch(() => null);
      await this.del(m.chat_id, r.pin_message_id);
    }
    if (r.poll_message_id) await this.del(m.chat_id, r.poll_message_id);
    await this.cleanup(m.chat_id, r.id);
    await this.sql`delete from chat_log where round_id = ${r.id}`;
    const [fresh] = await this.sql`select * from rounds where id = ${r.id}`;
    fresh.place = { ...fresh.place ?? {}, ics_sig: await linkSig(this.env.webhookSecret, r.id) };
    if (this.env.google) fresh.place = { ...fresh.place ?? {}, gcal_sig: await linkSig(this.env.webhookSecret, r.id) };
    const card = await this.send(m.chat_id, await this.cardText(r.id), this.cardKb(fresh));
    fresh.place = { ...fresh.place ?? {}, card_id: card.message_id };
    await this.sql`update rounds set place = ${this.sql.json(fresh.place)} where id = ${r.id}`;
    await this.tg("pinChatMessage", { chat_id: m.chat_id, message_id: card.message_id, disable_notification: true }).catch(() => null);
  }
  async cardText(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    const slot = r.confirmed_slot ?? r.picked_slot;
    const ps = await this.participants(r.id);
    const place = r.place ?? {};
    const day = { morning: "\u0443\u0442\u0440\u043E\u043C \u0432 \u0434\u0435\u043D\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438", day_before: "\u043D\u0430\u043A\u0430\u043D\u0443\u043D\u0435 \u0432\u0435\u0447\u0435\u0440\u043E\u043C", "2h": "\u0437\u0430 2 \u0447\u0430\u0441\u0430", off: "\u043D\u0435 \u0431\u0443\u0434\u0443" }[r.day_reminder];
    const going = ps.filter((p) => p.status === "going").map((p) => esc2(p.name));
    const maybe = ps.filter((p) => p.status === "maybe").map((p) => esc2(p.name));
    return `\u{1F389} <b>\xAB${esc2(m.title)}\xBB \xB7 \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430</b>

\u{1F5D3} <b>${slotText(ws(r), slot, true)}</b>
` + (place.chosen && place.chosen !== "none" ? place.chosen_title ? `\u{1F4CD} <b>${esc2(place.chosen_title)}</b>
${place.chosen_addr ? `${esc2(place.chosen_addr)}
` : ""}\u{1F9ED} <a href="${esc2(place.chosen_route ?? place.chosen_url ?? "")}">\u041C\u0430\u0440\u0448\u0440\u0443\u0442 \u0432 \u042F\u043D\u0434\u0435\u043A\u0441 \u041A\u0430\u0440\u0442\u0430\u0445</a>${place.chosen_url && place.chosen_url !== place.chosen_route ? ` \xB7 <a href="${esc2(place.chosen_url)}">\u043C\u0435\u0441\u0442\u043E \u043D\u0430 \u043A\u0430\u0440\u0442\u0435</a>` : ""}
` : `\u{1F4CD} <b>${esc2(place.chosen_name)}</b>${place.chosen_url ? ` \xB7 <a href="${place.chosen_url}">\u043C\u0430\u0440\u0448\u0440\u0443\u0442</a>` : ""}
` : "") + (place.chosen === "none" && place.own ? `\u{1F4CD} <b>${esc2(place.own)}</b>
` : "") + await this.chosenCheck(r) + (going.length ? `\u{1F465} ${going.join(", ")}${maybe.length ? ` <i>+ \u043F\u043E\u0434 \u0432\u043E\u043F\u0440\u043E\u0441\u043E\u043C: ${maybe.join(", ")}</i>` : ""}
` : "") + (r.place?.decided ? `<i>${esc2(r.place.decided)}</i>
` : "") + await this.calendarLine(r) + await bookingLine(this, r) + `
<i>${r.day_reminder === "off" ? "\u041D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u0435 \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u043E" : `\u041D\u0430\u043F\u043E\u043C\u043D\u044E ${day}`}.${m.recurrence === "weekly" ? " \u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E \u0437\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u0443\u044E \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438." : ""}</i>`;
  }
  /** «Место решим сами»: свободное поле — кино, парк, каток, свой адрес */
  async askOwnPlace(chatId, roundId) {
    const q = await this.sendTemp(
      chatId,
      roundId,
      `\u{1F91D} <b>\u0421\u0432\u043E\u0451 \u043C\u0435\u0441\u0442\u043E</b>
\u041A\u0443\u0434\u0430 \u0438\u0434\u0451\u0442\u0435? \u041E\u0442\u0432\u0435\u0442\u044C\u0442\u0435 \u043D\u0430 \u044D\u0442\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435 \u2014 \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 <i>\xAB\u041A\u0438\u043D\u043E \u041E\u043A\u0442\u044F\u0431\u0440\u044C, \u0437\u0430\u043B 3\xBB</i> \u0438\u043B\u0438 <i>\xAB\u043F\u0440\u043E\u0433\u0443\u043B\u043A\u0430 \u0432 \u041F\u0430\u0440\u043A\u0435 \u0413\u043E\u0440\u044C\u043A\u043E\u0433\u043E\xBB</i>.

<i>\u0421\u0442\u0440\u043E\u043A\u0430 \u043F\u043E\u043F\u0430\u0434\u0451\u0442 \u0432 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u0432\u0441\u0442\u0440\u0435\u0447\u0438, \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u0435 \u0438 Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C. \u041C\u043E\u0436\u043D\u043E \u043D\u0435 \u043E\u0442\u0432\u0435\u0447\u0430\u0442\u044C \u2014 \u0442\u043E\u0433\u0434\u0430 \u043C\u0435\u0441\u0442\u043E \u0440\u0435\u0448\u0438\u0442\u0435 \u0432 \u0447\u0430\u0442\u0435.</i>`,
      this.kb([[["\u041D\u0435 \u043D\u0443\u0436\u043D\u043E", "np:later"]]])
    );
    if (q?.message_id) await this.setSession(`ownplace:${chatId}`, { id: q.message_id, round: roundId });
  }
  /** Средний чек выбранного места в итоговой карточке — только если каждый платит за себя */
  // deno-lint-ignore no-explicit-any
  async chosenCheck(r) {
    const place = r.place ?? {};
    if (place.payer === "org" || !/^\d+$/.test(String(place.chosen ?? "")) || !(await this.priceRule(r.id, place)).v2) return "";
    const [v] = await this.sql`select avg_check, maps_url from venues where id = ${Number(place.chosen)}`;
    if (!v?.avg_check) return "";
    return `\u{1F4B0} \u0421\u0440\u0435\u0434\u043D\u0438\u0439 \u0447\u0435\u043A ~${esc2(String(v.avg_check).replace(/^~\s*/, ""))}${/\/maps\/org\//.test(v.maps_url ?? "") ? ` \xB7 <a href="${esc2(String(v.maps_url).split("?")[0].replace(/\/?$/, "/"))}menu/">\u043C\u0435\u043D\u044E</a>` : ""}
`;
  }
  // deno-lint-ignore no-explicit-any
  cardKb(r) {
    const mk = (on, t) => (on ? "\u2713 " : "") + t;
    const kb = this.kb([
      [
        [mk(r.day_reminder === "morning", "\u{1F514} \u0423\u0442\u0440\u043E\u043C"), `rd:${r.id}:morning`],
        [mk(r.day_reminder === "day_before", "\u0417\u0430 \u0434\u0435\u043D\u044C"), `rd:${r.id}:day_before`],
        [mk(r.day_reminder === "2h", "\u0417\u0430 2 \u0447"), `rd:${r.id}:2h`],
        [mk(r.day_reminder === "off", "\u041D\u0435 \u043D\u0430\u0434\u043E"), `rd:${r.id}:off`]
      ],
      [[r.next_round_at ? "\u2713 \u{1F501} \u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C \u043A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E" : "\u{1F501} \u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0442\u044C \u043A\u0430\u0436\u0434\u0443\u044E \u043D\u0435\u0434\u0435\u043B\u044E", `rw:${r.id}`]],
      [["\u270F\uFE0F \u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u0440\u0435\u043C\u044F \u0438\u043B\u0438 \u043C\u0435\u0441\u0442\u043E", `ed:${r.id}`]],
      ...this.env.bookingEnabled && r.status === "confirmed" && /^\d+$/.test(String(r.place?.chosen ?? "")) ? [[["\u0411\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435", `br:${r.id}:open`]]] : []
    ]);
    const cal = [];
    if (this.env.google && this.env.functionUrl && r.place?.gcal_sig) cal.push({ text: "\u{1F4C5} Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C", url: `${this.env.functionUrl}/gcal?r=${r.id}&s=${r.place.gcal_sig}` });
    if (this.env.functionUrl && /^https?:/.test(this.env.functionUrl) && r.place?.ics_sig) cal.push({ text: "\u{1F4C5} Apple / Outlook", url: `${this.env.functionUrl}/ics?r=${r.id}&s=${r.place.ics_sig}` });
    if (cal.length) kb.reply_markup.inline_keyboard.splice(1, 0, cal);
    return kb;
  }
  /** Строка в карточке: у кого встреча уже в Google Календаре; если встречу пересобрали — просим обновить. */
  // deno-lint-ignore no-explicit-any
  async calendarLine(r) {
    if (!this.env.google) return "";
    const rows = await this.sql`select name, created_at < ${r.confirmed_at ?? r.created_at} as stale
      from calendar_events where round_id = ${r.id} order by created_at`;
    if (!rows.length) return "";
    const fresh = rows.filter((x) => !x.stale).map((x) => esc2(x.name)), stale = rows.filter((x) => x.stale).map((x) => esc2(x.name));
    return (fresh.length ? `\u{1F4C5} \u0412 Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u0435 \u0443: ${fresh.join(", ")}
` : "") + (stale.length ? `\u{1F4C5} <i>${stale.join(", ")}: \u0441\u043E\u0431\u044B\u0442\u0438\u0435 \u0432 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u0435 \u0443\u0441\u0442\u0430\u0440\u0435\u043B\u043E (\u0431\u044B\u043B\u043E \u043F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u043C \u0438\u043B\u0438 \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438) \u2014 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u{1F4C5} \u0412 Google \u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C\xBB, \u043E\u043D\u043E \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F, \u0434\u0443\u0431\u043B\u044F \u043D\u0435 \u0431\u0443\u0434\u0435\u0442</i>
` : "");
  }
  /** После добавления в календарь обновляем карточку в чате. */
  async refreshCard(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.status === "confirmed" && r.place?.card_id) await this.edit(m.chat_id, r.place.card_id, await this.cardText(r.id), this.cardKb(r));
    else if (r.status === "collecting") await this.renderSummary(r.id);
  }
  /** Событие в формате iCalendar: время по Москве, место с адресом, ссылка на маршрут. */
  async icsFile(roundId) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.status !== "confirmed" || !r.event_at) return null;
    const slot = r.confirmed_slot ?? r.picked_slot;
    const start = new Date(r.event_at);
    const end = new Date(start.getTime() + (slot.end - slot.start) * 6e4);
    const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const e = (x) => x.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const place = r.place ?? {};
    const loc = place.chosen && place.chosen !== "none" ? [place.chosen_title ?? place.chosen_name, place.chosen_addr].filter(Boolean).join(", ") : place.own ?? "";
    const going = (await this.participants(r.id)).filter((p) => p.status === "going").map((p) => p.name).join(", ");
    const desc = [going && `\u0418\u0434\u0443\u0442: ${going}`, place.chosen_route && `\u041C\u0430\u0440\u0448\u0440\u0443\u0442: ${place.chosen_route}`, "\u0421\u043E\u0431\u0440\u0430\u043D\u043E \u0431\u043E\u0442\u043E\u043C \xAB\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C\xBB \u0432 Telegram"].filter(Boolean).join("\n");
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Sobralis//RU",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${r.id}@sobralis`,
      `DTSTAMP:${z(this.now())}`,
      `DTSTART:${z(start)}`,
      `DTEND:${z(end)}`,
      `SUMMARY:${e(m.title)}`,
      ...loc ? [`LOCATION:${e(loc)}`] : [],
      `DESCRIPTION:${e(desc)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT2H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${e(m.title)}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n") + "\r\n";
  }
  calendarDeps() {
    return {
      sql: this.sql,
      secret: this.env.webhookSecret,
      functionUrl: this.env.functionUrl ?? "",
      google: this.env.google,
      now: () => this.now(),
      onAdded: (id) => this.refreshCard(id)
    };
  }
  // deno-lint-ignore no-explicit-any
  async roundCtx(roundId) {
    const [r] = await this.sql`select * from rounds where id = ${roundId}`;
    if (!r) throw new UserError("\u042D\u0442\u043E \u0443\u0436\u0435 \u043D\u0435\u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u043E.");
    const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
    return { r, m };
  }
  // ---------- по расписанию (каждые 10 минут) ----------
  async tick() {
    const now = this.now();
    const done = { nudges: 0, dayReminders: 0, rounds: 0 };
    const h = msk(now).minutes / 60;
    const open = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where r.status = 'collecting' and m.status = 'active' and r.remind_every_days > 0`;
    for (const r of open) {
      const every = r.is_test ? 5 * 6e4 : r.remind_every_days * 864e5 - 30 * 6e4;
      const last = new Date(r.last_nudge_at ?? r.created_at).getTime();
      if (now.getTime() - last < every) continue;
      if (!r.is_test && h < (r.remind_hour ?? 12)) continue;
      const [claimed] = await this.sql`update rounds set last_nudge_at = ${now} where id = ${r.id}
        and (last_nudge_at is null or last_nudge_at = ${r.last_nudge_at}) returning id`;
      if (!claimed) continue;
      const { m } = await this.roundCtx(r.id);
      const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
      const prev = await this.session(`nudge:${r.id}`);
      if (prev?.id) await this.del(m.chat_id, prev.id);
      const sent = await this.sendTemp(
        m.chat_id,
        r.id,
        `\u23F0 <b>\xAB${esc2(m.title)}\xBB</b> \xB7 \u0432\u0440\u0435\u043C\u044F \u0435\u0449\u0451 \u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u043E
<i>\u041E\u0442\u043C\u0435\u0442\u0438\u043B\u0438\u0441\u044C \u0432 \u043E\u043F\u0440\u043E\u0441\u0435: ${ps.length}. \u041A\u043E\u0433\u0434\u0430 \u0431\u0443\u0434\u0435\u0442\u0435 \u0433\u043E\u0442\u043E\u0432\u044B \u2014 \u0441\u043E\u0431\u0435\u0440\u0443 \u0441\u0432\u043E\u0434\u043A\u0443.</i>`,
        this.kb([[["\u{1F4CB} \u0421\u043E\u0431\u0440\u0430\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0443", `co:${r.id}`], ["\u{1F514} \u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C", `rs:${r.id}`]]])
      ).catch(() => null);
      if (sent) await this.setSession(`nudge:${r.id}`, { id: sent.message_id });
      await this.event("reminder_sent", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { kind: "not_agreed" } });
      done.nudges++;
    }
    const soon = await this.sql`select * from rounds where status = 'confirmed' and day_reminder <> 'off' and day_reminded_at is null
      and event_at is not null and event_at > ${new Date(now.getTime() - 36e5)}`;
    for (const r of soon) {
      const ev = new Date(r.event_at);
      const e = msk(ev);
      const dayStartUtc = Date.UTC(e.y, e.m, e.d) - TZ_OFFSET_MIN * 6e4;
      const due = r.day_reminder === "morning" ? Math.min(dayStartUtc + 10 * 36e5, ev.getTime() - 2 * 36e5) : r.day_reminder === "day_before" ? dayStartUtc - 6 * 36e5 : ev.getTime() - 2 * 36e5;
      if (now.getTime() < due) continue;
      const [claimed] = await this.sql`update rounds set day_reminded_at = ${now} where id = ${r.id} and day_reminded_at is null returning id`;
      if (!claimed) continue;
      const { m } = await this.roundCtx(r.id);
      const ps = (await this.participants(r.id)).filter((p) => p.status === "going");
      const when = sameDay(now, ev) ? "\u0421\u0435\u0433\u043E\u0434\u043D\u044F" : "\u0417\u0430\u0432\u0442\u0440\u0430";
      const place = r.place ?? {};
      await this.send(m.chat_id, `\u{1F514} <b>${when} \xB7 \xAB${esc2(m.title)}\xBB</b>
\u{1F5D3} <b>${fmtTime(r.confirmed_slot.start)}</b>` + (place.chosen && place.chosen !== "none" ? `
\u{1F4CD} ${esc2(place.chosen_name)}${place.chosen_addr ? `
${esc2(place.chosen_addr)}` : ""}${place.chosen_route ?? place.chosen_url ? `
<a href="${esc2(place.chosen_route ?? place.chosen_url)}">\u041C\u0430\u0440\u0448\u0440\u0443\u0442 \u0432 \u042F\u043D\u0434\u0435\u043A\u0441 \u041A\u0430\u0440\u0442\u0430\u0445</a>` : ""}` : "") + (place.chosen === "none" && place.own ? `
\u{1F4CD} ${esc2(place.own)}` : "") + (ps.length ? `
\u{1F465} ${ps.map((p) => mention(p.user_id, p.name)).join(", ")}` : ""));
      await this.event("reminder_sent", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { kind: "day_of", mode: r.day_reminder } });
      done.dayReminders++;
    }
    const past = await this.sql`select * from rounds where status = 'confirmed' and review_asked_at is null and event_at is not null
      and place->>'chosen' ~ '^[0-9]+$' and event_at < ${now} and event_at > ${new Date(now.getTime() - 4 * 864e5)}`;
    for (const r of past) {
      const ev = new Date(r.event_at);
      const e = msk(ev);
      const due = r.is_test ? ev.getTime() + 36e5 : Date.UTC(e.y, e.m, e.d) - TZ_OFFSET_MIN * 6e4 + 36 * 36e5;
      if (now.getTime() < due) continue;
      const [claimed] = await this.sql`update rounds set review_asked_at = ${now} where id = ${r.id} and review_asked_at is null returning id`;
      if (!claimed) continue;
      const { m } = await this.roundCtx(r.id);
      const sent = await this.send(m.chat_id, await this.reviewText(r.id), this.reviewKb(r.id)).catch(() => null);
      if (sent) await this.sql`update rounds set review_message_id = ${sent.message_id} where id = ${r.id}`;
      await this.event("review_asked", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { venue: Number(r.place.chosen) } });
      done.reviews = (done.reviews ?? 0) + 1;
    }
    const stale = await this.sql`select r.id, r.review_message_id, m.chat_id from rounds r join meetings m on m.id = r.meeting_id
      where r.review_message_id is not null and r.review_asked_at < ${new Date(now.getTime() - 2 * 864e5)}`;
    for (const x of stale) {
      await this.del(x.chat_id, x.review_message_id);
      await this.sql`update rounds set review_message_id = null where id = ${x.id}`;
    }
    const repeat = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.recurrence = 'weekly' and m.status = 'active' and r.next_round_at is not null and r.next_round_at <= ${now}`;
    for (const r of repeat) {
      const [claimed] = await this.sql`update rounds set next_round_at = null where id = ${r.id} and next_round_at is not null returning id`;
      if (!claimed) continue;
      const { m } = await this.roundCtx(r.id);
      if (await this.activeRound(m.chat_id)) continue;
      await this.startPlan(m.chat_id, { id: m.organizer_id }, "", m);
      done.rounds++;
    }
    return done;
  }
};
function strongAvailability(text) {
  const t = text.toLowerCase().replace(/ё/g, "\u0435");
  if (/(комп|задани|дедлайн|поправ|сдать|сдач|допиш|доделa|отвечу|на связи)/.test(t)) return false;
  if (/\?\s*$/.test(t)) return false;
  if (/(могу|можем|смогу|сможем|не могу|удобно|свобод|получится|подходит|подойд|давайте|давай|занят|освобожусь|в самолете|не получится|допустим)/.test(t)) return true;
  return t.split(/\s+/).length <= 12 && looksLikeAvailability(text);
}
function fmtDur(min) {
  if (min % 60 === 0) return `${min / 60} \u0447`;
  return `${Math.floor(min / 60)},${min % 60 / 6} \u0447`.replace(/^0,/, "0,");
}
function sameDay(a, b) {
  const x = msk(a), y = msk(b);
  return x.y === y.y && x.m === y.m && x.d === y.d;
}
function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}
async function llmReview(llm, venue, comment, score) {
  const sys = `\u0422\u044B \u0440\u0430\u0437\u0431\u0438\u0440\u0430\u0435\u0448\u044C \u043E\u0442\u0437\u044B\u0432 \u043E \u043C\u0435\u0441\u0442\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \xAB${venue}\xBB (\u043E\u0446\u0435\u043D\u043A\u0430 \u043C\u0435\u0441\u0442\u0430: ${score ?? "\u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u0430"} \u0438\u0437 5).
\u041E\u043F\u0440\u0435\u0434\u0435\u043B\u0438:
- sentiment: positive | neutral | negative;
- issue: none \u2014 \u043D\u0435\u0442 \u043F\u0440\u0435\u0442\u0435\u043D\u0437\u0438\u0439; one_off \u2014 \u0440\u0430\u0437\u043E\u0432\u044B\u0439 \u0441\u043B\u0443\u0447\u0430\u0439, \u043D\u0435 \u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u0438\u0437\u0443\u044E\u0449\u0438\u0439 \u043C\u0435\u0441\u0442\u043E (\u043A\u043E\u043D\u043A\u0440\u0435\u0442\u043D\u044B\u0439 \u043E\u0444\u0438\u0446\u0438\u0430\u043D\u0442, \u0427\u041F, \u0441\u043B\u043E\u043C\u0430\u043B\u043E\u0441\u044C, \u043D\u0435 \u043F\u043E\u0432\u0435\u0437\u043B\u043E \u0432 \u044D\u0442\u043E\u0442 \u0434\u0435\u043D\u044C); systemic \u2014 \u043F\u043E\u0441\u0442\u043E\u044F\u043D\u043D\u0430\u044F \u043E\u0441\u043E\u0431\u0435\u043D\u043D\u043E\u0441\u0442\u044C \u043C\u0435\u0441\u0442\u0430 (\u0448\u0443\u043C\u043D\u043E, \u0442\u0435\u0441\u043D\u043E, \u0434\u043E\u0440\u043E\u0433\u043E, \u043D\u0435\u0432\u043A\u0443\u0441\u043D\u043E, \u0433\u0440\u044F\u0437\u043D\u043E, \u043D\u0435\u0443\u0434\u043E\u0431\u043D\u043E \u0434\u043B\u044F \u0432\u0441\u0442\u0440\u0435\u0447);
- tags: \u0434\u043E 4 \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0445 \u0442\u0435\u0433\u043E\u0432 \u043F\u043E-\u0440\u0443\u0441\u0441\u043A\u0438 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 \xAB\u0448\u0443\u043C\u043D\u043E\xBB, \xAB\u0443\u044E\u0442\u043D\u043E\xBB, \xAB\u043E\u0431\u0441\u043B\u0443\u0436\u0438\u0432\u0430\u043D\u0438\u0435\xBB, \xAB\u0434\u043E\u0440\u043E\u0433\u043E\xBB);
- summary: \u0432\u044B\u0436\u0438\u043C\u043A\u0430 \u043E\u0442\u0437\u044B\u0432\u0430 \u0434\u043B\u044F \u0434\u0440\u0443\u0433\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439, \u0434\u043E 120 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432, \u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E, \u0431\u0435\u0437 \u0438\u043C\u0451\u043D.
\u041E\u0442\u0432\u0435\u0442 \u0441\u0442\u0440\u043E\u0433\u043E JSON: {"sentiment":"\u2026","issue":"\u2026","tags":["\u2026"],"summary":"\u2026"}`;
  const res = await fetch(`${llm.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta/openai"}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(15e3),
    body: JSON.stringify({
      model: llm.model ?? "gemini-3.5-flash-lite",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: sys }, { role: "user", content: comment.slice(0, 2e3) }]
    })
  });
  if (!res.ok) throw new Error(`llm ${res.status}`);
  const j = await res.json();
  const o = JSON.parse((j.choices?.[0]?.message?.content ?? "{}").replace(/^```json\s*|```$/g, ""));
  return {
    sentiment: ["positive", "neutral", "negative"].includes(o.sentiment) ? o.sentiment : "neutral",
    issue: ["none", "one_off", "systemic"].includes(o.issue) ? o.issue : "none",
    tags: Array.isArray(o.tags) ? o.tags.slice(0, 4).map((x) => String(x).slice(0, 30)) : [],
    summary: o.summary ? String(o.summary).slice(0, 160) : comment.slice(0, 140)
  };
}
async function llmCollect(llm, title, start, ps, log2) {
  const s = msk(start);
  const lines = log2.slice(-300).map((l) => `[${l.name} id=${l.user_id}] ${l.text.replace(/\s+/g, " ").slice(0, 400)}`).join("\n").slice(-15e3);
  const sys = `\u0422\u044B \u043F\u043E\u043C\u043E\u0449\u043D\u0438\u043A \u0431\u043E\u0442\u0430, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0434\u043E\u0433\u043E\u0432\u0430\u0440\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u043E \u0432\u0441\u0442\u0440\u0435\u0447\u0435 \xAB${title}\xBB. \u0422\u0435\u0431\u0435 \u0434\u0430\u044E\u0442 \u043F\u0435\u0440\u0435\u043F\u0438\u0441\u043A\u0443 \u0433\u0440\u0443\u043F\u043F\u044B \u0441 \u043D\u0430\u0447\u0430\u043B\u0430 \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F.
\u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 (id: \u0438\u043C\u044F): ${ps.map((p) => `${p.user_id}: ${p.name}`).join("; ")}.
\u041E\u043A\u043D\u043E: 7 \u0434\u043D\u0435\u0439 \u043D\u0430\u0447\u0438\u043D\u0430\u044F \u0441 ${DAY_FULL[s.dow]}, ${s.d} ${MONTHS_FULL[s.m]}. \u0412\u0440\u0435\u043C\u044F \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435. \u0414\u043D\u0438 \u043D\u0435\u0434\u0435\u043B\u0438: 1=\u043F\u043D \u2026 7=\u0432\u0441.
\u0417\u0430\u0434\u0430\u0447\u0438:
1) \u0414\u043B\u044F \u043A\u0430\u0436\u0434\u043E\u0433\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438, \u043A\u043E\u0433\u0434\u0430 \u043E\u043D \u041C\u041E\u0416\u0415\u0422 \u0432\u0441\u0442\u0440\u0435\u0442\u0438\u0442\u044C\u0441\u044F. \u0423\u0447\u0438\u0442\u044B\u0432\u0430\u0439 \u0432\u0441\u0435 \u0435\u0433\u043E \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u043F\u043E \u043F\u043E\u0440\u044F\u0434\u043A\u0443: \u043F\u043E\u0437\u0434\u043D\u0438\u0435 \u0443\u0442\u043E\u0447\u043D\u0435\u043D\u0438\u044F \u0432\u0430\u0436\u043D\u0435\u0435 \u0440\u0430\u043D\u043D\u0438\u0445; \xAB\u043D\u0435 \u043C\u043E\u0433\u0443 / \u0437\u0430\u043D\u044F\u0442 / \u0431\u0443\u0434\u0443 \u0432 \u0441\u0430\u043C\u043E\u043B\u0451\u0442\u0435 \u0441 X \u0434\u043E Y\xBB \u2014 \u0438\u0441\u043A\u043B\u044E\u0447\u0438 \u044D\u0442\u043E \u0432\u0440\u0435\u043C\u044F \u0438\u0437 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0433\u043E. \u0415\u0441\u043B\u0438 \u0447\u0435\u043B\u043E\u0432\u0435\u043A \u0441\u043A\u0430\u0437\u0430\u043B \u0442\u043E\u043B\u044C\u043A\u043E, \u043A\u043E\u0433\u0434\u0430 \u0437\u0430\u043D\u044F\u0442, \u0441\u0447\u0438\u0442\u0430\u0439 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u0434\u043D\u044F (9:00\u201323:00) \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u043C \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0443\u043F\u043E\u043C\u044F\u043D\u0443\u0442\u044B\u0445 \u0434\u043D\u0435\u0439.
2) \u0418\u0413\u041D\u041E\u0420\u0418\u0420\u0423\u0419 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u043D\u0435 \u043F\u0440\u043E \u044D\u0442\u0443 \u0432\u0441\u0442\u0440\u0435\u0447\u0443: \u043F\u0440\u043E \u0440\u0430\u0431\u043E\u0442\u0443 \u043D\u0430\u0434 \u0437\u0430\u0434\u0430\u043D\u0438\u0435\u043C, \u0434\u0435\u0434\u043B\u0430\u0439\u043D\u044B, \xAB\u0431\u0443\u0434\u0443 \u0443 \u043A\u043E\u043C\u043F\u0430\xBB, \xAB\u043F\u043E\u043F\u0440\u0430\u0432\u043B\u044E\xBB, \u0448\u0443\u0442\u043A\u0438, \u0432\u043E\u043F\u0440\u043E\u0441\u044B \u043A \u0431\u043E\u0442\u0443. \u0415\u0441\u043B\u0438 \u043F\u0440\u043E \u0432\u0440\u0435\u043C\u044F \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430 \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435\u0442 \u2014 \u043D\u0435 \u0432\u043A\u043B\u044E\u0447\u0430\u0439 \u0435\u0433\u043E.
3) \u041C\u0435\u0441\u0442\u0430: \u0441\u0442\u0430\u043D\u0446\u0438\u0438 \u043C\u0435\u0442\u0440\u043E/\u0440\u0430\u0439\u043E\u043D\u044B, \u043E\u0442\u043A\u0443\u0434\u0430 \u043B\u044E\u0434\u044F\u043C \u0443\u0434\u043E\u0431\u043D\u043E \u0435\u0445\u0430\u0442\u044C (\u0441 id \u0430\u0432\u0442\u043E\u0440\u0430), \u0438 \u043A\u043E\u043D\u043A\u0440\u0435\u0442\u043D\u044B\u0435 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u043B\u0438 (\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043A\u0430\u043A \u0432 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0438).
4) \u0424\u043E\u0440\u043C\u0430\u0442 (work|friends|party) \u0438 \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430 (quiet|cozy|trendy|loud), \u0435\u0441\u043B\u0438 \u044F\u0432\u043D\u043E \u043E\u0431\u0441\u0443\u0436\u0434\u0430\u043B\u0438, \u0438\u043D\u0430\u0447\u0435 null.
\u041E\u0442\u0432\u0435\u0442 \u0441\u0442\u0440\u043E\u0433\u043E JSON \u0431\u0435\u0437 \u043F\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u0439:
{"people":{"<id>":{"days":{"4":[["19:00","23:00"]]},"none":false,"why":"\u0446\u0438\u0442\u0430\u0442\u0430 \u0438\u043B\u0438 \u043A\u0440\u0430\u0442\u043A\u043E"}},"stations":[{"user":"<id>","name":"\u041A\u0443\u0440\u0441\u043A\u0430\u044F"}],"venues":[{"name":"Surf Coffee","by":"\u0418\u043C\u044F"}],"format":null,"vibe":null}`;
  const res = await fetch(`${llm.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta/openai"}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(25e3),
    body: JSON.stringify({
      model: llm.model ?? "gemini-3.5-flash-lite",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: sys }, { role: "user", content: lines }]
    })
  });
  if (!res.ok) throw new Error(`llm ${res.status}`);
  const j = await res.json();
  const out = JSON.parse((j.choices?.[0]?.message?.content ?? "{}").replace(/^```json\s*|```$/g, ""));
  const toM = (x) => {
    const [h, m] = String(x).split(":").map(Number);
    return h * 60 + (m || 0);
  };
  const people = {};
  const evidence = {};
  const ids = new Set(ps.map((p) => p.user_id));
  for (const [id, v] of Object.entries(out.people ?? {})) {
    const uid = Number(id);
    if (!ids.has(uid)) continue;
    if (v.none) {
      people[uid] = { days: {}, noneThisWeek: true };
      evidence[uid] = String(v.why ?? "").slice(0, 500);
      continue;
    }
    const days = {};
    for (const [d, ivs] of Object.entries(v.days ?? {})) {
      const n = Number(d);
      if (!(n >= 1 && n <= 7)) continue;
      days[n] = mergeIntervals(ivs.map(([a, b]) => [toM(a), Math.min(toM(b) >= 23 * 60 + 30 ? 24 * 60 : toM(b), 24 * 60)]).filter(([a, b]) => b > a));
    }
    if (Object.keys(days).length) {
      people[uid] = { days };
      evidence[uid] = String(v.why ?? "").slice(0, 500);
    }
  }
  const stations = (out.stations ?? []).map((x) => ({ user: Number(x.user), name: String(x.name ?? "") })).filter((x) => x.name);
  const venues = (out.venues ?? []).map((x) => ({ name: String(x.name ?? ""), by: x.by ? String(x.by) : void 0 })).filter((x) => x.name);
  const format = ["work", "friends", "party"].includes(out.format) ? out.format : null;
  const vibe = ["quiet", "cozy", "trendy", "loud"].includes(out.vibe) ? out.vibe : null;
  return { people, evidence, stations, venues, format, vibe };
}
async function handleRequest(req, bot2) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" };
  const json = (o, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors } });
  const key = url.searchParams.get("key");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (path.endsWith("/emoji-set")) {
    const set = await bot2.tg("getStickerSet", { name: url.searchParams.get("name") || bot2.env.emojiSet || "Weddywood_editor" });
    return json({ title: set.title, name: set.name, stickers: set.stickers.map((x) => ({
      emoji: x.emoji,
      id: x.custom_emoji_id,
      kind: x.is_animated ? "tgs" : x.is_video ? "webm" : "webp",
      thumb: (x.thumbnail?.file_id ?? x.file_id) && bot2.env.functionUrl ? `${bot2.env.functionUrl}/emoji-file?f=${encodeURIComponent(x.thumbnail?.file_id ?? x.file_id)}` : null
    })) });
  }
  if (path.endsWith("/emoji-file")) {
    const f = url.searchParams.get("f") ?? "";
    if (!bot2.env.fileBase || !/^[\w-]{10,200}$/.test(f)) return json({ error: "bad" }, 400);
    const info = await bot2.tg("getFile", { file_id: f });
    const r = await fetch(`${bot2.env.fileBase}/${info.file_path}`);
    return new Response(r.body, { headers: { "Content-Type": r.headers.get("content-type") ?? "image/webp", "Cache-Control": "public, max-age=86400", ...cors } });
  }
  if (path.endsWith("/import") && req.method === "POST") {
    if (key !== bot2.env.webhookSecret) return json({ error: "forbidden" }, 403);
    let body = await req.text();
    if (body.startsWith("d=")) body = body.slice(2);
    if (body.startsWith("%5B")) body = decodeURIComponent(body.replace(/\+/g, " "));
    const items = JSON.parse(body.trim());
    return json({ ok: true, ...await bot2.importVenues(items) });
  }
  if (path.endsWith("/gcal/callback") && bot2.env.google) return await gcalCallback(bot2.calendarDeps(), url);
  if (path.endsWith("/gcal") && bot2.env.google) return await gcalStart(bot2.calendarDeps(), url);
  if (path.endsWith("/ics")) {
    const rid = url.searchParams.get("r") ?? "";
    if (!/^[0-9a-f-]{36}$/.test(rid) || url.searchParams.get("s") !== await linkSig(bot2.env.webhookSecret, rid)) return json({ error: "\u043D\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430" }, 403);
    const ics = await bot2.icsFile(rid);
    if (!ics) return json({ error: "\u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u0435\u0449\u0451 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0430" }, 404);
    return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="sobralis.ics"`, ...cors } });
  }
  if (path.endsWith("/calendar-log")) {
    if (!bot2.env.google) return json({ error: "calendar integration is off" }, 404);
    return json({ note: "\u0416\u0443\u0440\u043D\u0430\u043B \u0438\u043D\u0442\u0435\u0433\u0440\u0430\u0446\u0438\u0438 \u0441 Google Calendar. \u0411\u0435\u0437 \u043B\u0438\u0447\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445: \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u2014 6 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432 \u0445\u044D\u0448\u0430.", rows: await calendarLog(bot2.calendarDeps(), url.searchParams.get("test") === "1") });
  }
  if (path.endsWith("/metrics")) {
    const includeTest = url.searchParams.get("test") === "1";
    const [row] = await bot2.sql`select sobralis_metrics_v5(${includeTest}) as m`;
    return json(row.m);
  }
  if (path.endsWith("/venues")) {
    const rows = await bot2.sql`select v.id, v.name, v.address, v.metro, v.formats, v.vibes, v.description, v.source_title, v.source_url, v.source_date::text as source_date,
        v.kind, v.category, v.photo_url, v.maps_url, v.moderation, v.lat, v.lng, v.avg_check, v.price_level, v.ya_rating, v.ya_reviews, v.origin, coalesce(vr.n, 0) as rating_n, vr.place::float as rating, vr.vibe::float as rating_vibe,
        (select coalesce(json_agg(x), '[]') from (select coalesce(summary, left(comment, 140)) as text, name, created_at::date::text as date from reviews
          where venue_id = v.id and comment is not null and not is_test order by created_at desc limit 3) x) as reviews
      from venues v left join venue_ratings vr on vr.venue_id = v.id where v.is_active order by v.name`;
    return json(rows.map((v) => ({ ...v, menu_info: venueMenu(v) })));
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
      allowed_updates: ["message", "callback_query", "poll_answer"],
      drop_pending_updates: true
    });
    const commands = [
      { command: "plan", description: "\u041D\u0430\u0447\u0430\u0442\u044C \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 (\u043E\u043F\u0440\u043E\u0441 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB)" },
      { command: "collect", description: "\u0421\u043E\u0431\u0440\u0430\u0442\u044C \u0441\u0432\u043E\u0434\u043A\u0443: \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438, \u0432\u0440\u0435\u043C\u044F, \u043C\u0435\u0441\u0442\u0430" },
      { command: "places", description: "\u041F\u043E\u0434\u0431\u043E\u0440\u043A\u0430 \u043C\u0435\u0441\u0442" },
      { command: "remind", description: "\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u044F" },
      { command: "status", description: "\u0427\u0442\u043E \u0441\u0435\u0439\u0447\u0430\u0441 \u043F\u043B\u0430\u043D\u0438\u0440\u0443\u0435\u043C" },
      { command: "stop", description: "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435" },
      { command: "top", description: "\u0422\u043E\u043F \u043C\u0435\u0441\u0442 \u043E\u0442 \u043D\u0430\u0448\u0438\u0445 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439" },
      { command: "help", description: "\u041A\u0430\u043A \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C\u0441\u044F" }
    ];
    await bot2.tg("setMyCommands", { commands });
    await bot2.tg("setMyDescription", { description: "\u0421\u0435\u0440\u0432\u0438\u0441 \u0434\u043B\u044F \u0433\u0440\u0443\u043F\u043F\u043E\u0432\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447. /plan \u2014 \u043E\u043F\u0440\u043E\u0441 \xAB\u041A\u0442\u043E \u0438\u0434\u0451\u0442?\xBB, /collect \u2014 \u043E\u0434\u043D\u0430 \u0441\u0432\u043E\u0434\u043A\u0430 \u0441\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u0435\u043C \u0438 \u043C\u0435\u0441\u0442\u043E\u043C. \u0411\u0435\u0437 \u043B\u0438\u0448\u043D\u0438\u0445 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439, \u0441 \u043D\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u043D\u0438\u0435\u043C \u0432 \u0434\u0435\u043D\u044C \u0432\u0441\u0442\u0440\u0435\u0447\u0438." }).catch(() => null);
    return json({ ok: true, webhook: hook, me: await bot2.getMe() });
  }
  if (req.method === "POST") {
    if (req.headers.get("x-telegram-bot-api-secret-token") !== bot2.env.webhookSecret) return json({ error: "forbidden" }, 403);
    const update = await req.json();
    await bot2.handleUpdate(update);
    return json({ ok: true });
  }
  return json({ ok: true, name: "\u0421\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C", endpoints: ["/metrics", "/venues", "/setup?key=\u2026", "/tick?key=\u2026"] });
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
    bookingEnabled: env("BOOKING_ENABLED") !== "false",
    functionUrl: `${env("SUPABASE_URL")}/functions/v1/sobralis`,
    fileBase: `https://api.telegram.org/file/bot${token}`,
    dashboardUrl: env("DASHBOARD_URL") || void 0,
    placesUrl: env("PLACES_URL") || "https://anya1219712-arch.github.io/sobralis-bot/places.html",
    remindAfterHours: Number(env("REMIND_AFTER_HOURS") || 12),
    google: env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET") ? {
      clientId: env("GOOGLE_CLIENT_ID"),
      clientSecret: env("GOOGLE_CLIENT_SECRET"),
      resultUrl: env("CALENDAR_RESULT_URL") || "https://anya1219712-arch.github.io/sobralis-bot/calendar.html"
    } : null,
    llm: env("LLM_API_KEY") ? { apiKey: env("LLM_API_KEY"), baseUrl: env("LLM_BASE_URL") || void 0, model: env("LLM_MODEL") || void 0 } : null
  }
});
Deno.serve((req) => handleRequest(req, bot).catch((e) => {
  console.error(e);
  return new Response(JSON.stringify({ error: "internal" }), { status: 500, headers: { "Content-Type": "application/json" } });
}));
