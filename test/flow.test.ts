// Сквозная проверка v3 («тихий бот по команде») на настоящем PostgreSQL и фейковом Telegram.
import EmbeddedPostgres from "embedded-postgres";
import postgres from "postgres";
import { readFileSync, rmSync } from "node:fs";
import { Bot, handleRequest } from "../supabase/functions/sobralis/bot.ts";

const dir = "/tmp/sobralis-pg"; rmSync(dir, { recursive: true, force: true });
const pg = new EmbeddedPostgres({ databaseDir: dir, user: "postgres", password: "pw", port: 54329, persistent: false });
await pg.initialise(); await pg.start();
process.on("uncaughtException", async (e) => { console.error(e); await pg.stop(); process.exit(1); });
process.on("unhandledRejection", async (e) => { console.error(e); await pg.stop(); process.exit(1); });
const sql = postgres("postgres://postgres:pw@localhost:54329/postgres", { onnotice: () => {},
  types: { bigint: { to: 20, from: [20], serialize: (x: number) => String(x), parse: (x: string) => Number(x) } } });
for (const f of ["001_schema", "002_metrics", "004_places", "005_venues_seed", "006_tidy", "007_v3_quiet", "008_metrics_v3", "009_votes", "010_venue_photos"]) {
  await sql.unsafe(readFileSync(`supabase/migrations/${f}.sql`, "utf8"));
}
const STATIONS = [
  ["Курская", 55.758, 37.659], ["Китай-город", 55.757, 37.631], ["Маяковская", 55.770, 37.596], ["Чеховская", 55.765, 37.608],
  ["Пушкинская", 55.766, 37.605], ["Сокол", 55.806, 37.515], ["Аэропорт", 55.800, 37.530], ["Автозаводская", 55.707, 37.657],
  ["Парк культуры", 55.736, 37.595], ["Кропоткинская", 55.745, 37.603], ["Охотный Ряд", 55.757, 37.615], ["Трубная", 55.768, 37.622],
  ["Бауманская", 55.772, 37.679], ["Площадь Революции", 55.757, 37.622], ["Белорусская", 55.777, 37.582],
].map(([name, lat, lng]) => ({ name: name as string, lat: lat as number, lng: lng as number }));

let t = new Date("2026-12-07T08:00:00Z"); // пн 11:00 МСК
const out: any[] = []; let mid = 100;
const tg = async (method: string, p: any) => {
  if (method === "getMe") return { id: 999, username: "sobralis_meet_bot" };
  if (method === "getChatMemberCount") return 5;
  out.push({ method, ...p });
  if (method === "sendMessage") return { message_id: ++mid };
  if (method === "sendPoll") return { message_id: ++mid, poll: { id: "poll" + mid } };
  return true;
};
const env = { webhookSecret: "s", functionUrl: "x", loadStations: async () => STATIONS, placesUrl: "https://example.org/places.html" };
const bot = new Bot({ sql, tg, now: () => t, env });
const G = { id: -1001, type: "supergroup", title: "Друзья" };
const U = { ann: { id: 1, first_name: "Anna" }, tai: { id: 2, first_name: "TV" }, ali: { id: 3, first_name: "Алина" }, out: { id: 4, first_name: "Чужой" } };
let umid = 5000;
const say = (u: any, text: string) => bot.handleUpdate({ message: { message_id: ++umid, chat: G, from: u, text } });
const press = (u: any, data: string, msg = 1) => bot.handleUpdate({ callback_query: { id: "cb" + Math.random(), from: u, data, message: { message_id: msg, chat: G } } });
const vote = (u: any, pollId: string, opt: number[]) => bot.handleUpdate({ poll_answer: { poll_id: pollId, user: u, option_ids: opt } });
const last = (m = "sendMessage") => [...out].reverse().find((o) => o.method === m);
const plain = (s = "") => s.replace(/<[^>]+>/g, "");
let ok = 0, fail = 0;
const check = (name: string, cond: boolean, extra?: any) => { cond ? ok++ : fail++; console.log(`${cond ? "✅" : "❌"} ${name}`, cond ? "" : JSON.stringify(extra)?.slice(0, 500)); };

