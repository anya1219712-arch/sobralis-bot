// Сквозная проверка v3 («тихий бот по команде») на настоящем PostgreSQL и фейковом Telegram.
import EmbeddedPostgres from "embedded-postgres";
import postgres from "postgres";
import { readFileSync, rmSync } from "node:fs";
import { Bot, handleRequest } from "../supabase/functions/sobralis/bot.ts";
import { linkSig, b64url } from "../supabase/functions/sobralis/calendar.ts";
import { runBookingChecks } from "./booking.checks.ts";
import { runMenuChecks } from "./menu.checks.ts";
import { runCuisineFilterChecks } from "./cuisine-filter.checks.ts";
import { runDietFilterChecks } from "./diet-filter.checks.ts";

const dir = "/tmp/sobralis-pg"; rmSync(dir, { recursive: true, force: true });
const pg = new EmbeddedPostgres({ databaseDir: dir, user: "postgres", password: "pw", port: 54329, persistent: false,
  postgresFlags: ["-c", "unix_socket_directories="] });
await pg.initialise(); await pg.start();
process.on("uncaughtException", async (e) => { console.error(e); await pg.stop(); process.exit(1); });
process.on("unhandledRejection", async (e) => { console.error(e); await pg.stop(); process.exit(1); });
const sql = postgres("postgres://postgres:pw@localhost:54329/postgres", { onnotice: () => {},
  types: { bigint: { to: 20, from: [20], serialize: (x: number) => String(x), parse: (x: string) => Number(x) } } });
for (const f of ["001_schema", "002_metrics", "004_places", "005_venues_seed", "006_tidy", "007_v3_quiet", "008_metrics_v3", "009_votes", "010_venue_photos", "011_reviews", "012_venues_big", "013_poll_rate_fix", "014_calendar", "015_budgets"]) {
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
const env = { buttonIcons: false, webhookSecret: "s", functionUrl: "x", loadStations: async () => STATIONS, placesUrl: "https://example.org/places.html" };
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
// основной сценарий проверяет бота в версии «до» (общий бюджет на чат); доработка «Бюджет каждого участника» — в разделе 11в
await sql`update chats set budget_v2 = false where id = ${G.id}`;
check("/plan присылает опрос «Кто идёт?» (не анонимный) и закрепляет плашку",
  /Кто идёт на «Обсуждаем дз»/.test(poll.question) && poll.is_anonymous === false && poll.options.length === 3 &&
  out.some((o) => o.method === "pinChatMessage") && /отметился/.test(plain(last().text)), { poll, last: last()?.text });
check("правка по тестам: до голосов плашка просит отметиться — «Шаг 1 из 3 · кто идёт»", /Шаг 1 из 3/.test(plain(last().text)), last()?.text);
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
check("правка по тестам: плашка сразу говорит, что сейчас шаг «время», и даёт кнопку «Собрать варианты»",
  /Шаг 2 из 3 · время/.test(plain(pl.text)) && /Место пока не выбираем/.test(plain(pl.text)) && pl.reply_markup?.inline_keyboard.flat().some((b: any) => b.callback_data === `co:${r1.id}`), pl);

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

// 4. «Собрать варианты» → шаг «время»: опрос Telegram, только кнопки этого шага
await say(U.tai, "@sobralis_meet_bot собери");
const tp = last("sendPoll");
const tpR = (await sql`select * from rounds where id = ${r1.id}`)[0];
check("«@бот собери» присылает один опрос «когда встречаемся?»: не анонимный, можно несколько вариантов",
  /когда встречаемся/.test(tp.question) && tp.is_anonymous === false && tp.allows_multiple_answers === true &&
  out.slice(before).filter((o) => o.method === "sendMessage" || o.method === "sendPoll").length === 1, out.slice(before).map((o) => o.method));
check("лучшее время первым: Чт 10 дек, 19:00 — подходит Anna и TV", /^Чт 10 дек, 19:00–20:30 · могут 2 из 3/.test(tp.options[0].text), tp.options);
check("правка по тестам: под опросом только кнопки этого шага — «Обновить варианты» и «Дальше: место»",
  JSON.stringify(tp.reply_markup.inline_keyboard.flat().map((b: any) => b.callback_data.split(":")[0])) === JSON.stringify(["co", "nx"]), tp.reply_markup);
{
  const pinEd = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === r1.pin_message_id);
  check("правка по тестам: плашка — «Шаг 2 из 3 · время», счётчик голосов и кто ещё не написал; своих кнопок нет",
    /Шаг 2 из 3 · время/.test(plain(pinEd?.text)) && /Проголосовали: 0 из 3/.test(plain(pinEd?.text)) && /Ещё не написали, когда могут: Алина/.test(plain(pinEd?.text)) &&
    pinEd.reply_markup.inline_keyboard.length === 0, pinEd?.text);
}
check("фраза про дедлайн и «до 19 у компа» не попала в расчёт времени",
  !/до 19/.test((await sql`select raw_text from responses where user_id = 1`)[0]?.raw_text ?? "") , await sql`select raw_text from responses`);
check("место: станции участников и упомянутое заведение запомнены для подборки",
  tpR.place.stations["2"]?.station === "Сокол" && tpR.place.stations["3"]?.station === "Курская" && tpR.place.mentioned.some((x: any) => x.name === "Surf Coffee" && x.by === "Anna"), tpR.place);

// 5. Права и обновление вариантов
await press(U.ann, `nx:${r1.id}`, tp.message_id);
check("«Дальше: место» без голосов — просит сначала отметить время", /отметьте подходящее время/.test(last("answerCallbackQuery").text));
await say(U.ann, "/collect");
check("«Обновить» заменяет опрос, а не добавляет второй", out.some((o) => o.method === "deleteMessage" && o.message_id === tpR.place.tpoll.msg) && last("sendPoll") !== tp);
const sumId = mid;
const tpoll = () => sql`select place from rounds where id = ${r1.id}`.then((x: any) => x[0].place.tpoll.id);

// 6. Места каруселью
await press(U.ali, `vc:${r1.id}:0`, sumId);
const car = last(); const carId = mid;
check("карусель: первым идёт место, которое предлагали в чате, есть ◀️ ▶️ и «Все подборки»",
  /Surf Coffee/.test(plain(car.text)) && /Предложил\(а\) в чате: Anna/.test(plain(car.text)) && car.reply_markup.inline_keyboard[0].length === 3 &&
  car.reply_markup.inline_keyboard.some((row: any[]) => row.some((b) => b.url?.startsWith(env.placesUrl) && /Изучить подробнее/.test(b.text))), car.text);
check("правка по тестам: в подборке нет кнопки голосования — голосуем только в опросе; есть «Закрыть подборку»",
  !car.reply_markup.inline_keyboard.flat().some((b: any) => String(b.callback_data).startsWith("vp:")) && car.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `sv:${r1.id}`));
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

