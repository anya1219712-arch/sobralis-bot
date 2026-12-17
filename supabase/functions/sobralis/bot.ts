// «Собрались» — Telegram-бот, который договаривается о встречах и не засоряет чат.
// v3: бот молчит, пока его не позовут. /plan — опрос «Кто идёт?», дальше бот молча читает
// переписку, а по /collect присылает одну сводку: участники, лучшее время, места.
// Этот файл — вся логика бота. Он не зависит от платформы: базу (sql), отправку
// в Telegram (tg) и текущее время (now) ему передают снаружи. Поэтому его можно
// прогонять в тестах на компьютере и запускать в Supabase Edge Functions.

import { venueMenu, menuLines, menuLinkLabel, browseKind, matchesVenueKind, CUISINES, isCuisineKey, matchesCuisine, selectedCuisine, supportsCuisineFilter, DIETS, isDietKey, matchesDiet, selectedDiet, type CuisineKey, type DietKey } from "./venue-menu.ts";

import {
  parseAvailability, describe, describeDelta, findSlots, fmtTime, mergeIntervals, mergeParsed, isAdditive, looksLikeAvailability,
  DAY_FULL, DAY_SHORT, type Parsed, type Interval, type Slot,
} from "./parser.ts";
import {
  matchStation, midpoint, nearestStation, distanceKm, rankVenues, yandexMapsUrl, sourceDate, fetchMoscowStations,
  FORMATS, VIBES, GOALS, type Station, type Venue, type Ranked,
  KINDS, PRICES, PRICE_HINT, priceLevel,
} from "./places.ts";
import { bookingLine, handleBooking } from "./booking.ts";
const KIND_ONE: Record<string, string> = { coffee: "кофейня", restaurant: "ресторан", bar: "бар" };

// deno-lint-ignore no-explicit-any
type Sql = any;
// deno-lint-ignore no-explicit-any
type Tg = (method: string, params: Record<string, unknown>) => Promise<any>;
/** «Бюджет каждого участника» (индивидуальный проект — Анна): что известно о бюджете встречи, без личных сумм. */
type BudgetInfo = { v2: boolean; work: boolean; any: boolean; org: number | null };
/** Фразы, по которым видно, что в чате договариваются о встрече (бот подсказывает, как начать) */
const INTENT = /(заплан|давайте\s+(встрет|собер|увид|сход)|собер[её]мся|встретимся|увидимся|когда\s+(встреча|встречаемся|увидимся|собираемся)|организ\w*\s+встреч|свидани)/i;
const BUDGET_LEVELS: Record<string, string> = { "1": "до 1000 ₽", "2": "до 2500 ₽", "3": "от 2500 ₽", "0": "Без разницы" };

export interface Deps {
  sql: Sql;
  tg: Tg;
  now?: () => Date;
  env: {
    webhookSecret: string;
    bookingEnabled?: boolean;
    functionUrl?: string;      // https://<project>.supabase.co/functions/v1/sobralis
    dashboardUrl?: string;     // ссылка на панель метрик
    remindAfterHours?: number; // через сколько часов напоминать (по умолчанию 12)
    llm?: { apiKey: string; baseUrl?: string; model?: string } | null;
    loadStations?: () => Promise<Station[]>; // откуда брать станции метро (по умолчанию — API hh.ru)
    autoSlotsAfterHours?: number;            // через сколько часов бот сам предложит время (по умолчанию 24)
    premiumEmoji?: boolean;
    buttonIcons?: boolean;     // премиум-эмодзи на кнопках (icon_custom_emoji_id)    // анимированные эмодзи (нужен Premium у владельца бота)
    placesUrl?: string;        // страница со всеми подборками мест
    google?: GoogleEnv | null; // интеграция с Google Calendar (ДЗ 3)
    fileBase?: string;         // https://api.telegram.org/file/bot<token> — для превью набора иконок
    emojiSet?: string;         // имя набора премиум-эмодзи (по умолчанию Weddywood_editor)
  };
}

const TZ_OFFSET_MIN = 3 * 60; // Москва, UTC+3
const PARTS: Record<string, [string, Interval]> = {
  m: ["утро", [9 * 60, 12 * 60]],
  d: ["день", [12 * 60, 18 * 60]],
  e: ["вечер", [18 * 60, 23 * 60]],
};
const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_FULL = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

// ---------- мелкие помощники ----------

import { type GoogleEnv, linkSig, gcalStart, gcalCallback, calendarLog, type CalendarDeps } from "./calendar.ts";

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const nameOf = (u: { first_name?: string; last_name?: string; username?: string }) =>
  [u.first_name, u.last_name].filter(Boolean).join(" ") || (u.username ? "@" + u.username : "участник");
const mention = (id: number, name: string) => `<a href="tg://user?id=${id}">${esc(name)}</a>`;

/** Дата по Москве: { y, m, d, dow (1=пн…7=вс), minutes } */
function msk(d: Date) {
  const t = new Date(d.getTime() + TZ_OFFSET_MIN * 60000);
  const dow = t.getUTCDay() === 0 ? 7 : t.getUTCDay();
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), dow, minutes: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
function addDays(d: Date, n: number) { return new Date(d.getTime() + n * 86400000); }
function dayLabel(d: Date) { const x = msk(d); return `${x.d} ${MONTHS[x.m]}`; }
/** Порядок дней недели в окне раунда (начиная с дня старта) */
/** Начало окна планирования: день создания раунда, а если сводку пересобирают в другой день — этот день (прошедшие даты не предлагаем). */
// deno-lint-ignore no-explicit-any
function ws(r: any): Date { return new Date(r.place?.window_start ?? r.created_at); }
function windowDows(start: Date) { const s = msk(start).dow; return Array.from({ length: 7 }, (_, i) => ((s - 1 + i) % 7) + 1); }
/** Конкретная дата для дня недели внутри окна раунда */
function dateForDow(start: Date, dow: number) { const s = msk(start).dow; return addDays(start, (dow - s + 7) % 7); }

function slotText(start: Date, s: { dow: number; start: number; end: number }, long = false) {
  const date = dateForDow(start, s.dow); const x = msk(date);
  const day = long ? `${DAY_FULL[s.dow]}, ${x.d} ${MONTHS_FULL[x.m]}` : `${DAY_SHORT[s.dow]} ${x.d} ${MONTHS[x.m]}`;
  return `${day}, ${fmtTime(s.start)}–${fmtTime(s.end)}`;
}

export class UserError extends Error {}