// 1. Старт планирования
await say(U.ann, "/plan Обсуждаем дз");
const poll = last("sendPoll");
const [r1] = await sql`select * from rounds`;
check("/plan присылает опрос «Кто идёт?» (не анонимный) и закрепляет плашку",
  /Кто идёт на «Обсуждаем дз»/.test(poll.question) && poll.is_anonymous === false && poll.options.length === 3 &&
  out.some((o) => o.method === "pinChatMessage") && /отметился/.test(plain(last().text)), { poll, last: last()?.text });
check("число участников чата записано для метрики", r1.members_count === 5);

// 2. Голоса
await vote(U.ann, poll.poll_id ?? r1.poll_id, [0]);
await vote(U.tai, r1.poll_id, [0]);
await vote(U.ali, r1.poll_id, [1]);
await vote(U.out, r1.poll_id, [2]);
const pl = last("editMessageText");
check("плашка обновляется по голосам: идут / думают / не смогут", /Идут · Anna, TV/.test(plain(pl.text)) && /Думают · Алина/.test(plain(pl.text)) && /Не смогут · Чужой/.test(plain(pl.text)), pl?.text);
await vote(U.ali, r1.poll_id, []); await vote(U.ali, r1.poll_id, [1]);
check("отменённый и повторный голос учитываются", (await sql`select count(*)::int n from participants`)[0].n === 4);

// 3. Обсуждение — бот молчит
const before = out.length;
await say(U.ann, "Впритык к дедлайну я не буду у компа, до 19 смогу что-то поправить");
await say(U.tai, "С 11.35 до 17.05 я буду в самолете. Отвечу на все, как прилечу");
await say(U.tai, "чт после 18 могу, пт не могу");
await say(U.ann, "я могу в чт после 19");
await say(U.ali, "мне удобно от Курской");
await say(U.tai, "я с Сокола");
await say(U.ann, "может в Surf Coffee?");
check("во время обсуждения бот ничего не пишет в чат", out.length === before, out.slice(before));
check("переписка сохраняется только на время планирования", (await sql`select count(*)::int n from chat_log`)[0].n === 7);

// 4. Сводка по команде
await say(U.tai, "@sobralis_meet_bot собери");
const sum1 = last(); const sum1Id = mid;
const s1 = plain(sum1.text);
check("«@бот собери» присылает одну сводку", /сводка/.test(s1) && out.length - before === 1, out.slice(before));
check("в сводке участники", /Идут · Anna, TV/.test(s1) && /Участники/.test(s1));
check("лучшее время учитывает обоих: Чт с 19:00 подходит Anna и TV", /⭐ Чт 10 дек, 19:00–20:30 — могут 2 из 3/.test(s1), s1);
check("фраза про дедлайн и «до 19 у компа» не попала в расчёт времени",
  !/до 19/.test((await sql`select raw_text from responses where user_id = 1`)[0]?.raw_text ?? "") , await sql`select raw_text from responses`);
check("про Алину честно: время не нашла, просим написать", /Нет данных по времени: Алина/.test(s1));
check("место: станции участников и упомянутое заведение", /TV — Сокол/.test(s1) && /Алина — Курская/.test(s1) && /Surf Coffee · Anna/.test(s1), s1);
const kb1 = sum1.reply_markup.inline_keyboard;
check("кнопки: варианты времени, места, обновить, напоминания", kb1[0][0].callback_data.startsWith("ts:") && kb1[1][0].callback_data.startsWith("vc:") && kb1[2][0].callback_data.startsWith("co:"));

// 5. Права и повторная сводка
await press(U.out, `ts:${r1.id}:0`, sum1Id);
check("тот, кто ответил «Не смогу», не голосует", /Не смогу/.test(last("answerCallbackQuery").text) && (await sql`select count(*)::int n from votes`)[0].n === 0);
await say(U.ann, "/collect");
check("повторная сводка заменяет старую, а не добавляет новую", out.some((o) => o.method === "deleteMessage" && o.message_id === sum1Id));
const sumId = mid;