// 6б. Бюджет, «Ещё 12», большая база мест с Яндекс Карт
const imp = await handleRequest(new Request("http://x/sobralis/import?key=s", { method: "POST", body: JSON.stringify(
  Array.from({ length: 30 }, (_, k) => ({ ya_id: String(900000 + k), name: `Тестовая кофейня ${k}`, address: `ул. Тестовая, ${k}`, metro: "Белорусская",
    lat: 55.777 + k / 2000, lng: 37.582, kind: k % 3 === 0 ? "bar" : "coffee", category: k % 3 === 0 ? "бар" : "кофейня",
    avg_check: k % 2 ? "1500–2000 ₽" : "300–500 ₽", rating: 4.5, reviews: 100 + k, snippet: "Уютно и спокойно" })),
) }), bot);
const impJ = await imp.json();
const imp2 = await (await handleRequest(new Request("http://x/sobralis/import?key=s", { method: "POST", body: "d=" + JSON.stringify([{ ya_id: "900000", name: "Тестовая кофейня 0", kind: "coffee", avg_check: "300–500 ₽", rating: 4.9 }]) }), bot)).json();
check("/import принимает и форму браузера (d=…): повторная загрузка обновляет, а не дублирует", imp2.updated === 1 && imp2.added === 0, imp2);
check("/import загружает места с Яндекс Карт и считает ценовой сегмент по среднему чеку", impJ.added === 30 &&
  (await sql`select price_level from venues where ya_id = '900001'`)[0].price_level === 2 && (await sql`select price_level from venues where ya_id = '900000'`)[0].price_level === 1, impJ);
await press(U.ali, `pq:${r1.id}:1:c`, carId);
const carCheap = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === carId);
check("фильтр «Недорого» показывает места до 1000 ₽, со средним чеком", /300–500 ₽/.test(plain(carCheap.text)) &&
  carCheap.reply_markup.inline_keyboard.flat().some((b: any) => b.text === "✓ 💸 Недорого"), carCheap.text);
await press(U.ali, `pq:${r1.id}:all:c`, carId);
const carAll = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === carId);
const moreBtn = carAll.reply_markup.inline_keyboard.flat().find((b: any) => b.callback_data?.startsWith("vm:"));
check("если мест больше 12 — кнопка «➕ Ещё»", !!moreBtn && carAll.reply_markup.inline_keyboard[0][1].text === "1 / 12", carAll.reply_markup.inline_keyboard[0]);
await press(U.ali, `vm:${r1.id}`, carId);
const carMore = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === carId);
check("«Ещё» показывает следующие 12 (13 / 24)", carMore.reply_markup.inline_keyboard[0][1].text === "13 / 24", carMore.reply_markup.inline_keyboard[0]);
const full = carMore.reply_markup.inline_keyboard.flat().find((b: any) => b.url);
check("«Изучить подробнее» ведёт на страницу мест рядом с центром встречи", /Изучить подробнее · \d+ мест/.test(full.text) && /lat=55\.\d+&lng=37\.\d+&near=/.test(full.url), full);
await press(U.ali, `vc:${r1.id}:0`, carId);

const iconBot = new Bot({ sql, tg, now: () => t, env: { ...env, buttonIcons: true } });
const ik = iconBot.iconize({ reply_markup: { inline_keyboard: [[{ text: "📍 Места", callback_data: "x" }, { text: "✓ 🔄 Обновить", callback_data: "y" }, { text: "◀️", callback_data: "z" }]] } });
check("премиум-эмодзи на кнопках: эмодзи из подписи становится иконкой из набора", ik.reply_markup.inline_keyboard[0][0].text === "Места" &&
  ik.reply_markup.inline_keyboard[0][0].icon_custom_emoji_id === "5908815967734995549" && ik.reply_markup.inline_keyboard[0][1].text === "✓ Обновить" && ik.reply_markup.inline_keyboard[0][2].text === "◀️", ik.reply_markup.inline_keyboard[0]);

// 7. Время: опрос → место: опрос → итоговая карточка
const GU = { id: 5, first_name: "Гость" };
let tid = await tpoll();
await vote(GU, tid, [0]);
check("кто не отмечался в опросе «Кто идёт?», может голосовать — становится участником (via = vote)",
  (await sql`select status, via from participants where user_id = 5`)[0]?.via === "vote" && (await sql`select status from participants where user_id = 5`)[0]?.status === "going");
await vote(U.tai, tid, [0, 1]);
check("можно отметить несколько вариантов", (await sql`select count(*)::int n from votes where user_id = 2 and kind = 'time'`)[0].n === 2);
await vote(U.tai, tid, []);
check("правка по тестам: голос можно снять и поменять в любой момент", (await sql`select count(*)::int n from votes where user_id = 2 and kind = 'time'`)[0].n === 0);
await vote(U.tai, tid, [0]);
{
  const pinEd = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === r1.pin_message_id);
  check("плашка считает голоса: проголосовали 2 из 4", /Проголосовали: 2 из 4/.test(plain(pinEd?.text)), pinEd?.text);
}
await vote(U.ann, tid, [0]);
check("пока не проголосовали все, шаг не меняется", (await sql`select place from rounds where id = ${r1.id}`)[0].place.step === "time");
await vote(U.ali, tid, [1]);
let stepMsg = last("sendPoll");
check("правка по тестам 16.12: все проголосовали за время → сразу опрос мест, без промежуточного экрана; время — в вопросе",
  /где встречаемся/.test(stepMsg.question) && /^Чт 10 дек, 19:00–20:30/.test(stepMsg.question) &&
  ["vc:", "pd:", "fx:", "bk:"].every((p) => stepMsg.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data.startsWith(p))), stepMsg);
check("опрос времени после выбора удалён — в чате не остаётся сообщений с неработающими кнопками",
  out.some((o) => o.method === "deleteMessage" && o.message_id === sumId));
{
  const pinEd = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === r1.pin_message_id);
  check("правка по тестам 16.12: плашка — карта пути: пройденное зачёркнуто, «вы здесь», сколько шагов до встречи",
    /<s>Кто идёт<\/s>/.test(pinEd.text) && /<s>Когда<\/s> · Чт 10 дек/.test(pinEd.text) && /Где<\/b> · <i>вы здесь/.test(pinEd.text) && /до встречи 1 шаг/.test(plain(pinEd.text)), pinEd.text);
}
await press(U.ali, `bk:${r1.id}`, mid);
check("правка по тестам: «Назад» возвращает к выбору времени — новый опрос, время не выбрано",
  (await sql`select place, picked_slot from rounds where id = ${r1.id}`)[0].place.step === "time" && !(await sql`select picked_slot from rounds where id = ${r1.id}`)[0].picked_slot &&
  /когда встречаемся/.test(last("sendPoll").question));
tid = await tpoll();
await vote(U.ann, tid, [0]);
await press(U.ann, `nx:${r1.id}`, mid);
check("«Дальше: место» — не дожидаясь всех, по голосам", (await sql`select place from rounds where id = ${r1.id}`)[0].place.step === "place");
const pp = last("sendPoll");
const ppR = (await sql`select place from rounds where id = ${r1.id}`)[0].place;
check("опрос «Где встречаемся?»: первым место из чата, последний вариант — «Решим сами / своё место»",
  /где встречаемся/.test(pp.question) && /^Surf Coffee · м\./.test(pp.options[0].text) && /Решим сами/.test(pp.options.at(-1).text) && pp.options.length <= 5 && ppR.ppoll.opts.at(-1) === "none", pp.options);
check("под опросом мест: подробнее о местах, «Назначить встречу», «Назад»",
  ["vc:", "fx:", "bk:"].every((p) => pp.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data.startsWith(p))), pp.reply_markup);
