// «Собрались» — Telegram-бот, который договаривается о повторяющихся встречах.
// Этот файл — вся логика бота. Он не зависит от платформы: базу (sql), отправку
// в Telegram (tg) и текущее время (now) ему передают снаружи. Поэтому его можно
// прогонять в тестах на компьютере и запускать в Supabase Edge Functions.

import {
  parseAvailability, describe, findSlots, fmtTime, mergeIntervals, mergeParsed, isAdditive, looksLikeAvailability,
  DAY_FULL, DAY_SHORT, type Parsed, type Interval, type Slot,
} from "./parser.ts";
import {
  matchStation, midpoint, nearestStation, rankVenues, yandexMapsUrl, sourceDate, fetchMoscowStations,
  FORMATS, VIBES, type Station, type Venue,
} from "./places.ts";

// deno-lint-ignore no-explicit-any
type Sql = any;
// deno-lint-ignore no-explicit-any
type Tg = (method: string, params: Record<string, unknown>) => Promise<any>;

export interface Deps {
  sql: Sql;
  tg: Tg;
  now?: () => Date;
  env: {
    webhookSecret: string;
    functionUrl?: string;      // https://<project>.supabase.co/functions/v1/sobralis
    dashboardUrl?: string;     // ссылка на панель метрик
    remindAfterHours?: number; // через сколько часов напоминать (по умолчанию 12)
    llm?: { apiKey: string; baseUrl?: string; model?: string } | null;
    loadStations?: () => Promise<Station[]>; // откуда брать станции метро (по умолчанию — API hh.ru)
    autoSlotsAfterHours?: number;            // через сколько часов бот сам предложит время (по умолчанию 24)
    premiumEmoji?: boolean;    // анимированные эмодзи (нужен Premium у владельца бота)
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
  "📅": "5413879192267805083", "🗓": "5413879192267805083", "⏱": "5897851045077324433",
  "⏰": "5413704112220949842", "✅": "5427009714745517609", "✏️": "5334673106202010226",
  "🎉": "5436040291507247633", "👋": "5472055112702629499", "👍": "5469770542288478598",
  "👥": "5372926953978341366", "📊": "5431577498364158238", "😕": "5373272140499918095",
  "🙌": "5469645992531862101", "🤔": "5370724846936267183", "🧪": "5411512278740640309",
  "⚠️": "5447644880824181073",
};
const EMOJI_RE = new RegExp(Object.keys(PREMIUM_EMOJI).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
export function premiumize(html: string) {
  return html.replace(EMOJI_RE, (e) => `<tg-emoji emoji-id="${PREMIUM_EMOJI[e]}">${e}</tg-emoji>`);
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
    const base = { chat_id: chatId, parse_mode: "HTML", disable_web_page_preview: true, ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try {
        return await this.tg("sendMessage", { ...base, text: premiumize(text) });
      } catch (e) {
        if (!/emoji|ENTIT|entit/i.test(String(e))) throw e;
        this.premium = false; // нет Premium у владельца — дальше шлём обычные эмодзи
      }
    }
    return this.tg("sendMessage", { ...base, text });
  }
  async edit(chatId: number, messageId: number, text: string, extra: Record<string, unknown> = {}) {
    const base = { chat_id: chatId, message_id: messageId, parse_mode: "HTML", disable_web_page_preview: true, ...extra };
    if (this.premium && this.env.premiumEmoji !== false) {
      try { return await this.tg("editMessageText", { ...base, text: premiumize(text) }); } catch (e) {
        if (!/emoji|ENTIT|entit/i.test(String(e))) return null; // «message is not modified» и подобное не ошибка
        this.premium = false;
      }
    }
    return this.tg("editMessageText", { ...base, text }).catch(() => null);
  }
  answer(cbId: string, text?: string, alert = false) {
    return this.tg("answerCallbackQuery", { callback_query_id: cbId, text, show_alert: alert }).catch(() => null);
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
      if (u.callback_query) return await this.onCallback(u.callback_query);
      if (u.message) return await this.onMessage(u.message);
    } catch (e) {
      const userMsg = e instanceof UserError ? e.message : "⚠️ Не удалось сохранить, повторите через минуту.";
      if (!(e instanceof UserError)) console.error("update failed", e);
      if (u.callback_query) await this.answer(u.callback_query.id, userMsg, true);
      else if (chatId) await this.send(chatId, userMsg, u.message ? { reply_to_message_id: u.message.message_id } : {}).catch(() => null);
    }
  }

  // deno-lint-ignore no-explicit-any
  async onMessage(msg: any) {
    const chat = msg.chat; const from = msg.from;
    if (!from || from.is_bot) return;
    const text: string = (msg.text ?? "").trim();

    if (chat.type === "private") {
      return this.send(chat.id,
        `Привет! Я <b>Собрались</b> — договариваюсь о встрече за вас и сам повторяю опрос каждую неделю.\n\n` +
        `1. Добавьте меня в групповой чат и напишите там /new.\n` +
        `2. Пишите в чат как обычно: «могу в чт после 19», «в пт в 5 тоже норм» — я сама замечу, переспрошу и запишу.\n` +
        `3. Напомню тем, кто молчит, и предложу время — организатору остаётся нажать кнопку.\n` +
        `4. Потом подберу место посередине между всеми: спрошу метро, формат и атмосферу.\n\nКоманды: /new, /status, /help`);
    }

    // группа
    await this.sql`insert into chats (id, title) values (${chat.id}, ${chat.title ?? null})
      on conflict (id) do update set title = excluded.title`;

    const me = await this.getMe();
    if (msg.new_chat_members?.some((m: { id: number }) => m.id === me.id)) {
      return this.send(chat.id, `Всем привет! Я помогу договориться о встрече. Организатор, напишите /new — и начнём.`);
    }

    const cmd = text.match(/^\/([a-z_]+)(?:@(\w+))?\s*([\s\S]*)$/i);
    if (cmd) {
      if (cmd[2] && cmd[2].toLowerCase() !== me.username.toLowerCase()) return; // команда другому боту
      return this.onCommand(cmd[1].toLowerCase(), cmd[3].trim(), msg);
    }

    const reply = msg.reply_to_message;
    if (!text) return;
    if (!reply || reply.from?.id !== me.id) return this.onAmbient(chat.id, msg); // обычное сообщение в чате

    // ответ на подсказку (название встречи / уточнение / исправление)
    const prompt = await this.session(`p:${chat.id}:${reply.message_id}`);
    if (prompt?.kind === "title") {
      if (prompt.user !== from.id) return;
      await this.dropSession(`p:${chat.id}:${reply.message_id}`);
      return this.startWizard(chat.id, from, text.slice(0, 80));
    }
    let roundId: string | null = prompt?.kind === "answer" ? prompt.round : null;
    if (!roundId) {
      const [r] = await this.sql`select r.id from rounds r join meetings m on m.id = r.meeting_id
        where m.chat_id = ${chat.id} and r.invite_message_id = ${reply.message_id}`;
      roundId = r?.id ?? null;
    }
    if (roundId) return this.onAnswer(chat.id, msg, roundId);
    // ответ на сообщение про место — это станция метро
    const [pr] = await this.sql`select r.id from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chat.id} and (r.place->>'msg_id')::bigint = ${reply.message_id}`;
    if (pr) return this.onStation(chat.id, msg, pr.id, true);
    return this.onAmbient(chat.id, msg);
  }