// 6. Места каруселью
await press(U.ali, `vc:${r1.id}:0`, sumId);
const car = last(); const carId = mid;
check("карусель: первым идёт место, которое предлагали в чате, есть ◀️ ▶️ и «Все подборки»",
  /Surf Coffee/.test(plain(car.text)) && /Предложил\(а\) в чате: Anna/.test(plain(car.text)) && car.reply_markup.inline_keyboard[0].length === 3 &&
  car.reply_markup.inline_keyboard.some((row: any[]) => row.some((b) => b.url === env.placesUrl)), car.text);
await press(U.ali, `vc:${r1.id}:1`, carId);
const car2 = last("editMessageText");
check("▶️ листает в том же сообщении", car2.message_id === carId && car2.reply_markup.inline_keyboard[0][1].text.startsWith("2 /") && !/Surf Coffee/.test(plain(car2.text)));

check("в карусели фото места (превью над текстом) и фильтр по типу", car.link_preview_options?.show_above_text === true && /avatars\.mds\.yandex\.net/.test(car.link_preview_options.url) &&
  car.reply_markup.inline_keyboard.some((row: any[]) => row.some((b) => b.callback_data === `vk:${r1.id}:bar`)), car.link_preview_options);
await press(U.ali, `vk:${r1.id}:bar`, carId);
const carBar = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === carId);
check("фильтр «Бары» показывает только бары", /· бар/.test(plain(carBar.text)) && carBar.reply_markup.inline_keyboard.some((row: any[]) => row.some((b) => b.text === "✓ 🍸 Бары")), carBar.text);
await press(U.ali, `vk:${r1.id}:all`, carId);
check("закрытые места (по Яндекс Картам) не предлагаются", (await sql`select count(*)::int n from venues where not is_active`)[0].n === 5);

// 7. Голосование всех участников → встреча назначается, когда проголосовали все
const GU = { id: 5, first_name: "Гость" };
await press(GU, `ts:${r1.id}:0`, sumId);
check("кто не отмечался в опросе, может голосовать — становится участником",
  /Голос учтён/.test(last("answerCallbackQuery").text) && (await sql`select status from participants where user_id = 5`)[0]?.status === "going");
await press(U.tai, `ts:${r1.id}:0`, sumId);
await press(U.tai, `ts:${r1.id}:0`, sumId);
check("повторное нажатие снимает голос", /Голос снят/.test(last("answerCallbackQuery").text));
await press(U.tai, `ts:${r1.id}:0`, sumId);
await press(U.ann, `ts:${r1.id}:0`, sumId);
const sv = last("editMessageText");
check("в сводке видно, кто за какой вариант, и счётчик на кнопке",
  /✅ 3 · Гость, TV, Anna/.test(plain(sv.text)) && /· 3$/.test(sv.reply_markup.inline_keyboard[0][0].text) && /Проголосовали: 0 из 4/.test(plain(sv.text)), sv.text);
check("большинство проголосовало — появилась «Назначить по голосам», но встреча ещё не назначена",
  sv.reply_markup.inline_keyboard.some((row: any[]) => row.some((b) => b.callback_data?.startsWith("fx:"))) &&
  (await sql`select status from rounds where id = ${r1.id}`)[0].status === "collecting");
const surfId = (await sql`select id from venues where name = 'Surf Coffee'`)[0].id;
await press(U.ann, `vp:${r1.id}:${surfId}:0`, carId);
const car3 = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === carId);
check("голос за место виден в карусели, карусель не закрывается", car3.message_id === carId && /За это место · 1 — Anna/.test(plain(car3.text)), car3.text);
await press(U.tai, `vp:${r1.id}:${surfId}:0`, carId);
await press(GU, `pn:${r1.id}`, sumId);
await press(U.ali, `ts:${r1.id}:1`, sumId);
check("пока не проголосовали все, встреча не назначена", (await sql`select status from rounds where id = ${r1.id}`)[0].status === "collecting");
await press(U.ali, `vp:${r1.id}:${surfId}:0`, carId);
let card = last("sendMessage"); let cardId = card.message_id ?? mid;
let ct = plain(card.text);
check("все проголосовали → встреча назначена по большинству: время с 3 голосами, место с 3 голосами",
  /встреча назначена/.test(ct) && /четверг, 10 декабря, 19:00–20:30/.test(ct) && /Surf Coffee/.test(ct) && /проголосовали все 4/.test(ct), ct);