await press(U.ann, `fx:${r1.id}`, mid);
check("«Назначить встречу» без голосов за место — подсказка", /отметьте место/.test(last("answerCallbackQuery").text));
const pid = ppR.ppoll.id;
await vote(U.ann, pid, [0]); await vote(U.tai, pid, [0]);
await vote(GU, pid, [pp.options.length - 1]);
{ // «Решим сами» → свободное поле: куда идём (кино, парк, свой адрес)
  const ask = [...out].reverse().find((o) => o.method === "sendMessage" && /Своё место/.test(plain(o.text ?? "")));
  check("правка по тестам: после «Решим сами» бот спрашивает, куда идёте (кино, парк)", !!ask && /Ответьте на это сообщение/.test(plain(ask.text)), ask?.text);
  const askId = (await sql`select data from sessions where key = ${`ownplace:${G.id}`}`)[0]?.data?.id;
  await bot.handleUpdate({ message: { message_id: ++umid, chat: G, from: GU, text: "Кино Октябрь, зал 3", reply_to_message: { message_id: askId, from: { id: 999, is_bot: true, username: "sobralis_meet_bot" } } } });
  const pl0 = (await sql`select place from rounds where id = ${r1.id}`)[0].place;
  check("правка по тестам: ответ сохраняется как своё место", pl0.own === "Кино Октябрь, зал 3", pl0);
}
check("пока не проголосовали все, встреча не назначена", (await sql`select status from rounds where id = ${r1.id}`)[0].status === "collecting");
await vote(U.ali, pid, [0]);
let card = last("sendMessage"); let cardId = card.message_id ?? mid;
let ct = plain(card.text);
check("все проголосовали → встреча назначена: время и место по большинству",
  /встреча назначена/.test(ct) && /четверг, 10 декабря, 19:00–20:30/.test(ct) && /Surf Coffee/.test(ct) && /проголосовали все 4/.test(ct), ct);
check("правка по тестам: в итоговой карточке адрес и ссылка «Маршрут в Яндекс Картах»",
  /Маршрут в Яндекс Картах/.test(ct) && /м\. /.test(ct.split("\n").find((l: string) => !/Surf Coffee/.test(l) && /м\. /.test(l)) ?? "") && /yandex\.ru\/maps/.test(card.text), card.text);
check("правка по тестам: после назначения удалены опросы, плашка и подборка — остаётся одна карточка, она закреплена",
  out.slice(-25).some((o) => o.method === "pinChatMessage") && out.some((o) => o.method === "deleteMessage" && o.message_id === pp.message_id ? true : o.method === "deleteMessage" && o.message_id === ppR.ppoll.msg) &&
  out.some((o) => o.method === "deleteMessage" && o.message_id === r1.pin_message_id) && out.some((o) => o.method === "deleteMessage" && o.message_id === r1.poll_message_id));
check("в карточке есть «Изменить время или место»", card.reply_markup.inline_keyboard.some((row: any[]) => row.some((b) => b.callback_data === `ed:${r1.id}`)));

{ // голос за вариант времени, которого нет в текущей сводке, не засчитывается
  const before = await bot.voteState(r1.id);
  await sql`insert into votes (round_id, user_id, name, kind, option) values (${r1.id}, 777, 'Призрак', 'time', '6-1')`;
  await sql`insert into participants (round_id, user_id, name, status, via) values (${r1.id}, 777, 'Призрак', 'going', 'vote')`;
  const after = await bot.voteState(r1.id);
  check("голос за исчезнувший вариант времени не считается «проголосовал»", after.votedTime === before.votedTime && after.active === before.active + 1, [before, after]);
  await sql`delete from votes where user_id = 777`; await sql`delete from participants where user_id = 777`;
}
{ // .ics для Apple Календаря / Outlook
  const ibot = new Bot({ sql, tg, now: () => t, env: { ...env, functionUrl: "https://fn/sobralis" } });
  const rr0 = (await sql`select * from rounds where id = ${r1.id}`)[0];
  const ib = ibot.cardKb(rr0).reply_markup.inline_keyboard.flat().find((b: any) => /Apple/.test(b.text));
  check("правка по тестам: в карточке кнопка «Apple / Outlook» — файл .ics для любого календаря, не только Google", !!ib && /\/ics\?r=/.test(ib.url), ib);
  const res = await handleRequest(new Request(`http://x/sobralis/ics?r=${r1.id}&s=${await linkSig("s", r1.id)}`), ibot);
  const ics = await res.text();
  check(".ics: событие с московским временем (16:00 UTC), местом и маршрутом", res.headers.get("content-type")?.startsWith("text/calendar") &&
    /DTSTART:20261210T160000Z/.test(ics) && /DTEND:20261210T173000Z/.test(ics) && /SUMMARY:Обсуждаем дз/.test(ics) && /LOCATION:Surf Coffee/.test(ics) && /Маршрут/.test(ics), ics);
  const bad = await handleRequest(new Request(`http://x/sobralis/ics?r=${r1.id}&s=0000`), ibot);
  check(".ics по неверной ссылке не отдаётся", bad.status === 403);
}
// 7б. Изменить встречу
await press(U.tai, `ed:${r1.id}`, mid);
check("«Изменить» снова открывает выбор с шага «время»: карточка снята, новая плашка и опрос",
  (await sql`select status from rounds where id = ${r1.id}`)[0].status === "collecting" && /предлагает изменить встречу/.test(plain(out.filter((o) => o.method === "sendMessage").slice(-2)[0].text)) &&
  /когда встречаемся/.test(last("sendPoll").question), out.slice(-6).map((o) => o.method));
tid = await tpoll();
await vote(U.ann, tid, [0]);
await press(U.ann, `nx:${r1.id}`, mid);
await vote(U.ann, (await sql`select place from rounds where id = ${r1.id}`)[0].place.ppoll.id, [0]);
await press(U.ann, `fx:${r1.id}`, mid);
card = last("sendMessage"); cardId = mid; ct = plain(card.text);
check("«Назначить встречу» фиксирует встречу по голосам, не дожидаясь всех", /встреча назначена/.test(ct) && /Назначено по голосам: 1 из 4/.test(ct) && (await sql`select status from rounds where id = ${r1.id}`)[0].status === "confirmed", ct);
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

// 9б. Отзывы после встречи → рейтинг наших пользователей → модерация мест
const rr = (await sql`select * from rounds where id = ${r1.id}`)[0];
const ask = out.find((o) => o.method === "sendMessage" && /Как прошла встреча/.test(plain(o.text ?? "")));
check("на следующий день бот спрашивает «Как прошла встреча?» с оценкой места и атмосферы",
  !!ask && !!rr.review_message_id && ask.reply_markup.inline_keyboard[1].length === 5 && ask.reply_markup.inline_keyboard[3].length === 5, ask?.text);
const rvId = rr.review_message_id;
await press(U.ann, `rv:${r1.id}:p:5`, rvId);
await press(U.ann, `rv:${r1.id}:a:4`, rvId);
await press(U.tai, `rv:${r1.id}:p:4`, rvId);
await press(U.out, `rv:${r1.id}:p:1`, rvId);
check("оценивать могут только участники встречи", /участники встречи/.test(last("answerCallbackQuery").text) && (await sql`select count(*)::int n from reviews`)[0].n === 2);
const edRv = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === rvId);
check("в сообщении видно, кто уже оценил", /Оценили: 2 из 4 · Anna, TV/.test(plain(edRv?.text)), edRv?.text);
await bot.handleUpdate({ message: { message_id: ++umid, chat: G, from: U.tai, text: "Уютно, вкусный кофе, но официант нас долго не замечал",
  reply_to_message: { message_id: rvId, from: { id: 999, is_bot: true } } } });