  /** Сообщение в общем чате без реплая: бот сам замечает станцию метро или фразу про время. */
  // deno-lint-ignore no-explicit-any
  async onAmbient(chatId: number, msg: any) {
    const text: string = msg.text.trim();
    // 1) идёт выбор места — короткое сообщение со станцией метро
    if (text.split(/\s+/).length <= 7) {
      const [pr] = await this.sql`select r.id from rounds r join meetings m on m.id = r.meeting_id
        where m.chat_id = ${chatId} and m.status = 'active' and r.place->>'stage' = 'collect'
        order by r.created_at desc limit 1`;
      if (pr && await this.onStation(chatId, msg, pr.id, false)) return;
    }
    // 2) идёт опрос — фраза про время
    const r = await this.latestRound(chatId, "collecting");
    if (!r || !looksLikeAvailability(text)) return;
    let parsed = parseAvailability(text, msk(r.created_at).dow, r.created_at);
    let via = "text";
    if (!parsed && this.env.llm && /(могу|смогу|удобно|свобод|получится|подойд|давай|буду|занят)/i.test(text)) {
      parsed = await llmParse(text, this.env.llm, r.created_at).catch(() => null);
      via = "llm";
    }
    if (!parsed) return; // обычная болтовня — молчим
    const { m } = await this.roundCtx(r.id);
    await this.proposeUpdate(chatId, msg, r, m, parsed, via);
  }