check("карточка закреплена, сводка и плашка удалены", out.slice(-14).some((o) => o.method === "pinChatMessage") &&
  out.some((o) => o.method === "deleteMessage" && o.message_id === sumId) && out.some((o) => o.method === "deleteMessage" && o.message_id === r1.pin_message_id));
check("в карточке есть «Изменить время или место»", card.reply_markup.inline_keyboard.some((row: any[]) => row.some((b) => b.callback_data === `ed:${r1.id}`)));

// 7б. Пересобрать встречу
await press(U.tai, `ed:${r1.id}`, mid);
const reo = last("sendMessage");
check("«Изменить» снова открывает голосование: карточка снята, голоса сохранены",
  (await sql`select status from rounds where id = ${r1.id}`)[0].status === "collecting" && /предлагает пересобрать/.test(plain(reo.text)) &&
  (await sql`select count(*)::int n from votes where round_id = ${r1.id}`)[0].n === 8, reo.text);
await press(U.ann, `fx:${r1.id}`, mid);
card = last("sendMessage"); cardId = mid; ct = plain(card.text);
check("«Назначить по голосам» снова фиксирует встречу", /встреча назначена/.test(ct) && (await sql`select status from rounds where id = ${r1.id}`)[0].status === "confirmed", ct);
check("после фиксации переписка удалена из базы", (await sql`select count(*)::int n from chat_log`)[0].n === 0);
const [rc] = await sql`select * from rounds where id = ${r1.id}`;
check("время встречи записано (чт 10 дек 19:00 МСК = 16:00 UTC)", new Date(rc.event_at).toISOString() === "2026-12-10T16:00:00.000Z", rc.event_at);

// 8. Напоминание в день встречи
await press(U.tai, `rd:${r1.id}:2h`, cardId);
check("в карточке можно выбрать, когда напомнить", /за 2 часа/.test(plain(last("editMessageText").text)) && (await sql`select day_reminder from rounds where id = ${r1.id}`)[0].day_reminder === "2h");
t = new Date("2026-12-10T13:30:00Z"); // за 2,5 часа
let res = await bot.tick();
check("раньше времени не напоминает", res.dayReminders === 0);
t = new Date("2026-12-10T14:05:00Z");
res = await bot.tick(); const res2 = await bot.tick();
check("за 2 часа — одно напоминание с местом и участниками", res.dayReminders === 1 && res2.dayReminders === 0 && /Сегодня · «Обсуждаем дз»\n🗓 19:00\n📍 Surf Coffee/.test(plain(last().text)), last()?.text);

// 9. Повтор каждую неделю
await press(U.ann, `rw:${r1.id}`, cardId);
check("кнопка «Повторять каждую неделю» включает повтор", /Следующую неделю запланирую/.test(plain(last("editMessageText").text)));
t = new Date("2026-12-11T17:00:00Z");
res = await bot.tick();
const r2 = (await sql`select * from rounds where number = 2`)[0];
check("на следующий день после встречи бот сам начинает новое планирование с опросом", res.rounds === 1 && !!r2 && last("sendPoll").question.includes("Обсуждаем дз"));

// 10. Напоминание, пока не договорились — раз в день
t = new Date("2026-12-12T09:30:00Z"); // 12:30 МСК, прошло < суток
res = await bot.tick();
check("меньше суток — не напоминает", res.nudges === 0);
t = new Date("2026-12-12T17:30:00Z"); // 20:30 МСК, прошли сутки
res = await bot.tick(); const again = await bot.tick();
check("раз в сутки — одно напоминание с кнопкой «Собрать сводку»", res.nudges === 1 && again.nudges === 0 && /время ещё не выбрано/.test(plain(last().text)), last()?.text);
await press(U.ann, `rn:${r2.id}:0`, mid);
t = new Date("2026-12-14T17:30:00Z");
res = await bot.tick();
check("/remind → «Не надо» выключает напоминания", res.nudges === 0);