const rvTai = (await sql`select * from reviews where user_id = 2`)[0];
check("комментарий ответом сохраняется, бот ставит 🙏 и понимает, что это разовый случай (официант)",
  rvTai?.comment?.includes("официант") && rvTai.issue === "one_off" && last("setMessageReaction")?.message_id === umid, rvTai);
await press(U.ann, `vk:${r2.id}:top`, 1);
const topCar = [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === 1);
check("в карусели «Топ наших пользователей»: рейтинг, число оценок и отзывы", /Surf Coffee/.test(plain(topCar.text)) && /⭐ 4,5 из 5 · 2 оценки/.test(plain(topCar.text)) && /официант/.test(plain(topCar.text)), topCar.text);
await say(U.ann, "/top");
check("/top — топ мест от наших пользователей", /Топ мест от наших пользователей/.test(plain(last().text)) && /Surf Coffee/.test(plain(last().text)));
// модерация: жалобы разных компаний
const kab = (await sql`select id from venues where name = 'Кабинет 3.14'`)[0].id;
const complain = async (chat: number, user: number, issue: string) => {
  await sql`insert into reviews (round_id, venue_id, chat_id, user_id, name, place_score, issue) values (${r1.id}, ${kab}, ${chat}, ${user}, 'x', 1, ${issue})`;
  await bot.moderate(kab);
};
await complain(2001, 101, "one_off");
check("разовый случай (ЧП, официант) не портит место", (await sql`select moderation from venues where id = ${kab}`)[0].moderation === "ok");
await complain(2002, 102, "systemic");
check("системная жалоба одной компании → место «на проверке» и ниже в выдаче", (await sql`select moderation from venues where id = ${kab}`)[0].moderation === "watch");
await complain(2003, 103, "systemic");
await complain(2004, 104, "systemic");
const kv = (await sql`select * from venues where id = ${kab}`)[0];
check("системные жалобы от 3 разных компаний → место скрыто автоматически", kv.moderation === "hidden" && kv.is_active === false && /3 компаний/.test(kv.moderation_note), kv.moderation_note);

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
function msk9(x: Date) { return new Date(x.getTime() + 3 * 3600000).getUTCDate(); }
const llmMock = globalThis.fetch;
const pinOf = (id: number) => [...out].reverse().find((o) => o.method === "editMessageText" && o.message_id === id);
await llmBot.collect(G.id, U.ann);
const sl = last("sendPoll").options.map((o: any) => o.text).join(" | ");
const r2p = (await sql`select place, pin_message_id from rounds where id = ${r2.id}`)[0];
check("нейросеть: варианты по всей переписке, на плашке пометка «проверьте»", /^Сб 19 дек, \d\d:\d\d–\d\d:\d\d · могут все/.test(sl) &&
  /собрал ИИ/.test(plain(pinOf(r2p.pin_message_id)?.text)) && r2p.place.stations["1"]?.station === "Белорусская", [sl, plain(pinOf(r2p.pin_message_id)?.text)]);
globalThis.fetch = (async () => { throw new Error("network"); }) as any;
await llmBot.collect(G.id, U.ann);
check("если нейросеть недоступна — работают правила, бот не падает", /когда встречаемся/.test(last("sendPoll").question) && !/собрал ИИ/.test(plain(pinOf(r2p.pin_message_id)?.text)));
globalThis.fetch = llmMock;
{ // сводку пересобирают через 9 дней — прошедшие даты не предлагаем
  const t0 = t; t = new Date(t.getTime() + 9 * 86400000);
  await llmBot.collect(G.id, U.ann);
  const later = last("sendPoll").options.map((o: any) => o.text).join(" | ");
  const d = later.match(/Сб (\d+) дек/);
  check("пересборка в другой день: варианты времени только с сегодняшнего дня", !!d && Number(d[1]) >= msk9(t), later.slice(0, 300));
  t = t0;
}
{ // живой прогон 16.12 (Тестовая 4): «я воскресенье, я со Строгино» + «С 14» — бот не видел времени
  const rb = new Bot({ sql, tg, now: () => t, env });
  await sql`delete from chat_log where round_id = ${r2.id}`;
  await sql`update rounds set place = place - 'step' - 'tpoll' - 'ppoll' where id = ${r2.id}`;
  void rb;
  await say(U.ann, "Я воскресенье, я со Строгино");
  await say(U.tai, "я тоже в воскресенье, метро генерала тюленева");
  await say(U.tai, "допустим с 14 часов");
  await say(U.ann, "С 14");
  check("правка по тестам 16.12: все отметившиеся написали время — варианты собраны сами, без кнопки",
    !!(await sql`select 1 from events where type = 'auto_collect' and round_id = ${r2.id}`)[0]);
  check("живой прогон: «я воскресенье» + «С 14» отдельными сообщениями → Вс с 14:00 у обоих",
    /^Вс \d+ дек, 14:00–15:30 · могут все/.test(last("sendPoll").options[0].text), last("sendPoll").options);
}
globalThis.fetch = realFetch;

