import { readFileSync } from "node:fs";
import { Bot } from "../supabase/functions/sobralis/bot.ts";
import { bookingPhone, bookingUrl } from "../supabase/functions/sobralis/booking.ts";

/** Изолированные сквозные проверки на том же настоящем PostgreSQL; Telegram имитируется. */
export async function runBookingChecks(sql: any, check: (name: string, cond: boolean, extra?: any) => void) {
  const out: any[] = []; let mid = 80000, uiDown = false;
  const messages = new Map<number, string>(), deleted = new Set<number>();
  const now = new Date("2026-12-16T12:00:00Z"), future = new Date("2026-12-19T16:00:00Z");
  const tg = async (method: string, p: any) => {
    out.push({ method, ...p });
    if (uiDown && ["sendMessage", "editMessageText"].includes(method)) throw new Error("telegram test outage");
    const body = JSON.stringify([p.text, p.reply_markup]);
    if (method === "sendMessage") { messages.set(++mid, body); return { message_id: mid }; }
    if (method === "editMessageText") {
      if (deleted.has(p.message_id)) throw new Error("Bad Request: message to edit not found");
      if (messages.get(p.message_id) === body) throw new Error("Bad Request: message is not modified");
      messages.set(p.message_id, body);
    }
    return true;
  };
  const bot = new Bot({ sql, tg, now: () => now, env: { webhookSecret: "test", bookingEnabled: true, premiumEmoji: false, buttonIcons: false } });
  const disabled = new Bot({ sql, tg, now: () => now, env: { webhookSecret: "test", bookingEnabled: false } });
  const G = { id: -19001, type: "supergroup", title: "Booking test" };
  const O = { id: 101, first_name: "Организатор" }, A = { id: 102, first_name: "Участник A" }, B = { id: 103, first_name: "Участник B" };
  const N = { id: 104, first_name: "Не идёт" }, X = { id: 105, first_name: "Посторонний" };
  const [v] = await sql`select * from venues where name = 'Delicatessen' and city = 'Москва'`;
  await sql`insert into chats (id, title, is_test) values (${G.id}, ${G.title}, true)`;
  const [m] = await sql`insert into meetings (chat_id, organizer_id, organizer_name, title, recurrence, status, is_test)
    values (${G.id}, ${O.id}, ${O.first_name}, 'Бронирование <тест>', 'once', 'done', true) returning *`;
  const place = { chosen: String(v.id), chosen_title: v.name, chosen_name: v.name, chosen_addr: v.address, chosen_url: 'https://yandex.ru/maps/org/1055916386/', card_id: 79999 };
  const slot = { dow: 6, start: 1140, end: 1230 };
  const [r] = await sql`insert into rounds (meeting_id, number, starts_on, status, confirmed_slot, picked_slot, confirmed_at, event_at, place, is_test)
    values (${m.id}, 1, '2026-12-14', 'confirmed', ${sql.json(slot)}, ${sql.json(slot)}, ${now}, ${future}, ${sql.json(place)}, true) returning *`;
  for (const [u, status] of [[O, "going"], [A, "going"], [B, "going"], [N, "no"]] as const)
    await sql`insert into participants (round_id, user_id, name, status, is_test) values (${r.id}, ${u.id}, ${u.first_name}, ${status}, true)`;
  const last = (method: string) => [...out].reverse().find(x => x.method === method);
  const panel = () => [...out].reverse().find(x => ["sendMessage", "editMessageText"].includes(x.method) && /<b>Бронирование/.test(x.text));
  const press = (u: any, action = "open", rev?: number, kind = "br", chat = G, target = bot) => target.handleUpdate({ callback_query: {
    id: `booking-${++mid}`, from: u, data: `${kind}:${r.id}:${action}${rev == null ? "" : `:${rev}`}`, message: { message_id: mid, chat } } });
  const state = async () => (await sql`select * from booking_tasks where round_id = ${r.id}`)[0];
  const snap = async () => JSON.stringify((await sql`select place, confirmed_slot, picked_slot, event_at, status from rounds where id = ${r.id}`)[0]);
  const original = await snap();
  check("BR01: старый интерфейс без миграции: флаг выключен и новой кнопки нет", !disabled.cardKb(r).reply_markup.inline_keyboard.flat().some((x: any) => /Бронирование/.test(x.text)));
  await press(O, "open", undefined, "br", G, disabled);
  check("BR02: выключенная функция не обращается к отсутствующей новой таблице", /не включено/.test(last("answerCallbackQuery").text));
  const migration = readFileSync("supabase/migrations/016_booking.sql", "utf8");
  await sql.unsafe(migration); await sql.unsafe(migration);
  check("BR03: миграция повторяема, один проверенный контакт", (await sql`select count(*)::int n from venue_booking_contacts where venue_id = ${v.id}`)[0].n === 1);
  const rls = await sql`select relrowsecurity from pg_class where relname in ('booking_tasks', 'venue_booking_contacts')`;
  check("BR04: новые таблицы закрыты RLS", rls.length === 2 && rls.every((x: any) => x.relrowsecurity));
  let invalidRejected = false;
  try { await sql`insert into booking_tasks (round_id, venue_id, confirmed_at, state, assignee_id, assignee_name)
    values (${r.id}, ${v.id}, ${now}, 'assigned', null, 'Ошибка')`; } catch { invalidRejected = true; }
  check("BR39: база отвергает назначение без ID ответственного", invalidRejected);
  check("BR05: в карточке появилась только отдельная кнопка", bot.cardKb(r).reply_markup.inline_keyboard.flat().some((x: any) => x.callback_data === `br:${r.id}:open`) && bot.cardKb(r).reply_markup.inline_keyboard.flat().some((x: any) => x.callback_data === `ed:${r.id}`));
  await press(A); const p0 = panel();
  check("BR06: доступен сайт с бронированием и копирование проверенного телефона", p0.reply_markup.inline_keyboard.flat().some((x: any) => x.url === "https://delicatessen.bar/") && p0.reply_markup.inline_keyboard.flat().some((x: any) => x.copy_text?.text === "+74956993952"));
  check("BR07: панель не обещает реальную бронь и экранирует HTML", /не создаёт бронь/.test(p0.text) && /&lt;тест&gt;/.test(p0.text));
  const sendsBefore = out.filter(x => x.method === "sendMessage").length;
  await press(A); await press(B);
  check("BR40: повторное открытие и старая кнопка обновления не дублируют неизменённую панель", out.filter(x => x.method === "sendMessage").length === sendsBefore && /Статус актуален/.test(last("answerCallbackQuery").text) && !panel().reply_markup.inline_keyboard.flat().some((x: any) => x.text === "Обновить статус"));
  const priorPanel = await bot.session(`bookingpanel:${r.id}`);
  deleted.add(priorPanel.id); await press(A);
  check("BR41: удалённая панель восстанавливается одним новым сообщением", out.filter(x => x.method === "sendMessage").length === sendsBefore + 1 && (await bot.session(`bookingpanel:${r.id}`)).id !== priorPanel.id);
  await press(X, "claim", 0); await press(N, "claim", 0);
  check("BR08: посторонний и отказавшийся от участия не получают задачу", (await state()).state === "open" && /участникам/.test(last("answerCallbackQuery").text));
  await press(A, "claim", 0, "br", { ...G, id: -19002 });
  check("BR09: подделка чата не меняет чужую встречу", (await state()).state === "open" && /другого чата/.test(last("answerCallbackQuery").text));
  await press(A, "claim", 0);
  check("BR10: доброволец записан, но бронь ещё не подтверждена", (await state()).assignee_id === A.id && (await state()).state === "assigned" && /ещё не подтверждена/.test(panel().text));
  await press(A, "claim", 0);
  check("BR11: повторный callback не дублирует запись или событие", (await sql`select count(*)::int n from events where round_id = ${r.id} and type = 'booking_claimed'`)[0].n === 1 && (await state()).revision === 1);
  await press(B, "book", 1); await press(B, "release", 1);
  check("BR12: другой участник не отмечает бронь и не снимает ответственного", (await state()).state === "assigned" && (await state()).revision === 1);
  await press(A, "book", 1);
  check("BR13: ответственный отмечает бронь с явной атрибуцией", (await state()).state === "booked" && /сообщение участника/.test(panel().text));
  check("BR14: общий итог показывает ответственного с формулировкой «отметил»", /Участник A отметил/.test(await bot.cardText(r.id)));
  await press(A, "release", 2);
  check("BR15: снятие отметки не объявляет внешнюю бронь отменённой", (await state()).state === "open" && /самостоятельно/.test(last("answerCallbackQuery").text) && /бот её не отменяет/.test(panel().text));
  const rev = (await state()).revision;
  await press(A, "choose", rev);
  check("BR16: предлагать другого участника может только организатор", /может организатор/.test(last("answerCallbackQuery").text));
  await press(O, "choose", rev);
  check("BR17: выбор кандидатов включает идущих, исключает отказавшихся", panel().reply_markup.inline_keyboard.flat().some((x: any) => x.callback_data === `bn:${r.id}:${B.id}:${rev}`) && !panel().reply_markup.inline_keyboard.flat().some((x: any) => x.callback_data?.startsWith(`bn:${r.id}:${N.id}:`)));
  await press(O, String(B.id), rev, "bn");
  check("BR18: предложение не равно принятию ответственности", (await state()).state === "proposed" && /Ждём личного согласия/.test(panel().text));
  await press(O, "accept", rev + 1);
  check("BR19: организатор не принимает предложение за другого", (await state()).state === "proposed");
  await press(B, "release", rev + 1);
  check("BR20: кандидат может отказаться", (await state()).state === "open");
  let version = (await state()).revision;
  await press(O, String(B.id), version, "bn"); await press(B, "accept", version + 1);
  check("BR21: кандидат принимает лично", (await state()).state === "assigned" && (await state()).assignee_id === B.id);
  await press(O, "release", (await state()).revision); version = (await state()).revision;
  await Promise.all([press(A, "claim", version), press(B, "claim", version)]);
  const winner = await state();
  check("BR22: два одновременных нажатия дают одного ответственного и одну ревизию", [A.id, B.id].includes(winner.assignee_id) && winner.revision === version + 1 && (await sql`select count(*)::int n from booking_tasks where round_id = ${r.id}`)[0].n === 1);
  check("BR23: задача не перезаписывает время, место и календарные параметры", original === await snap());
  await press(O, "release", winner.revision); version = (await state()).revision;
  await sql.unsafe(`create function booking_test_failure() returns trigger language plpgsql as $$ begin if NEW.chat_id = -19001 and NEW.type = 'booking_claimed' then raise exception 'test audit failure'; end if; return NEW; end $$; create trigger booking_test_failure before insert on events for each row execute function booking_test_failure();`);
  await press(A, "claim", version);
  check("BR24: отказ записи события откатывает принятие задачи целиком", (await state()).state === "open" && (await state()).revision === version && /Не удалось сохранить/.test(last("answerCallbackQuery").text));
  await sql.unsafe("drop trigger booking_test_failure on events; drop function booking_test_failure();");
  uiDown = true; await press(A, "claim", version); uiDown = false;
  check("BR25: сбой Telegram после commit не теряет назначение", (await state()).state === "assigned" && /Статус сохранён/.test(last("answerCallbackQuery").text));
  await press(A);
  check("BR26: панель восстанавливается после сбоя Telegram", /Участник A/.test(panel().text));
  const noContact = await sql`delete from venue_booking_contacts where venue_id = ${v.id} returning *`;
  await press(A);
  check("BR27: нет контакта — честная подпись и ссылка на страницу места", /не проверен/.test(panel().text) && !panel().reply_markup.inline_keyboard.flat().some((x: any) => x.copy_text) && panel().reply_markup.inline_keyboard.flat().some((x: any) => /странице заведения/.test(x.text)));
  await sql`insert into venue_booking_contacts ${sql(noContact[0])}`;
  await sql`update venue_booking_contacts set booking_url = 'javascript:alert(1)', phone = '<script>', source_url = 'https://delicatessen.bar/' where venue_id = ${v.id}`;
  await press(A);
  check("BR28: некорректные URL и телефон не попадают в кнопки", !panel().reply_markup.inline_keyboard.flat().some((x: any) => x.copy_text || x.url?.startsWith("javascript:")));
  await sql`update venue_booking_contacts set booking_url = 'https://t.me/restaurant_test_bot', phone = '+74956993952', verified_on = '2030-01-01' where venue_id = ${v.id}`;
  await press(A);
  check("BR29: дата проверки из будущего не считается верификацией контакта", /не проверен/.test(panel().text) && !panel().reply_markup.inline_keyboard.flat().some((x: any) => x.url?.startsWith("https://t.me/")));
  await sql`update venue_booking_contacts set verified_on = '2026-12-16' where venue_id = ${v.id}`;
  await press(A);
  check("BR30: проверенный Telegram-бот заведения поддержан как отдельный тип ссылки", panel().reply_markup.inline_keyboard.flat().some((x: any) => x.url === "https://t.me/restaurant_test_bot" && /Бот заведения/.test(x.text)));
  const current = await state();
  await bot.reopen(r.id, O); await press(A, "book", current.revision);
  check("BR31: после открытия встречи на изменение старая кнопка брони не работает", (await state()).state === "assigned" && /будущей назначенной/.test(last("answerCallbackQuery").text));
  await sql`update rounds set status = 'confirmed', confirmed_at = ${new Date(now.getTime() + 1000)}, confirmed_slot = ${sql.json(slot)}, picked_slot = ${sql.json(slot)}, event_at = ${future}, place = ${sql.json(place)} where id = ${r.id}`;
  check("BR32: изменённая встреча помечает прежнюю бронь для повторной проверки", /прежнюю бронь нужно проверить/.test(await bot.cardText(r.id)));
  await press(A, "book", current.revision);
  check("BR33: старый callback не подтверждает бронь новой версии", (await state()).state === "open" && (await state()).needs_review);
  await sql`update rounds set event_at = ${new Date(now.getTime() - 1000)} where id = ${r.id}`;
  await press(O);
  check("BR34: прошедшая встреча недоступна для нового назначения", /будущей назначенной/.test(last("answerCallbackQuery").text));
  await sql`update rounds set event_at = ${future}, place = ${sql.json({chosen:'none', own:'Парк'})} where id = ${r.id}`;
  await press(O);
  check("BR35: своё место без заведения не получает ложные контакты бронирования", /выбранным заведением/.test(last("answerCallbackQuery").text));
  check("BR36: URL и телефоны валидируются", bookingUrl("javascript:alert(1)") === null && bookingUrl("https://user:pw@example.org") === null && bookingUrl("https://127.0.0.1/x") === null && bookingPhone("+7 (495) 699-39-52") === "+74956993952" && bookingPhone("call me") === null);
  check("BR37: callback_data всех новых кнопок укладываются в 64 байта", out.filter(x => x.reply_markup).every(x => x.reply_markup.inline_keyboard.flat().every((b: any) => !b.callback_data || Buffer.byteLength(b.callback_data) <= 64)));
  await sql`delete from meetings where id = ${m.id}`;
  check("BR38: удаление тестовой встречи не оставляет задачи-сироты", !(await sql`select * from booking_tasks where round_id = ${r.id}`).length);
  // Возвращаем проверенный справочник; остальные таблицы и регрессионные фикстуры сохранены.
  await sql`delete from venue_booking_contacts where venue_id = ${v.id}`; await sql`insert into venue_booking_contacts ${sql(noContact[0])}`;
}