// 11. Нейросеть: разбор переписки целиком, а при сбое — правила
const realFetch = globalThis.fetch;
await vote(U.ann, r2.poll_id, [0]); await vote(U.tai, r2.poll_id, [0]);
await say(U.ann, "давайте в субботу днём, мне норм");
await say(U.tai, "я в субботу после 14");
const llmBot = new Bot({ sql, tg, now: () => t, env: { ...env, llm: { apiKey: "k" } } });
globalThis.fetch = (async (url: any, init: any) => {
  if (String(url).includes("chat/completions")) {
    const body = JSON.parse(init.body);
    const user = body.messages[1].content as string;
    if (!/субботу/.test(user)) throw new Error("bad prompt");
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({
      people: { "1": { days: { "6": [["12:00", "18:00"]] }, why: "суббота днём" }, "2": { days: { "6": [["14:00", "23:00"]] }, why: "сб после 14" } },
      stations: [{ user: "1", name: "Белорусская" }], venues: [], format: "friends", vibe: "cozy",
    }) } }] }), { status: 200 });
  }
  return realFetch(url, init);
}) as any;
await llmBot.collect(G.id, U.ann);
const sl = plain(last().text);
check("нейросеть: сводка по всей переписке, пометка «проверьте»", /⭐ Сб 12 дек, \d\d:\d\d–\d\d:\d\d — могут все/.test(sl) && /с помощью ИИ/.test(sl) && /Anna — Белорусская/.test(sl), sl);
globalThis.fetch = (async () => { throw new Error("network"); }) as any;
await llmBot.collect(G.id, U.ann);
check("если нейросеть недоступна — работают правила, бот не падает", /сводка/.test(plain(last().text)) && !/с помощью ИИ/.test(plain(last().text)));
globalThis.fetch = realFetch;

// 12. /stop, ошибки, HTTP
await say(U.ann, "/stop");
check("/stop отменяет планирование и забывает переписку", (await sql`select status from rounds where id = ${r2.id}`)[0].status === "closed" && (await sql`select count(*)::int n from chat_log`)[0].n === 0);
await say(U.ann, "/collect");
check("без планирования /collect подсказывает /plan", /Начать: \/plan/.test(plain(last().text)));
const bad = new Bot({ sql: Object.assign(() => { throw new Error("db down"); }, {}), tg, now: () => t, env });
bad.me = { id: 999, username: "sobralis_meet_bot" };
await bad.handleUpdate({ message: { message_id: 1, chat: G, from: U.ann, text: "/collect" } });
check("база недоступна → «Не удалось сохранить, повторите»", /Не получилось сохранить/.test(last().text));
const r403 = await handleRequest(new Request("http://x/sobralis", { method: "POST", body: "{}" }), bot);
check("вебхук без секрета отклонён", r403.status === 403);
const venues = await (await handleRequest(new Request("http://x/sobralis/venues"), bot)).json();
check("/venues отдаёт подборку для страницы мест", Array.isArray(venues) && venues.length >= 45 && venues[0].source_url);
const met = await (await handleRequest(new Request("http://x/sobralis/metrics?test=1"), bot)).json();
console.log(JSON.stringify(met.metrics.map((x: any) => [x.id, x.value, x.n])));
check("метрики v3 считаются из таблиц", met.metrics.find((x: any) => x.id === "poll_rate").value === 88 &&
  met.metrics.find((x: any) => x.id === "place_rate").value === 100 && met.metrics.find((x: any) => x.id === "collects_per_meeting").value != null, met.metrics.map((x: any) => [x.id, x.value, x.n]));

console.log(`\n${ok} ок, ${fail} ошибок`);
await sql.end(); await pg.stop();
process.exit(fail ? 1 : 0);