// 11б. Интеграция с Google Calendar (ДЗ 3): кнопка → вход → событие → ссылка; ошибка; повтор без дубля
{
  const store = new Map<string, any>(); let failNext = 0; const calls: string[] = [];
  const gfetch = (async (u: string, o: any = {}) => {
    const method = o.method ?? "GET"; calls.push(`${method} ${u.replace(/\?.*/, "")}`);
    const res = (st: number, body: unknown) => new Response(JSON.stringify(body), { status: st });
    if (u.includes("oauth2.googleapis.com/token")) return res(200, { access_token: "at", id_token: `h.${b64url(JSON.stringify({ sub: "g-123", given_name: "Тестер" }))}.s` });
    if (failNext && method === "POST") { failNext--; return res(503, { error: { message: "Backend Error" } }); }
    const id = decodeURIComponent(u.split("/events")[1]?.replace(/^\//, "") ?? "");
    if (method === "POST") { const b = JSON.parse(o.body); if (store.has(b.id)) return res(409, { error: { message: "duplicate" } });
      const ev = { status: "confirmed", ...b, htmlLink: `https://calendar.google.com/event?eid=${b.id}` }; store.set(b.id, ev); return res(200, ev); }
    if (method === "PUT") { const b = JSON.parse(o.body); const ev = { ...b, htmlLink: `https://calendar.google.com/event?eid=${id}` }; store.set(id, ev); return res(200, ev); }
    return store.has(id) ? res(200, store.get(id)) : res(404, { error: { message: "not found" } });
  }) as typeof fetch;
  const gbot = new Bot({ sql, tg, now: () => t, env: { ...env, functionUrl: "https://fn/sobralis",
    google: { clientId: "cid", clientSecret: "cs", resultUrl: "https://res/calendar.html", fetch: gfetch } } });
  const get = async (path: string) => { const r = await handleRequest(new Request(`http://x/sobralis${path}`), gbot); return r.headers.get("Location") ?? ""; };
  const rid = r1.id; const sig = await linkSig("s", rid);
  check("карточка встречи: кнопка «📅 В Google Календарь» с подписанной ссылкой",
    gbot.cardKb({ ...(await sql`select * from rounds where id = ${rid}`)[0], place: { gcal_sig: sig } }).reply_markup.inline_keyboard.flat()
      .some((b: any) => b.url === `https://fn/sobralis/gcal?r=${rid}&s=${sig}`));
  const bad = await get(`/gcal?r=${rid}&s=0000`);
  check("ссылка с неверной подписью не ведёт ко входу в Google", bad.startsWith("https://res/calendar.html?status=error"), bad);
  const go = await get(`/gcal?r=${rid}&s=${await linkSig("s", rid)}`);
  const state = new URL(go).searchParams.get("state")!;
  check("шаг 1→2: кнопка ведёт на вход через Google с правом только на события календаря",
    go.startsWith("https://accounts.google.com/o/oauth2/v2/auth") && /calendar\.events/.test(new URL(go).searchParams.get("scope")!) &&
    new URL(go).searchParams.get("redirect_uri") === "https://fn/sobralis/gcal/callback", go);
  const okLoc = await get(`/gcal/callback?code=c1&state=${encodeURIComponent(state)}`);
  const okU = new URL(okLoc); const ev = [...store.values()][0];
  check("шаги 3–5: событие создано в календаре — название, время по Москве, место; человек видит ссылку",
    okU.searchParams.get("status") === "ok" && /calendar\.google\.com\/event/.test(okU.searchParams.get("link")!) && store.size === 1 &&
    ev.summary === "Обсуждаем дз" && ev.start.timeZone === "Europe/Moscow" && ev.start.dateTime === "2026-12-10T19:00:00" && ev.end.dateTime === "2026-12-10T20:30:00" &&
    /Surf Coffee/.test(ev.location), [okLoc, ev]);
  const cardEd = [...out].reverse().find((o) => o.method === "editMessageText" && /В Google Календаре у: Тестер/.test(plain(o.text ?? "")));
  check("после добавления карточка в чате показывает, у кого встреча в календаре", !!cardEd);
  const go2 = await get(`/gcal?r=${rid}&s=${await linkSig("s", rid)}`);
  const again = new URL(await get(`/gcal/callback?code=c2&state=${encodeURIComponent(new URL(go2).searchParams.get("state")!)}`));
  check("повтор того же действия: дубль не создаётся, возвращается то же событие",
    again.searchParams.get("status") === "existing" && store.size === 1 && again.searchParams.get("link") === okU.searchParams.get("link") &&
    (await sql`select count(*)::int n from calendar_events where round_id = ${rid}`)[0].n === 1, again.toString());
  // повтор после изменений во встрече: сравниваем не только начало, название и место, но и окончание и описание (кто идёт)
  const goingBefore = (await sql`select user_id, name from participants where round_id = ${rid} and status = 'going' order by updated_at`);
  const leaver = goingBefore[goingBefore.length - 1];
  await sql`update participants set status = 'no' where round_id = ${rid} and user_id = ${leaver.user_id}`;
  const goM = await get(`/gcal?r=${rid}&s=${sig}`);
  const upM = new URL(await get(`/gcal/callback?code=c2m&state=${encodeURIComponent(new URL(goM).searchParams.get("state")!)}`));
  const evM = store.get(ev.id);
  check("состав изменился (кто-то отказался): повторное нажатие обновляет список «Идут» в том же событии",
    upM.searchParams.get("status") === "ok" && store.size === 1 && !new RegExp(`[ ,]${leaver.name}[,.]`).test(evM.description) && /Идут:/.test(evM.description), [upM.toString(), evM.description]);
  await sql`update participants set status = 'going' where round_id = ${rid} and user_id = ${leaver.user_id}`;
  const goJ = await get(`/gcal?r=${rid}&s=${sig}`);
  const upJ = new URL(await get(`/gcal/callback?code=c2j&state=${encodeURIComponent(new URL(goJ).searchParams.get("state")!)}`));
  check("участник присоединился позже: он снова в описании события, дубля нет",
    upJ.searchParams.get("status") === "ok" && store.size === 1 && store.get(ev.id).description.includes(leaver.name), store.get(ev.id).description);
  const [slotRow] = await sql`select confirmed_slot from rounds where id = ${rid}`;
  await sql`update rounds set confirmed_slot = ${sql.json({ ...slotRow.confirmed_slot, end: slotRow.confirmed_slot.end + 30 })} where id = ${rid}`;
  const goD = await get(`/gcal?r=${rid}&s=${sig}`);
  const upD = new URL(await get(`/gcal/callback?code=c2d&state=${encodeURIComponent(new URL(goD).searchParams.get("state")!)}`));
  check("длительность изменилась при том же начале: окончание события обновлено (20:30 → 21:00)",
    upD.searchParams.get("status") === "ok" && store.size === 1 && store.get(ev.id).start.dateTime === "2026-12-10T19:00:00" && store.get(ev.id).end.dateTime === "2026-12-10T21:00:00", store.get(ev.id));
  await sql`update rounds set confirmed_slot = ${sql.json(slotRow.confirmed_slot)} where id = ${rid}`;
  const goS = await get(`/gcal?r=${rid}&s=${sig}`);
  const sameAgain = new URL(await get(`/gcal/callback?code=c2s&state=${encodeURIComponent(new URL(goS).searchParams.get("state")!)}`));
  check("длительность вернули обратно: окончание события снова 20:30",
    sameAgain.searchParams.get("status") === "ok" && store.get(ev.id).end.dateTime === "2026-12-10T20:30:00", sameAgain.toString());
  const goS2 = await get(`/gcal?r=${rid}&s=${sig}`);
  const same2 = new URL(await get(`/gcal/callback?code=c2t&state=${encodeURIComponent(new URL(goS2).searchParams.get("state")!)}`));
  check("второе нажатие без изменений — статус «уже в календаре», PUT не отправляется", same2.searchParams.get("status") === "existing", same2.toString());
  failNext = 1; store.clear(); await sql`delete from calendar_events`;
  const go3 = await get(`/gcal?r=${rid}&s=${await linkSig("s", rid)}`);
  const err = new URL(await get(`/gcal/callback?code=c3&state=${encodeURIComponent(new URL(go3).searchParams.get("state")!)}`));
  check("ошибка Google: человек видит причину и кнопку «Повторить», событие не создано",
    err.searchParams.get("status") === "error" && /не ответил/.test(err.searchParams.get("reason")!) && !/Backend/.test(err.searchParams.get("reason")!) && /\/gcal\?r=/.test(err.searchParams.get("retry")!) && store.size === 0, err.toString());
  const go4 = await get(new URL(err.searchParams.get("retry")!).pathname.replace("/sobralis", "") + new URL(err.searchParams.get("retry")!).search);
  const fixed = new URL(await get(`/gcal/callback?code=c4&state=${encodeURIComponent(new URL(go4).searchParams.get("state")!)}`));
  check("«Повторить» после ошибки создаёт событие", fixed.searchParams.get("status") === "ok" && store.size === 1, fixed.toString());
  // до назначения: кнопка в сводке, событие «предварительно» на лидирующее время; после назначения — то же событие обновляется
  store.clear(); await sql`delete from calendar_events where round_id = ${rid}`;
  const [rc] = await sql`select status, confirmed_at from rounds where id = ${rid}`;
  await sql`update rounds set status = 'collecting' where id = ${rid}`;
  check("сводка до назначения: кнопка «📅 В Google Календарь · предварительно»",
    (await gbot.summaryKb(rid)).reply_markup.inline_keyboard.flat().some((b: any) => /предварительно/.test(b.text) && b.url === `https://fn/sobralis/gcal?r=${rid}&s=${sig}`));
  const goP = await get(`/gcal?r=${rid}&s=${sig}`);
  const pre = new URL(await get(`/gcal/callback?code=c5&state=${encodeURIComponent(new URL(goP).searchParams.get("state")!)}`));
  const evP = [...store.values()][0];
  check("до назначения: событие создано предварительно на лидирующее время",
    pre.searchParams.get("status") === "ok" && pre.searchParams.get("pre") === "1" && store.size === 1 &&
    evP.status === "tentative" && /предварительно/.test(evP.summary) && evP.start.dateTime === "2026-12-10T19:00:00", [pre.toString(), evP]);
  await sql`update rounds set status = ${rc.status}, confirmed_at = ${new Date(t.getTime() + 60000)} where id = ${rid}`;
  check("в итоговой карточке просим обновить предварительное событие", /событие в календаре устарело/.test(await gbot.calendarLine((await sql`select * from rounds where id = ${rid}`)[0])));
  const goF = await get(`/gcal?r=${rid}&s=${sig}`);
  const fin = new URL(await get(`/gcal/callback?code=c6&state=${encodeURIComponent(new URL(goF).searchParams.get("state")!)}`));
  const evF = [...store.values()][0];
  check("после назначения: то же событие обновлено, без дубля и без пометки «предварительно»",
    fin.searchParams.get("status") === "ok" && !fin.searchParams.get("pre") && store.size === 1 && evF.status === "confirmed" && evF.summary === "Обсуждаем дз", [fin.toString(), evF]);
  const log = (await (await handleRequest(new Request("http://x/sobralis/calendar-log?test=1"), gbot)).json()).rows;
  check("журнал: каждая попытка с шагом, статусом, ID события или ошибкой — без личных данных",
    ["inserted", "existing"].every((s) => log.some((x: any) => x.step === s && x.status === "ok" && x.event_id)) &&
    log.some((x: any) => x.status === "error" && /Backend Error/.test(x.error)) && log.some((x: any) => x.step === "start" && x.error === "неверная ссылка") &&
    !JSON.stringify(log).includes("g-123"), log.slice(0, 8));
}

// 11в. Индивидуальный проект — Анна: «Бюджет каждого участника»
{
  const G2 = { id: -1002, type: "supergroup", title: "Пятница" };
  const say2 = (u: any, text: string) => bot.handleUpdate({ message: { message_id: ++umid, chat: G2, from: u, text } });
  const press2 = (u: any, data: string, msg = 1) => bot.handleUpdate({ callback_query: { id: "cb" + Math.random(), from: u, data, message: { message_id: msg, chat: G2 } } });
  const alertOf = () => [...out].reverse().find((o) => o.method === "answerCallbackQuery");
  await say2(U.ann, "/budgetmode");
  check("бюджет: /budgetmode вне учебного режима не работает", /учебном режиме/.test(plain(last().text)));
  await say2(U.ann, "/testmode"); // учебный чат: в метрики не попадает
  await say2(U.ann, "/plan Пятничный бар");
  const [rb] = await sql`select r.* from rounds r join meetings m on m.id = r.meeting_id where m.chat_id = ${G2.id}`;
  await vote(U.ann, rb.poll_id, [0]); await vote(U.tai, rb.poll_id, [0]);
  const n0 = out.length;
  await press2(U.tai, `vc:${rb.id}:0`);
  const ask = last();
  check("бюджет: перед первой подборкой мест — тихий вопрос о комфортном бюджете, а не карусель",
    /какой бюджет на человека вам комфортен/.test(plain(ask.text)) && /видите только вы/.test(plain(ask.text)) &&
    ask.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `bq:${rb.id}:1:go`) && !/TV/.test(plain(ask.text)), ask);
  check("правка по интервью: в маленькой компании — предупреждение, что бюджет могут угадать; кнопка «Плачу за всех» прямо в вопросе",
    /Вас пока 2/.test(plain(ask.text)) && /могут|догадаться/.test(plain(ask.text)) &&
    ask.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `bp:${rb.id}:org:go`), plain(ask.text));
  check("правка по интервью: «как в прошлый раз» не показывается, если раньше бюджет не отмечали",
    !ask.reply_markup.inline_keyboard.flat().some((b: any) => String(b.callback_data).startsWith("bl:")));
  await press2(U.tai, `bq:${rb.id}:1:go`);
  const al = out.slice(n0).filter((o) => o.method === "answerCallbackQuery").pop();
  check("бюджет: подтверждение видит только нажавший (всплывающее окно), в чат ничего не пишется",
    al.show_alert === true && /до 1000 ₽/.test(al.text) && /видите только вы/.test(al.text) &&
    !out.slice(n0).some((o) => /TV/.test(plain(o.text ?? "")) && /(1000|бюджет)/i.test(plain(o.text ?? ""))), out.slice(n0).map((o) => [o.method, o.text?.slice(0, 80)]));
  const car = last();
  const capIds = await bot.candidates(rb.id, (await sql`select place from rounds where id = ${rb.id}`)[0].place ?? {});
  const lv = await sql`select id, price_level from venues where id = any(${capIds}::int[])`;
  const pl = new Map(lv.map((x: any) => [x.id, x.price_level]));
  const firstUnknown = capIds.findIndex((id: number) => pl.get(id) == null);
  check("бюджет: подборка — места не дороже самого осторожного бюджета; без данных о цене — в конце",
    capIds.length > 0 && capIds.every((id: number) => pl.get(id) == null || pl.get(id) <= 1) &&
    (firstUnknown < 0 || capIds.slice(firstUnknown).every((id: number) => pl.get(id) == null)) && /📍/.test(car.text ?? ""), { n: capIds.length, car: car?.text?.slice(0, 200) });
  check("правка по интервью: из подборки мест можно вернуться к сводке", car.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `sv:${rb.id}`));
  check("бюджет: в карточке места — средний чек коротко, «~» как ориентир; без числа отзывов", /Средний чек ~|Средний чек неизвестен/.test(plain(car.text)) && !/\(\d+\)/.test(plain(car.text).split("\n").find((l: string) => /Средний чек/.test(l)) ?? ""), car.text);
  // цель встречи вместо «формата и атмосферы»
  await press2(U.tai, `pd:${rb.id}`);
  const gm = last();
  check("правка по тестам: меню «Зачем собираемся?» — цели встречи вместо формата и атмосферы",
    /Зачем собираемся/.test(plain(gm.text)) && gm.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `pg:${rb.id}:laptops`) &&
    !gm.reply_markup.inline_keyboard.flat().some((b: any) => String(b.callback_data).startsWith("pv:")), gm.reply_markup);
  await press2(U.tai, `pg:${rb.id}:laptops`, 4242);
  const pg = (await sql`select place from rounds where id = ${rb.id}`)[0].place;
  check("правка по тестам: «Поработать с ноутбуками» — кофейни, рабочий формат, потише; в сводке — цель",
    pg.goal === "laptops" && pg.kind === "coffee" && pg.format === "work" && pg.vibe === "quiet" && /Цель · Поработать с ноутбуками/.test(plain(await bot.summaryText(rb.id))), pg);
  await press2(U.tai, `pg:${rb.id}:laptops`, 4242);
  check("правка по тестам: повторное нажатие снимает цель", !(await sql`select place from rounds where id = ${rb.id}`)[0].place.goal);
  await press2(U.ann, `bq:${rb.id}:2`);
  await press2(U.tai, `bq:${rb.id}:0`);
  check("бюджет: разные пределы и смена своего бюджета — учитывается самый осторожный из актуальных, ответы не перезаписывают друг друга",
    (await bot.effectiveBudget(rb.id, {})) === 2 && (await sql`select count(*)::int n from budgets where round_id = ${rb.id}`)[0].n === 2);
  await press2(U.tai, `bq:${rb.id}:1`);
  await press2(U.out, `bq:${rb.id}:3`);
  check("бюджет: не участник опроса — бюджет не записан, подсказка только ему",
    /отметьтесь в опросе/.test(alertOf().text) && alertOf().show_alert === true && (await sql`select count(*)::int n from budgets where round_id = ${rb.id} and user_id = ${U.out.id}`)[0].n === 0);
  const sumT = plain(await bot.summaryText(rb.id));
  check("правка по тестам: бюджет учитывается тихо — в сводке ни сумм, ни строки «учтён»", !/учтён|до 1000|до 2500/.test(sumT), sumT.slice(0, 600));
  await press2(U.ali, `vc:${rb.id}:0:s`);
  await press2(U.ali, `vc:${rb.id}:0`);
  check("бюджет: кто пропустил вопрос, тому он больше не задаётся — сразу места", !/комфортен/.test(plain(last().text)) && /📍/.test(last().text ?? ""), last().text?.slice(0, 100));
  // «Кто платит?» — решает организатор; «платит организатор» — в группе о деньгах ничего, бюджет мероприятия — в личном чате
  const pressP = (u: any, data: string, msg = 1) => bot.handleUpdate({ callback_query: { id: "cb" + Math.random(), from: u, data, message: { message_id: msg, chat: { id: u.id, type: "private" } } } });
  await press2(U.tai, `bp:${rb.id}:org`);
  check("бюджет: «кто платит» может менять только организатор встречи", /решает организатор/.test(alertOf().text) && (await sql`select place from rounds where id = ${rb.id}`)[0].place?.payer !== "org");
  await press2(U.ann, `bm:${rb.id}`);
  const menu = last();
  check("бюджет: отдельное меню «Бюджет» — кто платит и тихий личный бюджет",
    /Бюджет на человека/.test(plain(menu.text)) && menu.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `bp:${rb.id}:org`) &&
    menu.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `bq:${rb.id}:1`), menu);
  await press2(U.ann, `bp:${rb.id}:org`, 555);
  const hex = rb.id.replace(/-/g, "");
  check("бюджет: «Платит организатор» — бот сам пишет организатору в личный чат (ссылка в ответе на кнопку открывается не во всех клиентах)",
    out.some((o) => o.method === "sendMessage" && o.chat_id === U.ann.id && /Бюджет мероприятия/.test(plain(o.text))) && /в личном чате/.test(alertOf().text), alertOf());
  const kbOrg = (await bot.summaryKb(rb.id)).reply_markup.inline_keyboard.flat().map((b: any) => b.callback_data);
  const sumOrg = plain(await bot.summaryText(rb.id));
  check("бюджет: платит организатор — в групповой сводке нет ни кнопки, ни строки про бюджет", !kbOrg.includes(`bm:${rb.id}`) && !/Бюджет/.test(sumOrg), sumOrg.slice(0, 400));
  await bot.showCarousel(rb.id, 0, null);
  check("правка по интервью: платит организатор — в карточках мест в группе нет среднего чека", /📍/.test(last().text ?? "") && !/Средний чек/.test(plain(last().text)), plain(last().text).slice(0, 300));
  const sumBefore = (await sql`select summary_message_id from rounds where id = ${rb.id}`)[0].summary_message_id;
  await press2(U.tai, `sv:${rb.id}`);
  check("правка по интервью: «К сводке» переносит сводку вниз чата",
    /· сводка/.test(plain(last().text)) && (await sql`select summary_message_id from rounds where id = ${rb.id}`)[0].summary_message_id !== sumBefore);
  await press2(U.tai, `bm:${rb.id}`);
  check("бюджет: участнику — только «задаёт организатор», без меню", /задаёт организатор/.test(alertOf().text) && alertOf().show_alert === true);
  await press2(U.tai, `bq:${rb.id}:1`);
  check("бюджет: при оплате организатором личный бюджет не спрашивается", /платит организатор/.test(alertOf().text));
  await bot.handleUpdate({ message: { message_id: ++umid, chat: { id: U.tai.id, type: "private" }, from: U.tai, text: `/start bud_${hex}` } });
  check("бюджет: по ссылке участник бюджет мероприятия не видит", /задаёт организатор/.test(plain(last().text)));
  await bot.handleUpdate({ message: { message_id: ++umid, chat: { id: U.ann.id, type: "private" }, from: U.ann, text: `/start bud_${hex}` } });
  check("бюджет: организатор в личном чате видит бюджет мероприятия на человека", /Бюджет мероприятия/.test(plain(last().text)) &&
    last().reply_markup.inline_keyboard.flat().some((b: any) => b.text === "до 2500 ₽ на человека"), last());
  await pressP(U.ann, `bo:${rb.id}:2`, 901);
  const ed = [...out].reverse().find((o) => o.method === "editMessageText" && o.chat_id === U.ann.id);
  const pw = (await sql`select place from rounds where id = ${rb.id}`)[0].place;
  check("бюджет мероприятия: на человека и пересчёт на всех, кто идёт; личные бюджеты не влияют",
    pw.org_budget === 2 && (await bot.effectiveBudget(rb.id, pw)) === 2 && /до 2500 ₽ на человека · идут 2 · до ~5\s000 ₽ на всех/.test(plain(ed?.text)) &&
    !/2500/.test(plain(await bot.summaryText(rb.id))), plain(ed?.text));
  await pressP(U.ann, `bo:${rb.id}:0`, 901);
  check("бюджет мероприятия: «Без ограничений» снимает фильтр", (await bot.effectiveBudget(rb.id, (await sql`select place from rounds where id = ${rb.id}`)[0].place)) === null);
  await pressP(U.ann, `bp:${rb.id}:each`, 901);
  check("бюджет: организатор может вернуть «каждый за себя» — кнопка «Бюджет» снова в сводке",
    (await bot.summaryKb(rb.id)).reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `bm:${rb.id}`) && (await bot.effectiveBudget(rb.id, (await sql`select place from rounds where id = ${rb.id}`)[0].place)) === 1);
  // нет подходящих мест
  const saved = await sql`select id, price_level from venues where price_level = 1`;
  await sql`update venues set price_level = 3 where price_level = 1`;
  const nullIds = await sql`select id from venues where price_level is null`;
  await sql`update venues set price_level = 3 where price_level is null`;
  await press2(U.ann, `vc:${rb.id}:0:s`);
  check("бюджет: под бюджеты ничего не нашлось — бот объясняет, не раскрывая, чей бюджет", /Под бюджеты участников рядом ничего не нашлось/.test(alertOf().text) && !/TV|Anna/.test(alertOf().text), alertOf());
  for (const x of saved) await sql`update venues set price_level = 1 where id = ${x.id}`;
  for (const x of nullIds) await sql`update venues set price_level = null where id = ${x.id}`;
  // переключатель «до / после»
  await say2(U.ann, "/budgetmode");
  const kbOld = bot.formatKb(rb.id, {}, (await bot.priceRule(rb.id, {})).v2).reply_markup.inline_keyboard.flat().map((b: any) => b.callback_data);
  check("бюджет: версия «до» для сравнения — общий бюджет кнопками, личные бюджеты не применяются",
    kbOld.includes(`pq:${rb.id}:1`) && !kbOld.includes(`bm:${rb.id}`) && (await bot.priceRule(rb.id, { price: 2 })).exact === 2 && (await bot.priceRule(rb.id, {})).cap === null);
  await say2(U.ann, "/budgetmode");
  check("бюджет: версия «после» включается обратно", (await bot.priceRule(rb.id, {})).v2 === true);
  await say2(U.ann, "/stop");
  // вторая встреча: «как в прошлый раз» и «Плачу за всех» из вопроса о бюджете
  await say2(U.ann, "/plan Бранч");
  const [rb2] = await sql`select r.* from rounds r join meetings m on m.id = r.meeting_id where m.chat_id = ${G2.id} and r.status = 'collecting'`;
  await vote(U.ann, rb2.poll_id, [0]); await vote(U.tai, rb2.poll_id, [0]);
  await press2(U.tai, `vc:${rb2.id}:0`);
  check("правка по интервью: «Как в прошлый раз» — без суммы на кнопке", last().reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === `bl:${rb2.id}:go` && b.text === "Как в прошлый раз"), last().reply_markup);
  await press2(U.tai, `bl:${rb2.id}:go`);
  check("правка по интервью: «Как в прошлый раз» берёт последний бюджет человека, подтверждение — только ему",
    (await sql`select level from budgets where round_id = ${rb2.id} and user_id = ${U.tai.id}`)[0]?.level === 1 && alertOf().show_alert === true && /до 1000 ₽/.test(alertOf().text), alertOf());
  await press2(U.tai, `bp:${rb2.id}:org:go`);
  check("правка по интервью: «Плачу за всех» нажать может только организатор", /решает организатор/.test(alertOf().text));
  await press2(U.ann, `bp:${rb2.id}:org:go`, 777);
  check("правка по интервью: организатор нажал «Плачу за всех» — ссылка в личный чат и сразу места без чеков",
    /в личном чате/.test(alertOf().text) && /📍/.test(last().text ?? "") && !/Средний чек/.test(plain(last().text)), [alertOf(), plain(last().text).slice(0, 200)]);
  await say2(U.ann, "/stop");
  // учебный чат убираем, чтобы не менять контрольный сценарий метрик (75%)
  await sql`delete from events where chat_id = ${G2.id}`.catch(() => null);
  await sql`delete from meetings where chat_id = ${G2.id}`;
}