// ---------- премиум-эмодзи ----------
// Анимированные эмодзи из наборов Telegram (RestrictedEmoji, NewsEmoji, TgPremiumIcon).
// Боту они доступны, если у владельца бота есть Telegram Premium. Если Telegram
// откажет, сообщение уйдёт с обычными эмодзи (см. Bot.send).
const PREMIUM_EMOJI: Record<string, string> = {
  // набор «Editor by @weddywood_ru»
  "📋": "5906878465038096232", "🗓": "5906800373942719982", "📍": "5908815967734995549",
  "✅": "5823716593833613465", "🤔": "5823495372953098399", "🙅": "5836694271310173727",
  "⭐": "5821223923664033664", "2️⃣": "5821152399573654090", "3️⃣": "5821066113680676555",
  "🎉": "5911384499911923592", "🔔": "5836672482941080791", "⏰": "5836672482941080791",
  "👥": "5821109063353637050", "🔁": "5836718907242584157", "💬": "5820975760453671604",
  "🧪": "5823511212792485610", "➡️": "5821250616885778476", "⚠️": "5837189841816656129",
  "🎯": "5821223923664033664", "✏️": "5821048615983912642", "🤝": "5821054933880805271", "🔄": "5836718907242584157",
};
const EMOJI_RE = new RegExp(Object.keys(PREMIUM_EMOJI).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
/** Иконки кнопок из того же набора */
const BUTTON_ICONS: Record<string, string> = {
  "📍": "5908815967734995549", "🎯": "5821223923664033664", "⭐": "5821223923664033664", "🤝": "5821054933880805271",
  "✅": "5823716593833613465", "🔄": "5836718907242584157", "🔁": "5836718907242584157", "🔔": "5836672482941080791",
  "👍": "5820910678814235213", "➕": "5821042263727281841", "🔎": "5821216489075644810", "📋": "5906878465038096232",
  "✏️": "5821048615983912642", "🗓": "5906800373942719982", "📅": "5906800373942719982", "💬": "5820975760453671604", "✨": "5909151456220419904",
  "➡️": "5821250616885778476",
};
/** Эмодзи не из набора убираем: оформление только иконками набора (стрелки карусели и галочки — оставляем) */
const ANY_EMOJI = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*\s?/gu;
const KEEP_EMOJI = new Set(["◀️", "▶️", "◀", "▶", "▫️", "▫", "↗", "↗️", "©", "®", "™", "‼️", "⁉️"]);
function dropForeign(s: string, allowed: Record<string, string>) {
  return s.replace(ANY_EMOJI, (e) => { const k = e.trim(); return allowed[k] || allowed[k.replace(/\uFE0F/g, "")] || KEEP_EMOJI.has(k) ? e : ""; });
}
export function premiumize(html: string) {
  return dropForeign(html, PREMIUM_EMOJI).replace(EMOJI_RE, (e) => `<tg-emoji emoji-id="${PREMIUM_EMOJI[e]}">${e}</tg-emoji>`);
}

export const slotKey = (s: { dow: number; start: number }) => `${s.dow}-${s.start}`;
function tally(vs: { kind: string; option: string; name: string }[], kind: string) {
  const m = new Map<string, string[]>();
  for (const v of vs) if (v.kind === kind) m.set(v.option, [...(m.get(v.option) ?? []), v.name]);
  return m;
}

// ---------- основной класс ----------

export class Bot {
  sql: Sql; tg: Tg; env: Deps["env"]; now: () => Date;
  me: { id: number; username: string } | null = null;

  constructor(d: Deps) {
    this.sql = d.sql; this.tg = d.tg; this.env = d.env; this.now = d.now ?? (() => new Date());
  }

  async getMe() {
    if (!this.me) this.me = await this.tg("getMe", {});
    return this.me!;
  }

  // ---- отправка ----
  premium = true; // выключается сам, если Telegram не разрешает премиум-эмодзи
  async send(chatId: number, text: string, extra: Record<string, unknown> = {}) {
    const base: Record<string, unknown> = { chat_id: chatId, parse_mode: "HTML", ...(extra.link_preview_options ? {} : { disable_web_page_preview: true }), ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try {
        return await this.tg("sendMessage", { ...this.iconize(base), text: premiumize(text) });
      } catch (e) {
        if (!/emoji|ENTIT|entit|BUTTON|icon/i.test(String(e))) throw e;
        this.premium = false; // нет Premium у владельца — дальше шлём обычные эмодзи
      }
    }
    return this.tg("sendMessage", { ...base, text });
  }
  async edit(chatId: number, messageId: number, text: string, extra: Record<string, unknown> = {}) {
    const base: Record<string, unknown> = { chat_id: chatId, message_id: messageId, parse_mode: "HTML", ...(extra.link_preview_options ? {} : { disable_web_page_preview: true }), ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try { return await this.tg("editMessageText", { ...this.iconize(base), text: premiumize(text) }); } catch (e) {
        if (/message is not modified/i.test(String(e))) return { message_id: messageId };
        if (!/emoji|ENTIT|entit|BUTTON|icon/i.test(String(e))) return null; // «message is not modified» и подобное не ошибка
        this.premium = false;
      }
    }
    return this.tg("editMessageText", { ...base, text }).catch((e) =>
      /message is not modified/i.test(String(e)) ? { message_id: messageId } : null);
  }
  /** Премиум-эмодзи из набора на кнопках: эмодзи в начале подписи становится анимированной иконкой. */
  // deno-lint-ignore no-explicit-any
  iconize<T extends Record<string, any>>(o: T): T {
    if (this.env.buttonIcons === false || !this.premium || !o.reply_markup?.inline_keyboard) return o;
    const rows = o.reply_markup.inline_keyboard.map((row: any[]) => row.map((b) => {
      const m = String(b.text).match(/^(✓ )?(\S+)\s+([\s\S]+)$/);
      const id = m && BUTTON_ICONS[m[2]];
      return id ? { ...b, text: (m![1] ?? "") + m![3], icon_custom_emoji_id: id } : { ...b, text: dropForeign(String(b.text), BUTTON_ICONS).trim() || b.text };
    }));
    return { ...o, reply_markup: { ...o.reply_markup, inline_keyboard: rows } };
  }
  /** Опрос шага: кнопки под ним — с иконками из набора, как у сообщений. */
  // deno-lint-ignore no-explicit-any
  async sendPoll(p: Record<string, any>) {
    if (this.premium && this.env.premiumEmoji !== false) {
      try { return await this.tg("sendPoll", this.iconize(p)); } catch (e) {
        if (!/emoji|ENTIT|entit|BUTTON|icon/i.test(String(e))) throw e;
        this.premium = false;
      }
    }
    return this.tg("sendPoll", p);
  }
  async setMarkup(chatId: number, messageId: number, kb: Record<string, unknown>) {
    return this.tg("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, ...this.iconize(kb) })
      .catch(() => this.tg("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, ...kb }).catch(() => null));
  }
  answer(cbId: string, text?: string, alert = false, url?: string) {
    return this.tg("answerCallbackQuery", { callback_query_id: cbId, text, show_alert: alert, ...(url ? { url } : {}) }).catch(() => null);
  }
  // ---- чистый чат: служебные сообщения бота удаляются, когда больше не нужны ----
  async trash(chatId: number, roundId: string | null, messageId: number) {
    const key = `trash:${chatId}`;
    const list = (await this.session(key)) ?? [];
    list.push({ r: roundId, id: messageId });
    await this.setSession(key, list.slice(-200));
  }
  async sendTemp(chatId: number, roundId: string | null, text: string, extra: Record<string, unknown> = {}) {
    const sent = await this.send(chatId, text, extra);
    if (sent?.message_id) await this.trash(chatId, roundId, sent.message_id);
    return sent;
  }
  del(chatId: number, messageId: number) {
    return this.tg("deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => null);
  }
  /** Удаляет служебные сообщения раунда (и общие — ошибки, подсказки). */
  async cleanup(chatId: number, roundId: string | null) {
    const key = `trash:${chatId}`;
    const list: { r: string | null; id: number }[] = (await this.session(key)) ?? [];
    const go = list.filter((x) => x.r === roundId || x.r === null);
    for (const x of go) await this.del(chatId, x.id);
    await this.setSession(key, list.filter((x) => !go.includes(x)));
  }
  /** Сообщения участников, которые можно убрать после записи ответа (режим /tidy). */
  async userTrash(chatId: number, roundId: string, userId: number, messageId: number) {
    const key = `ut:${roundId}:${userId}`;
    const list = (await this.session(key)) ?? [];
    list.push(messageId);
    await this.setSession(key, list.slice(-30));
  }
  async flushUser(chatId: number, roundId: string, userId: number) {
    const key = `ut:${roundId}:${userId}`;
    const list: number[] = (await this.session(key)) ?? [];
    await this.dropSession(key);
    if (!(await this.isTidy(chatId))) return;
    for (const id of list) await this.del(chatId, id);
  }
  async isTidy(chatId: number) {
    try { const [c] = await this.sql`select tidy from chats where id = ${chatId}`; return !!c?.tidy; } catch { return false; }
  }

  kb(rows: [string, string][][]) {
    return { reply_markup: { inline_keyboard: rows.map((r) => r.map(([text, data]) => ({ text, callback_data: data }))) } };
  }

  async event(type: string, o: { chat?: number; meeting?: string; round?: string; user?: number; test?: boolean; props?: unknown } = {}) {
    await this.sql`insert into events (type, chat_id, meeting_id, round_id, user_id, is_test, props, ts)
      values (${type}, ${o.chat ?? null}, ${o.meeting ?? null}, ${o.round ?? null}, ${o.user ?? null}, ${o.test ?? false},
              ${this.sql.json(o.props ?? {})}, ${this.now()})`;
  }

  async session(key: string) {
    const [r] = await this.sql`select data from sessions where key = ${key}`;
    return r?.data ?? null;
  }
  async setSession(key: string, data: unknown) {
    await this.sql`insert into sessions (key, data, updated_at) values (${key}, ${this.sql.json(data)}, ${this.now()})
      on conflict (key) do update set data = excluded.data, updated_at = excluded.updated_at`;
  }
  async dropSession(key: string) { await this.sql`delete from sessions where key = ${key}`; }

  // ---------- вход: обновление от Telegram ----------

  // deno-lint-ignore no-explicit-any
  async handleUpdate(u: any) {
    const chatId: number | undefined = u.message?.chat?.id ?? u.callback_query?.message?.chat?.id;
    try {
      if (u.poll_answer) return await this.onPollAnswer(u.poll_answer);
      if (u.callback_query) return await this.onCallback(u.callback_query);
      if (u.message) return await this.onMessage(u.message);
    } catch (e) {
      const userMsg = e instanceof UserError ? e.message : "⚠️ Не получилось сохранить. Попробуйте через минуту.";
      if (!(e instanceof UserError)) console.error("update failed", e);
      if (u.callback_query) await this.answer(u.callback_query.id, userMsg, true);
      else if (chatId) await this.sendTemp(chatId, null, userMsg, u.message ? { reply_to_message_id: u.message.message_id } : {}).catch(() => null);
    }
  }

  welcomeText() {
    return `🗓 Здравствуйте! Я <b>Собрались</b> — помогу договориться о встрече без длинной переписки.\n\n` +
      `Нажмите «🗓 Запланировать встречу» — я спрошу, кто идёт, соберу, когда всем удобно и откуда едут, и подберу место посередине. ` +
      `Обсуждаете как обычно, я не вмешиваюсь.\n\n<i>Сам по себе я ничего не собираю — начинаю, только когда кто-то нажмёт кнопку ниже.</i>\n\n<i>Команды есть и в меню «/»: /plan Название — начать, /collect — сводка.</i>`;
  }
  startKb(withHelp = true) {
    return this.kb([[["🗓 Запланировать встречу", "np:start"]], ...(withHelp ? [[["❓ Как это работает", "np:help"]]] as [string, string][][] : [])]);
  }

  /** Ближайшая назначенная встреча чата */
  async upcoming(chatId: number) {
    const [r] = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chatId} and r.status = 'confirmed' and r.event_at > ${this.now()} order by r.event_at limit 1`;
    return r ?? null;
  }
  /** Что ответить, если планирования сейчас нет: напомнить о назначенной встрече, если она есть */
  async noActive(chatId: number) {
    const up = await this.upcoming(chatId);
    if (!up) return "Сейчас ничего не планируется. Начать: /plan Название";
    const { m } = await this.roundCtx(up.id);
    return `Встреча «${m.title}» уже назначена: ${slotText(ws(up), up.confirmed_slot, true)}. Карточка — /status. Новое планирование: /plan Название`;
  }

  /** Текущее планирование в чате (если есть) */
  async activeRound(chatId: number) {
    const [r] = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chatId} and m.status = 'active' and r.status = 'collecting'
      order by r.created_at desc limit 1`;
    return r ?? null;
  }

  // deno-lint-ignore no-explicit-any
  async onMessage(msg: any) {
    const chat = msg.chat; const from = msg.from;
    if (!from || from.is_bot) return;
    const text: string = (msg.text ?? msg.caption ?? "").trim();

    if (chat.type === "private") {
      const dl = text.match(/^\/start\s+bud_([0-9a-f]{32})$/i);
      if (dl) { // организатор открыл личный чат по ссылке «бюджет мероприятия»
        const h = dl[1].toLowerCase();
        const rid = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
        const ctx = await this.roundCtx(rid).catch(() => null);
        if (!ctx || ctx.r.status !== "collecting") return this.send(chat.id, "Эта встреча уже назначена или отменена.");
        if (from.id !== ctx.m.organizer_id) return this.send(chat.id, "Бюджет этой встречи задаёт организатор.");
        const place = ctx.r.place ?? {};
        if (place.payer !== "org") { place.payer = "org"; await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${rid}`; await this.renderSummary(rid); }
        return this.send(chat.id, await this.orgBudgetText(rid), this.orgBudgetKb(rid, place));
      }
      return this.send(chat.id,
        `<b>Собрались</b> · сервис для групповых встреч\n` +
        `<i>Время и место — без длинной переписки.</i>\n\n` +
        `➡️ <b>/plan</b> Название — опрос «Кто идёт?»\n` +
        `💬 Обсуждаете как обычно — я учитываю, кто когда может\n` +
        `📋 <b>/collect</b> — одна сводка: участники, время, место\n` +
        `✅ Выбор фиксирую, закрепляю и напоминаю\n\n` +
        `<i>Добавьте меня в рабочий чат, чтобы начать.</i>`);
    }

    await this.sql`insert into chats (id, title) values (${chat.id}, ${chat.title ?? null})
      on conflict (id) do update set title = excluded.title`;
    const me = await this.getMe();
    if (msg.new_chat_members?.some((m: { id: number }) => m.id === me.id)) {
      return this.send(chat.id, this.welcomeText(), this.startKb());
    }

    const cmd = text.match(/^\/([a-z_]+)(?:@(\w+))?\s*([\s\S]*)$/i);
    if (cmd) {
      if (cmd[2] && cmd[2].toLowerCase() !== me.username.toLowerCase()) return; // команда другому боту
      return this.onCommand(cmd[1].toLowerCase(), cmd[3].trim(), msg);
    }
    // ответ на вопрос «Как прошла встреча?» — комментарий к отзыву
    if (msg.reply_to_message?.from?.id === me.id && text) {
      const [rr] = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
        where m.chat_id = ${chat.id} and r.review_message_id = ${msg.reply_to_message.message_id}`;
      if (rr) return this.saveComment(rr, from, text, msg.message_id);
    }
    // ответ на «Куда идёте?» — своё место (кино, парк, адрес)
    const own = await this.session(`ownplace:${chat.id}`);
    if (own && msg.reply_to_message?.message_id === own.id && text) {
      const [ro] = await this.sql`select * from rounds where id = ${own.round}`;
      await this.del(chat.id, own.id);
      await this.sql`delete from sessions where key = ${`ownplace:${chat.id}`}`;
      if (!ro) return;
      const place = { ...(ro.place ?? {}), own: text.replace(/\s+/g, " ").trim().slice(0, 120), own_by: nameOf(from) };
      await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${ro.id}`;
      await this.event("own_place", { chat: chat.id, round: ro.id, user: from.id, test: ro.is_test });
      if (ro.status === "confirmed" && place.card_id) {
        const [fresh] = await this.sql`select * from rounds where id = ${ro.id}`;
        return this.edit(chat.id, place.card_id, await this.cardText(ro.id), this.cardKb(fresh));
      }
      return this.renderSummary(ro.id);
    }
    // ответ на «Как назовём встречу?» — запускаем планирование с этим названием
    const ask = await this.session(`askplan:${chat.id}`);
    if (ask && msg.reply_to_message?.message_id === ask.id && text) {
      await this.del(chat.id, ask.id);
      await this.sql`delete from sessions where key = ${`askplan:${chat.id}`}`;
      return this.startPlan(chat.id, from, text.slice(0, 80));
    }
    // «@бот собери», «бот, предложи время»
    const mentioned = text.toLowerCase().includes("@" + me.username.toLowerCase()) ||
      (msg.reply_to_message?.from?.id === me.id);
    if (mentioned && /(собер|сводк|предлож|итог|подбер|что получ)/i.test(text)) return this.collect(chat.id, from);
    // планирования нет, а в чате договариваются о встрече или зовут бота — один раз тихо подсказываем, как начать
    if ((mentioned || INTENT.test(text)) && !(await this.activeRound(chat.id))) {
      const h = await this.session(`hint:${chat.id}`);
      if (!h || this.now().getTime() - new Date(h.at).getTime() > 6 * 3600_000) {
        await this.setSession(`hint:${chat.id}`, { at: this.now().toISOString() });
        return this.sendTemp(chat.id, null, `🗓 Похоже, вы хотите договориться о встрече. Я соберу, кто идёт, когда всем удобно и где встретиться — без длинной переписки.`,
          this.kb([[["🗓 Запланировать встречу", "np:start"], ["Не сейчас", "np:later"]]]));
      }
    }

    // всё остальное — молча запоминаем, если идёт планирование
    if (!text || text.length > 1500) return;
    const r = await this.activeRound(chat.id);
    if (!r) return;
    await this.sql`insert into chat_log (round_id, user_id, name, text, ts)
      values (${r.id}, ${from.id}, ${nameOf(from)}, ${text}, ${this.now()})`;
    // экономим шаг: как только время написали все, кто отметился в опросе (2+ человека), варианты собираются сами — без кнопки
    // а если уточнили («я воскресенье» → «с 14»), пока за время никто не голосовал, — опрос обновляется сам
    const pl = r.place ?? {};
    const autoOpen = !pl.step || (pl.step === "time" && pl.auto && !(await this.votes(r.id)).some((v) => v.kind === "time"));
    if (r.status === "collecting" && autoOpen && !r.summary_message_id) {
      const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
      if (ps.length >= 2 && ps.some((p) => p.user_id === from.id)) {
        const log: { user_id: number; name: string; text: string }[] = await this.sql`select user_id, name, text from chat_log where round_id = ${r.id} order by ts, id`;
        const rules = await this.analyzeRules(r, ps, log);
        const key = JSON.stringify(ps.map((p) => rules.people[p.user_id] ?? null));
        if (ps.every((p) => rules.people[p.user_id]) && key !== pl.auto) {
          await this.event("auto_collect", { chat: chat.id, meeting: r.meeting_id, round: r.id, test: r.is_test, props: { participants: ps.length } });
          await this.collect(chat.id, null);
          const [nr] = await this.sql`select place from rounds where id = ${r.id}`;
          await this.sql`update rounds set place = ${this.sql.json({ ...(nr.place ?? {}), auto: key })} where id = ${r.id}`;
        }
      }
    }
  }

  // deno-lint-ignore no-explicit-any
  async onCommand(cmd: string, arg: string, msg: any) {
    const chatId = msg.chat.id; const from = msg.from;
    switch (cmd) {
      case "start":
      case "help":
        return this.sendTemp(chatId, null,
          `<b>Собрались</b> · как это работает\n\n` +
          `➡️ <b>/plan</b> Название — опрос «Кто идёт?»\n` +
          `<i>Дальше — обычная переписка, я не вмешиваюсь.</i>\n` +
          `📋 <b>/collect</b> — сводка: участники, время, место\n` +
          `<i>или «@${(await this.getMe()).username} собери»</i>\n\n` +
          `<blockquote expandable><b>Ещё</b>\n/places — подборка мест\n/top — топ мест от наших пользователей\n/remind — напоминания\n/status — текущий статус\n/stop — отменить планирование\n` +
          `/testmode — учебный режим, без записи в метрики` + `\n/budgetmode — в учебном режиме: включить или выключить бюджет каждого участника (сравнение «до / после»)` +
          (this.env.dashboardUrl ? `\n/metrics — панель метрик` : "") + `</blockquote>`, this.startKb(false));
      case "plan":
      case "new": {
        const exists = await this.activeRound(chatId);
        if (exists) {
          const [m] = await this.sql`select title from meetings where id = ${exists.meeting_id}`;
          throw new UserError(`Уже идёт планирование «${m.title}». Сводка — /collect, отмена — /stop.`);
        }
        return this.startPlan(chatId, from, arg);
      }
      case "collect":
      case "slots":
        return this.collect(chatId, from);
      case "top": {
        const top: { name: string; metro: string; place: number; n: number; maps_url: string | null }[] = await this.sql`
          select v.name, v.metro, vr.place::float as place, vr.n, v.maps_url from venues v join venue_ratings vr on vr.venue_id = v.id
          where v.is_active and vr.n > 0 order by vr.place desc, vr.n desc limit 10`;
        if (!top.length) return this.sendTemp(chatId, null, `⭐ <b>Топ наших пользователей</b>\n<i>Пока нет оценок. После каждой встречи я спрашиваю, как прошло, — рейтинг соберётся из ваших отзывов.</i>`);
        return this.sendTemp(chatId, null, `⭐ <b>Топ мест от наших пользователей</b>\n\n` +
          top.map((x, i) => `${i + 1}. <b>${esc(x.name)}</b> · м. ${esc(x.metro)} — ${String(x.place).replace(".", ",")} ★ <i>(${x.n})</i>`).join("\n") +
          (this.env.placesUrl ? `\n\n<a href="${this.env.placesUrl}">Все места с отзывами</a>` : ""));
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
          // встреча уже назначена — показываем её карточку, а не «активной встречи нет»
          const up = await this.upcoming(chatId);
          if (up) return this.send(chatId, await this.cardText(up.id), this.cardKb(up));
          throw new UserError(await this.noActive(chatId));
        }
        const { m } = await this.roundCtx(r.id);
        const ps = await this.participants(r.id);
        const [{ n }] = await this.sql`select count(*)::int as n from chat_log where round_id = ${r.id}`;
        return this.sendTemp(chatId, r.id, `📋 <b>«${esc(m.title)}»</b> · в работе\n\n${this.peopleLine(ps)}\n\n<i>Сообщений в обсуждении: ${n}. Сводка — /collect</i>`);
      }
      case "stop": {
        const r = await this.activeRound(chatId);
        if (!r) throw new UserError("Активной встречи нет.");
        const { m } = await this.roundCtx(r.id);
        await this.sql`update rounds set status = 'closed', next_round_at = null where id = ${r.id}`;
        await this.sql`update meetings set status = 'stopped' where id = ${m.id}`;
        await this.sql`delete from chat_log where round_id = ${r.id}`;
        if (r.poll_message_id) await this.tg("stopPoll", { chat_id: chatId, message_id: r.poll_message_id }).catch(() => null);
        if (r.pin_message_id) await this.del(chatId, r.pin_message_id);
        if (r.summary_message_id) await this.del(chatId, r.summary_message_id);
        await this.cleanup(chatId, r.id);
        await this.event("plan_stopped", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test });
        return this.sendTemp(chatId, null, `Планирование «${esc(m.title)}» отменено. <i>Переписка удалена из памяти.</i>`);
      }
      case "testmode": {
        const [c] = await this.sql`update chats set is_test = not is_test where id = ${chatId} returning is_test`;
        return this.sendTemp(chatId, null, c.is_test
          ? "🧪 <b>Учебный режим включён</b>\n<i>Новые встречи не попадут в метрики, напоминания приходят чаще. /nextweek — запустить следующую неделю.</i>"
          : "Учебный режим выключен.");
      }
      case "budgetmode": { // индивидуальный проект: переключение «до / после» для пользовательских проверок
        const [c0] = await this.sql`select is_test from chats where id = ${chatId}`;
        if (!c0?.is_test) throw new UserError("Команда доступна в учебном режиме (/testmode).");
        const [c] = await this.sql`update chats set budget_v2 = not budget_v2 where id = ${chatId} returning budget_v2`;
        return this.sendTemp(chatId, null, c.budget_v2
          ? "💰 <b>Бюджет каждого участника — включён</b>\n<i>Новая версия: тихий личный бюджет на дружеских встречах, бюджет организатора на рабочих.</i>"
          : "💰 <b>Бюджет каждого участника — выключен</b>\n<i>Версия «до»: один общий бюджет на чат, его задаёт любой.</i>");
      }
      case "budget": { // бюджет: каждый за себя — меню; платит организатор — ссылка в личный чат только ему
        const r = await this.activeRound(chatId);
        if (!r) throw new UserError(await this.noActive(chatId));
        const { m } = await this.roundCtx(r.id);
        if ((r.place ?? {}).payer === "org") {
          if (from.id !== m.organizer_id) throw new UserError("Этим занимается организатор встречи.");
          return this.sendTemp(chatId, r.id, "Бюджет мероприятия — в личном чате с ботом.", { reply_markup: { inline_keyboard: [[{ text: "✏️ Открыть", url: await this.budgetLink(r.id) }]] } });
        }
        return this.sendTemp(chatId, r.id, this.budgetMenuText(), this.budgetMenuKb(r.id, r.place ?? {}));
      }
      case "nextweek": {
        const [c] = await this.sql`select is_test from chats where id = ${chatId}`;
        if (!c?.is_test) throw new UserError("Команда доступна в учебном режиме (/testmode).");
        await this.sql`update rounds set next_round_at = ${this.now()} where next_round_at is not null
          and meeting_id in (select id from meetings where chat_id = ${chatId})`;
        await this.tick();
        return;
      }
      case "metrics":
        return this.sendTemp(chatId, null, this.env.dashboardUrl ? `<b>Панель метрик</b>\n${this.env.dashboardUrl}` : "Панель метрик пока не настроена.");
    }
  }

  // ---------- планирование: опрос и плашка ----------

  // deno-lint-ignore no-explicit-any
  async startPlan(chatId: number, from: any, arg: string, meeting?: any) {
    const [c] = await this.sql`select is_test, remind_every_days, day_reminder from chats where id = ${chatId}`;
    let m = meeting;
    if (!m) {
      let title = arg.trim() || "Встреча";
      let duration = 90;
      const d = title.match(/(\d+(?:[.,]\d)?)\s*(?:ч|час)/i);
      if (d) { duration = Math.round(parseFloat(d[1].replace(",", ".")) * 60); title = title.replace(d[0], "").replace(/\s+на\s*$/, "").trim() || "Встреча"; }
      [m] = await this.sql`insert into meetings (chat_id, organizer_id, organizer_name, title, duration_min, recurrence, status, is_test, created_at)
        values (${chatId}, ${from.id}, ${nameOf(from)}, ${title.slice(0, 80)}, ${Math.min(Math.max(duration, 30), 600)}, 'once', 'active', ${c?.is_test ?? false}, ${this.now()})
        returning *`;
    }
    const [{ n }] = await this.sql`select coalesce(max(number), 0)::int as n from rounds where meeting_id = ${m.id}`;
    const now = this.now(); const s = msk(now);
    const [r] = await this.sql`insert into rounds (meeting_id, number, starts_on, is_test, created_at, remind_every_days, day_reminder)
      values (${m.id}, ${n + 1}, ${`${s.y}-${String(s.m + 1).padStart(2, "0")}-${String(s.d).padStart(2, "0")}`}, ${m.is_test}, ${now},
              ${c?.remind_every_days ?? 1}, ${c?.day_reminder ?? "morning"}) returning *`;
    const members = await this.tg("getChatMemberCount", { chat_id: chatId }).catch(() => null);
    const poll = await this.tg("sendPoll", {
      chat_id: chatId, question: `Кто идёт на «${m.title}»?`.slice(0, 300), is_anonymous: false,
      options: [{ text: "Иду" }, { text: "Пока не знаю" }, { text: "Не смогу" }],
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

  async participants(roundId: string): Promise<{ user_id: number; name: string; status: string }[]> {
    return await this.sql`select user_id, name, status from participants where round_id = ${roundId} order by updated_at`;
  }
  peopleLine(ps: { name: string; status: string }[]) {
    const by = (s: string) => ps.filter((p) => p.status === s).map((p) => esc(p.name));
    const go = by("going"), maybe = by("maybe"), no = by("no");
    if (!ps.length) return "<i>В опросе пока никто не отметился.</i>";
    return [go.length ? `✅ <b>Идут</b> · ${go.join(", ")}` : "", maybe.length ? `🤔 <b>Думают</b> · ${maybe.join(", ")}` : "", no.length ? `🙅 <b>Не смогут</b> · ${no.join(", ")}` : ""]
      .filter(Boolean).join("\n");
  }
  /** Закреплённая плашка: всегда один текущий шаг — сначала время, потом место */
  async plashkaText(roundId: string, collected = false) {
    const { r, m } = await this.roundCtx(roundId);
    const ps = await this.participants(r.id);
    const going = ps.filter((p) => p.status !== "no").length;
    const place = r.place ?? {};
    // карта пути, как в игре: пройденное зачёркнуто, «вы здесь» — текущий шаг, до финиша — сколько осталось
    const stage = !going ? 0 : place.step === "place" ? 2 : 1;
    const pts: [string, string][] = [
      ["Кто идёт", going ? `${going}` : ""],
      ["Когда", place.step === "place" && r.picked_slot ? slotText(ws(r), r.picked_slot) : ""],
      ["Где", ""],
      ["Встреча 🎉", ""],
    ];
    const map = pts.map(([name, val], i) => i < stage ? `✅ <s>${name}</s>${val ? ` · ${esc(val)}` : ""}` : i === stage ? `➡️ <b>${name}</b> · <i>вы здесь</i>` : `▫️ ${name}`).join("\n   ┊\n");
    const left = 3 - stage;
    const head = (m.is_test ? "🧪 <i>учебная встреча</i>\n" : "") +
      `🗓 <b>«${esc(m.title)}»</b>${r.number > 1 ? ` · неделя ${r.number}` : ""} · <i>до встречи ${left} ${plural(left, "шаг", "шага", "шагов")}</i>\n\n` +
      `<blockquote>${map}</blockquote>\n\n` +
      `${this.peopleLine(ps)}\n\n`;
    const vs = await this.votes(r.id);
    const votedOf = (k: string) => { const s = new Set(vs.filter((v) => v.kind === k).map((v) => v.user_id)); return ps.filter((p) => p.status !== "no" && s.has(p.user_id)).length; };
    const an = (await this.session(`an:${r.id}`)) ?? {};
    const step = place.step === "place"
      ? `<b>Шаг 3 из 3 · место</b>\n` +
        (place.ppoll ? `Отметьте места в опросе ниже — голос можно поменять. Проголосовали: ${votedOf("place")} из ${going}.\nКогда готовы — «✅ Назначить встречу» под опросом.`
          : `По желанию — бюджет и цель встречи, потом «📍 Показать варианты».`)
      : place.step === "time"
      ? `<b>Шаг 2 из 3 · время</b>\n` +
        (place.tpoll ? `Отметьте в опросе ниже все подходящие варианты — голос можно поменять. Проголосовали: ${votedOf("time")} из ${going}.` +
          (an.noData?.length ? `\n<i>Ещё не написали, когда могут: ${an.noData.map(esc).join(", ")}.</i>` : "") +
          (an.via === "llm" ? `\n<i>Варианты собрал ИИ по переписке — проверьте.</i>` : "") +
          `\n\n<i>Ничего не подходит? Напишите в чат, когда можете, и нажмите «🔄 Обновить варианты».</i>`
          : `Напишите в чат, когда вам удобно, и нажмите «🔄 Обновить».`)
      : collected || r.summary_message_id
      ? `➡️ <b>Шаг 3 из 3 · голосуем</b>\nВремя и место — в сводке, голосуйте кнопками в ней.`
      : !going
      ? `<b>Шаг 1 из 3 · кто идёт</b>\nОтметьтесь в опросе выше — время и пожелания учитываю только у участников.`
      : `<b>Шаг 2 из 3 · время</b>\nНапишите в чат обычными словами, когда вам удобно и откуда поедете — например <i>«чт после 19, я с Курской»</i>.\n\n` +
        `<i>Место пока не выбираем: подберу его посередине, когда будет понятно время.</i>\n\n` +
        `Как только напишут все — сам соберу варианты. Можно и раньше: «📋 Собрать варианты».`;
    return head + step;
  }
  async plashkaKb(roundId: string, collected = false) {
    const { r } = await this.roundCtx(roundId);
    if ((r.place ?? {}).step) return { reply_markup: { inline_keyboard: [] } }; // кнопки — у текущего шага, чтобы не путать
    return this.kb([[collected || r.summary_message_id ? ["📋 Показать сводку", `sv:${r.id}`] : ["📋 Собрать варианты", `co:${r.id}`]]]);
  }

  // deno-lint-ignore no-explicit-any
  async onPollAnswer(pa: any) {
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
  async collect(chatId: number, from: any) {
    const r = await this.activeRound(chatId);
    if (!r) throw new UserError(await this.noActive(chatId));
    const { m } = await this.roundCtx(r.id);
    const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
    if (!ps.length) throw new UserError("В опросе «Кто идёт?» пока нет отметок — сводку соберу после них.");
    const log: { user_id: number; name: string; text: string }[] =
      await this.sql`select user_id, name, text from chat_log where round_id = ${r.id} order by ts, id`;
    await this.sql`update rounds set collects = collects + 1 where id = ${r.id}`;
    // сводку пересобирают в другой день: окно начинаем с сегодня, чтобы не предлагать прошедшие даты
    if (!sameDay(this.now(), ws(r)) && ws(r) < this.now()) {
      r.place = { ...(r.place ?? {}), window_start: this.now().toISOString() };
      await this.sql`update rounds set place = ${this.sql.json(r.place)} where id = ${r.id}`;
    }

    const an = await this.analyze(r, m, ps, log);
    // ответы участников — в базу (для метрик и сверки)
    for (const p of ps) {
      const parsed = an.people[p.user_id];
      if (!parsed) continue;
      await this.sql`insert into responses (round_id, user_id, user_name, raw_text, parsed, via, confirmed, is_test, created_at, updated_at)
        values (${r.id}, ${p.user_id}, ${p.name}, ${an.evidence[p.user_id] ?? null}, ${this.sql.json(parsed)}, ${an.via}, true, ${r.is_test}, ${this.now()}, ${this.now()})
        on conflict (round_id, user_id) do update set parsed = excluded.parsed, raw_text = excluded.raw_text, via = excluded.via,
          confirmed = true, user_name = excluded.user_name, updated_at = excluded.updated_at`;
    }
    // время
    const people = ps.filter((p) => an.people[p.user_id]).map((p) => ({ userId: p.user_id, name: p.name, parsed: an.people[p.user_id]! }));
    let dows = windowDows(ws(r));
    if (msk(this.now()).minutes > 17 * 60 && sameDay(this.now(), ws(r))) dows = dows.slice(1);
    const slots = people.length ? findSlots(people, m.duration_min, dows, 3).map((s) => ({ ...s, total: ps.length })) : [];
    // место
    const place = r.place ?? {};
    const stations = await this.stations();
    const byName = new Map(stations.map((s) => [s.name.toLowerCase().replace(/ё/g, "е"), s]));
    const st: Record<string, { name: string; station: string }> = { ...(place.stations ?? {}) };
    for (const x of an.stations) {
      const s = byName.get(x.name.toLowerCase().replace(/ё/g, "е")) ?? matchStation(x.name, stations);
      const who = ps.find((p) => p.user_id === x.user) ?? (await this.sql`select name from chat_log where round_id = ${r.id} and user_id = ${x.user} limit 1`)[0];
      if (s && who) st[x.user] = { name: who.name, station: s.name };
    }
    if (an.format) place.format = an.format;
    if (an.vibe) place.vibe = an.vibe;
    const venues: Venue[] = await this.sql`select * from venues where is_active and city = 'Москва'`;
    const mentioned: { id?: number; name: string; by?: string }[] = [];
    for (const v of an.venues) {
      const hit = venues.find((x) => x.name.toLowerCase() === v.name.toLowerCase() || v.name.toLowerCase().includes(x.name.toLowerCase()));
      if (!mentioned.some((mm) => mm.name.toLowerCase() === (hit?.name ?? v.name).toLowerCase())) mentioned.push({ id: hit?.id, name: hit?.name ?? v.name, by: v.by });
    }
    const pts = Object.values(st).map((x) => stations.find((s) => s.name === x.station)).filter(Boolean) as Station[];
    const mid = midpoint(pts);
    const ranked = await this.withRatings(rankVenues(venues, stations, mid, place.format ?? undefined, place.vibe ?? undefined));
    const mentionedIds = mentioned.filter((x) => x.id).map((x) => x.id!);
    place.stations = st;
    place.mentioned = mentioned;
    place.ranked = [...mentionedIds, ...ranked.map((x) => x.venue.id).filter((id) => !mentionedIds.includes(id))].slice(0, 12);
    place.km = Object.fromEntries(ranked.map((x) => [x.venue.id, Math.round(x.km * 10) / 10]));
    place.center = pts.length ? nearestStation(mid, stations).name : null;
    place.mid = pts.length ? mid : null;
    place.limit = 12;
    await this.sql`update rounds set proposed_slots = ${this.sql.json(slots)}, place = ${this.sql.json(place)} where id = ${r.id}`;
    // варианты времени могли смениться: голоса за исчезнувшие варианты снимаем, их авторов попросим переголосовать
    const keys = slots.map(slotKey);
    await this.sql`delete from votes where round_id = ${r.id} and kind = 'time' and not (option = any(${keys}::text[]))`;
    await this.event("collect_requested", { chat: chatId, meeting: m.id, round: r.id, user: from?.id, test: r.is_test,
      props: { via: an.via, participants: ps.length, with_time: people.length, slots: slots.length, stations: pts.length, mentioned: mentioned.length, log: log.length } });
    await this.setSession(`an:${r.id}`, { noData: ps.filter((p) => !an.people[p.user_id]).map((p) => p.name), noneWeek: people.filter((p) => p.parsed.noneThisWeek).map((p) => p.name), via: an.via });
    // старую сводку и служебные сообщения убираем; дальше — шаг «время»: опрос с вариантами
    if (r.summary_message_id) { await this.del(chatId, r.summary_message_id); await this.sql`update rounds set summary_message_id = null where id = ${r.id}`; }
    await this.cleanup(chatId, r.id);
    await this.timeStep(r.id);
  }

  // ---------- пошаговый сценарий: время → место → итог (опросы Telegram) ----------

  // deno-lint-ignore no-explicit-any
  async dropStep(chatId: number, place: any) {
    for (const k of ["tpoll", "ppoll"]) if (place[k]?.msg) await this.del(chatId, place[k].msg);
    if (place.stepmsg) await this.del(chatId, place.stepmsg);
    delete place.tpoll; delete place.ppoll; delete place.stepmsg;
  }
  /** Шаг «время»: опрос с вариантами (можно несколько, голос можно поменять) или просьба написать, когда удобно. */
  async timeStep(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    await this.dropStep(m.chat_id, place);
    place.step = "time";
    await this.sql`delete from votes where round_id = ${r.id} and kind in ('time', 'place')`;
    await this.sql`update rounds set picked_slot = null where id = ${r.id}`;
    const slots: Slot[] = r.proposed_slots ?? [];
    const an = (await this.session(`an:${r.id}`)) ?? {};
    if (!slots.length) {
      const sent = await this.send(m.chat_id, `🗓 <b>Шаг 2 · время</b>\n\nПока не нашёл времени, которое подходит всем.` +
        (an.noData?.length ? `\nЕщё не написали, когда могут: <b>${an.noData.map(esc).join(", ")}</b>.` : "") +
        `\n\nНапишите в чат обычными словами, например <i>«вс с 14»</i>, и нажмите «Обновить».`,
        this.kb([[["🔄 Обновить", `co:${r.id}`]]]));
      place.stepmsg = sent?.message_id;
    } else {
      const opt = (s: Slot) => `${slotText(ws(r), s)} · ${s.who.length >= s.total ? "могут все" : `могут ${s.who.length} из ${s.total}`}`.slice(0, 100);
      const poll = await this.sendPoll({
        chat_id: m.chat_id, question: `«${m.title}»: когда встречаемся? Отметьте все подходящие варианты`.slice(0, 300),
        is_anonymous: false, allows_multiple_answers: true, options: slots.map((s) => ({ text: opt(s) })),
        reply_markup: this.kb([[["🔄 Обновить варианты", `co:${r.id}`], ["➡️ Дальше: место", `nx:${r.id}`]],
          ...(await this.budgetRow(r))]).reply_markup,
      });
      place.tpoll = { id: poll.poll.id, msg: poll.message_id, opts: slots.map(slotKey) };
    }
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.refreshPlashka(r.id);
  }
  /** Тихий бюджет — рядом с выбором времени, пока люди и так в опросе; ценность — прямо на кнопке. */
  // deno-lint-ignore no-explicit-any
  async budgetRow(r: any): Promise<[string, string][][]> {
    const place = r.place ?? {};
    if (place.payer === "org" || !(await this.priceRule(r.id, place)).v2) return [];
    return [[["✏️ Мой бюджет тайно · чтобы никто не переплатил", `bm:${r.id}`]]];
  }
  async refreshPlashka(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.pin_message_id && r.status === "collecting") await this.edit(m.chat_id, r.pin_message_id, await this.plashkaText(r.id), await this.plashkaKb(r.id)).catch(() => null);
  }
  /** Время выбрано: вариант с наибольшим числом голосов (при равенстве — тот, что выше). */
  // deno-lint-ignore no-explicit-any
  async pickTime(roundId: string, from: any) {
    const { r, m } = await this.roundCtx(roundId);
    const slots: Slot[] = r.proposed_slots ?? [];
    const vt = tally(await this.votes(r.id), "time");
    const best = slots.map((s, i) => ({ s, i, n: vt.get(slotKey(s))?.length ?? 0 })).sort((a, b) => b.n - a.n || a.i - b.i)[0];
    if (!best?.n) return false;
    await this.sql`update rounds set picked_slot = ${this.sql.json(best.s)} where id = ${r.id}`;
    await this.event("slot_picked", { chat: m.chat_id, meeting: m.id, round: r.id, user: from?.id, test: r.is_test, props: { option: slotKey(best.s), step: true } });
    await this.placePoll(r.id); // без промежуточного экрана: сразу опрос мест, бюджет и цель — кнопками под ним
    return true;
  }
  /** Шаг «место»: сначала по желанию бюджет и цель, потом — опрос с местами. */
  async placeStep(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    await this.dropStep(m.chat_id, place);
    place.step = "place";
    await this.sql`delete from votes where round_id = ${r.id} and kind = 'place'`;
    const v2 = (await this.priceRule(r.id, place)).v2;
    const text = `📍 <b>Шаг 3 · место</b>\n\n🗓 Время: <b>${slotText(ws(r), r.picked_slot, true)}</b>\n\n` +
      (place.center ? `Подберу места около <b>м. ${esc(place.center)}</b> — посередине для всех.` : `Подберу места в центре. Напишите в чат, откуда поедете, — учту.`) +
      (v2 && place.payer !== "org" ? `\n\nПо желанию: ✏️ свой бюджет (его видите только вы) и ⭐ цель встречи.` : `\n\nПо желанию: ⭐ цель встречи.`) +
      `\n\nДальше — «Показать варианты», пришлю опрос.`;
    const rows: [string, string][][] = [[["📍 Показать варианты", `pp:${r.id}`]]];
    if (v2) rows.push(place.payer === "org" ? [["⭐ Цель встречи", `pd:${r.id}`]] : [["✏️ Мой бюджет", `bm:${r.id}`], ["⭐ Цель встречи", `pd:${r.id}`]]);
    else rows.push([["🎯 Формат и бюджет", `pd:${r.id}`]]);
    rows.push([["↩️ Назад: время", `bk:${r.id}`]]);
    const sent = await this.send(m.chat_id, text, this.kb(rows));
    place.stepmsg = sent?.message_id;
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.refreshPlashka(r.id);
  }
  /** Опрос «Где встречаемся?»: 4 лучших места под всех + «решим сами / своё место». */
  async placePoll(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const rule = await this.priceRule(r.id, place);
    const ids = (await this.candidates(r.id, place)).slice(0, 4);
    if ((selectedCuisine(place) || selectedDiet(place)) && !ids.length) {
      await this.dropStep(m.chat_id, place);
      await this.sql`delete from votes where round_id = ${r.id} and kind = 'place'`;
      place.step = "place";
      const sent = await this.send(m.chat_id, "По выбранным фильтрам и бюджету мест не нашлось. Сбросьте фильтр или измените бюджет.",
        this.kb([[["Любые позиции", `df:${r.id}:all`]], [["Любая кухня", `cu:${r.id}:all`]], [["↩️ Назад: время", `bk:${r.id}`]]]));
      place.stepmsg = sent.message_id;
      await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
      return;
    }
    const vs: Venue[] = ids.length ? await this.sql`select * from venues where id in ${this.sql(ids)}` : [];
    const ordered = ids.map((id) => vs.find((v) => v.id === id)!).filter(Boolean);
    const showCheck = rule.v2 && place.payer !== "org";
    const options = ordered.map((v) => `${v.name} · м. ${v.metro}${showCheck && v.avg_check ? ` · ~${String(v.avg_check).replace(/^~\s*/, "")}` : ""}`.slice(0, 100));
    options.push((place.own ? `Своё место: ${place.own}` : "Решим сами / своё место").slice(0, 100));
    await this.dropStep(m.chat_id, place);
    place.step = "place";
    await this.sql`delete from votes where round_id = ${r.id} and kind = 'place'`;
    const prefs: [string, string][] = rule.v2 ? [...(place.payer === "org" ? [] : [["✏️ Мой бюджет тайно", `bm:${r.id}`] as [string, string]]), ["⭐ Цель встречи", `pd:${r.id}`]] : [["🎯 Формат и бюджет", `pd:${r.id}`]];
    if ((await this.cuisineChoices(r.id, place)).length) prefs.push([`Кухня: ${selectedCuisine(place) ? CUISINES[selectedCuisine(place)!] : "любая"}`, `cu:${r.id}:open`]);
    if (selectedDiet(place) || (await this.dietChoices(r.id, place)).length) prefs.push([`🌱 ${selectedDiet(place) ? DIETS[selectedDiet(place)!] : "Позиции в меню"}`, `df:${r.id}:open`]);
    const poll = await this.sendPoll({
      chat_id: m.chat_id, question: `${slotText(ws(r), r.picked_slot)} · где встречаемся? Отметьте все подходящие места`.slice(0, 300), is_anonymous: false, allows_multiple_answers: true,
      options: options.map((text) => ({ text })),
      reply_markup: this.kb([[["🔎 Листать места", `vc:${r.id}:0`]], prefs, [["✅ Назначить встречу", `fx:${r.id}`]], [["↩️ Назад: время", `bk:${r.id}`]]]).reply_markup,
    });
    place.ppoll = { id: poll.poll.id, msg: poll.message_id, opts: [...ordered.map((v) => String(v.id)), "none"], key: ordered.map((v) => v.id).join(",") + "|" + (place.payer ?? "") };
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.refreshPlashka(r.id);
  }
  /** Голос в опросе «когда» или «где»: голос можно поменять или снять — Telegram пришлёт новый ответ. */
  // deno-lint-ignore no-explicit-any
  async onStepPoll(pa: any) {
    const [r] = await this.sql`select * from rounds where status = 'collecting' and (place->'tpoll'->>'id' = ${pa.poll_id} or place->'ppoll'->>'id' = ${pa.poll_id})`;
    if (!r) return;
    const place = r.place ?? {};
    const kind = place.tpoll?.id === pa.poll_id ? "time" : "place";
    const opts: string[] = (kind === "time" ? place.tpoll : place.ppoll).opts ?? [];
    const user = pa.user;
    // проголосовал — значит идёт (даже если раньше не отмечался или передумал)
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
    if (kind === "place" && (pa.option_ids ?? []).some((i: number) => opts[i] === "none") && !place.own) {
      const { m } = await this.roundCtx(r.id);
      await this.askOwnPlace(m.chat_id, r.id);
    }
    if (all && kind === "time") return void await this.pickTime(r.id, user);
    if (all && kind === "place") return void await this.finalizeByVotes(r.id, null);
    await this.refreshPlashka(r.id);
  }
  /** «Назад»: из опроса мест — к настройкам места, из места — к выбору времени. */
  async stepBack(roundId: string) {
    const { r } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    void place;
    return this.timeStep(r.id);
  }

  /** Разбор переписки: нейросеть, а без неё — правила. */
  // deno-lint-ignore no-explicit-any
  async analyze(r: any, m: any, ps: { user_id: number; name: string }[], log: { user_id: number; name: string; text: string }[]) {
    const rules = await this.analyzeRules(r, ps, log);
    if (this.env.llm && log.length) {
      try {
        const res = await llmCollect(this.env.llm, m.title, ws(r), ps, log);
        if (res) {
          // кого нейросеть не поняла — берём из правил, чтобы человек не «пропал» из расчёта
          for (const p of ps) if (!res.people[p.user_id] && rules.people[p.user_id]) {
            res.people[p.user_id] = rules.people[p.user_id]; res.evidence[p.user_id] = rules.evidence[p.user_id];
          }
          if (!res.stations.length) res.stations = rules.stations;
          return { ...res, via: "llm" };
        }
      } catch (e) { console.error("llm collect failed", e); }
    }
    return rules;
  }

  // deno-lint-ignore no-explicit-any
  async analyzeRules(r: any, ps: { user_id: number; name: string }[], log: { user_id: number; name: string; text: string }[]) {
    // правила: только сообщения, явно похожие на ответ про время встречи
    const people: Record<number, Parsed> = {}; const evidence: Record<number, string> = {};
    for (const p of ps) {
      let acc: Parsed | null = null; const used: string[] = [];
      for (const l of log.filter((x) => x.user_id === p.user_id)) {
        if (!strongAvailability(l.text)) continue;
        const parsed = parseAvailability(l.text, msk(ws(r)).dow, ws(r));
        if (!parsed) continue;
        acc = acc ? mergeParsed(acc, parsed, isAdditive(l.text)) : parsed;
        used.push(l.text);
      }
      if (acc) { people[p.user_id] = acc; evidence[p.user_id] = used.join(" | ").slice(0, 500); }
    }
    const stations: { user: number; name: string }[] = [];
    const list = await this.stations();
    for (const l of log) {
      if (l.text.split(/\s+/).length > 10) continue;
      const s = matchStation(l.text, list);
      if (s) stations.push({ user: l.user_id, name: s.name });
    }
    const venues: { name: string; by?: string }[] = [];
    const all: Venue[] = await this.sql`select name from venues where is_active`;
    for (const l of log) for (const v of all) if (v.name.length >= 4 && l.text.toLowerCase().includes(v.name.toLowerCase())) venues.push({ name: v.name, by: l.name });
    return { people, evidence, stations, venues, format: null as string | null, vibe: null as string | null, via: "text" };
  }

  /** Сводка: путь (пройденные шаги зачёркнуты) → участники → время → место; служебное — в свёрнутой цитате */
  async summaryText(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const an = (await this.session(`an:${r.id}`)) ?? {};
    const ps = await this.participants(r.id);
    const slots: Slot[] = r.proposed_slots ?? [];
    const place = r.place ?? {};
    const names = new Map(ps.map((p) => [p.user_id, p.name]));
    const vs = await this.votes(r.id);
    const vt = tally(vs, "time"), vpl = tally(vs, "place");
    const collecting = r.status === "collecting";
    const bud = await this.budgetInfo(r);
    let t = `📋 <b>«${esc(m.title)}» · сводка</b>\n\n`;
    if (collecting) t += this.checklist(ps, slots, place, vs, bud) + "\n\n";

    // участники
    t += `👥 <b>Участники</b>\n${this.peopleLine(ps)}\n`;
    if (an.noData?.length) t += `<i>Пока не написали, когда могут: ${an.noData.map(esc).join(", ")}.</i>\n`;
    if (an.noneWeek?.length) t += `<i>На этой неделе не смогут: ${an.noneWeek.map(esc).join(", ")}.</i>\n`;

    // время
    t += `\n🗓 <b>Время</b>${r.picked_slot ? "" : ` · ${fmtDur(m.duration_min)}`}\n`;
    if (r.picked_slot) t += `✅ <b>${slotText(ws(r), r.picked_slot, true)}</b>\n`;
    else if (!slots.length) t += `<i>пока нет вариантов</i>\n`;
    else t += slots.map((s, i) => {
      const who = s.who.length === s.total ? "<i>могут все</i>" : `<i>могут ${s.who.length} из ${s.total}: ${s.who.map((id) => esc(names.get(id) ?? "")).join(", ")}</i>`;
      const v = vt.get(slotKey(s)) ?? [];
      return `${["⭐", "2️⃣", "3️⃣"][i] ?? `${i + 1}.`} ${i === 0 ? `<b>${slotText(ws(r), s)}</b>` : slotText(ws(r), s)}\n      ${who}` +
        (v.length ? `\n      ✅ <b>${v.length}</b> · ${v.map(esc).join(", ")}` : "");
    }).join("\n\n") + "\n";

    // место
    t += `\n📍 <b>Место</b>\n`;
    const st = Object.values(place.stations ?? {}) as { name: string; station: string }[];
    if (place.chosen && place.chosen !== "none") t += `✅ <b>${esc(place.chosen_name ?? "")}</b>\n`;
    else if (place.chosen === "none") t += place.own ? `✅ <b>${esc(place.own)}</b>\n` : `<i>Выбираете сами.</i>\n`;
    else {
      if (place.center) t += `Удобнее всего — около <b>м. ${esc(place.center)}</b>\n`;
      if (place.goal && GOALS[place.goal]) t += `Цель · ${GOALS[place.goal].label}\n`;
      if (place.own) t += `\n✏️ <b>Своё место</b> · ${esc(place.own)}${place.own_by ? ` <i>— ${esc(place.own_by)}</i>` : ""}\n`;
      if (vpl.size) {
        const ids = [...vpl.keys()].filter((k) => k !== "none").map(Number);
        const vn: { id: number; name: string }[] = ids.length ? await this.sql`select id, name from venues where id in ${this.sql(ids)}` : [];
        t += "\n" + [...vpl.entries()].sort((a, b) => b[1].length - a[1].length)
          .map(([k, who]) => `✅ <b>${k === "none" ? "Решим сами" : esc(vn.find((x) => String(x.id) === k)?.name ?? "место")}</b> · ${who.length} — ${who.map(esc).join(", ")}`).join("\n\n") + "\n";
      } else if (!place.center) t += `<i>пока не выбрали — откройте «📍 Места»</i>\n`;
    }

    // подробности и служебное — свёрнуто, чтобы не мешало читать главное
    const det: string[] = [];
    if (collecting && !place.chosen) {
      if (st.length) det.push(`<b>Откуда едут</b>\n${st.map((x) => `${esc(x.name)} — ${esc(x.station)}`).join("\n")}`);
      if (place.mentioned?.length) det.push(`<b>Предлагали в чате</b>\n${place.mentioned.map((x: { name: string; by?: string }) => `${esc(x.name)}${x.by ? ` · ${esc(x.by)}` : ""}`).join("\n")}`);
      if (!bud.v2 && (place.format || place.vibe || place.price)) det.push(`<b>Формат</b> · ${[place.format && FORMATS[place.format], place.vibe && VIBES[place.vibe], place.price && `${PRICES[place.price]} (${PRICE_HINT[place.price]})`].filter(Boolean).join(" · ")}`);
      if (!place.mentioned?.length) det.push(`<b>Своё место</b>\nНапишите название в чат и нажмите «🔄 Обновить» — поставлю его первым в подборке.`);
    }
    if (collecting && slots.length) {
      const st2 = await this.voteState(r.id);
      det.push(`<b>Как голосуем</b>\nМожно за несколько вариантов. Проголосовали: ${st2.votedBoth} из ${st2.active}. ` +
        `Назначу встречу, когда проголосуют все${st2.canFix ? " — или по большинству кнопкой «Назначить по голосам»" : ""}.`);
      if (this.env.google) {
        const cal: { name: string }[] = await this.sql`select name from calendar_events where round_id = ${r.id} order by created_at`;
        if (cal.length) det.push(`<b>Google Календарь</b>\nПредварительно у: ${cal.map((x) => esc(x.name)).join(", ")}. После назначения нажмите кнопку в итоговой карточке — событие обновится.`);
      }
    }
    if (an.via === "llm") det.push(`<i>Собрано с помощью ИИ — проверьте детали.</i>`);
    if (det.length) t += `\n<blockquote expandable><b>Подробнее</b>\n\n${det.join("\n\n")}</blockquote>`;
    return t;
  }
  /** Путь договорённости: пройденные шаги зачёркнуты, текущий — со стрелкой и подсказкой, что сделать */
  // deno-lint-ignore no-explicit-any
  checklist(ps: { user_id: number; status: string }[], slots: Slot[], place: any, vs: { user_id: number; kind: string }[], bud?: BudgetInfo) {
    const act = ps.filter((p) => p.status !== "no");
    const st = Object.keys(place.stations ?? {}).length;
    const votedT = new Set(vs.filter((v) => v.kind === "time").map((v) => v.user_id));
    const votedP = new Set(vs.filter((v) => v.kind === "place").map((v) => v.user_id));
    const both = act.filter((p) => votedT.has(p.user_id) && votedP.has(p.user_id)).length;
    const steps: [boolean, string, string][] = [
      [act.length > 0, "Кто идёт", "отметьтесь в опросе «Кто идёт?» выше"],
      [slots.length > 0, "Время", "напишите в чат, когда удобно (например «чт после 19»), и нажмите «🔄 Обновить»"],
      [st > 0 || (place.mentioned ?? []).length > 0, "Откуда едут", "напишите в чат, с какого метро удобно, и нажмите «🔄 Обновить» — подберу места посередине"],
      [act.length > 0 && both === act.length, "Голосуем", `проголосовали ${both} из ${act.length}, кнопки ниже`],
    ];
    const cur = steps.findIndex(([ok]) => !ok);
    const lines = steps.map(([ok, name, hint], i) => ok ? `✅ <s>${name}</s>` : i === cur ? `➡️ <b>${name}</b> — ${hint}` : `▫️ ${name}`);
    // необязательное — одной строкой, и только пока не выбрано; про бюджет при тихом выборе не пишем
    const opt = bud?.v2 ? [!place.goal && "«⭐ Цель встречи»", !bud.work && !bud.any && "«✏️ Бюджет»"].filter(Boolean).join(" и ").replace(/^(.+)$/, "по желанию — $1")
      : !place.format && !place.price ? "по желанию — «🎯 Формат и бюджет»" : "";
    return `<blockquote>${lines.join("\n")}${opt ? `\n<i>${opt}</i>` : ""}</blockquote>` + (cur < 0 ? `\n✅ <b>Всё готово — назначаю встречу</b>` : "");
  }
  async summaryKb(roundId: string) {
    const { r } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const slots: Slot[] = r.proposed_slots ?? [];
    const rows: [string, string][][] = [];
    const vs = await this.votes(r.id);
    const vt = tally(vs, "time"), vpl = tally(vs, "place");
    const n = (x?: string[]) => (x?.length ? ` · ${x.length}` : "");
    if (!r.picked_slot && slots.length) rows.push(slots.map((s, i) => [`${i === 0 ? "⭐ " : ""}${DAY_SHORT[s.dow]} ${fmtTime(s.start)}${n(vt.get(slotKey(s)))}`, `ts:${r.id}:${i}`] as [string, string]));
    if (!place.chosen) {
      const has = Object.keys(place.stations ?? {}).length || place.mentioned?.length;
      void has;
      if ((await this.priceRule(r.id, place)).v2) {
        rows.push([[`📍 Места`, `vc:${r.id}:0`], ["⭐ Цель встречи", `pd:${r.id}`]]);
        // если платит организатор — в группе про деньги ничего нет
        rows.push(place.payer === "org" ? [[`🤝 Место решим сами${n(vpl.get("none"))}`, `pn:${r.id}`]]
          : [["✏️ Бюджет", `bm:${r.id}`], [`🤝 Место решим сами${n(vpl.get("none"))}`, `pn:${r.id}`]]);
      } else {
        rows.push([[`📍 Места`, `vc:${r.id}:0`], ["🎯 Формат и бюджет", `pd:${r.id}`]]);
        rows.push([[`🤝 Место решим сами${n(vpl.get("none"))}`, `pn:${r.id}`]]);
      }
    }
    if (r.status === "collecting" && (await this.voteState(r.id)).canFix) rows.push([["✅ Назначить по голосам", `fx:${r.id}`]]);
    rows.push([["🔄 Обновить", `co:${r.id}`], ["🔔 Напоминания", `rs:${r.id}`]]);
    const kb = this.kb(rows);
    // в календарь можно добавить ещё до назначения: предварительно, на лидирующее время; после назначения событие обновится
    if (this.env.google && this.env.functionUrl && r.status === "collecting" && slots.length) {
      kb.reply_markup.inline_keyboard.splice(kb.reply_markup.inline_keyboard.length - 1, 0,
        [{ text: "📅 В Google Календарь · предварительно", url: `${this.env.functionUrl}/gcal?r=${r.id}&s=${await linkSig(this.env.webhookSecret, r.id)}` } as never]);
    }
    return kb;
  }
  async renderSummary(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const pl = r.place ?? {};
    if (r.status === "collecting" && pl.step === "place" && pl.ppoll) { // бюджет или цель поменялись — пересобираем опрос мест, если подборка другая
      const key = (await this.candidates(r.id, pl)).slice(0, 4).join(",") + "|" + (pl.payer ?? "");
      if (key !== pl.ppoll.key) await this.placePoll(r.id);
      return;
    }
    if (r.summary_message_id) await this.edit(m.chat_id, r.summary_message_id, await this.summaryText(r.id), await this.summaryKb(r.id));
  }

  // ---------- места: карусель ----------

  stationsCache: Station[] | null = null;
  async stations(): Promise<Station[]> {
    if (this.stationsCache) return this.stationsCache;
    let rows: Station[] = await this.sql`select name, lat, lng from stations`;
    if (!rows.length) {
      rows = await (this.env.loadStations ?? (() => fetchMoscowStations()))();
      for (const s of rows) await this.sql`insert into stations (name, lat, lng) values (${s.name}, ${s.lat}, ${s.lng}) on conflict (name) do nothing`;
    }
    this.stationsCache = rows;
    return rows;
  }

  async showCarousel(roundId: string, index: number, messageId: number | null) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const all = await this.candidates(r.id, place);
    const rule = await this.priceRule(r.id, place);
    if (!all.length && (selectedCuisine(place) || selectedDiet(place))) return this.cuisinePanel(r.id, messageId,
      "По выбранным фильтрам и бюджету мест не нашлось. Можно сбросить фильтр и продолжить выбор.",
      [[["Любые позиции", `df:${r.id}:all`]], [["Любая кухня", `cu:${r.id}:all`]], [["К фильтрам меню", `df:${r.id}:open`]]]);
    if (!all.length) throw new UserError(place.kind === "top" ? "Пока нет оценок от пользователей — рейтинг появится после первых встреч." :
      rule.cap ? (place.payer === "org" ? "Рядом ничего не нашлось. Попробуйте другой тип места или «Место решим сами»."
        : "Под бюджеты участников рядом ничего не нашлось. Если готовы на большее — поменяйте свой бюджет кнопкой «✏️ Бюджет», это видно только вам.")
      : place.price ? "В этом ценовом сегменте рядом ничего не нашлось — попробуйте другой бюджет." : "Подборка мест пока пуста.");
    const limit = Math.max(12, place.limit ?? 12);
    const ids = all.slice(0, limit);
    if (!ids.length) throw new UserError("Подборка мест пока пуста.");
    const i = ((index % ids.length) + ids.length) % ids.length;
    const [v] = await this.sql`select * from venues where id = ${ids[i]}`;
    const by = (place.mentioned ?? []).find((x: { id?: number }) => x.id === v.id)?.by;
    const km = place.km?.[v.id] ?? (place.mid && v.lat ? Math.round(distanceKm(place.mid, { lat: v.lat, lng: v.lng }) * 10) / 10 : null);
    const voters = tally(await this.votes(r.id), "place").get(String(v.id)) ?? [];
    const [rt] = await this.sql`select * from venue_ratings where venue_id = ${v.id}`;
    const fresh: { name: string; comment: string; summary: string | null; created_at: Date }[] =
      await this.sql`select name, comment, summary, created_at from reviews where venue_id = ${v.id} and comment is not null and not is_test order by created_at desc limit 3`;
    const menu = venueMenu(v);
    const text = `📍 <b>${esc(v.name)}</b>${v.category || v.kind ? ` · <i>${esc(v.category ?? KIND_ONE[v.kind] ?? "")}</i>` : ""}\nм. ${esc(v.metro)}${v.address ? `, ${esc(v.address)}` : ""}` +
      (km != null && place.center ? ` · <i>~${String(km).replace(".", ",")} км от центра встречи</i>` : "") + `\n` +
      (by ? `💬 <i>Предложил(а) в чате: ${esc(by)}</i>\n` : "") +
      (voters.length ? `✅ <b>За это место · ${voters.length}</b> — ${voters.map(esc).join(", ")}\n` : "") +
      // после доработки: чек — коротко, «~» значит «примерно»; число отзывов не показываем, чтобы новые места не проигрывали
      (rule.v2 && place.payer !== "org" ? `💰 ${v.avg_check ? `Средний чек ~${esc(String(v.avg_check).replace(/^~\s*/, ""))}` : "<i>Средний чек неизвестен</i>"}${v.ya_rating ? ` · ⭐ ${String(Math.round(v.ya_rating * 10) / 10).replace(".", ",")} на Картах` : ""}\n` : "") +
      // платит организатор — гости не видят ни лимита, ни чеков, только рейтинг
      (rule.v2 && place.payer === "org" && v.ya_rating ? `⭐ ${String(Math.round(v.ya_rating * 10) / 10).replace(".", ",")} на Картах\n` : "") +
      (!rule.v2 && (v.avg_check || v.ya_rating) ? `${v.avg_check ? `💰 ${esc(v.avg_check)}` : ""}${v.avg_check && v.ya_rating ? " · " : ""}${v.ya_rating ? `Яндекс ${String(Math.round(v.ya_rating * 10) / 10).replace(".", ",")}${v.ya_reviews ? ` (${v.ya_reviews})` : ""}` : ""}\n` : "") +
      (rt?.n ? `⭐ <b>${String(rt.place).replace(".", ",")}</b> из 5 · ${rt.n} ${plural(rt.n, "оценка", "оценки", "оценок")} наших пользователей${rt.vibe ? ` · атмосфера ${String(rt.vibe).replace(".", ",")}` : ""}\n` : "") +
      (v.moderation === "watch" ? `⚠️ <i>На проверке: были жалобы от пользователей</i>\n` : "") +
      menuLines(menu, selectedDiet(place)) +
      `<blockquote>${esc(v.description)}</blockquote>\n` +
      (fresh.length ? `<blockquote expandable><b>Отзывы</b>\n${fresh.map((x) => `«${esc((x.summary || x.comment).slice(0, 160))}» — ${esc(x.name)}, ${MONTHS[new Date(x.created_at).getUTCMonth()]}`).join("\n")}</blockquote>\n` : "") +
      `${[v.formats.map((f: string) => FORMATS[f]).filter(Boolean).join(" "), v.vibes.map((x: string) => VIBES[x]).filter(Boolean).join(" ")].filter(Boolean).join(" · ")}\n\n` +
      `<a href="${yandexMapsUrl(v)}">Маршрут</a>` + (menu ? ` · <a href="${esc(menu.url)}">${menuLinkLabel(menu)}</a>` : (rule.v2 && /\/maps\/org\//.test(v.maps_url ?? "") ? ` · <a href="${esc(String(v.maps_url).split("?")[0].replace(/\/?$/, "/"))}menu/">Меню на Картах</a>` : "")) + (v.origin === "yandex" ? "" : ` · <i>источник: <a href="${esc(v.source_url)}">${esc(v.source_title)}, ${sourceDate(v.source_date)}</a></i>`);
    const more = all.length > ids.length;
    const fullUrl = this.env.placesUrl ? this.placesLink(place, rule.cap) : null;
    const cuisines = await this.cuisineChoices(r.id, place);
    const diets = await this.dietChoices(r.id, place);
    const kb = { reply_markup: { inline_keyboard: [
      [{ text: "◀️", callback_data: `vc:${r.id}:${i - 1}` }, { text: `${i + 1} / ${ids.length}`, callback_data: `noop` }, { text: "▶️", callback_data: `vc:${r.id}:${i + 1}` }],
      ...(place.step ? [] : [[{ text: `👍 Голосую за это место${voters.length ? ` · ${voters.length}` : ""}`, callback_data: `vp:${r.id}:${v.id}:${i}` }]]),
      Object.entries({ "": "Все", ...KINDS }).map(([k, t]) => ({ text: (place.kind ?? "") === k ? `✓ ${t.replace(/ и кафе/, "")}` : t.replace(/ и кафе/, ""), callback_data: `vk:${r.id}:${k || "all"}` })),
      ...(cuisines.length || selectedCuisine(place) ? [[{ text: `Кухня: ${selectedCuisine(place) ? CUISINES[selectedCuisine(place)!] : "любая"}`, callback_data: `cu:${r.id}:open` }]] : []),
      ...(diets.length || selectedDiet(place) ? [[{ text: `🌱 ${selectedDiet(place) ? DIETS[selectedDiet(place)!] : "Позиции в меню"}`, callback_data: `df:${r.id}:open` }]] : []),
      rule.v2 ? (place.payer === "org" ? [] : [{ text: "✏️ Мой бюджет · видно только мне", callback_data: `bm:${r.id}` }])
        : Object.entries({ "": "Любой бюджет", ...PRICES }).map(([k, t]) => ({ text: String(place.price ?? "") === k ? `✓ ${t}` : t, callback_data: `pq:${r.id}:${k || "all"}:c` })),
      [{ text: place.kind === "top" ? "✓ ⭐ Топ наших пользователей" : "⭐ Топ наших пользователей", callback_data: `vk:${r.id}:top` },
       ...(more ? [{ text: `➕ Ещё ${Math.min(12, all.length - ids.length)}`, callback_data: `vm:${r.id}` }] : [])],
      ...(fullUrl ? [[{ text: `🔎 Изучить подробнее · ${all.length} ${plural(all.length, "место", "места", "мест")}`, url: fullUrl }]] : []),
      ...(place.step ? [[{ text: "✖️ Закрыть подборку", callback_data: `sv:${r.id}` }]] : rule.v2 ? [[{ text: "📋 К сводке · время и голоса", callback_data: `sv:${r.id}` }]] : []),
    ] }, ...(v.photo_url ? { link_preview_options: { url: v.photo_url, prefer_large_media: true, show_above_text: true } } : {}) };
    if (messageId) return this.edit(m.chat_id, messageId, text, kb);
    const prev = await this.session(`car:${r.id}`);
    if (prev?.id) await this.del(m.chat_id, prev.id); // одна карусель на чат
    const sent = await this.sendTemp(m.chat_id, r.id, text, kb);
    await this.setSession(`car:${r.id}`, { id: sent.message_id });
    return sent;
  }

  // deno-lint-ignore no-explicit-any
  async importVenues(items: any[]) {
    const FORM: Record<string, string[]> = { coffee: ["work", "friends"], restaurant: ["friends"], bar: ["friends", "party"] };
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
        values ('Москва', ${String(x.name).slice(0, 120)}, ${x.address ?? null}, ${x.metro ?? "—"}, ${FORM[x.kind]}, '{}'::text[],
          ${String(x.snippet || `${x.category ?? ""} у м. ${x.metro ?? ""}`).slice(0, 300)}, 'Яндекс Карты', ${x.maps_url ?? `https://yandex.ru/maps/org/${x.ya_id}/`}, ${today},
          ${x.kind}, ${x.category ?? null}, ${x.photo_url ?? null}, ${x.maps_url ?? null}, ${x.lat ?? null}, ${x.lng ?? null}, ${x.avg_check ?? null}, ${pl},
          ${String(x.ya_id)}, ${x.rating ?? null}, ${x.reviews ?? null}, 'yandex')`;
      added++;
    }
    await this.event("venues_imported", { props: { added, updated } });
    return { added, updated };
  }

  /** Все подходящие места по порядку: сначала предложенные в чате, дальше ближайшие к центру встречи с учётом оценок. */
  // deno-lint-ignore no-explicit-any
  async candidates(roundId: string, place: any): Promise<number[]> {
    const { exact, cap } = await this.priceRule(roundId, place);
    const diet = selectedDiet(place);
    if (place.kind === "top") {
      return (await this.sql`select v.* from venues v join venue_ratings vr on vr.venue_id = v.id
        where v.is_active and v.city = 'Москва' and vr.n > 0 and (${exact}::int is null or v.price_level = ${exact})
        and (${cap}::int is null or v.price_level is null or v.price_level <= ${cap})
        order by vr.place desc, vr.n desc`).filter((v: Venue) => !diet || matchesDiet(v,diet)).slice(0,100).map((x: { id: number }) => x.id);
    }
    const rows: Venue[] = await this.sql`select * from venues where is_active and city = 'Москва'
      and (${exact}::int is null or price_level = ${exact})
      and (${cap}::int is null or price_level is null or price_level <= ${cap})`;
    const cuisine = selectedCuisine(place);
    const all = rows.filter(v => matchesVenueKind(v, place.kind) && (!cuisine || matchesCuisine(v, cuisine)) && (!diet || matchesDiet(v,diet)));
    const ranked0 = (await this.withRatings(rankVenues(all, await this.stations(), place.mid ?? midpoint([]), place.format ?? undefined, place.vibe ?? undefined)))
      .filter((x) => !place.mid || x.km <= 8).slice(0, 150);
    // под бюджет: места с известной ценой — первыми, без данных о цене — в конце
    const ranked = (cap ? [...ranked0.filter((x) => x.venue.price_level != null), ...ranked0.filter((x) => x.venue.price_level == null)] : ranked0).map((x) => x.venue.id);
    const mentioned = ((place.mentioned ?? []) as { id?: number }[]).map((x) => x.id).filter((id): id is number => !!id && ranked.includes(id));
    return [...mentioned, ...ranked.filter((id) => !mentioned.includes(id))];
  }
  // deno-lint-ignore no-explicit-any
  placesLink(place: any, cap?: number | null) {
    const q = new URLSearchParams();
    if (place.mid) { q.set("lat", String(place.mid.lat.toFixed(5))); q.set("lng", String(place.mid.lng.toFixed(5))); }
    if (place.center) q.set("near", place.center);
    if (place.kind) q.set("kind", place.kind);
    const cuisine = selectedCuisine(place);
    if (cuisine) q.set("cuisine", cuisine);
    const diet = selectedDiet(place);
    if (diet) q.set("diet", diet);
    if (cap) q.set("maxprice", String(cap));
    else if (place.price) q.set("price", String(place.price));
    const s = q.toString();
    return `${this.env.placesUrl}${s ? `?${s}` : ""}`;
  }

  /** Кухни только из подтверждённых данных в текущей подборке, с учётом бюджета и района. */
  async cuisineChoices(roundId: string, place: any): Promise<[CuisineKey, string, number][]> {
    if (!supportsCuisineFilter(place.kind)) return [];
    const ids = await this.candidates(roundId, { ...place, cuisine: null });
    if (!ids.length) return [];
    const rows = await this.sql`select * from venues where id in ${this.sql(ids)}`;
    return (Object.entries(CUISINES) as [CuisineKey, string][]).map(([key, title]) =>
      [key, title, rows.filter((v: { name: string }) => matchesCuisine(v, key)).length] as [CuisineKey, string, number]).filter(x => x[2] > 0).sort((a,b)=>b[2]-a[2] || a[1].localeCompare(b[1], "ru"));
  }

  /** Панель занимает то же сообщение карусели; опрос Telegram никогда не редактируется как текст. */
  async cuisinePanel(roundId: string, messageId: number | null, text: string, rows: [string, string][][]) {
    const { r, m } = await this.roundCtx(roundId);
    const kb = this.kb(rows);
    if (messageId) return this.edit(m.chat_id, messageId, text, kb);
    const prev = await this.session(`car:${r.id}`);
    if (prev?.id) await this.del(m.chat_id, prev.id);
    const sent = await this.sendTemp(m.chat_id, r.id, text, kb);
    await this.setSession(`car:${r.id}`, { id: sent.message_id });
    return sent;
  }

  async cuisineMenu(roundId: string, messageId: number | null, page = 0) {
    const { r } = await this.roundCtx(roundId);
    const place = r.place ?? {}, choices = await this.cuisineChoices(r.id, place);
    const pages = Math.max(1, Math.ceil(choices.length / 10));
    page = Math.max(0, Math.min(Number.isFinite(page) ? Math.floor(page) : 0, pages - 1));
    const buttons: [string,string][] = choices.slice(page * 10, page * 10 + 10).map(([key,title,n]) => [`${selectedCuisine(place) === key ? "✓ " : ""}${title} · ${n}`, `cu:${r.id}:${key}`]);
    const rows: [string, string][][] = [];
    for (let i=0; i<buttons.length; i+=2) rows.push(buttons.slice(i,i+2));
    if (pages > 1) rows.push([["◀️", `cu:${r.id}:open:${(page+pages-1)%pages}`], [`${page+1} / ${pages}`, "noop"], ["▶️", `cu:${r.id}:open:${(page+1)%pages}`]]);
    rows.push([[`${selectedCuisine(place) ? "" : "✓ "}Любая кухня`, `cu:${r.id}:all`]], [["↩️ К местам", `cu:${r.id}:back`]]);
    return this.cuisinePanel(r.id, messageId, "Кухня\n\nФильтр учитывает только места с проверенными сведениями о кухне. «Любая кухня» вернёт все варианты.", rows);
  }

  async dietChoices(roundId: string, place: any): Promise<[DietKey,string,number][]> {
    // Apply each diet before the candidate limit: suitable places may be outside the first 150 unfiltered results.
    const choices: [DietKey,string,number][] = [];
    for (const [key,title] of Object.entries(DIETS) as [DietKey,string][]) {
      const ids = await this.candidates(roundId,{...place,diet:key});
      if (ids.length) choices.push([key,title,ids.length]);
    }
    return choices;
  }

  async dietMenu(roundId: string, messageId: number | null) {
    const { r } = await this.roundCtx(roundId);
    const place = r.place ?? {}, choices = await this.dietChoices(r.id,place);
    const rows: [string,string][][] = choices.map(([key,title,n])=>[[`${selectedDiet(place)===key ? "✓ " : ""}${title} · ${n}`,`df:${r.id}:${key}`]]);
    rows.push([[`${selectedDiet(place) ? "" : "✓ "}Любые позиции`,`df:${r.id}:all`]],[["↩️ К местам",`df:${r.id}:back`]]);
    return this.cuisinePanel(r.id,messageId,"🌱 Позиции в меню\n\nПоказываем наличие явно отмеченных позиций, а не полностью вегетарианское заведение. Веганские позиции входят и в вегетарианский фильтр. «Любые позиции» снимает этот фильтр.",rows);
  }

  // ---------- кнопки ----------

  // deno-lint-ignore no-explicit-any
  async onCallback(cb: any): Promise<any> {
    const data: string = cb.data ?? ""; const from = cb.from;
    const chatId: number = cb.message?.chat?.id; const msgId: number = cb.message?.message_id;
    const [kind, a, b, c] = data.split(":");
    if (kind === "noop") return this.answer(cb.id);
    if (kind === "np") { // старт без команд: приветствие, подсказка, «Как назовём встречу?»
      if (a === "later") { await this.answer(cb.id); return this.del(chatId, msgId); }
      if (a === "help") { await this.answer(cb.id); return this.onCommand("help", "", { chat: cb.message.chat, from }); }
      const exists = await this.activeRound(chatId);
      if (exists) { await this.answer(cb.id); return this.collect(chatId, from); }
      if (a === "quick") {
        await this.answer(cb.id); await this.del(chatId, msgId);
        await this.sql`delete from sessions where key = ${`askplan:${chatId}`}`;
        return this.startPlan(chatId, from, "");
      }
      await this.answer(cb.id);
      if (cb.message?.text?.startsWith("🗓 Похоже")) await this.del(chatId, msgId);
      const q = await this.send(chatId, `✏️ <b>Как назовём встречу?</b>\nОтветьте на это сообщение — например «Ужин в пятницу». Дальше я пришлю опрос «Кто идёт?».`,
        this.kb([[["Без названия — начать", "np:quick"]]]));
      if (q?.message_id) await this.setSession(`askplan:${chatId}`, { id: q.message_id });
      return;
    }
    const ctx = a && a.length === 36 ? await this.roundCtx(a).catch(() => null) : null;
    if (!ctx) return this.answer(cb.id, "Это уже неактуально", false);
    const { r, m } = ctx;
    const ps = await this.participants(r.id);
    const isMember = from.id === m.organizer_id || ps.some((p) => p.user_id === from.id && p.status !== "no");

    if (kind === "br" || kind === "bn") return handleBooking(this, cb, { r, m, ps });

    switch (kind) {
      case "co": await this.answer(cb.id, "Собираю…"); return this.collect(chatId, from);
      case "nx": { // «Дальше: место»
        if (r.status !== "collecting") return this.answer(cb.id, "Встреча уже назначена", true);
        if (!(await this.votes(r.id)).some((v) => v.kind === "time")) return this.answer(cb.id, "Сначала отметьте подходящее время в опросе", true);
        await this.answer(cb.id);
        return this.pickTime(r.id, from);
      }
      case "pp": { // «Показать варианты» мест
        if (r.status !== "collecting") return this.answer(cb.id, "Встреча уже назначена", true);
        await this.answer(cb.id);
        return this.placePoll(r.id);
      }
      case "bk": { // на шаг назад
        if (r.status !== "collecting") return this.answer(cb.id, "Встреча уже назначена — изменить можно кнопкой в карточке", true);
        await this.answer(cb.id, "Возвращаю на шаг назад");
        return this.stepBack(r.id);
      }
      case "vc": {
        if (c === "s") await this.setSession(`bskip:${r.id}:${from.id}`, { at: this.now().toISOString() }); // пропустил вопрос о бюджете — больше не спрашиваем
        // «тихая проверка» бюджета перед первой подборкой мест (версия после доработки)
        const car = await this.session(`car:${r.id}`);
        if (Number(b) === 0 && c !== "s" && msgId !== car?.id && r.status === "collecting" && (await this.priceRule(r.id, r.place ?? {})).v2) {
          const place = r.place ?? {};
          if (place.payer === "org") {
            // платит организатор — участников о деньгах не спрашиваем
          } else if (!(await this.sql`select 1 from budgets where round_id = ${r.id} and user_id = ${from.id}`).length && !(await this.session(`bskip:${r.id}:${from.id}`))) {
            await this.answer(cb.id);
            const going = ps.filter((p) => p.status === "going").length;
            const [prev] = await this.sql`select level from budgets where user_id = ${from.id} and round_id <> ${r.id} order by updated_at desc limit 1`;
            return this.sendTemp(chatId, r.id, this.quietBudgetText(true, going), this.quietBudgetKb(r.id, true, !!prev));
          }
        }
        await this.answer(cb.id);
        return this.showCarousel(r.id, Number(b), car?.id && msgId === car.id ? msgId : null); // листаем только в самой подборке
      }
      case "bm": { // меню «Бюджет»: кто платит + тихий личный бюджет; если платит организатор — только ему, в личном чате
        const place = r.place ?? {};
        if (place.payer === "org") {
          if (from.id !== m.organizer_id) return this.answer(cb.id, `Бюджет этой встречи задаёт организатор${m.organizer_name ? ` — ${m.organizer_name}` : ""}`, true);
          return this.openOrgBudget(cb.id, r.id, from.id, chatId);
        }
        await this.answer(cb.id);
        return this.sendTemp(chatId, r.id, this.budgetMenuText(), this.budgetMenuKb(r.id, place));
      }
      case "bp": { // кто платит: каждый за себя / организатор — решает только организатор встречи
        if (from.id !== m.organizer_id) return this.answer(cb.id, `Кто платит — решает организатор встречи${m.organizer_name ? ` (${m.organizer_name})` : ""}`, true);
        const place = r.place ?? {};
        place.payer = b === "org" ? "org" : "each";
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.event("budget_payer", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { payer: place.payer } });
        await this.renderSummary(r.id);
        if (place.payer === "org") {
          if (chatId === m.chat_id) await this.del(chatId, msgId); // в группе про деньги больше ничего
          else await this.edit(chatId, msgId, await this.orgBudgetText(r.id), this.orgBudgetKb(r.id, place));
          if (chatId === m.chat_id) await this.openOrgBudget(cb.id, r.id, from.id, chatId);
          else await this.answer(cb.id);
          if (c === "go") return this.showCarousel(r.id, 0, null);
          return;
        }
        await this.answer(cb.id, "Каждый за себя: участники лично отмечают свой бюджет", chatId !== m.chat_id);
        if (chatId !== m.chat_id) return this.edit(chatId, msgId, "Готово: каждый платит за себя. Участники отмечают свой бюджет в чате встречи кнопкой «Мой бюджет», сумму видит только автор.");
        return this.setMarkup(chatId, msgId, this.budgetMenuKb(r.id, place));
      }
      case "bl": { // «как в прошлый раз»: берём последний бюджет этого человека из прошлых встреч
        const [prev] = await this.sql`select level from budgets where user_id = ${from.id} and round_id <> ${r.id} order by updated_at desc limit 1`;
        if (!prev) return this.answer(cb.id, "В прошлых встречах вы бюджет не отмечали — выберите кнопкой выше", true);
        return this.onCallback({ ...cb, data: `bq:${r.id}:${prev.level}${b === "go" ? ":go" : ""}` });
      }
      case "sv": { // из подборки мест — к сводке: переносим её вниз чата
        await this.answer(cb.id);
        if ((r.place ?? {}).step) { // пошаговый сценарий: просто закрываем подборку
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
      case "bq": { // тихий личный бюджет: bq:<round>:0..3[:go]
        if (!isMember) return this.answer(cb.id, "Сначала отметьтесь в опросе «Кто идёт?» — тогда учту ваш бюджет", true);
        if ((r.place ?? {}).payer === "org") return this.answer(cb.id, "За эту встречу платит организатор — бюджет указывать не нужно", true);
        const lv = Math.max(0, Math.min(3, Number(b) || 0));
        await this.sql`insert into budgets (round_id, user_id, level, is_test, updated_at) values (${r.id}, ${from.id}, ${lv}, ${r.is_test}, ${this.now()})
          on conflict (round_id, user_id) do update set level = excluded.level, updated_at = excluded.updated_at`;
        // в событиях — только факт ответа, без суммы
        await this.event("budget_quiet", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { format: (r.place ?? {}).format ?? null } });
        await this.answer(cb.id, `Учту при подборе мест: ${BUDGET_LEVELS[lv]}. Это видите только вы — в чате ваш выбор не появится. Изменить можно в любой момент.`, true);
        await this.renderSummary(r.id);
        if (c === "go") return this.showCarousel(r.id, 0, null);
        return;
      }
      case "bo": { // бюджет мероприятия на человека — только организатор, в личном чате с ботом
        if (from.id !== m.organizer_id) return this.answer(cb.id, "Бюджет этой встречи задаёт организатор", true);
        const place = r.place ?? {};
        place.payer = "org";
        place.org_budget = Math.max(0, Math.min(3, Number(b) || 0));
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.event("budget_org", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { level: place.org_budget } });
        await this.answer(cb.id, place.org_budget ? `Бюджет мероприятия: ${BUDGET_LEVELS[place.org_budget]} на человека` : "Без ограничений по бюджету");
        await this.edit(chatId, msgId, await this.orgBudgetText(r.id), this.orgBudgetKb(r.id, place));
        return this.renderSummary(r.id);
      }
      case "rv": { // оценка после встречи: rv:<round>:p|a:<1..5>
        const voted = (await this.votes(r.id)).some((v) => v.user_id === from.id);
        if (!voted && !ps.some((p) => p.user_id === from.id && p.status !== "no")) return this.answer(cb.id, "Оценивать могут участники встречи", true);
        const venueId = Number((r.place ?? {}).chosen);
        if (!venueId) return this.answer(cb.id, "Это уже неактуально", false);
        const score = Math.max(1, Math.min(5, Number(c)));
        const col = b === "p" ? "place_score" : "vibe_score";
        await this.sql`insert into reviews (round_id, venue_id, chat_id, user_id, name, ${this.sql(col)}, is_test, created_at, updated_at)
          values (${r.id}, ${venueId}, ${m.chat_id}, ${from.id}, ${nameOf(from)}, ${score}, ${r.is_test}, ${this.now()}, ${this.now()})
          on conflict (round_id, user_id) do update set ${this.sql(col)} = excluded.${this.sql(col)}, name = excluded.name, updated_at = excluded.updated_at`;
        await this.event("review_score", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { venue: venueId, kind: b, score } });
        await this.moderate(venueId);
        await this.edit(chatId, msgId, await this.reviewText(r.id), this.reviewKb(r.id));
        return this.answer(cb.id, `Спасибо! ${b === "p" ? "Место" : "Атмосфера"}: ${"★".repeat(score)}${"☆".repeat(5 - score)}. Комментарий — ответом на сообщение`);
      }
      case "vm": { // ещё 12 мест
        const place = r.place ?? {};
        const from0 = Math.max(12, place.limit ?? 12);
        place.limit = from0 + 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.answer(cb.id, "Ещё 12 вариантов");
        return this.showCarousel(r.id, from0, msgId === r.summary_message_id ? null : msgId);
      }
      case "pq": { // бюджет: pq:<round>:1|2|3|all[:c — из карусели]
        const place = r.place ?? {};
        const lv = b === "all" ? null : Number(b);
        place.price = c === "c" ? lv : (place.price === lv ? null : lv);
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.answer(cb.id, place.price ? `${PRICES[place.price]} · ${PRICE_HINT[place.price]}` : "Любой бюджет");
        if (c === "c") return this.showCarousel(r.id, 0, msgId === r.summary_message_id ? null : msgId);
        await this.setMarkup(chatId, msgId, this.formatKb(r.id, place, (await this.priceRule(r.id, place)).v2));
        return this.renderSummary(r.id);
      }
      case "df": case "da": {
        if (chatId !== m.chat_id || !isMember) return this.answer(cb.id, "Фильтр доступен участникам в чате встречи", true);
        if (r.status !== "collecting") return this.answer(cb.id, "Встреча уже назначена. Сначала откройте изменение встречи", true);
        const place = r.place ?? {}, car = await this.session(`car:${r.id}`), cardId = car?.id === msgId ? msgId : null;
        if (b === "open") { await this.answer(cb.id); return this.dietMenu(r.id,cardId); }
        if (b === "back") { await this.answer(cb.id); return this.showCarousel(r.id,0,cardId); }
        if (b !== "all" && !isDietKey(b)) return this.answer(cb.id,"Неизвестный фильтр меню",true);
        const value = b === "all" ? null : b as DietKey;
        if (value && !(await this.candidates(r.id,{...place,diet:value})).length) return this.answer(cb.id,"По этому фильтру, кухне и бюджету мест не нашлось. Выберите «Любые позиции»",true);
        if (selectedDiet(place) === value) { await this.answer(cb.id); return this.showCarousel(r.id,0,cardId); }
        if (kind === "df" && place.ppoll) {
          await this.answer(cb.id);
          return this.cuisinePanel(r.id,cardId,"Обновить общую подборку?\n\nОпрос мест будет создан заново: за место нужно будет переголосовать. Выбранное время сохранится.",[[["Обновить опрос мест",`da:${r.id}:${b}`]],[["Отмена",`df:${r.id}:open`]]]);
        }
        place.diet=value; place.limit=12;
        await this.sql`update rounds set place=${this.sql.json(place)} where id=${r.id}`;
        await this.answer(cb.id,value ? DIETS[value] : "Любые позиции");
        if (place.step === "place") await this.placePoll(r.id);
        return this.showCarousel(r.id,0,cardId);
      }
      case "cu": case "ca": {
        if (chatId !== m.chat_id || !isMember) return this.answer(cb.id, "Фильтр доступен участникам в чате встречи", true);
        if (r.status !== "collecting") return this.answer(cb.id, "Встреча уже назначена. Сначала откройте изменение встречи", true);
        const place = r.place ?? {};
        if (!supportsCuisineFilter(place.kind) && b !== "all") return this.answer(cb.id, "Сначала выберите рестораны, кафе с кухней или бары. Для кофеен фильтра по кухне нет", true);
        const car = await this.session(`car:${r.id}`);
        const cardId = car?.id === msgId ? msgId : null;
        if (b === "open") { await this.answer(cb.id); return this.cuisineMenu(r.id, cardId, Number(c) || 0); }
        if (b === "back") { await this.answer(cb.id); return this.showCarousel(r.id, 0, cardId); }
        if (b !== "all" && !isCuisineKey(b)) return this.answer(cb.id, "Неизвестная кухня", true);
        const value = b === "all" ? null : b as CuisineKey;
        if (value && !(await this.candidates(r.id, { ...place, cuisine: value })).length)
          return this.answer(cb.id, "По этой кухне и бюджету мест не нашлось. Выберите другую кухню или «Любая кухня»", true);
        if (selectedCuisine(place) === value) { await this.answer(cb.id); return this.showCarousel(r.id, 0, cardId); }
        if (kind === "cu" && place.ppoll) {
          await this.answer(cb.id);
          return this.cuisinePanel(r.id, cardId, "Обновить общую подборку?\n\nОпрос мест будет создан заново: за место нужно будет переголосовать. Выбранное время сохранится.",
            [[["Обновить опрос мест", `ca:${r.id}:${b}`]], [["Отмена", `cu:${r.id}:open`]]]);
        }
        place.cuisine = value;
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.answer(cb.id, value ? `Кухня: ${CUISINES[value]}` : "Любая кухня");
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
        return this.sendTemp(chatId, r.id,
          (v2 ? `⭐ <b>Зачем собираемся?</b>\n<i>Подберу места под цель: для ноутбуков — кофейни потише, потусоваться — бары пошумнее. Выберите одно — сводка обновится сразу.</i>\n\n`
            : `🎯 <b>Формат, атмосфера и бюджет</b>\n<i>Отметьте кнопками, что вам ближе — сводка обновится сразу.</i>\n\n`) +
          `📍 <b>Откуда едете?</b> Напишите в чат, с какого метро удобно, например «я с Курской». Затем «🔄 Обновить сводку» — подберу места посередине.` +
          (v2 ? "" : `\n\n💰 Бюджет на человека: 💸 ${PRICE_HINT[1]} · 💰 ${PRICE_HINT[2]} · 💎 ${PRICE_HINT[3]}`),
          this.formatKb(r.id, place, v2));
      }
      case "pg": { // цель встречи: задаёт тип мест, формат и настрой подборки
        if (!isMember) return this.answer(cb.id, "Сначала отметьтесь в опросе «Кто идёт?»", true);
        const place = r.place ?? {};
        const g = GOALS[b];
        if (!g || place.goal === b) { delete place.goal; place.format = null; place.vibe = null; place.kind = null; }
        else { place.goal = b; place.format = g.format; place.vibe = g.vibe; place.kind = g.kind; }
        if (!supportsCuisineFilter(place.kind)) delete place.cuisine;
        place.limit = 12;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.setMarkup(chatId, msgId, this.formatKb(r.id, place, true));
        await this.answer(cb.id, place.goal ? `Цель: ${g.label}` : undefined);
        return this.renderSummary(r.id);
      }
      case "pf": case "pv": {
        if (!isMember) return this.answer(cb.id, "Сначала отметьтесь в опросе «Кто идёт?»", true);
        const place = r.place ?? {};
        if (kind === "pf") place.format = place.format === b ? null : b;
        else place.vibe = place.vibe === b ? null : b;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.setMarkup(chatId, msgId, this.formatKb(r.id, place, (await this.priceRule(r.id, place)).v2));
        await this.answer(cb.id);
        return this.renderSummary(r.id);
      }
      case "ts": case "vp": case "pn": {
        if (r.status !== "collecting") return this.answer(cb.id, "Встреча уже назначена — изменить можно кнопкой в карточке", true);
        const denied = await this.joinByVote(r, from, ps);
        if (denied) return this.answer(cb.id, denied, true);
        let option: string;
        if (kind === "ts") {
          const slot: Slot | undefined = r.proposed_slots?.[Number(b)];
          if (!slot) return this.answer(cb.id, "Вариант устарел — обновите сводку", true);
          option = slotKey(slot);
        } else if (kind === "pn") option = "none";
        else {
          const [v] = await this.sql`select id from venues where id = ${Number(b)}`;
          if (!v) return this.answer(cb.id, "Место не найдено", true);
          option = String(v.id);
        }
        const k = kind === "ts" ? "time" : "place";
        const on = await this.toggleVote(r, from, k, option);
        await this.event(kind === "ts" ? "slot_picked" : "place_confirmed", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { option, on } });
        if (kind === "pn" && on && !(r.place ?? {}).own) await this.askOwnPlace(chatId, r.id);
        if (await this.autoFinalize(r.id, from)) return this.answer(cb.id, "Все проголосовали — встреча назначена");
        if (kind === "vp" && msgId !== r.summary_message_id) await this.showCarousel(r.id, Number(c ?? 0), msgId);
        await this.renderSummary(r.id);
        return this.answer(cb.id, on ? "Голос учтён. Можно отметить и другие варианты" : "Голос снят");
      }
      case "fx": {
        if (r.status !== "collecting") return this.answer(cb.id, "Встреча уже назначена", true);
        if (!isMember) return this.answer(cb.id, "Назначить могут участники опроса", true);
        if (r.picked_slot && (r.place ?? {}).step === "place") {
          if (!(await this.votes(r.id)).some((v) => v.kind === "place")) return this.answer(cb.id, "Сначала отметьте место в опросе — или «Решим сами»", true);
          await this.answer(cb.id, "Назначаю встречу");
          return this.finalizeByVotes(r.id, from);
        }
        const st = await this.voteState(r.id);
        if (!st.canFix) return this.answer(cb.id, "Нужны голоса больше половины участников", true);
        await this.answer(cb.id, "Назначаю по голосам");
        return this.finalizeByVotes(r.id, from);
      }
      case "ed": {
        if (r.status !== "confirmed") return this.answer(cb.id, "Это уже неактуально", true);
        if (!isMember) return this.answer(cb.id, "Изменить встречу могут её участники", true);
        await this.answer(cb.id, "Голосование снова открыто");
        return this.reopen(r.id, from);
      }
      case "rs": await this.answer(cb.id); return this.sendTemp(chatId, r.id, this.remindText(r), this.remindKb(r));
      case "rn": { // напоминания, пока не договорились
        const days = Number(b);
        await this.sql`update rounds set remind_every_days = ${days} where id = ${r.id}`;
        await this.sql`update chats set remind_every_days = ${days} where id = ${m.chat_id}`;
        const [nr] = await this.sql`select * from rounds where id = ${r.id}`;
        await this.edit(chatId, msgId, this.remindText(nr), this.remindKb(nr));
        return this.answer(cb.id, "Сохранено");
      }
      case "rd": { // напоминание в день встречи
        await this.sql`update rounds set day_reminder = ${b}, day_reminded_at = null where id = ${r.id}`;
        await this.sql`update chats set day_reminder = ${b} where id = ${m.chat_id}`;
        const [nr] = await this.sql`select * from rounds where id = ${r.id}`;
        if (msgId === nr.place?.card_id) await this.edit(chatId, msgId, await this.cardText(nr.id), this.cardKb(nr));
        else await this.edit(chatId, msgId, this.remindText(nr), this.remindKb(nr));
        return this.answer(cb.id, "Сохранено");
      }
      case "rw": { // повторять каждую неделю
        const weekly = m.recurrence !== "weekly";
        await this.sql`update meetings set recurrence = ${weekly ? "weekly" : "once"}, status = ${weekly ? "active" : "done"} where id = ${m.id}`;
        await this.sql`update rounds set next_round_at = ${weekly && r.event_at ? addDays(new Date(r.event_at), 1) : null} where id = ${r.id}`;
        const [nr] = await this.sql`select * from rounds where id = ${r.id}`;
        await this.edit(chatId, msgId, await this.cardText(nr.id), this.cardKb(nr));
        return this.answer(cb.id, weekly ? "Через неделю запущу планирование автоматически" : "Повтор выключен");
      }
    }
    return this.answer(cb.id);
  }

  // ---------- отзывы о местах ----------

  async reviewText(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
    const rv: { name: string; place_score: number | null; vibe_score: number | null; comment: string | null }[] =
      await this.sql`select name, place_score, vibe_score, comment from reviews where round_id = ${r.id} order by created_at`;
    const done = rv.filter((x) => x.place_score);
    return `🗓 <b>Как прошла встреча «${esc(m.title)}»?</b>\n` +
      `📍 <b>${esc(place.chosen_name ?? "")}</b>${r.confirmed_slot ? ` · ${slotText(ws(r), r.confirmed_slot, true)}` : ""}\n\n` +
      `<i>Оцените место и атмосферу — так мы собираем рейтинг от наших пользователей и точнее рекомендуем места. ` +
      `Что понравилось или нет — напишите ответом на это сообщение.</i>\n\n` +
      `Оценили: <b>${done.length} из ${ps.length}</b>${done.length ? ` · ${done.map((x) => esc(x.name)).join(", ")}` : ""}` +
      (rv.some((x) => x.comment) ? `\n💬 Комментариев: ${rv.filter((x) => x.comment).length}` : "");
  }
  reviewKb(roundId: string) {
    const row = (k: string) => [1, 2, 3, 4, 5].map((n) => ({ text: `${n} ★`, callback_data: `rv:${roundId}:${k}:${n}` }));
    return { reply_markup: { inline_keyboard: [
      [{ text: "📍 Место", callback_data: "noop" }], row("p"),
      [{ text: "✨ Атмосфера", callback_data: "noop" }], row("a"),
    ] } };
  }
  // deno-lint-ignore no-explicit-any
  async saveComment(r: any, from: any, text: string, messageId: number) {
    const venueId = Number((r.place ?? {}).chosen);
    if (!venueId) return;
    const ps = await this.participants(r.id);
    const voted = (await this.votes(r.id)).some((v) => v.user_id === from.id);
    if (!voted && !ps.some((p) => p.user_id === from.id && p.status !== "no")) return;
    const [prev] = await this.sql`select comment, place_score from reviews where round_id = ${r.id} and user_id = ${from.id}`;
    const comment = [prev?.comment, text.trim()].filter(Boolean).join("\n").slice(0, 2000);
    const [v] = await this.sql`select name from venues where id = ${venueId}`;
    const an = await this.classifyReview(v?.name ?? "", comment, prev?.place_score ?? null);
    await this.sql`insert into reviews (round_id, venue_id, chat_id, user_id, name, comment, sentiment, issue, tags, summary, via, is_test, created_at, updated_at)
      values (${r.id}, ${venueId}, ${(await this.roundCtx(r.id)).m.chat_id}, ${from.id}, ${nameOf(from)}, ${comment}, ${an.sentiment}, ${an.issue}, ${an.tags}, ${an.summary}, ${an.via}, ${r.is_test}, ${this.now()}, ${this.now()})
      on conflict (round_id, user_id) do update set comment = excluded.comment, sentiment = excluded.sentiment, issue = excluded.issue,
        tags = excluded.tags, summary = excluded.summary, via = excluded.via, updated_at = excluded.updated_at`;
    await this.event("review_comment", { round: r.id, meeting: r.meeting_id, user: from.id, test: r.is_test, props: { venue: venueId, issue: an.issue, sentiment: an.sentiment, via: an.via } });
    const { m } = await this.roundCtx(r.id);
    await this.tg("setMessageReaction", { chat_id: m.chat_id, message_id: messageId, reaction: [{ type: "emoji", emoji: "🙏" }] }).catch(() => null);
    await this.moderate(venueId);
    if (r.review_message_id) await this.edit(m.chat_id, r.review_message_id, await this.reviewText(r.id), this.reviewKb(r.id));
  }
  /** Разбор комментария: тон, разовый ли это случай или системная проблема места, короткая выжимка. */
  async classifyReview(venue: string, comment: string, score: number | null) {
    if (this.env.llm) {
      try { const x = await llmReview(this.env.llm, venue, comment, score); if (x) return { ...x, via: "llm" }; }
      catch (e) { console.error("llm review failed", e); }
    }
    const t = comment.toLowerCase().replace(/ё/g, "е");
    const neg = /(не понрав|ужас|плохо|грязн|шумн|тесн|дорог|невкусн|душн|долго|хамил|грубо|не советую|не рекоменд|разочар|холодн)/.test(t) || (score != null && score <= 2);
    const pos = !neg && /(понрав|отлично|классн|супер|уютн|вкусн|рекоменд|хорош|прекрасн|атмосферн)/.test(t);
    const oneOff = /(официант|в этот (раз|день)|сегодня|вчера|случайно|не повезло|сломал|забыли|перепутали|отключили|разово|форс-мажор|чп)/.test(t);
    const systemic = /(всегда|постоянно|в принципе|в целом|шумно|тесно|грязно|дорого|невкусно|душно|не для|не подходит|не рекоменд|не советую)/.test(t);
    const tags = ["шумно", "тесно", "дорого", "вкусно", "уютно", "обслуживание", "чисто"].filter((k) =>
      k === "обслуживание" ? /(официант|обслуж|персонал|бариста)/.test(t) : t.includes(k.slice(0, 5)));
    return {
      sentiment: neg ? "negative" : pos ? "positive" : "neutral",
      issue: !neg ? "none" : oneOff && !systemic ? "one_off" : "systemic",
      tags, summary: comment.replace(/\s+/g, " ").slice(0, 140), via: "text",
    };
  }
  /**
   * Модерация места по отзывам. Жалоба — оценка 1–2. Разовые случаи (официант, ЧП) в счёт не идут.
   * Жалобы от 1–2 компаний → «на проверке» (ниже в выдаче). От 3 разных компаний или 5 жалоб от 2+ компаний → место скрыто.
   */
  async moderate(venueId: number) {
    const [rt] = await this.sql`select * from venue_ratings where venue_id = ${venueId}`;
    const [v] = await this.sql`select id, name, moderation from venues where id = ${venueId}`;
    if (!v || v.moderation === "hidden") return;
    const cg = rt?.complaint_groups ?? 0, all = rt?.complaints ?? 0;
    let next = "ok", note: string | null = null;
    if (cg >= 3 || (all >= 5 && cg >= 2)) {
      next = "hidden";
      const tags: string[] = (await this.sql`select distinct unnest(tags) t from reviews where venue_id = ${venueId} and place_score <= 2 and coalesce(issue, 'systemic') <> 'one_off'`).map((x: { t: string }) => x.t);
      note = `Скрыто автоматически: системные жалобы от ${cg} ${plural(cg, "компании", "компаний", "компаний")}${tags.length ? ` (${tags.join(", ")})` : ""}`;
    } else if (cg >= 1) { next = "watch"; note = `На проверке: жалобы от ${cg} ${plural(cg, "компании", "компаний", "компаний")}`; }
    if (next === v.moderation && next === "ok") return;
    await this.sql`update venues set moderation = ${next}, moderation_note = ${note}, is_active = ${next !== "hidden"} where id = ${venueId}`;
    if (next !== v.moderation) await this.event(next === "hidden" ? "venue_hidden" : "venue_moderation", { props: { venue: venueId, name: v.name, to: next, note } });
  }
  /** Учитываем оценки наших пользователей: хорошие места выше, места «на проверке» ниже. */
  async withRatings(ranked: Ranked[]) {
    if (!ranked.length) return ranked;
    const rt: { venue_id: number; n: number; place: number }[] = await this.sql`select venue_id, n, place from venue_ratings`;
    const mod: { id: number; moderation: string }[] = await this.sql`select id, moderation from venues where moderation <> 'ok'`;
    const by = new Map(rt.map((x) => [x.venue_id, x]));
    const watch = new Set(mod.filter((x) => x.moderation === "watch").map((x) => x.id));
    const adj = (x: Ranked) => {
      const q = by.get(x.venue.id);
      const bonus = q?.n ? (Number(q.place) - 3) * 1.5 * Math.min(1, q.n / 3) : 0; // до ±3 км «форы», растёт с числом оценок
      return x.score - bonus + (watch.has(x.venue.id) ? 3 : 0);
    };
    return [...ranked].sort((a, b) => adj(a) - adj(b));
  }

  // ---------- голосование за время и место ----------

  async votes(roundId: string): Promise<{ user_id: number; name: string; kind: string; option: string }[]> {
    return await this.sql`select user_id, name, kind, option from votes where round_id = ${roundId} order by created_at`;
  }
  /** Голосовать может любой в чате: кто не отмечался в опросе — становится участником («Иду»). */
  // deno-lint-ignore no-explicit-any
  async joinByVote(r: any, from: any, ps: { user_id: number; status: string }[]): Promise<string | null> {
    const me = ps.find((p) => p.user_id === from.id);
    if (me?.status === "no") return "Вы отметили «Не смогу». Переголосуйте в опросе, если планы изменились";
    if (me) return null;
    // вошёл голосом, а не через опрос: в метрику «Отметились в опросе» не попадает
    await this.sql`insert into participants (round_id, user_id, name, status, is_test, updated_at, via)
      values (${r.id}, ${from.id}, ${nameOf(from)}, 'going', ${r.is_test}, ${this.now()}, 'vote') on conflict (round_id, user_id) do nothing`;
    const { m } = await this.roundCtx(r.id);
    if (r.pin_message_id) await this.edit(m.chat_id, r.pin_message_id, await this.plashkaText(r.id)).catch(() => null);
    return null;
  }
  /** Нажал — голос учтён, нажал ещё раз — снят. Атомарно: параллельные нажатия не мешают друг другу. */
  // deno-lint-ignore no-explicit-any
  async toggleVote(r: any, from: any, kind: string, option: string) {
    const del = await this.sql`delete from votes where round_id = ${r.id} and user_id = ${from.id} and kind = ${kind} and option = ${option} returning 1`;
    if (del.length) return false;
    await this.sql`insert into votes (round_id, user_id, name, kind, option, is_test) values (${r.id}, ${from.id}, ${nameOf(from)}, ${kind}, ${option}, ${r.is_test})
      on conflict do nothing`;
    return true;
  }
  async voteState(roundId: string) {
    const ps = (await this.participants(roundId)).filter((p) => p.status !== "no");
    const vs = await this.votes(roundId);
    const [rr] = await this.sql`select proposed_slots from rounds where id = ${roundId}`;
    const keys = new Set(((rr?.proposed_slots ?? []) as Slot[]).map(slotKey));
    // голос за время считается, только если этот вариант есть в текущей сводке
    const t = new Set(vs.filter((v) => v.kind === "time" && keys.has(v.option)).map((v) => v.user_id));
    const pl = new Set(vs.filter((v) => v.kind === "place").map((v) => v.user_id));
    const active = ps.length;
    const votedTime = ps.filter((p) => t.has(p.user_id)).length;
    const votedBoth = ps.filter((p) => t.has(p.user_id) && pl.has(p.user_id)).length;
    return { active, votedTime, votedBoth, all: active > 0 && votedBoth === active, canFix: active > 0 && votedTime * 2 > active };
  }
  async autoFinalize(roundId: string, from: unknown) {
    const st = await this.voteState(roundId);
    if (!st.all) return false;
    return await this.finalizeByVotes(roundId, from);
  }
  /** Победитель — вариант с наибольшим числом голосов; при равенстве — тот, что выше в сводке. */
  // deno-lint-ignore no-explicit-any
  async finalizeByVotes(roundId: string, from: any) {
    const { r } = await this.roundCtx(roundId);
    const slots: Slot[] = r.proposed_slots ?? [];
    const vs = await this.votes(r.id);
    const vt = tally(vs, "time"), vpl = tally(vs, "place");
    const slot = r.picked_slot && (r.place ?? {}).step === "place" ? { s: r.picked_slot as Slot, i: 0, n: 1 }
      : [...slots].map((s, i) => ({ s, i, n: vt.get(slotKey(s))?.length ?? 0 })).sort((a, b) => b.n - a.n || a.i - b.i)[0];
    if (!slot || !slot.n) return false;
    const place = r.place ?? {};
    const order: string[] = [...(place.ranked ?? []).map(String), "none"];
    const top = [...vpl.entries()].sort((a, b) => b[1].length - a[1].length || (order.indexOf(a[0]) + 999) % 999 - (order.indexOf(b[0]) + 999) % 999)[0];
    if (top && top[0] !== "none") {
      const [v] = await this.sql`select * from venues where id = ${Number(top[0])}`;
      if (v) {
        place.chosen = v.id; place.chosen_name = `${v.name}, м. ${v.metro}`; place.chosen_url = yandexMapsUrl(v);
        place.chosen_title = v.name; place.chosen_addr = [v.address, v.metro ? `м. ${v.metro}` : ""].filter(Boolean).join(" · ");
        place.chosen_route = v.lat && v.lng ? `https://yandex.ru/maps/?rtext=~${v.lat},${v.lng}&rtt=mt` : yandexMapsUrl(v);
      }
    } else { place.chosen = "none"; place.chosen_name = null; place.chosen_url = null; place.chosen_title = null; place.chosen_addr = null; place.chosen_route = null; }
    const st = await this.voteState(r.id);
    if (place.step === "place") {
      const ps = (await this.participants(r.id)).filter((p) => p.status !== "no");
      const pv = new Set(vs.filter((v) => v.kind === "place").map((v) => v.user_id));
      const n = ps.filter((p) => pv.has(p.user_id)).length;
      place.decided = n === ps.length ? `Решили голосованием: проголосовали все ${n}.` : `Назначено по голосам: ${n} из ${ps.length}${from ? ` · нажал(а) ${nameOf(from)}` : ""}.`;
    } else place.decided = st.all ? `Решили голосованием: проголосовали все ${st.active}.` : `Назначено по голосам: ${st.votedTime} из ${st.active}${from ? ` · нажал(а) ${nameOf(from)}` : ""}.`;
    await this.sql`update rounds set picked_slot = ${this.sql.json(slot.s)}, place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.finalize(r.id, from);
    return true;
  }
  /** Пересобрать назначенную встречу: голоса сохраняются, их можно поменять. */
  // deno-lint-ignore no-explicit-any
  async reopen(roundId: string, from: any) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const cardId = place.card_id;
    for (const k of ["chosen", "chosen_name", "chosen_url", "chosen_title", "chosen_addr", "chosen_route", "card_id", "decided"]) delete place[k];
    const [upd] = await this.sql`update rounds set status = 'collecting', confirmed_slot = null, confirmed_at = null, event_at = null, picked_slot = null,
      day_reminded_at = null, next_round_at = null, place = ${this.sql.json(place)} where id = ${r.id} and status = 'confirmed' returning id`;
    if (!upd) return;
    await this.sql`update meetings set status = 'active' where id = ${m.id}`;
    if (cardId) { await this.tg("unpinChatMessage", { chat_id: m.chat_id, message_id: cardId }).catch(() => null); await this.del(m.chat_id, cardId); }
    await this.event("meeting_reopened", { chat: m.chat_id, meeting: m.id, round: r.id, user: from?.id, test: r.is_test });
    await this.sendTemp(m.chat_id, r.id, `✏️ <b>${esc(nameOf(from))}</b> предлагает изменить встречу — выбираем заново, начиная со времени.`);
    const pin = await this.send(m.chat_id, await this.plashkaText(r.id));
    await this.sql`update rounds set pin_message_id = ${pin.message_id}, summary_message_id = null where id = ${r.id}`;
    await this.tg("pinChatMessage", { chat_id: m.chat_id, message_id: pin.message_id, disable_notification: true }).catch(() => null);
    await this.timeStep(r.id);
  }

  // ---------- бюджет каждого участника (индивидуальный проект — Анна) ----------

  /** Версия с доработкой включена? В учебном чате её можно выключить (/budgetmode), чтобы показать «как было». */
  // deno-lint-ignore no-explicit-any
  async priceRule(roundId: string, place: any): Promise<{ v2: boolean; exact: number | null; cap: number | null }> {
    const [x] = await this.sql`select c.budget_v2 from rounds r join meetings m on m.id = r.meeting_id join chats c on c.id = m.chat_id where r.id = ${roundId}`;
    if (x && x.budget_v2 === false) return { v2: false, exact: place.price ?? null, cap: null };
    return { v2: true, exact: null, cap: await this.effectiveBudget(roundId, place) };
  }
  /** Верхняя граница цены: платит организатор — бюджет мероприятия; каждый за себя — самый осторожный из личных бюджетов. null — без ограничения. */
  // deno-lint-ignore no-explicit-any
  async effectiveBudget(roundId: string, place: any): Promise<number | null> {
    if (place.payer === "org") return place.org_budget ? Number(place.org_budget) : null;
    const [x] = await this.sql`select min(level) filter (where level > 0) as lv from budgets where round_id = ${roundId}`;
    return x?.lv ? Number(x.lv) : null;
  }
  // deno-lint-ignore no-explicit-any
  async budgetInfo(r: any): Promise<BudgetInfo> {
    const place = r.place ?? {};
    const { v2 } = await this.priceRule(r.id, place);
    const [n] = await this.sql`select count(*)::int as n from budgets where round_id = ${r.id}`;
    return { v2, work: place.payer === "org", any: (n?.n ?? 0) > 0, org: place.org_budget ?? null };
  }
  /** Бюджет мероприятия — организатору в личный чат. Сначала пишем ему сами (работает, если он уже запускал бота);
   *  если нельзя — в группе короткая кнопка-ссылка без сумм (ссылка в ответе на кнопку открывается не во всех клиентах). */
  async openOrgBudget(cbId: string, roundId: string, userId: number, groupChatId: number) {
    const { r } = await this.roundCtx(roundId);
    const dm = await this.send(userId, await this.orgBudgetText(roundId), this.orgBudgetKb(roundId, r.place ?? {})).catch(() => null);
    if (dm?.message_id) return this.answer(cbId, "Бюджет мероприятия — в личном чате с ботом. Участники его не видят.", true);
    await this.answer(cbId);
    return this.sendTemp(groupChatId, roundId, "👥 Бюджет мероприятия задаёт организатор — в личном чате с ботом.",
      { reply_markup: { inline_keyboard: [[{ text: "✏️ Открыть личный чат", url: await this.budgetLink(roundId) }]] } });
  }
  /** Ссылка в личный чат с ботом: там организатор задаёт бюджет мероприятия, участники этого не видят */
  async budgetLink(roundId: string) { return `https://t.me/${(await this.getMe()).username}?start=bud_${roundId.replace(/-/g, "")}`; }
  budgetMenuText() {
    return `✏️ <b>Бюджет на человека</b>\n<i>Кто платит — выбирает организатор встречи.</i>\n\n` +
      `Каждый за себя: отметьте свой комфортный бюджет. Выбор видите только вы, в чате он не появится. Подберу места, которые подойдут всем.`;
  }
  // deno-lint-ignore no-explicit-any
  budgetMenuKb(roundId: string, place: any) {
    return this.kb([
      [["✓ Каждый за себя", `bp:${roundId}:each`], ["Платит организатор", `bp:${roundId}:org`]],
      [["— мой бюджет · видно только мне —", "noop"]],
      [["до 1000 ₽", `bq:${roundId}:1`], ["до 2500 ₽", `bq:${roundId}:2`]],
      [["от 2500 ₽", `bq:${roundId}:3`], ["Без разницы", `bq:${roundId}:0`]],
    ]);
    void place;
  }
  /** Личный чат организатора: бюджет мероприятия на человека и пересчёт на всех, кто идёт */
  async orgBudgetText(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    const going = (await this.participants(r.id)).filter((p) => p.status === "going").length;
    const per: Record<number, number> = { 1: 1000, 2: 2500, 3: 2500 };
    const lv = place.org_budget;
    const now = lv == null ? "не задан" : lv === 0 ? "без ограничений" : `${BUDGET_LEVELS[lv]} на человека` +
      (going ? ` · идут ${going} · ${lv === 3 ? "от" : "до"} ~${(per[lv] * going).toLocaleString("ru-RU")} ₽ на всех` : "");
    return `👥 <b>Бюджет мероприятия · «${esc(m.title)}»</b>\n<i>Платит организатор. Участники в чате эту сумму не видят — в подборке будут только подходящие места.</i>\n\n` +
      `Выберите бюджет на человека — я пересчитаю его на всех, кто идёт.\n\nСейчас: <b>${now}</b>`;
  }
  // deno-lint-ignore no-explicit-any
  orgBudgetKb(roundId: string, place: any) {
    const mark = (on: boolean, t: string) => (on ? "✓ " : "") + t;
    return this.kb([
      [[mark(place.org_budget === 1, "до 1000 ₽ на человека"), `bo:${roundId}:1`]],
      [[mark(place.org_budget === 2, "до 2500 ₽ на человека"), `bo:${roundId}:2`]],
      [[mark(place.org_budget === 3, "от 2500 ₽ на человека"), `bo:${roundId}:3`]],
      [[mark(place.org_budget === 0, "Без ограничений"), `bo:${roundId}:0`]],
      [["Нет, каждый платит за себя", `bp:${roundId}:each`]],
    ]);
  }
  quietBudgetText(beforePlaces: boolean, going = 0) {
    return `✏️ <b>${beforePlaces ? "Перед подборкой: какой бюджет на человека вам комфортен?" : "Ваш комфортный бюджет на человека"}</b>\n` +
      `<i>Выбор видите только вы — в чате он не появится. Подберу места, которые подойдут всем.</i>` +
      (going > 0 && going <= 3 ? `\n\n<i>Вас пока ${going} — по подборке могут догадаться, чей бюджет скромнее. Не хотите — «Без разницы».</i>` : "");
  }
  quietBudgetKb(roundId: string, beforePlaces: boolean, hasPrev = false) {
    const go = beforePlaces ? ":go" : "";
    return this.kb([
      [["до 1000 ₽", `bq:${roundId}:1${go}`], ["до 2500 ₽", `bq:${roundId}:2${go}`]],
      [["от 2500 ₽", `bq:${roundId}:3${go}`], ["Без разницы", `bq:${roundId}:0${go}`]],
      ...(hasPrev ? [[["Как в прошлый раз", `bl:${roundId}${go}`]] as [string, string][]] : []),
      ...(beforePlaces ? [[["Плачу за всех · для организатора", `bp:${roundId}:org:go`]], [["Показать места без этого", `vc:${roundId}:0:s`]]] as [string, string][][] : []),
    ]);
  }

  formatKb(roundId: string, place: { format?: string; vibe?: string; price?: number | null; goal?: string }, v2 = false) {
    const mark = (on: boolean, t: string) => (on ? "✓ " : "") + t;
    if (v2) return this.kb([
      ...Object.entries(GOALS).map(([k, g]) => [[mark(place.goal === k, g.label), `pg:${roundId}:${k}`]] as [string, string][]),
      [["🔄 Обновить сводку", `co:${roundId}`], ["📍 Смотреть места", `vc:${roundId}:0`]],
    ]);
    const bare = (t: string) => v2 ? t.replace(/^\S+\s+/, "") : t; // в новой версии — без эмодзи не из набора
    return this.kb([
      ...(v2 ? [[["— формат —", "noop"]] as [string, string][]] : []),
      Object.entries(FORMATS).map(([k, t]) => [mark(place.format === k, bare(t)), `pf:${roundId}:${k}`] as [string, string]),
      ...(v2 ? [[["— атмосфера —", "noop"]] as [string, string][]] : []),
      Object.entries(VIBES).slice(0, 2).map(([k, t]) => [mark(place.vibe === k, bare(t)), `pv:${roundId}:${k}`] as [string, string]),
      Object.entries(VIBES).slice(2).map(([k, t]) => [mark(place.vibe === k, bare(t)), `pv:${roundId}:${k}`] as [string, string]),
      ...(v2 ? [] : [Object.entries(PRICES).map(([k, t]) => [mark(String(place.price ?? "") === k, t), `pq:${roundId}:${k}`] as [string, string])]),
      [["🔄 Обновить сводку", `co:${roundId}`], ["📍 Смотреть места", `vc:${roundId}:0`]],
    ]);
  }

  // ---------- напоминания ----------

  // deno-lint-ignore no-explicit-any
  remindText(r: any) {
    const every = r.remind_every_days === 0 ? "не напоминаю" : r.remind_every_days === 1 ? "раз в день" : `раз в ${r.remind_every_days} дня`;
    const day = { morning: "утром в день встречи", day_before: "за день, вечером", "2h": "за 2 часа", off: "не напоминаю" }[r.day_reminder as string];
    return `🔔 <b>Напоминания</b>\n<i>До договорённости:</i> <b>${every}</b>${r.remind_every_days === 0 ? "" : ` · в ${r.remind_hour ?? 12}:00`}\n<i>О встрече:</i> <b>${day}</b>`;
  }
  // deno-lint-ignore no-explicit-any
  remindKb(r: any) {
    const mk = (on: boolean, t: string) => (on ? "✓ " : "") + t;
    return this.kb([
      [[mk(r.remind_every_days === 1, "Каждый день"), `rn:${r.id}:1`], [mk(r.remind_every_days === 2, "Раз в 2 дня"), `rn:${r.id}:2`], [mk(r.remind_every_days === 0, "Не надо"), `rn:${r.id}:0`]],
      [[mk(r.day_reminder === "morning", "Утром в день"), `rd:${r.id}:morning`], [mk(r.day_reminder === "day_before", "За день"), `rd:${r.id}:day_before`]],
      [[mk(r.day_reminder === "2h", "За 2 часа"), `rd:${r.id}:2h`], [mk(r.day_reminder === "off", "О встрече не надо"), `rd:${r.id}:off`]],
    ]);
  }

  // ---------- фиксация ----------

  // deno-lint-ignore no-explicit-any
  async finalize(roundId: string, from: any) {
    const { r, m } = await this.roundCtx(roundId);
    const slot: Slot = r.picked_slot;
    const date = dateForDow(ws(r), slot.dow); const x = msk(date);
    const eventAt = new Date(Date.UTC(x.y, x.m, x.d, 0, 0) + (slot.start - TZ_OFFSET_MIN) * 60000);
    const [upd] = await this.sql`update rounds set status = 'confirmed', confirmed_slot = ${this.sql.json(slot)}, confirmed_at = ${this.now()},
      event_at = ${eventAt} where id = ${r.id} and status = 'collecting' returning *`;
    if (!upd) return;
    if (m.recurrence !== "weekly") await this.sql`update meetings set status = 'done' where id = ${m.id}`;
    else await this.sql`update rounds set next_round_at = ${addDays(eventAt, 1)} where id = ${r.id}`;
    await this.event("slot_confirmed", { chat: m.chat_id, meeting: m.id, round: r.id, user: from?.id, test: r.is_test, props: { slot, place: r.place?.chosen_name ?? null } });
    // чистим всё служебное: опросы шагов, сводку, плашку, карусель, напоминания; переписку забываем
    {
      const pl = r.place ?? {};
      await this.dropStep(m.chat_id, pl);
      delete pl.step;
      await this.sql`update rounds set place = ${this.sql.json(pl)} where id = ${r.id}`;
      const car = await this.session(`car:${r.id}`);
      if (car?.id) { await this.del(m.chat_id, car.id); await this.dropSession(`car:${r.id}`); }
    }
    if (r.summary_message_id) await this.del(m.chat_id, r.summary_message_id);
    if (r.pin_message_id) { await this.tg("unpinChatMessage", { chat_id: m.chat_id, message_id: r.pin_message_id }).catch(() => null); await this.del(m.chat_id, r.pin_message_id); }
    if (r.poll_message_id) await this.del(m.chat_id, r.poll_message_id); // опрос «Кто идёт?» больше не нужен — итог в карточке
    await this.cleanup(m.chat_id, r.id);
    await this.sql`delete from chat_log where round_id = ${r.id}`;
    const [fresh] = await this.sql`select * from rounds where id = ${r.id}`;
    fresh.place = { ...(fresh.place ?? {}), ics_sig: await linkSig(this.env.webhookSecret, r.id) };
    if (this.env.google) fresh.place = { ...(fresh.place ?? {}), gcal_sig: await linkSig(this.env.webhookSecret, r.id) };
    const card = await this.send(m.chat_id, await this.cardText(r.id), this.cardKb(fresh));
    fresh.place = { ...(fresh.place ?? {}), card_id: card.message_id };
    await this.sql`update rounds set place = ${this.sql.json(fresh.place)} where id = ${r.id}`;
    await this.tg("pinChatMessage", { chat_id: m.chat_id, message_id: card.message_id, disable_notification: true }).catch(() => null);
  }

  async cardText(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    const slot: Slot = r.confirmed_slot ?? r.picked_slot;
    const ps = await this.participants(r.id);
    const place = r.place ?? {};
    const day = { morning: "утром в день встречи", day_before: "накануне вечером", "2h": "за 2 часа", off: "не буду" }[r.day_reminder as string];
    const going = ps.filter((p) => p.status === "going").map((p) => esc(p.name));
    const maybe = ps.filter((p) => p.status === "maybe").map((p) => esc(p.name));
    return `🎉 <b>«${esc(m.title)}» · встреча назначена</b>\n\n` +
      `🗓 <b>${slotText(ws(r), slot, true)}</b>\n` +
      (place.chosen && place.chosen !== "none" ? (place.chosen_title
        ? `📍 <b>${esc(place.chosen_title)}</b>\n${place.chosen_addr ? `${esc(place.chosen_addr)}\n` : ""}` +
          `🧭 <a href="${esc(place.chosen_route ?? place.chosen_url ?? "")}">Маршрут в Яндекс Картах</a>${place.chosen_url && place.chosen_url !== place.chosen_route ? ` · <a href="${esc(place.chosen_url)}">место на карте</a>` : ""}\n`
        : `📍 <b>${esc(place.chosen_name)}</b>${place.chosen_url ? ` · <a href="${place.chosen_url}">маршрут</a>` : ""}\n`) : "") +
      (place.chosen === "none" && place.own ? `📍 <b>${esc(place.own)}</b>\n` : "") +
      (await this.chosenCheck(r)) +
      (going.length ? `👥 ${going.join(", ")}${maybe.length ? ` <i>+ под вопросом: ${maybe.join(", ")}</i>` : ""}\n` : "") +
      (r.place?.decided ? `<i>${esc(r.place.decided)}</i>\n` : "") +
      (await this.calendarLine(r)) +
      (await bookingLine(this, r)) +
      `\n<i>${r.day_reminder === "off" ? "Напоминание отключено" : `Напомню ${day}`}.${m.recurrence === "weekly" ? " Следующую неделю запланирую автоматически." : ""}</i>`;
  }
  /** «Место решим сами»: свободное поле — кино, парк, каток, свой адрес */
  async askOwnPlace(chatId: number, roundId: string) {
    const q = await this.sendTemp(chatId, roundId, `🤝 <b>Своё место</b>\nКуда идёте? Ответьте на это сообщение — например <i>«Кино Октябрь, зал 3»</i> или <i>«прогулка в Парке Горького»</i>.\n\n` +
      `<i>Строка попадёт в карточку встречи, напоминание и Google Календарь. Можно не отвечать — тогда место решите в чате.</i>`,
      this.kb([[["Не нужно", "np:later"]]]));
    if (q?.message_id) await this.setSession(`ownplace:${chatId}`, { id: q.message_id, round: roundId });
  }
  /** Средний чек выбранного места в итоговой карточке — только если каждый платит за себя */
  // deno-lint-ignore no-explicit-any
  async chosenCheck(r: any) {
    const place = r.place ?? {};
    if (place.payer === "org" || !/^\d+$/.test(String(place.chosen ?? "")) || !(await this.priceRule(r.id, place)).v2) return "";
    const [v] = await this.sql`select avg_check, maps_url from venues where id = ${Number(place.chosen)}`;
    if (!v?.avg_check) return "";
    return `💰 Средний чек ~${esc(String(v.avg_check).replace(/^~\s*/, ""))}${/\/maps\/org\//.test(v.maps_url ?? "") ? ` · <a href="${esc(String(v.maps_url).split("?")[0].replace(/\/?$/, "/"))}menu/">меню</a>` : ""}\n`;
  }
  // deno-lint-ignore no-explicit-any
  cardKb(r: any) {
    const mk = (on: boolean, t: string) => (on ? "✓ " : "") + t;
    const kb = this.kb([
      [[mk(r.day_reminder === "morning", "🔔 Утром"), `rd:${r.id}:morning`], [mk(r.day_reminder === "day_before", "За день"), `rd:${r.id}:day_before`],
       [mk(r.day_reminder === "2h", "За 2 ч"), `rd:${r.id}:2h`], [mk(r.day_reminder === "off", "Не надо"), `rd:${r.id}:off`]],
      [[r.next_round_at ? "✓ 🔁 Повторять каждую неделю" : "🔁 Повторять каждую неделю", `rw:${r.id}`]],
      [["✏️ Изменить время или место", `ed:${r.id}`]],
      ...(this.env.bookingEnabled && r.status === "confirmed" && /^\d+$/.test(String(r.place?.chosen ?? ""))
        ? [[["Бронирование", `br:${r.id}:open`]]] as [string, string][][] : []),
    ]);
    const cal: never[] = [];
    if (this.env.google && this.env.functionUrl && r.place?.gcal_sig) cal.push({ text: "📅 Google Календарь", url: `${this.env.functionUrl}/gcal?r=${r.id}&s=${r.place.gcal_sig}` } as never);
    if (this.env.functionUrl && /^https?:/.test(this.env.functionUrl) && r.place?.ics_sig) cal.push({ text: "📅 Apple / Outlook", url: `${this.env.functionUrl}/ics?r=${r.id}&s=${r.place.ics_sig}` } as never);
    if (cal.length) kb.reply_markup.inline_keyboard.splice(1, 0, cal);
    return kb;
  }
  /** Строка в карточке: у кого встреча уже в Google Календаре; если встречу пересобрали — просим обновить. */
  // deno-lint-ignore no-explicit-any
  async calendarLine(r: any) {
    if (!this.env.google) return "";
    const rows: { name: string; stale: boolean }[] = await this.sql`select name, created_at < ${r.confirmed_at ?? r.created_at} as stale
      from calendar_events where round_id = ${r.id} order by created_at`;
    if (!rows.length) return "";
    const fresh = rows.filter((x) => !x.stale).map((x) => esc(x.name)), stale = rows.filter((x) => x.stale).map((x) => esc(x.name));
    return (fresh.length ? `📅 В Google Календаре у: ${fresh.join(", ")}\n` : "") +
      (stale.length ? `📅 <i>${stale.join(", ")}: событие в календаре устарело (было предварительным или встречу изменили) — нажмите «📅 В Google Календарь», оно обновится, дубля не будет</i>\n` : "");
  }
  /** После добавления в календарь обновляем карточку в чате. */
  async refreshCard(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.status === "confirmed" && r.place?.card_id) await this.edit(m.chat_id, r.place.card_id, await this.cardText(r.id), this.cardKb(r));
    else if (r.status === "collecting") await this.renderSummary(r.id);
  }
  /** Событие в формате iCalendar: время по Москве, место с адресом, ссылка на маршрут. */
  async icsFile(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.status !== "confirmed" || !r.event_at) return null;
    const slot: Slot = r.confirmed_slot ?? r.picked_slot;
    const start = new Date(r.event_at); const end = new Date(start.getTime() + (slot.end - slot.start) * 60000);
    const z = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const e = (x: string) => x.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const place = r.place ?? {};
    const loc = place.chosen && place.chosen !== "none" ? [place.chosen_title ?? place.chosen_name, place.chosen_addr].filter(Boolean).join(", ") : place.own ?? "";
    const going = (await this.participants(r.id)).filter((p) => p.status === "going").map((p) => p.name).join(", ");
    const desc = [going && `Идут: ${going}`, place.chosen_route && `Маршрут: ${place.chosen_route}`, "Собрано ботом «Собрались» в Telegram"].filter(Boolean).join("\n");
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sobralis//RU", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
      `UID:${r.id}@sobralis`, `DTSTAMP:${z(this.now())}`, `DTSTART:${z(start)}`, `DTEND:${z(end)}`, `SUMMARY:${e(m.title)}`,
      ...(loc ? [`LOCATION:${e(loc)}`] : []), `DESCRIPTION:${e(desc)}`, "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${e(m.title)}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n") + "\r\n";
  }
  calendarDeps(): CalendarDeps {
    return { sql: this.sql, secret: this.env.webhookSecret, functionUrl: this.env.functionUrl ?? "", google: this.env.google!, now: () => this.now(),
      onAdded: (id) => this.refreshCard(id) };
  }

  // deno-lint-ignore no-explicit-any
  async roundCtx(roundId: string): Promise<{ r: any; m: any }> {
    const [r] = await this.sql`select * from rounds where id = ${roundId}`;
    if (!r) throw new UserError("Это уже неактуально.");
    const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
    return { r, m };
  }

  // ---------- по расписанию (каждые 10 минут) ----------

  async tick() {
    const now = this.now();
    const done: Record<string, number> = { nudges: 0, dayReminders: 0, rounds: 0 };
    const h = msk(now).minutes / 60;

    // 1) пока не договорились — одно напоминание в день (или реже), в удобный час
    const open = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where r.status = 'collecting' and m.status = 'active' and r.remind_every_days > 0`;
    for (const r of open) {
      const every = r.is_test ? 5 * 60000 : r.remind_every_days * 86400000 - 30 * 60000;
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
      const sent = await this.sendTemp(m.chat_id, r.id,
        `⏰ <b>«${esc(m.title)}»</b> · время ещё не выбрано\n<i>Отметились в опросе: ${ps.length}. Когда будете готовы — соберу сводку.</i>`,
        this.kb([[["📋 Собрать сводку", `co:${r.id}`], ["🔔 Настроить", `rs:${r.id}`]]])).catch(() => null);
      if (sent) await this.setSession(`nudge:${r.id}`, { id: sent.message_id });
      await this.event("reminder_sent", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { kind: "not_agreed" } });
      done.nudges++;
    }

    // 2) напоминание о самой встрече
    const soon = await this.sql`select * from rounds where status = 'confirmed' and day_reminder <> 'off' and day_reminded_at is null
      and event_at is not null and event_at > ${new Date(now.getTime() - 3600000)}`;
    for (const r of soon) {
      const ev = new Date(r.event_at); const e = msk(ev);
      const dayStartUtc = Date.UTC(e.y, e.m, e.d) - TZ_OFFSET_MIN * 60000;
      const due = r.day_reminder === "morning" ? Math.min(dayStartUtc + 10 * 3600000, ev.getTime() - 2 * 3600000)
        : r.day_reminder === "day_before" ? dayStartUtc - 6 * 3600000 : ev.getTime() - 2 * 3600000;
      if (now.getTime() < due) continue;
      const [claimed] = await this.sql`update rounds set day_reminded_at = ${now} where id = ${r.id} and day_reminded_at is null returning id`;
      if (!claimed) continue;
      const { m } = await this.roundCtx(r.id);
      const ps = (await this.participants(r.id)).filter((p) => p.status === "going");
      const when = sameDay(now, ev) ? "Сегодня" : "Завтра";
      const place = r.place ?? {};
      await this.send(m.chat_id, `🔔 <b>${when} · «${esc(m.title)}»</b>\n🗓 <b>${fmtTime(r.confirmed_slot.start)}</b>` +
        (place.chosen && place.chosen !== "none" ? `\n📍 ${esc(place.chosen_name)}${place.chosen_addr ? `\n${esc(place.chosen_addr)}` : ""}${place.chosen_route ?? place.chosen_url ? `\n<a href="${esc(place.chosen_route ?? place.chosen_url)}">Маршрут в Яндекс Картах</a>` : ""}` : "") +
        (place.chosen === "none" && place.own ? `\n📍 ${esc(place.own)}` : "") +
        (ps.length ? `\n👥 ${ps.map((p) => mention(p.user_id, p.name)).join(", ")}` : ""));
      await this.event("reminder_sent", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { kind: "day_of", mode: r.day_reminder } });
      done.dayReminders++;
    }

    // 3) на следующий день после встречи — «Как прошла встреча?» с оценкой места
    const past = await this.sql`select * from rounds where status = 'confirmed' and review_asked_at is null and event_at is not null
      and place->>'chosen' ~ '^[0-9]+$' and event_at < ${now} and event_at > ${new Date(now.getTime() - 4 * 86400000)}`;
    for (const r of past) {
      const ev = new Date(r.event_at); const e = msk(ev);
      const due = r.is_test ? ev.getTime() + 3600000 : Date.UTC(e.y, e.m, e.d) - TZ_OFFSET_MIN * 60000 + 36 * 3600000; // назавтра в 12:00 МСК
      if (now.getTime() < due) continue;
      const [claimed] = await this.sql`update rounds set review_asked_at = ${now} where id = ${r.id} and review_asked_at is null returning id`;
      if (!claimed) continue;
      const { m } = await this.roundCtx(r.id);
      const sent = await this.send(m.chat_id, await this.reviewText(r.id), this.reviewKb(r.id)).catch(() => null);
      if (sent) await this.sql`update rounds set review_message_id = ${sent.message_id} where id = ${r.id}`;
      await this.event("review_asked", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { venue: Number(r.place.chosen) } });
      done.reviews = (done.reviews ?? 0) + 1;
    }
    // вопрос об отзыве висит двое суток, потом убираем, чтобы не засорять чат
    const stale = await this.sql`select r.id, r.review_message_id, m.chat_id from rounds r join meetings m on m.id = r.meeting_id
      where r.review_message_id is not null and r.review_asked_at < ${new Date(now.getTime() - 2 * 86400000)}`;
    for (const x of stale) {
      await this.del(x.chat_id, x.review_message_id);
      await this.sql`update rounds set review_message_id = null where id = ${x.id}`;
    }

    // 4) повтор каждую неделю: на следующий день после встречи начинаем планирование заново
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
}

/** Строгий фильтр для правил: сообщение явно про то, когда человек может встретиться. */
function strongAvailability(text: string) {
  const t = text.toLowerCase().replace(/ё/g, "е");
  if (/(комп|задани|дедлайн|поправ|сдать|сдач|допиш|доделa|отвечу|на связи)/.test(t)) return false;
  if (/\?\s*$/.test(t)) return false;
  if (/(могу|можем|смогу|сможем|не могу|удобно|свобод|получится|подходит|подойд|давайте|давай|занят|освобожусь|в самолете|не получится|допустим)/.test(t)) return true;
  // короткое «я воскресенье», «с 14», «вс после 18» — тоже ответ про время
  return t.split(/\s+/).length <= 12 && looksLikeAvailability(text);
}

function fmtDur(min: number) {
  if (min % 60 === 0) return `${min / 60} ч`;
  return `${Math.floor(min / 60)},${(min % 60) / 6} ч`.replace(/^0,/, "0,");
}
function sameDay(a: Date, b: Date) { const x = msk(a), y = msk(b); return x.y === y.y && x.m === y.m && x.d === y.d; }

function plural(n: number, one: string, few: string, many: string) {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}

/** Нейросеть разбирает отзыв: тон, разовый ли случай или системная проблема, теги и короткая выжимка. */
async function llmReview(llm: { apiKey: string; baseUrl?: string; model?: string }, venue: string, comment: string, score: number | null) {
  const sys = `Ты разбираешь отзыв о месте встречи «${venue}» (оценка места: ${score ?? "не указана"} из 5).
Определи:
- sentiment: positive | neutral | negative;
- issue: none — нет претензий; one_off — разовый случай, не характеризующий место (конкретный официант, ЧП, сломалось, не повезло в этот день); systemic — постоянная особенность места (шумно, тесно, дорого, невкусно, грязно, неудобно для встреч);
- tags: до 4 коротких тегов по-русски (например «шумно», «уютно», «обслуживание», «дорого»);
- summary: выжимка отзыва для других пользователей, до 120 символов, нейтрально, без имён.
Ответ строго JSON: {"sentiment":"…","issue":"…","tags":["…"],"summary":"…"}`;
  const res = await fetch(`${llm.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta/openai"}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ model: llm.model ?? "gemini-3.5-flash-lite", temperature: 0, response_format: { type: "json_object" },
      messages: [{ role: "system", content: sys }, { role: "user", content: comment.slice(0, 2000) }] }),
  });
  if (!res.ok) throw new Error(`llm ${res.status}`);
  const j = await res.json();
  const o = JSON.parse((j.choices?.[0]?.message?.content ?? "{}").replace(/^```json\s*|```$/g, ""));
  return {
    sentiment: ["positive", "neutral", "negative"].includes(o.sentiment) ? o.sentiment : "neutral",
    issue: ["none", "one_off", "systemic"].includes(o.issue) ? o.issue : "none",
    tags: Array.isArray(o.tags) ? o.tags.slice(0, 4).map((x: unknown) => String(x).slice(0, 30)) : [],
    summary: o.summary ? String(o.summary).slice(0, 160) : comment.slice(0, 140),
  };
}