  /**
   * Предлагает записать или дополнить ответ человека и ждёт «Да».
   * Если ответ уже был, показывает, что получится после объединения.
   */
  // deno-lint-ignore no-explicit-any
  async proposeUpdate(chatId: number, msg: any, r: any, m: any, parsed: Parsed, via: string) {
    const from = msg.from; const name = nameOf(from); const text: string = msg.text.trim();
    const [existing] = await this.sql`select * from responses where round_id = ${r.id} and user_id = ${from.id} and confirmed`;
    const additive = isAdditive(text);
    const merged = existing ? mergeParsed(existing.parsed, parsed, additive) : parsed;
    const id = crypto.randomUUID();
    await this.setSession(`pu:${id}`, { round: r.id, user: from.id, name, parsed: merged, raw: text, via, isNew: !existing });
    await this.event("response_received", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via, ambient: true, additive } });
    const body = existing
      ? `${esc(name)}, ${additive ? "добавить" : "обновить"} ваш ответ для «${esc(m.title)}»: <b>${esc(describe(parsed))}</b>?\nПолучится: <b>${esc(describe(merged))}</b>`
      : `${esc(name)}, записать ваш ответ для «${esc(m.title)}»: <b>${esc(describe(parsed))}</b>?`;
    await this.send(chatId, body, { reply_to_message_id: msg.message_id, ...this.kb([[["✅ Да", `pu:${id}`], ["✖️ Нет", `px:${id}`]]]) });
  }

  // ---------- место встречи ----------

  stationsCache: Station[] | null = null;
  async stations(): Promise<Station[]> {
    if (this.stationsCache) return this.stationsCache;
    let rows: Station[] = await this.sql`select name, lat, lng from stations`;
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
  async onStation(chatId: number, msg: any, roundId: string, direct: boolean): Promise<boolean> {
    const st = matchStation(msg.text, await this.stations());
    if (!st) {
      if (direct) await this.send(chatId, `Не нашла такую станцию 🤔 Напишите название, например: <i>Курская</i>.`, { reply_to_message_id: msg.message_id });
      return false;
    }
    const { r, m } = await this.roundCtx(roundId);
    const place = r.place ?? {};
    place.stations = { ...(place.stations ?? {}), [msg.from.id]: { name: nameOf(msg.from), station: st.name } };
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.tg("setMessageReaction", { chat_id: chatId, message_id: msg.message_id, reaction: [{ type: "emoji", emoji: "👌" }] }).catch(() => null);
    await this.event("station_saved", { chat: chatId, meeting: m.id, round: r.id, user: msg.from.id, test: r.is_test, props: { station: st.name } });
    await this.renderPlacePrompt(r.id);
    return true;
  }

  placeText(m: { title: string; organizer_name: string }, place: any) {
    const people = Object.values(place.stations ?? {}) as { name: string; station: string }[];
    return `📍 <b>Где встречаемся?</b> «${esc(m.title)}»\n` +
      `Город: ${place.city === "other" ? "другой (пока подбираю места только по Москве)" : "Москва"}\n\n` +
      `Напишите в ответ, от какого метро вам удобно ехать — например <i>Курская</i>. Я найду места посередине между всеми.\n` +
      (people.length ? `\n🚇 ${people.map((p) => `${esc(p.name)} — ${esc(p.station)}`).join(", ")}\n` : "") +
      `\n${esc(m.organizer_name)}, выберите формат и атмосферу и нажмите «Подобрать место».`;
  }
  placeKb(roundId: string, place: any) {
    const mark = (on: boolean, t: string) => (on ? "✓ " : "") + t;
    return this.kb([
      [[mark(place.city !== "other", "🏙 Москва"), `pc:${roundId}:msk`], [mark(place.city === "other", "Другой город"), `pc:${roundId}:other`]],
      Object.entries(FORMATS).map(([k, t]) => [mark(place.format === k, t), `pf:${roundId}:${k}`] as [string, string]),
      Object.entries(VIBES).slice(0, 2).map(([k, t]) => [mark(place.vibe === k, t), `pv:${roundId}:${k}`] as [string, string]),
      Object.entries(VIBES).slice(2).map(([k, t]) => [mark(place.vibe === k, t), `pv:${roundId}:${k}`] as [string, string]),
      [["🔎 Подобрать место", `pp:${roundId}`]],
    ]);
  }
  async renderPlacePrompt(roundId: string) {
    const { r, m } = await this.roundCtx(roundId);
    if (r.place?.msg_id) await this.edit(m.chat_id, r.place.msg_id, this.placeText(m, r.place), this.placeKb(r.id, r.place));
  }

  /** После выбора времени — спрашиваем про место. Формат, атмосферу и станции берём с прошлой недели. */
  // deno-lint-ignore no-explicit-any
  async startPlace(r: any, m: any, cardId: number) {
    const [prev] = await this.sql`select place from rounds where meeting_id = ${m.id} and number < ${r.number} and place is not null
      order by number desc limit 1`;
    const place = {
      stage: "collect", card_id: cardId, city: prev?.place?.city ?? "msk",
      format: prev?.place?.format ?? null, vibe: prev?.place?.vibe ?? null,
      stations: prev?.place?.stations ?? {}, offered: [] as number[], votes: {},
    };
    const sent = await this.send(m.chat_id, this.placeText(m, place), this.placeKb(r.id, place));
    (place as any).msg_id = sent.message_id;
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
  }

  /** Подбор мест: середина между станциями участников + формат и атмосфера. */
  async proposePlaces(roundId: string, userId: number, more = false) {
    const { r, m } = await this.roundCtx(roundId);
    if (m.organizer_id !== userId) throw new UserError(`Подобрать место может организатор — ${m.organizer_name}.`);
    const place = r.place ?? {};
    if (place.city === "other") throw new UserError("Пока я знаю места только в Москве. Договоритесь о месте в чате, а время я уже записала 🙌");
    const stations = await this.stations();
    const byName = new Map(stations.map((s) => [s.name, s]));
    const pts = Object.values(place.stations ?? {}).map((p: any) => byName.get(p.station)).filter(Boolean) as Station[];
    const mid = midpoint(pts);
    const venues: Venue[] = await this.sql`select * from venues where is_active and city = 'Москва'`;
    const ranked = rankVenues(venues, stations, mid, place.format ?? undefined, place.vibe ?? undefined, more ? place.offered ?? [] : []);
    const top = ranked.slice(0, 3);
    if (!top.length) throw new UserError("Больше вариантов в моей базе нет 😕");
    place.offered = [...new Set([...(more ? place.offered ?? [] : []), ...top.map((t) => t.venue.id)])];
    place.last = top.map((t) => t.venue.id);
    place.stage = "proposed";
    await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
    await this.event("places_proposed", { chat: m.chat_id, meeting: m.id, round: r.id, user: userId, test: r.is_test, props: { count: top.length, people: pts.length } });
    const center = pts.length ? nearestStation(mid, stations).name : null;
    const lines = top.map((t, i) => {
      const v = t.venue;
      return `${i + 1}. <b>${esc(v.name)}</b> · м. ${esc(v.metro)}${pts.length ? ` · ~${t.km.toFixed(1).replace(".", ",")} км от середины` : ""}\n` +
        `<i>${esc(v.description)}</i>\n` +
        `<a href="${yandexMapsUrl(v)}">Яндекс.Карты</a> · <a href="${esc(v.source_url)}">${esc(v.source_title)}, ${sourceDate(v.source_date)}</a>`;
    });
    const header = `📍 Места для «${esc(m.title)}»` +
      (center ? ` · середина между вами — около м. ${esc(center)}` : " · станции пока никто не прислал, ищу в центре") +
      (place.format ? ` · ${FORMATS[place.format]}` : "") + (place.vibe ? ` · ${VIBES[place.vibe]}` : "");
    await this.send(m.chat_id, `${header}\n\n${lines.join("\n\n")}\n\n${esc(m.organizer_name)}, выберите место:`,
      this.kb([top.map((t, i) => [`${i + 1}. ${t.venue.name}`.slice(0, 30), `pk:${r.id}:${t.venue.id}`] as [string, string]), [["🔄 Ещё варианты", `pm:${r.id}`]]]));
  }

  // deno-lint-ignore no-explicit-any
  placeVoteText(v: Venue, place: any) {
    const votes = Object.values(place.votes ?? {}) as { name: string; ok: boolean }[];
    const ok = votes.filter((x) => x.ok).map((x) => esc(x.name));
    const no = votes.filter((x) => !x.ok).map((x) => esc(x.name));
    return `📍 Встречаемся: <b>${esc(v.name)}</b>, м. ${esc(v.metro)}${v.address ? `, ${esc(v.address)}` : ""}\n` +
      `<a href="${yandexMapsUrl(v)}">Открыть на Яндекс.Картах</a>\n\nВсем удобно?` +
      (ok.length ? `\n👍 ${ok.join(", ")}` : "") + (no.length ? `\n🙅 Неудобно: ${no.join(", ")}` : "");
  }

  // deno-lint-ignore no-explicit-any
  async onCommand(cmd: string, arg: string, msg: any) {
    const chatId = msg.chat.id; const from = msg.from;
    switch (cmd) {
      case "start":
      case "help":
        return this.send(chatId,
          `<b>Как я работаю</b>\n/new — новая встреча (название, как часто, длительность)\n` +
          `Пишите в чат обычным текстом: «вт после 18», «будни вечером, пт не могу», «могу ещё в сб утром» — я переспрошу и запишу. Можно и реплаем на приглашение.\n` +
          `/status — кто ответил и кого ждём\n/slots — подобрать время (через сутки предложу сама)\n` +
          `После выбора времени помогу с местом: напишите своё метро, организатор выберет формат и атмосферу.\n` +
          `/stop — остановить еженедельный повтор\n/testmode — учебный режим (записи не попадут в реальные метрики)` +
          (this.env.dashboardUrl ? `\n/metrics — панель метрик` : ""));
      case "new":
        if (arg) return this.startWizard(chatId, from, arg.slice(0, 80));
        {
          const sent = await this.send(chatId, `${mention(from.id, nameOf(from))}, как назовём встречу? Ответьте на это сообщение, например: <i>Йога по средам</i>`,
            { reply_markup: { force_reply: true, selective: true, input_field_placeholder: "Название встречи" }, reply_to_message_id: msg.message_id });
          await this.setSession(`p:${chatId}:${sent.message_id}`, { kind: "title", user: from.id });
        }
        return;
      case "status":
        return this.showStatus(chatId);
      case "slots": {
        const r = await this.latestRound(chatId, "collecting");
        if (!r) throw new UserError("Сейчас нет открытого опроса. Создайте встречу: /new");
        return this.proposeSlots(r.id, from.id);
      }
      case "stop": {
        const [m] = await this.sql`select * from meetings where chat_id = ${chatId} and status = 'active' order by created_at desc limit 1`;
        if (!m) throw new UserError("Нет активных встреч.");
        return this.stopMeeting(m.id, from.id, chatId);
      }
      case "testmode": {
        const [c] = await this.sql`update chats set is_test = not is_test where id = ${chatId} returning is_test`;
        return this.send(chatId, c.is_test
          ? "🧪 Учебный режим включён: новые встречи этого чата помечаются как тестовые и не попадают в реальные метрики. Напоминание — через 3 минуты, /nextweek — запустить следующую неделю сразу."
          : "Учебный режим выключен: новые встречи считаются настоящими.");
      }
      case "nextweek": {
        const [c] = await this.sql`select is_test from chats where id = ${chatId}`;
        if (!c?.is_test) throw new UserError("Команда работает только в учебном режиме (/testmode).");
        const [m] = await this.sql`select * from meetings where chat_id = ${chatId} and status = 'active' and recurrence = 'weekly' order by created_at desc limit 1`;
        if (!m) throw new UserError("Нет активной еженедельной встречи.");
        await this.sql`update rounds set next_round_at = ${this.now()} where meeting_id = ${m.id} and next_round_at is not null`;
        await this.tick();
        return;
      }
      case "metrics":
        return this.send(chatId, this.env.dashboardUrl ? `📊 Панель метрик: ${this.env.dashboardUrl}` : "Панель метрик пока не настроена.");
    }
  }

  // ---------- создание встречи ----------

  // deno-lint-ignore no-explicit-any
  async startWizard(chatId: number, from: any, title: string) {
    const [c] = await this.sql`select is_test from chats where id = ${chatId}`;
    const [m] = await this.sql`insert into meetings (chat_id, organizer_id, organizer_name, title, is_test, created_at)
      values (${chatId}, ${from.id}, ${nameOf(from)}, ${title}, ${c?.is_test ?? false}, ${this.now()}) returning id`;
    await this.send(chatId, `«${esc(title)}» — как часто встречаетесь?`,
      this.kb([[["🔁 Каждую неделю", `w:${m.id}:weekly`], ["1️⃣ Один раз", `w:${m.id}:once`]]]));
  }

  // ---------- раунды ----------

  async latestRound(chatId: number, status?: string) {
    const rows = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where m.chat_id = ${chatId} and m.status = 'active' ${status ? this.sql`and r.status = ${status}` : this.sql``}
      order by r.created_at desc limit 1`;
    return rows[0] ?? null;
  }

  // deno-lint-ignore no-explicit-any
  async createRound(m: any, number: number) {
    const now = this.now();
    const delayH = m.is_test ? 0.05 : (this.env.remindAfterHours ?? 12);
    const remindAt = new Date(now.getTime() + delayH * 3600000);
    const nextAt = m.recurrence === "weekly" ? addDays(now, 7) : null;
    const s = msk(now);
    const startsOn = `${s.y}-${String(s.m + 1).padStart(2, "0")}-${String(s.d).padStart(2, "0")}`;
    const [r] = await this.sql`insert into rounds (meeting_id, number, starts_on, remind_at, next_round_at, is_test, created_at)
      values (${m.id}, ${number}, ${startsOn}, ${remindAt}, ${nextAt}, ${m.is_test}, ${now}) returning *`;
    const end = addDays(now, 6);
    const text =
      (m.is_test ? "🧪 <i>учебная встреча</i>\n" : "") +
      `📅 <b>${esc(m.title)}</b>${m.recurrence === "weekly" ? ` · неделя ${number}` : ""}\n` +
      `Когда вам удобно с ${dayLabel(now)} по ${dayLabel(end)}? Встреча займёт ${fmtDur(m.duration_min)}.\n\n` +
      `<b>Напишите в чат обычным текстом</b>, когда вам удобно, например:\n<i>чт после 19, пт не могу</i>\nЯ переспрошу и запишу. Дополнить потом тоже можно: «могу ещё в сб утром».` +
      (number > 1 ? `\nЕсли всё как на прошлой неделе — ответьте «как обычно».` : "") +
      `\n\nИли нажмите кнопку ниже.`;
    try {
      const sent = await this.send(m.chat_id, text, this.kb([[["🗓 Выбрать кнопками", `g:${r.id}`], ["🙅 Не смогу", `n:${r.id}`]]]));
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
  async roundCtx(roundId: string): Promise<{ r: any; m: any }> {
    const [r] = await this.sql`select * from rounds where id = ${roundId}`;
    if (!r) throw new UserError("Этот опрос уже не найден.");
    const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
    return { r, m };
  }

  /** Участники встречи: все, кто хоть раз отвечал в этом или прошлых раундах */
  async participants(meetingId: string, upToNumber: number) {
    return await this.sql`select distinct on (x.user_id) x.user_id, x.user_name from responses x join rounds r on r.id = x.round_id
      where r.meeting_id = ${meetingId} and r.number <= ${upToNumber} and x.confirmed
      order by x.user_id, x.updated_at desc` as { user_id: number; user_name: string }[];
  }

  // ---------- ответ участника ----------

  // deno-lint-ignore no-explicit-any
  async onAnswer(chatId: number, msg: any, roundId: string) {
    const from = msg.from; const text: string = msg.text.trim();
    const { r, m } = await this.roundCtx(roundId);
    if (r.status !== "collecting") {
      const when = r.confirmed_slot ? slotText(r.created_at, r.confirmed_slot, true) : null;
      throw new UserError(when ? `Время уже выбрано: ${when}. Следующий опрос придёт сам.` : "Этот опрос уже закрыт.");
    }
    const name = nameOf(from);

    let parsed: Parsed | null = null; let via = "text";
    if (/^(как обычно|как в прошлый раз|так же|также|как раньше|как всегда)\.?!?$/i.test(text) && r.number > 1) {
      const [prev] = await this.sql`select x.parsed from responses x join rounds rr on rr.id = x.round_id
        where rr.meeting_id = ${m.id} and rr.number < ${r.number} and x.user_id = ${from.id} and x.confirmed
        order by rr.number desc limit 1`;
      if (prev) { parsed = prev.parsed; via = "repeat"; }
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
      const sent = await this.send(chatId,
        `Не поняла день и время 🤔 Напишите, например: <i>вт после 18</i>, <i>ср 12–15</i> или <i>будни вечером, пт не могу</i>.\nОтветьте на это сообщение или выберите кнопками.`,
        { reply_to_message_id: msg.message_id, ...this.kb([[["🗓 Выбрать кнопками", `g:${r.id}`]]]) });
      await this.setSession(`p:${chatId}:${sent.message_id}`, { kind: "answer", round: r.id });
      return;
    }

    const [resp] = existing
      ? await this.sql`update responses set raw_text = ${text}, parsed = ${this.sql.json(parsed)}, via = ${via},
          attempts = attempts + 1, confirmed = false, user_name = ${name}, updated_at = ${this.now()}
          where id = ${existing.id} returning *`
      : await this.sql`insert into responses (round_id, user_id, user_name, raw_text, parsed, via, is_test, created_at, updated_at)
          values (${r.id}, ${from.id}, ${name}, ${text}, ${this.sql.json(parsed)}, ${via}, ${r.is_test}, ${this.now()}, ${this.now()}) returning *`;
    await this.event("response_received", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via } });

    const prefix = via === "repeat" ? "Как на прошлой неделе" : "Поняла так";
    await this.send(chatId, `${esc(name)}, ${prefix.toLowerCase()}: <b>${esc(describe(parsed))}</b>. Верно?`,
      { reply_to_message_id: msg.message_id, ...this.kb([[["✅ Да", `y:${resp.id}`], ["✏️ Исправить", `e:${resp.id}`]]]) });
  }

  // ---------- кнопки ----------

  // deno-lint-ignore no-explicit-any
  async onCallback(cb: any) {
    const data: string = cb.data ?? ""; const from = cb.from;
    const chatId: number = cb.message?.chat?.id; const msgId: number = cb.message?.message_id;
    const [kind, a, b, c] = data.split(":");

    switch (kind) {
      case "w": { // как часто
        const [m] = await this.sql`select * from meetings where id = ${a}`;
        if (!m) return this.answer(cb.id, "Встреча не найдена");
        if (m.organizer_id !== from.id) return this.answer(cb.id, "Настраивает встречу только организатор", true);
        if (m.status !== "draft") return this.answer(cb.id, "Уже настроено 👍");
        await this.sql`update meetings set recurrence = ${b} where id = ${a}`;
        await this.edit(chatId, msgId, `«${esc(m.title)}» — ${b === "weekly" ? "каждую неделю" : "один раз"}. Сколько длится встреча?`,
          this.kb([[["1 час", `dur:${a}:60`], ["1,5 часа", `dur:${a}:90`], ["2 часа", `dur:${a}:120`], ["3 часа", `dur:${a}:180`]]]));
        return this.answer(cb.id);
      }
      case "dur": {
        const [m] = await this.sql`select * from meetings where id = ${a}`;
        if (!m) return this.answer(cb.id, "Встреча не найдена");
        if (m.organizer_id !== from.id) return this.answer(cb.id, "Настраивает встречу только организатор", true);
        if (m.status !== "draft") return this.answer(cb.id, "Уже создано 👍");
        const [upd] = await this.sql`update meetings set duration_min = ${Number(b)}, status = 'active' where id = ${a} and status = 'draft' returning *`;
        if (!upd) return this.answer(cb.id, "Уже создано 👍");
        await this.edit(chatId, msgId, `✅ Встреча «${esc(m.title)}» создана: ${m.recurrence === "weekly" ? "каждую неделю" : "один раз"}, ${fmtDur(Number(b))}. Организатор — ${esc(m.organizer_name)}.`);
        await this.event("meeting_created", { chat: chatId, meeting: m.id, user: from.id, test: m.is_test, props: { recurrence: m.recurrence, duration: Number(b) } });
        await this.createRound(upd, 1);
        return this.answer(cb.id);
      }
      case "y": { // подтвердить разбор
        const [resp] = await this.sql`select * from responses where id = ${a}`;
        if (!resp) return this.answer(cb.id, "Ответ не найден");
        if (resp.user_id !== from.id) return this.answer(cb.id, "Это ответ другого участника 🙂", true);
        if (resp.confirmed) return this.answer(cb.id, "Уже сохранено 👍");
        const { r, m } = await this.roundCtx(resp.round_id);
        if (r.status !== "collecting") return this.answer(cb.id, "Время уже выбрано, опрос закрыт", true);
        await this.sql`update responses set confirmed = true, updated_at = ${this.now()} where id = ${a} and not confirmed`;
        await this.event("parse_confirmed", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via: resp.via, attempts: resp.attempts } });
        await this.edit(chatId, msgId, `✅ ${esc(resp.user_name)}: ${esc(describe(resp.parsed))} — сохранено.`);
        await this.answer(cb.id, "Сохранено");
        return this.checkAllAnswered(r, m);
      }
      case "e": { // исправить
        const [resp] = await this.sql`select * from responses where id = ${a}`;
        if (!resp) return this.answer(cb.id, "Ответ не найден");
        if (resp.user_id !== from.id) return this.answer(cb.id, "Это ответ другого участника 🙂", true);
        const { r } = await this.roundCtx(resp.round_id);
        await this.sql`update responses set confirmed = false, updated_at = ${this.now()} where id = ${a}`;
        await this.event("parse_corrected", { chat: chatId, round: r.id, meeting: r.meeting_id, user: from.id, test: r.is_test });
        await this.edit(chatId, msgId, `✏️ ${esc(resp.user_name)} исправляет ответ.`);
        const sent = await this.send(chatId, `${mention(from.id, resp.user_name)}, напишите заново, когда удобно — ответом на это сообщение.`,
          { reply_markup: { force_reply: true, selective: true, input_field_placeholder: "например: ср после 18" }, ...{} });
        await this.setSession(`p:${chatId}:${sent.message_id}`, { kind: "answer", round: r.id });
        return this.answer(cb.id);
      }
      case "n": { // не смогу
        const { r, m } = await this.roundCtx(a);
        if (r.status !== "collecting") return this.answer(cb.id, "Опрос уже закрыт", true);
        await this.saveDirect(r, m, from, { days: {}, noneThisWeek: true }, "buttons", "не смогу");
        return this.answer(cb.id, "Записала: на этой неделе не сможете");
      }
      case "g": { // открыть выбор кнопками
        const { r } = await this.roundCtx(a);
        if (r.status !== "collecting") return this.answer(cb.id, "Опрос уже закрыт", true);
        const key = `grid:${r.id}:${from.id}`;
        await this.setSession(key, { sel: [] });
        await this.send(chatId, `${mention(from.id, nameOf(from))}, отметьте, когда удобно, и нажмите «Готово»:`, this.gridKb(r, from.id, []));
        return this.answer(cb.id);
      }
      case "t": { // переключить ячейку
        const uid = Number(b);
        if (uid !== from.id) return this.answer(cb.id, "Это выбор другого участника — нажмите «Выбрать кнопками» у приглашения", true);
        const { r } = await this.roundCtx(a);
        const key = `grid:${r.id}:${uid}`;
        const s = (await this.session(key)) ?? { sel: [] };
        s.sel = s.sel.includes(c) ? s.sel.filter((x: string) => x !== c) : [...s.sel, c];
        await this.setSession(key, s);
        await this.tg("editMessageReplyMarkup", { chat_id: chatId, message_id: msgId, ...this.gridKb(r, uid, s.sel) }).catch(() => null);
        return this.answer(cb.id);
      }
      case "td": { // готово
        const uid = Number(b);
        if (uid !== from.id) return this.answer(cb.id, "Это выбор другого участника", true);
        const { r, m } = await this.roundCtx(a);
        if (r.status !== "collecting") return this.answer(cb.id, "Опрос уже закрыт", true);
        const s = (await this.session(`grid:${r.id}:${uid}`)) ?? { sel: [] };
        if (!s.sel.length) return this.answer(cb.id, "Ничего не отмечено. Если не сможете — нажмите «Не смогу» под приглашением.", true);
        const days: Record<number, Interval[]> = {};
        for (const cell of s.sel as string[]) {
          const d = Number(cell[0]); const p = PARTS[cell[1]];
          days[d] = mergeIntervals([...(days[d] || []), [p[1][0], p[1][1]]]);
        }
        const parsed: Parsed = { days };
        await this.saveDirect(r, m, from, parsed, "buttons", s.sel.join(","));
        await this.dropSession(`grid:${r.id}:${uid}`);
        await this.edit(chatId, msgId, `✅ ${esc(nameOf(from))}: ${esc(describe(parsed))} — сохранено.`);
        return this.answer(cb.id, "Сохранено");
      }
      case "s": // подобрать время
        await this.answer(cb.id);
        return this.proposeSlots(a, from.id);
      case "c": { // организатор выбрал слот
        const { r, m } = await this.roundCtx(a);
        if (m.organizer_id !== from.id) return this.answer(cb.id, "Выбрать время может только организатор", true);
        if (r.status === "confirmed") return this.answer(cb.id, "Время уже подтверждено 👍");
        if (r.status !== "collecting") return this.answer(cb.id, "Опрос уже закрыт", true);
        const slot: Slot | undefined = r.proposed_slots?.[Number(b)];
        if (!slot) return this.answer(cb.id, "Вариант не найден, подберите время заново", true);
        const [upd] = await this.sql`update rounds set status = 'confirmed', confirmed_slot = ${this.sql.json(slot)}, confirmed_at = ${this.now()}
          where id = ${r.id} and status = 'collecting' returning *`;
        if (!upd) return this.answer(cb.id, "Время уже подтверждено 👍");
        await this.event("slot_confirmed", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { slot } });
        await this.edit(chatId, msgId, `Организатор выбрал: <b>${slotText(r.created_at, slot)}</b>`);
        await this.answer(cb.id, "Готово!");
        return this.postCard(upd, m);
      }
      case "pu": { // подтвердить дополнение/обновление ответа
        const s = await this.session(`pu:${a}`);
        if (!s) return this.answer(cb.id, "Уже обработано 👍");
        if (s.user !== from.id) return this.answer(cb.id, "Это ответ другого участника 🙂", true);
        const { r, m } = await this.roundCtx(s.round);
        if (r.status !== "collecting") return this.answer(cb.id, "Время уже выбрано, опрос закрыт", true);
        await this.sql`insert into responses (round_id, user_id, user_name, raw_text, parsed, via, confirmed, is_test, created_at, updated_at)
          values (${r.id}, ${from.id}, ${s.name}, ${s.raw}, ${this.sql.json(s.parsed)}, ${s.via}, true, ${r.is_test}, ${this.now()}, ${this.now()})
          on conflict (round_id, user_id) do update set parsed = excluded.parsed, raw_text = excluded.raw_text,
            confirmed = true, user_name = excluded.user_name, updated_at = excluded.updated_at`;
        await this.dropSession(`pu:${a}`);
        await this.event("parse_confirmed", { chat: chatId, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { via: s.via, ambient: true } });
        await this.edit(chatId, msgId, `✅ ${esc(s.name)}: ${esc(describe(s.parsed))} — сохранено.`);
        await this.answer(cb.id, "Сохранено");
        return this.checkAllAnswered(r, m);
      }
      case "px": {
        const s = await this.session(`pu:${a}`);
        if (s && s.user !== from.id) return this.answer(cb.id, "Это ответ другого участника 🙂", true);
        await this.dropSession(`pu:${a}`);
        if (s) await this.event("parse_rejected", { chat: chatId, round: s.round, user: from.id });
        await this.edit(chatId, msgId, "Хорошо, не записываю 👌");
        return this.answer(cb.id);
      }
      case "pc": case "pf": case "pv": { // город / формат / атмосфера
        const { r, m } = await this.roundCtx(a);
        if (m.organizer_id !== from.id) return this.answer(cb.id, "Это выбирает организатор, а вы напишите своё метро 🙂", true);
        const place = r.place ?? {};
        if (kind === "pc") place.city = b;
        if (kind === "pf") place.format = place.format === b ? null : b;
        if (kind === "pv") place.vibe = place.vibe === b ? null : b;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.renderPlacePrompt(r.id);
        return this.answer(cb.id);
      }
      case "pp": case "pm":
        await this.answer(cb.id);
        return this.proposePlaces(a, from.id, kind === "pm");
      case "pk": { // организатор выбрал место
        const { r, m } = await this.roundCtx(a);
        if (m.organizer_id !== from.id) return this.answer(cb.id, "Выбрать место может организатор", true);
        const [v] = await this.sql`select * from venues where id = ${Number(b)}`;
        if (!v) return this.answer(cb.id, "Место не найдено", true);
        const place = r.place ?? {};
        place.chosen = v.id; place.stage = "chosen"; place.votes = {};
        const sent = await this.send(m.chat_id, this.placeVoteText(v, place), this.kb([[["👍 Удобно", `vy:${r.id}`], ["🙅 Неудобно", `vn:${r.id}`]]]));
        place.vote_msg = sent.message_id;
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        await this.event("place_confirmed", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test, props: { venue: v.name } });
        if (place.card_id) {
          const slot: Slot = r.confirmed_slot;
          await this.edit(m.chat_id, place.card_id, this.cardText(r, m, slot, await this.cardPeople(r, slot)) + `\n📍 ${esc(v.name)}, м. ${esc(v.metro)}`);
        }
        await this.edit(chatId, msgId, `Организатор выбрал место: <b>${esc(v.name)}</b>`);
        return this.answer(cb.id, "Готово!");
      }
      case "vy": case "vn": { // удобно / неудобно
        const { r, m } = await this.roundCtx(a);
        const place = r.place ?? {};
        if (!place.chosen) return this.answer(cb.id);
        place.votes = { ...(place.votes ?? {}), [from.id]: { name: nameOf(from), ok: kind === "vy" } };
        await this.sql`update rounds set place = ${this.sql.json(place)} where id = ${r.id}`;
        const [v] = await this.sql`select * from venues where id = ${place.chosen}`;
        const anyNo = Object.values(place.votes).some((x: any) => !x.ok);
        const rows: [string, string][][] = [[["👍 Удобно", `vy:${r.id}`], ["🙅 Неудобно", `vn:${r.id}`]]];
        if (anyNo) rows.push([["🔄 Другое место (организатор)", `pm:${r.id}`]]);
        await this.edit(chatId, msgId, this.placeVoteText(v, place), this.kb(rows));
        await this.event(kind === "vy" ? "place_vote_ok" : "place_vote_no", { chat: m.chat_id, meeting: m.id, round: r.id, user: from.id, test: r.is_test });
        return this.answer(cb.id, kind === "vy" ? "Отлично!" : "Записала — организатор может выбрать другое место");
      }
      case "x":
        await this.answer(cb.id);
        return this.stopMeeting(a, from.id, chatId);
    }
    return this.answer(cb.id);
  }

  gridKb(r: { id: string; created_at: Date }, uid: number, sel: string[]) {
    const rows: [string, string][][] = windowDows(r.created_at).map((d) => {
      const date = dateForDow(r.created_at, d);
      return Object.entries(PARTS).map(([p, [label]]) => {
        const on = sel.includes(`${d}${p}`);
        return [`${on ? "✅ " : ""}${DAY_SHORT[d]} ${msk(date).d} ${label}`, `t:${r.id}:${uid}:${d}${p}`] as [string, string];
      });
    });
    rows.push([["Готово", `td:${r.id}:${uid}`]]);
    return this.kb(rows);
  }

  // deno-lint-ignore no-explicit-any
  async saveDirect(r: any, m: any, from: any, parsed: Parsed, via: string, raw: string) {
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
  async checkAllAnswered(r: any, m: any) {
    const people = await this.participants(m.id, r.number);
    const [{ n }] = await this.sql`select count(*)::int as n from responses where round_id = ${r.id} and confirmed`;
    if (people.length >= 2 && n >= people.length && r.number > 1) {
      await this.send(m.chat_id, `Все ответили 🙌 ${mention(m.organizer_id, m.organizer_name)}, можно подбирать время.`,
        this.kb([[["⏱ Подобрать время", `s:${r.id}`]]]));
    }
  }

  // ---------- статус, слоты, карточка ----------

  async showStatus(chatId: number) {
    const meetings = await this.sql`select * from meetings where chat_id = ${chatId} and status = 'active' order by created_at desc limit 3`;
    if (!meetings.length) return this.send(chatId, "Активных встреч нет. Создайте: /new");
    for (const m of meetings) {
      const [r] = await this.sql`select * from rounds where meeting_id = ${m.id} order by number desc limit 1`;
      if (!r) continue;
      const answered = await this.sql`select user_id, user_name, parsed from responses where round_id = ${r.id} and confirmed order by updated_at`;
      const people = await this.participants(m.id, r.number);
      const waiting = people.filter((p) => !answered.some((a: { user_id: number }) => a.user_id === p.user_id));
      const lines = answered.map((a: { user_name: string; parsed: Parsed }) => `• ${esc(a.user_name)}: ${esc(describe(a.parsed))}`);
      let text = `📋 <b>${esc(m.title)}</b>${m.recurrence === "weekly" ? ` · неделя ${r.number}` : ""} · ` +
        (r.status === "confirmed" ? `✅ ${slotText(r.created_at, r.confirmed_slot)}` : r.status === "closed" ? "опрос закрыт" : "идёт опрос") +
        `\nОрганизатор: ${esc(m.organizer_name)}\n\n` +
        (lines.length ? `Ответили (${lines.length}):\n${lines.join("\n")}` : "Пока никто не ответил.") +
        (waiting.length ? `\n\nЕщё ждём: ${waiting.map((w) => esc(w.user_name)).join(", ")}` : "");
      if (m.recurrence === "weekly" && r.next_round_at) text += `\n\nСледующий опрос: ${dayLabel(r.next_round_at)}`;
      const buttons: [string, string][] = [];
      if (r.status === "collecting") buttons.push(["⏱ Подобрать время", `s:${r.id}`]);
      if (m.recurrence === "weekly") buttons.push(["⏹ Остановить повтор", `x:${m.id}`]);
      await this.send(chatId, text, buttons.length ? this.kb([buttons]) : {});
    }
  }

  async proposeSlots(roundId: string, userId: number, auto = false) {
    const { r, m } = await this.roundCtx(roundId);
    if (m.organizer_id !== userId) throw new UserError(`Подобрать время может организатор — ${m.organizer_name}.`);
    if (r.status !== "collecting") throw new UserError("Время по этому опросу уже выбрано.");
    const rows = await this.sql`select user_id, user_name, parsed from responses where round_id = ${r.id} and confirmed`;
    if (!rows.length) throw new UserError("Пока никто не ответил — подбирать не из чего.");
    const people = rows.map((x: { user_id: number; user_name: string; parsed: Parsed }) => ({ userId: x.user_id, name: x.user_name, parsed: x.parsed }));
    let dows = windowDows(r.created_at);
    // сегодняшний день оставляем, только если до вечера ещё есть время
    if (msk(this.now()).dow === dows[0] && msk(this.now()).minutes > 17 * 60 && sameDay(this.now(), r.created_at)) dows = dows.slice(1);
    const slots = findSlots(people, m.duration_min, dows, 3);
    if (!slots.length) {
      return this.send(m.chat_id, `Не нашла общего времени на ${fmtDur(m.duration_min)} 😕 Попросите участников написать больше вариантов или выберите другую длительность.`);
    }
    await this.sql`update rounds set proposed_slots = ${this.sql.json(slots)} where id = ${r.id}`;
    await this.event("slots_proposed", { chat: m.chat_id, meeting: m.id, round: r.id, user: userId, test: r.is_test, props: { count: slots.length } });
    const nameById = new Map(people.map((p: { userId: number; name: string }) => [p.userId, p.name]));
    const lines = slots.map((s, i) => {
      const who = s.who.length === s.total ? "подходит всем" : `могут ${s.who.length} из ${s.total}: ${s.who.map((id) => esc(nameById.get(id))).join(", ")}`;
      return `${i + 1}. <b>${slotText(r.created_at, s)}</b> — ${who}`;
    });
    const intro = auto ? `Ответили уже ${rows.length} — предлагаю время, не дожидаясь остальных 🙌\n` : "";
    await this.send(m.chat_id, `${intro}⏱ Варианты для «${esc(m.title)}» (ответили ${rows.length}):\n\n${lines.join("\n")}\n\n${mention(m.organizer_id, m.organizer_name)}, выберите один — или подождите остальных и нажмите /slots позже.`,
      this.kb([slots.map((s, i) => [`${i + 1}. ${DAY_SHORT[s.dow]} ${fmtTime(s.start)}`, `c:${r.id}:${i}`] as [string, string])]));
  }

  // deno-lint-ignore no-explicit-any
  async cardPeople(r: any, slot: Slot) {
    const rows = await this.sql`select user_id, user_name from responses where round_id = ${r.id} and confirmed`;
    return {
      going: rows.filter((x: { user_id: number }) => slot.who.includes(x.user_id)).map((x: { user_name: string }) => x.user_name),
      notGoing: rows.filter((x: { user_id: number }) => !slot.who.includes(x.user_id)).map((x: { user_name: string }) => x.user_name),
    };
  }
  // deno-lint-ignore no-explicit-any
  cardText(r: any, m: any, slot: Slot, p: { going: string[]; notGoing: string[] }) {
    return `🎉 <b>${esc(m.title)}</b> — договорились!\n🗓 ${slotText(r.created_at, slot, true)}\n` +
      `👥 Идут: ${p.going.map(esc).join(", ") || "—"}` +
      (p.notGoing.length ? `\n🙅 Не смогут: ${p.notGoing.map(esc).join(", ")}` : "") +
      (m.recurrence === "weekly" && r.next_round_at ? `\n🔁 Новый опрос пришлю ${dayLabel(r.next_round_at)} сам.` : "");
  }
  // deno-lint-ignore no-explicit-any
  async postCard(r: any, m: any) {
    const slot: Slot = r.confirmed_slot;
    const sent = await this.send(m.chat_id, this.cardText(r, m, slot, await this.cardPeople(r, slot)));
    await this.tg("pinChatMessage", { chat_id: m.chat_id, message_id: sent.message_id, disable_notification: true }).catch(() => null);
    await this.startPlace(r, m, sent.message_id);
  }

  async stopMeeting(meetingId: string, userId: number, chatId: number) {
    const [m] = await this.sql`select * from meetings where id = ${meetingId}`;
    if (!m) throw new UserError("Встреча не найдена.");
    if (m.organizer_id !== userId) throw new UserError(`Остановить повтор может организатор — ${m.organizer_name}.`);
    if (m.status === "stopped") throw new UserError("Повтор уже остановлен.");
    await this.sql`update meetings set status = 'stopped' where id = ${meetingId}`;
    await this.sql`update rounds set next_round_at = null where meeting_id = ${meetingId}`;
    await this.event("meeting_stopped", { chat: chatId, meeting: meetingId, user: userId, test: m.is_test });
    await this.send(chatId, `⏹ «${esc(m.title)}» больше не повторяется. Новую встречу можно создать через /new.`);
  }

  // ---------- по расписанию (каждые 10 минут) ----------

  async tick() {
    const now = this.now();
    const done: Record<string, number> = { reminders: 0, rounds: 0 };

    // 1) напоминания молчащим
    const due = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where r.status = 'collecting' and m.status = 'active' and r.remind_at <= ${now} and r.reminded_at is null`;
    for (const r of due) {
      const [claimed] = await this.sql`update rounds set reminded_at = ${now} where id = ${r.id} and reminded_at is null returning id`;
      if (!claimed) continue; // уже напомнили параллельно — повторно не шлём
      const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
      const answered = await this.sql`select user_id from responses where round_id = ${r.id} and confirmed`;
      const people = await this.participants(m.id, r.number - 1);
      const silent = people.filter((p) => !answered.some((a: { user_id: number }) => a.user_id === p.user_id));
      const text = silent.length
        ? `⏰ Напоминаю про «${esc(m.title)}»: ждём ответа от ${silent.map((s) => mention(s.user_id, s.user_name)).join(", ")}. Ответьте на приглашение выше 🙌`
        : `⏰ Напоминаю про «${esc(m.title)}»: ответили ${answered.length}. Кто ещё не ответил — ответьте на приглашение выше 🙌`;
      await this.send(m.chat_id, text, r.invite_message_id ? { reply_to_message_id: r.invite_message_id, allow_sending_without_reply: true } : {}).catch(() => null);
      await this.event("reminder_sent", { chat: m.chat_id, meeting: m.id, round: r.id, test: r.is_test, props: { silent: silent.length, answered: answered.length } });
      done.reminders++;
    }

    // 2) бот сам предлагает время, если ответили хотя бы двое, а организатор ещё не подбирал
    const autoH = this.env.autoSlotsAfterHours ?? 24;
    const stale = await this.sql`select r.* from rounds r join meetings m on m.id = r.meeting_id
      where r.status = 'collecting' and m.status = 'active' and r.proposed_slots is null`;
    for (const r of stale) {
      const hours = r.is_test ? 0.15 : autoH;
      if (now.getTime() - new Date(r.created_at).getTime() < hours * 3600000) continue;
      const [{ n }] = await this.sql`select count(*)::int as n from responses where round_id = ${r.id} and confirmed`;
      if (n < 2) continue;
      const [m] = await this.sql`select * from meetings where id = ${r.meeting_id}`;
      await this.proposeSlots(r.id, m.organizer_id, true).catch(() => null);
      done.autoSlots = (done.autoSlots ?? 0) + 1;
    }

    // 3) новая неделя для повторяющихся встреч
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
}

function fmtDur(min: number) {
  if (min % 60 === 0) return `${min / 60} ч`;
  return `${Math.floor(min / 60)},${(min % 60) / 6} ч`.replace(/^0,/, "0,");
}
function sameDay(a: Date, b: Date) { const x = msk(a), y = msk(b); return x.y === y.y && x.m === y.m && x.d === y.d; }

// ---------- запасной разбор нейросетью (если задан ключ) ----------

async function llmParse(text: string, llm: { apiKey: string; baseUrl?: string; model?: string }, start?: Date): Promise<Parsed | null> {
  const ctx = start ? (() => { const x = msk(start); return `Опрос начат: ${DAY_FULL[x.dow]}, ${x.d} ${MONTHS_FULL[x.m]}; окно — 7 дней с этой даты. Время московское.`; })() : "";
  const res = await fetch(`${llm.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta/openai"}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${llm.apiKey}` },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      model: llm.model ?? "gemini-3.5-flash-lite",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: 'Ты помогаешь боту понять, когда человеку удобно встретиться. Извлеки дни недели (1=пн … 7=вс) и часы. Включай ТОЛЬКО дни, о которых человек сказал явно; «завтра», «в эти выходные», даты переводи в дни недели по дате начала опроса. Пустой список у дня — человек сказал, что в этот день не может. Если время не указано — ["09:00","23:00"]. Ответ строго JSON без пояснений: {"days":{"4":[["19:00","23:00"]]},"none":false}. "none":true — не сможет всю неделю. Если в сообщении нет информации о времени встречи — {"unknown":true}.' },
        { role: "user", content: (ctx ? ctx + "\nСообщение: " : "") + text },
      ],
    }),
  });
  if (!res.ok) return null;
  const j = await res.json();
  const out = JSON.parse(j.choices?.[0]?.message?.content ?? "{}");
  if (out.unknown) return null;
  if (out.none) return { days: {}, noneThisWeek: true };
  const toM = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + (m || 0); };
  const days: Record<number, Interval[]> = {};
  for (const [d, ivs] of Object.entries(out.days ?? {})) {
    const n = Number(d); if (!(n >= 1 && n <= 7)) continue;
    days[n] = (ivs as string[][]).map(([a, b]) => [toM(a), Math.min(toM(b) >= 23 * 60 + 30 ? 24 * 60 : toM(b), 24 * 60)] as Interval).filter(([a, b]) => b > a);
  }
  return Object.keys(days).length ? { days } : null;
}