// 11г. Первый запуск без команд: приветствие с кнопкой, «Как назовём встречу?», подсказка на фразу о встрече
{
  const G4 = { id: -1004, type: "supergroup", title: "Новый чат" };
  const say4 = (u: any, text: string, extra: any = {}) => bot.handleUpdate({ message: { message_id: ++umid, chat: G4, from: u, text, ...extra } });
  const press4 = (u: any, data: string, msg = 1, text = "") => bot.handleUpdate({ callback_query: { id: "cb" + Math.random(), from: u, data, message: { message_id: msg, chat: G4, text } } });
  await bot.handleUpdate({ message: { message_id: ++umid, chat: G4, from: U.ann, new_chat_members: [{ id: 999 }] } });
  const w = last();
  check("первый запуск: бот здоровается постоянным сообщением с кнопкой «Запланировать встречу»",
    /Запланировать встречу/.test(plain(w.text)) && w.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === "np:start") &&
    !(await sql`select 1 from sessions where key like 'del:%' and data::text like ${"%" + w.message_id + "%"}`).length, w);
  await say4(U.tai, "/testmode");
  const n0 = out.length;
  await say4(U.tai, "Я хочу запланировать свидание с самой собой");
  const hint = last();
  check("фраза о встрече без команды: бот один раз подсказывает, как начать", out.length > n0 && /договориться о встрече/.test(plain(hint.text)) &&
    hint.reply_markup.inline_keyboard.flat().some((b: any) => b.callback_data === "np:start"), hint);
  const n1 = out.length;
  await say4(U.ali, "давайте встретимся в пятницу");
  check("подсказка не повторяется чаще раза в 6 часов", !out.slice(n1).some((o) => o.method === "sendMessage"));
  await say4(U.ali, "как дела у всех?");
  check("обычная переписка без планирования — бот молчит", !out.slice(n1).some((o) => o.method === "sendMessage"));
  await press4(U.tai, "np:start", hint.message_id ?? 1, plain(hint.text));
  const ask = last();
  check("кнопка «Запланировать встречу» спрашивает название", /Как назовём встречу/.test(plain(ask.text)), ask);
  const qid = (await sql`select data from sessions where key = ${"askplan:" + G4.id}`)[0].data.id;
  await say4(U.tai, "Свидание с собой", { reply_to_message: { message_id: qid, from: { id: 999 } } });
  const [m4] = await sql`select title from meetings where chat_id = ${G4.id}`;
  check("ответ на вопрос о названии запускает планирование: опрос «Кто идёт?»", m4?.title === "Свидание с собой" && /Кто идёт на «Свидание с собой»/.test(last("sendPoll")?.question ?? ""), m4);
  await say4(U.tai, "/stop");
  await sql`delete from meetings where chat_id = ${G4.id}`;
}

