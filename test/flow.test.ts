// Сквозная проверка сценария на настоящем PostgreSQL (embedded-postgres) и фейковом Telegram.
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
await sql.unsafe(readFileSync("supabase/migrations/001_schema.sql", "utf8"));
await sql.unsafe(readFileSync("supabase/migrations/002_metrics.sql", "utf8"));

let t = new Date("2026-12-05T09:00:00Z"); // пятница 12:00 МСК
const out: any[] = []; let mid = 100; let failTg = false;
const tg = async (method: string, p: any) => {
  if (method === "getMe") return { id: 999, username: "sobralis_bot" };
  if (failTg && method === "sendMessage") throw new Error("boom");
  out.push({ method, ...p });
  if (method === "sendMessage") return { message_id: ++mid };
  return true;
};
const bot = new Bot({ sql, tg, now: () => t, env: { webhookSecret: "s", functionUrl: "x", remindAfterHours: 12 } });
const G = { id: -1001, type: "supergroup", title: "Друзья" };
const U = { ann: { id: 1, first_name: "Аня" }, ali: { id: 2, first_name: "Алина" }, tai: { id: 3, first_name: "Тая" }, out: { id: 4, first_name: "Чужой" } };
let umid = 5000;
const say = (u: any, text: string, reply?: number) => bot.handleUpdate({ message: { message_id: ++umid, chat: G, from: u, text, reply_to_message: reply ? { message_id: reply, from: { id: 999 } } : undefined } });
const press = (u: any, data: string, msg = 1) => bot.handleUpdate({ callback_query: { id: "cb" + Math.random(), from: u, data, message: { message_id: msg, chat: G } } });
const last = (m = "sendMessage") => [...out].reverse().find((o) => o.method === m);
const btn = (o: any, i = 0, j = 0) => o.reply_markup.inline_keyboard[i][j].callback_data;
let ok = 0, fail = 0;
const check = (name: string, cond: boolean, extra?: any) => { cond ? ok++ : fail++; console.log(`${cond ? "✅" : "❌"} ${name}`, cond ? "" : JSON.stringify(extra)?.slice(0, 400)); };

// 1. Создание еженедельной встречи
await say(U.ann, "/new@sobralis_bot");
const titlePrompt = last(); await say(U.ann, "Настолки по четвергам", mid);
check("бот спросил название и как часто", /как часто/.test(last().text), last());
await press(U.ann, btn(last(), 0, 0));
const durMsg = last("editMessageText"); await press(U.tai, btn(durMsg, 0, 1));
check("не организатор не может настраивать", (await sql`select status from meetings`)[0].status === "draft");
await press(U.ann, btn(durMsg, 0, 1));
const invite = last(); const inviteId = mid;
const [m] = await sql`select * from meetings`; const [r1] = await sql`select * from rounds`;
check("встреча сохранена в базе и приглашение в группе", m.status === "active" && m.recurrence === "weekly" && r1.invite_message_id === inviteId && /Ответьте на это сообщение/.test(invite.text), { m, r1 });

// 2. Ответ свободным текстом
await say(U.ali, "чт после 19, пт не могу", inviteId);
check("бот показал разбор и спросил подтверждение", /Чт — с 19:00; Пт — не можете/.test(last().text) && /Верно/.test(last().text), last());
const yes = btn(last(), 0, 0);
await press(U.tai, yes);
check("чужое «Да» не засчитывается", (await sql`select confirmed from responses`)[0].confirmed === false);
await press(U.ali, yes); await press(U.ali, yes);
const rs = await sql`select * from responses where confirmed`;
check("двойное «Да» — один ответ без дубля", rs.length === 1);

// 3. Непонятный ответ
const before = (await sql`select count(*)::int n from responses where confirmed`)[0].n;
await say(U.tai, "как обычно", inviteId);
check("«как обычно» в первую неделю → просит день и время, не сохраняет", /Не поняла/.test(last().text) && (await sql`select count(*)::int n from responses where confirmed`)[0].n === before, last());
const clar = mid;
await say(U.tai, "четверг или пятница вечером", clar);
check("ответ на уточнение понят", /Чт, Пт — с 18:00/.test(last().text), last());
await press(U.tai, btn(last(), 0, 1)); // исправить
check("«Исправить» просит написать заново", /напишите заново/.test(last().text));
await say(U.tai, "чт с 18 до 22", mid);
await press(U.tai, btn(last(), 0, 0));
const tai = (await sql`select * from responses where user_id = 3`)[0];
check("исправленный ответ сохранён, попыток > 1", tai.confirmed && tai.attempts >= 2 && tai.parsed.days["4"][0][0] === 1080, tai);