// ---------- HTTP-вход (общий для Deno и тестов) ----------

export async function handleRequest(req: Request, bot: Bot): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" };
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors } });
  const key = url.searchParams.get("key");

  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  if (path.endsWith("/metrics")) {
    const includeTest = url.searchParams.get("test") === "1";
    const [row] = await bot.sql`select sobralis_metrics(${includeTest}) as m`;
    return json(row.m);
  }
  if (path.endsWith("/tick")) {
    if (key !== bot.env.webhookSecret) return json({ error: "forbidden" }, 403);
    return json(await bot.tick());
  }
  if (path.endsWith("/setup")) {
    if (key !== bot.env.webhookSecret) return json({ error: "forbidden" }, 403);
    const hook = await bot.tg("setWebhook", {
      url: bot.env.functionUrl, secret_token: bot.env.webhookSecret,
      allowed_updates: ["message", "callback_query"], drop_pending_updates: true,
    });
    const commands = [
      { command: "new", description: "Новая встреча" },
      { command: "status", description: "Кто ответил, кого ждём" },
      { command: "slots", description: "Подобрать время (организатор)" },
      { command: "stop", description: "Остановить еженедельный повтор" },
      { command: "testmode", description: "Учебный режим чата" },
      { command: "help", description: "Как пользоваться" },
    ];
    await bot.tg("setMyCommands", { commands });
    await bot.tg("setMyDescription", { description: "Помогаю группе договориться о встрече: каждый отвечает обычным текстом, я подбираю время и сам повторяю опрос каждую неделю." }).catch(() => null);
    return json({ ok: true, webhook: hook, me: await bot.getMe() });
  }
  if (req.method === "POST") {
    if (req.headers.get("x-telegram-bot-api-secret-token") !== bot.env.webhookSecret) return json({ error: "forbidden" }, 403);
    const update = await req.json();
    await bot.handleUpdate(update);
    return json({ ok: true });
  }
  return json({ ok: true, name: "Собрались", endpoints: ["/metrics", "/setup?key=…", "/tick?key=…"] });
}