// 12. /stop, ошибки, HTTP
await say(U.ann, "/stop");
check("/stop отменяет планирование и забывает переписку", (await sql`select status from rounds where id = ${r2.id}`)[0].status === "closed" && (await sql`select count(*)::int n from chat_log`)[0].n === 0);
await say(U.ann, "/collect");
check("без планирования /collect подсказывает /plan", /Начать: \/plan/.test(plain(last().text)));
{ // назначенная встреча впереди: /collect не пишет «активной встречи нет», /status показывает карточку
  const G3 = { id: -1003, type: "supergroup", title: "Статус" };
  const say3 = (u: any, text: string) => bot.handleUpdate({ message: { message_id: ++umid, chat: G3, from: u, text } });
  await say3(U.ann, "/testmode"); await say3(U.ann, "/plan Проверка статуса");
  const [r3] = await sql`select r.id from rounds r join meetings m on m.id = r.meeting_id where m.chat_id = ${G3.id}`;
  await sql`update rounds set status = 'confirmed', confirmed_slot = ${sql.json({ dow: 3, start: 1140, end: 1230 })}, confirmed_at = ${t},
    event_at = ${new Date(t.getTime() + 3 * 86400000)}, place = ${sql.json({ chosen: "none" })} where id = ${r3.id}`;
  await say3(U.tai, "/collect");
  check("встреча назначена: /collect напоминает о ней и подсказывает /status, а не «активной встречи нет»",
    /уже назначена/.test(plain(last().text)) && /\/status/.test(plain(last().text)) && !/Активной встречи нет/.test(plain(last().text)), last().text);
  await say3(U.tai, "/status");
  check("/status после назначения показывает карточку встречи с кнопками", /Проверка статуса/.test(plain(last().text)) && !!last().reply_markup, last().text);
  await sql`delete from meetings where chat_id = ${G3.id}`;
}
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
check("метрики отзывов: доля встреч с отзывом и средняя оценка", met.metrics.find((x: any) => x.id === "review_rate")?.value === 100 && met.metrics.find((x: any) => x.id === "place_score")?.n >= 2);
check("метрики v3 считаются из таблиц", met.metrics.find((x: any) => x.id === "poll_rate").value === 75 &&
  met.metrics.find((x: any) => x.id === "place_rate").value === 100 && met.metrics.find((x: any) => x.id === "collects_per_meeting").value != null, met.metrics.map((x: any) => [x.id, x.value, x.n]));

await runBookingChecks(sql, check);
await runMenuChecks(sql, bot, out, check);
await runCuisineFilterChecks(sql, bot, out, check);
await runDietFilterChecks(sql, bot, out, check);

console.log(`\n${ok} ок, ${fail} ошибок`);
await sql.end(); await pg.stop();
process.exit(fail ? 1 : 0);