// 4. Кнопки
await press(U.ann, `g:${r1.id}`);
const grid = last();
await press(U.ali, btn(grid, 0, 0), mid);
check("чужая сетка кнопок не работает", (await bot.session(`grid:${r1.id}:1`)).sel.length === 0);
const thuEve = grid.reply_markup.inline_keyboard.flat().find((b: any) => /Чт .* вечер/.test(b.text)).callback_data;
await press(U.ann, thuEve, mid); await press(U.ann, `td:${r1.id}:1`, mid);
check("ответ кнопками сохранён", (await sql`select * from responses where user_id = 1 and confirmed and via = 'buttons'`).length === 1);

// 5. Посторонний и доступ
await press(U.out, `s:${r1.id}`);
check("не организатор не может подбирать время", !/Варианты/.test(last().text ?? "") , last());
await press(U.out, `x:${m.id}`);
check("не организатор не может остановить повтор", (await sql`select status from meetings`)[0].status === "active");

// 6. Напоминание
t = new Date(t.getTime() + 13 * 3600000);
let res = await bot.tick(); await bot.tick();
check("напоминание отправлено один раз", res.reminders === 1 && out.filter((o) => /Напоминаю/.test(o.text ?? "")).length === 1);

// 7. Подбор слотов и карточка
await say(U.ann, "/slots");
const slotsMsg = last();
check("до 3 вариантов, первый подходит всем", /Варианты/.test(slotsMsg.text) && /Чт 10 дек, 19:00–20:30<\/b> — подходит всем/.test(slotsMsg.text) && slotsMsg.reply_markup.inline_keyboard[0].length <= 3, slotsMsg.text);
await press(U.ann, btn(slotsMsg, 0, 0)); await press(U.ann, btn(slotsMsg, 0, 0));
const card = out.filter((o) => /🗓/.test(o.text ?? ""));
check("карточка опубликована один раз, статус «подтверждена»", card.length === 1 && (await sql`select status from rounds`)[0].status === "confirmed" && /четверг, 10 декабря/.test(card[0].text), card);
await say(U.ali, "а можно пт?", inviteId);
check("после выбора время не меняется", /Время уже выбрано/.test(last().text), last());

// 8. Через неделю — новый раунд
t = new Date(t.getTime() + 7 * 86400000);
res = await bot.tick();
const r2 = (await sql`select * from rounds where number = 2`)[0];
check("через неделю новый опрос по тому же шаблону", res.rounds === 1 && r2 && /неделя 2/.test(last().text), last());
await say(U.ali, "как обычно", r2.invite_message_id);
check("«как обычно» на 2-й неделе предлагает прошлый ответ", /Как на прошлой неделе/i.test(last().text), last());
await press(U.ali, btn(last(), 0, 0));
t = new Date(t.getTime() + 13 * 3600000); await bot.tick();
const remind2 = [...out].reverse().find((o) => /Напоминаю/.test(o.text ?? ""));
check("на 2-й неделе напоминание называет молчащих поимённо", /Аня/.test(remind2.text) && /Тая/.test(remind2.text) && !/Алина/.test(remind2.text), remind2.text);

// 9. Ошибка базы
const bad = new Bot({ sql: Object.assign(() => { throw new Error("db down"); }, { }), tg, now: () => t, env: { webhookSecret: "s" } });
bad.me = { id: 999, username: "sobralis_bot" };
await bad.handleUpdate({ message: { message_id: 1, chat: G, from: U.ali, text: "чт после 19", reply_to_message: { message_id: r2.invite_message_id, from: { id: 999 } } } });
check("база недоступна → «Не удалось сохранить, повторите»", /Не удалось сохранить, повторите/.test(last().text), last());

// 10. HTTP: секрет вебхука и метрики
const r403 = await handleRequest(new Request("http://x/sobralis", { method: "POST", body: "{}" }), bot);
check("вебхук без секрета отклонён", r403.status === 403);
const met = await (await handleRequest(new Request("http://x/sobralis/metrics?test=1"), bot)).json();
console.log(JSON.stringify(met.metrics.map((x: any) => [x.id, x.value, x.n])), met.counts);
const met0 = await (await handleRequest(new Request("http://x/sobralis/metrics"), bot)).json();
check("метрики считаются; реальные и учебные разделены", met.metrics[0].value != null && met0.counts.meetings === 1);
await sql`update meetings set is_test = true`; await sql`update rounds set is_test = true`; await sql`update responses set is_test = true`; await sql`update events set is_test = true`;
const met1 = await (await handleRequest(new Request("http://x/sobralis/metrics"), bot)).json();
check("учебные записи исключаются из реальных метрик", met1.counts.meetings === 0 && met1.counts.responses_confirmed === 0);

console.log(`\n${ok} ок, ${fail} ошибок`);
await sql.end(); await pg.stop();
process.exit(fail ? 1 : 0);