// ---------- нейросеть: разбор всей переписки сразу ----------

async function llmCollect(
  llm: { apiKey: string; baseUrl?: string; model?: string }, title: string, start: Date,
  ps: { user_id: number; name: string }[], log: { user_id: number; name: string; text: string }[],
) {
  const s = msk(start);
  const lines = log.slice(-300).map((l) => `[${l.name} id=${l.user_id}] ${l.text.replace(/\s+/g, " ").slice(0, 400)}`).join("\n").slice(-15000);
  const sys = `Ты помощник бота, который договаривается о встрече «${title}». Тебе дают переписку группы с начала планирования.
Участники встречи (id: имя): ${ps.map((p) => `${p.user_id}: ${p.name}`).join("; ")}.
Окно: 7 дней начиная с ${DAY_FULL[s.dow]}, ${s.d} ${MONTHS_FULL[s.m]}. Время московское. Дни недели: 1=пн … 7=вс.
Задачи:
1) Для каждого участника определи, когда он МОЖЕТ встретиться. Учитывай все его сообщения по порядку: поздние уточнения важнее ранних; «не могу / занят / буду в самолёте с X до Y» — исключи это время из доступного. Если человек сказал только, когда занят, считай остальное время дня (9:00–23:00) свободным только для упомянутых дней.
2) ИГНОРИРУЙ сообщения не про эту встречу: про работу над заданием, дедлайны, «буду у компа», «поправлю», шутки, вопросы к боту. Если про время участника ничего нет — не включай его.
3) Места: станции метро/районы, откуда людям удобно ехать (с id автора), и конкретные заведения, которые предлагали (название как в сообщении).
4) Формат (work|friends|party) и атмосфера (quiet|cozy|trendy|loud), если явно обсуждали, иначе null.
Ответ строго JSON без пояснений:
{"people":{"<id>":{"days":{"4":[["19:00","23:00"]]},"none":false,"why":"цитата или кратко"}},"stations":[{"user":"<id>","name":"Курская"}],"venues":[{"name":"Surf Coffee","by":"Имя"}],"format":null,"vibe":null}`;
  const res = await fetch(`${llm.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta/openai"}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model: llm.model ?? "gemini-3.5-flash-lite", temperature: 0, response_format: { type: "json_object" },
      messages: [{ role: "system", content: sys }, { role: "user", content: lines }],
    }),
  });
  if (!res.ok) throw new Error(`llm ${res.status}`);
  const j = await res.json();
  const out = JSON.parse((j.choices?.[0]?.message?.content ?? "{}").replace(/^```json\s*|```$/g, ""));
  const toM = (x: string) => { const [h, m] = String(x).split(":").map(Number); return h * 60 + (m || 0); };
  const people: Record<number, Parsed> = {}; const evidence: Record<number, string> = {};
  const ids = new Set(ps.map((p) => p.user_id));
  for (const [id, v] of Object.entries(out.people ?? {}) as [string, any][]) {
    const uid = Number(id); if (!ids.has(uid)) continue;
    if (v.none) { people[uid] = { days: {}, noneThisWeek: true }; evidence[uid] = String(v.why ?? "").slice(0, 500); continue; }
    const days: Record<number, Interval[]> = {};
    for (const [d, ivs] of Object.entries(v.days ?? {})) {
      const n = Number(d); if (!(n >= 1 && n <= 7)) continue;
      days[n] = mergeIntervals((ivs as string[][]).map(([a, b]) => [toM(a), Math.min(toM(b) >= 23 * 60 + 30 ? 24 * 60 : toM(b), 24 * 60)] as Interval).filter(([a, b]) => b > a));
    }
    if (Object.keys(days).length) { people[uid] = { days }; evidence[uid] = String(v.why ?? "").slice(0, 500); }
  }
  const stations = (out.stations ?? []).map((x: any) => ({ user: Number(x.user), name: String(x.name ?? "") })).filter((x: { name: string }) => x.name);
  const venues = (out.venues ?? []).map((x: any) => ({ name: String(x.name ?? ""), by: x.by ? String(x.by) : undefined })).filter((x: { name: string }) => x.name);
  const format = ["work", "friends", "party"].includes(out.format) ? out.format : null;
  const vibe = ["quiet", "cozy", "trendy", "loud"].includes(out.vibe) ? out.vibe : null;
  return { people, evidence, stations, venues, format, vibe };
}

export async function handleRequest(req: Request, bot: Bot): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" };
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors } });
  const key = url.searchParams.get("key");

  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  // набор премиум-эмодзи бота: чтобы подбирать иконки только из него (GET /emoji-set, превью — /emoji-file?f=…)
  if (path.endsWith("/emoji-set")) {
    const set = await bot.tg("getStickerSet", { name: url.searchParams.get("name") || bot.env.emojiSet || "Weddywood_editor" });
    // deno-lint-ignore no-explicit-any
    return json({ title: set.title, name: set.name, stickers: set.stickers.map((x: any) => ({
      emoji: x.emoji, id: x.custom_emoji_id, kind: x.is_animated ? "tgs" : x.is_video ? "webm" : "webp",
      thumb: (x.thumbnail?.file_id ?? x.file_id) && bot.env.functionUrl ? `${bot.env.functionUrl}/emoji-file?f=${encodeURIComponent(x.thumbnail?.file_id ?? x.file_id)}` : null,
    })) });
  }
  if (path.endsWith("/emoji-file")) {
    const f = url.searchParams.get("f") ?? "";
    if (!bot.env.fileBase || !/^[\w-]{10,200}$/.test(f)) return json({ error: "bad" }, 400);
    const info = await bot.tg("getFile", { file_id: f });
    const r = await fetch(`${bot.env.fileBase}/${info.file_path}`);
    return new Response(r.body, { headers: { "Content-Type": r.headers.get("content-type") ?? "image/webp", "Cache-Control": "public, max-age=86400", ...cors } });
  }

  // загрузка мест с Яндекс Карт (собраны в браузере): POST /import?key=…, тело — JSON-массив
  if (path.endsWith("/import") && req.method === "POST") {
    if (key !== bot.env.webhookSecret) return json({ error: "forbidden" }, 403);
    let body = await req.text();
    // браузерная форма (text/plain) присылает «d=<json>»; urlencoded — «d=%5B…»
    if (body.startsWith("d=")) body = body.slice(2);
    if (body.startsWith("%5B")) body = decodeURIComponent(body.replace(/\+/g, " "));
    const items = JSON.parse(body.trim());
    return json({ ok: true, ...(await bot.importVenues(items)) });
  }

  // Google Calendar: кнопка из карточки → вход через Google → событие → страница результата
  if (path.endsWith("/gcal/callback") && bot.env.google) return await gcalCallback(bot.calendarDeps(), url);
  if (path.endsWith("/gcal") && bot.env.google) return await gcalStart(bot.calendarDeps(), url);
  // календарь без Google: файл .ics — Apple Календарь, Outlook, любые другие (кнопка в карточке встречи)
  if (path.endsWith("/ics")) {
    const rid = url.searchParams.get("r") ?? "";
    if (!/^[0-9a-f-]{36}$/.test(rid) || url.searchParams.get("s") !== await linkSig(bot.env.webhookSecret, rid)) return json({ error: "неверная ссылка" }, 403);
    const ics = await bot.icsFile(rid);
    if (!ics) return json({ error: "встреча ещё не назначена" }, 404);
    return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="sobralis.ics"`, ...cors } });
  }
  if (path.endsWith("/calendar-log")) {
    if (!bot.env.google) return json({ error: "calendar integration is off" }, 404);
    return json({ note: "Журнал интеграции с Google Calendar. Без личных данных: аккаунт — 6 символов хэша.", rows: await calendarLog(bot.calendarDeps(), url.searchParams.get("test") === "1") });
  }

  if (path.endsWith("/metrics")) {
    const includeTest = url.searchParams.get("test") === "1";
    const [row] = await bot.sql`select sobralis_metrics_v5(${includeTest}) as m`;
    return json(row.m);
  }
  if (path.endsWith("/venues")) {
    const rows = await bot.sql`select v.id, v.name, v.city, v.address, v.metro, v.formats, v.vibes, v.description, v.source_title, v.source_url, v.source_date::text as source_date,
        v.kind, v.category, v.photo_url, v.maps_url, v.moderation, v.lat, v.lng, v.avg_check, v.price_level, v.ya_rating, v.ya_reviews, v.origin, coalesce(vr.n, 0) as rating_n, vr.place::float as rating, vr.vibe::float as rating_vibe,
        (select coalesce(json_agg(x), '[]') from (select coalesce(summary, left(comment, 140)) as text, name, created_at::date::text as date from reviews
          where venue_id = v.id and comment is not null and not is_test order by created_at desc limit 3) x) as reviews
      from venues v left join venue_ratings vr on vr.venue_id = v.id where v.is_active order by v.name`;
    return json(rows.map((v: { name: string }) => ({ ...v, browse_kind: browseKind(v), menu_info: venueMenu(v) })));
  }
  if (path.endsWith("/tick")) {
    if (key !== bot.env.webhookSecret) return json({ error: "forbidden" }, 403);
    return json(await bot.tick());
  }
  if (path.endsWith("/setup")) {
    if (key !== bot.env.webhookSecret) return json({ error: "forbidden" }, 403);
    const hook = await bot.tg("setWebhook", {
      url: bot.env.functionUrl, secret_token: bot.env.webhookSecret,
      allowed_updates: ["message", "callback_query", "poll_answer"], drop_pending_updates: true,
    });
    const commands = [
      { command: "plan", description: "Начать планирование встречи (опрос «Кто идёт?»)" },
      { command: "collect", description: "Собрать сводку: участники, время, места" },
      { command: "places", description: "Подборка мест" },
      { command: "remind", description: "Настроить напоминания" },
      { command: "status", description: "Что сейчас планируем" },
      { command: "stop", description: "Отменить планирование" },
      { command: "top", description: "Топ мест от наших пользователей" },
      { command: "help", description: "Как пользоваться" },
    ];
    await bot.tg("setMyCommands", { commands });
    await bot.tg("setMyDescription", { description: "Сервис для групповых встреч. /plan — опрос «Кто идёт?», /collect — одна сводка со временем и местом. Без лишних сообщений, с напоминанием в день встречи." }).catch(() => null);
    return json({ ok: true, webhook: hook, me: await bot.getMe() });
  }
  if (req.method === "POST") {
    if (req.headers.get("x-telegram-bot-api-secret-token") !== bot.env.webhookSecret) return json({ error: "forbidden" }, 403);
    const update = await req.json();
    await bot.handleUpdate(update);
    return json({ ok: true });
  }
  return json({ ok: true, name: "Собрались", endpoints: ["/metrics", "/venues", "/setup?key=…", "/tick?key=…"] });
}

