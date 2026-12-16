// Индивидуальная доработка Виноградовой Алины. Внешняя бронь не создаётся ботом.
type Context = { r: any; m: any; ps: any[] };
type Host = {
  sql: any; now: () => Date; env: { bookingEnabled?: boolean };
  answer: (id: string, text?: string, alert?: boolean) => Promise<any>;
  sendTemp: (chat: number, round: string, text: string, extra?: any) => Promise<any>;
  edit: (chat: number, message: number, text: string, extra?: any) => Promise<any>;
  session: (key: string) => Promise<any>; setSession: (key: string, data: any) => Promise<any>;
  refreshCard: (round: string) => Promise<any>;
};
const esc = (x: unknown) => String(x ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sameTime = (a: any, b: any) => new Date(a).getTime() === new Date(b).getTime();
const venueId = (r: any) => /^\d+$/.test(String(r.place?.chosen ?? "")) ? Number(r.place.chosen) : null;
const eligible = (ctx: Context, id: number) => id === ctx.m.organizer_id || ctx.ps.some(p => p.user_id === id && p.status === "going");

/** Только безопасный HTTPS-адрес. Контакты берутся из отдельного проверенного справочника. */
export function bookingUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048 || /[\s\u0000-\u001f]/.test(value)) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".") ||
      /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname) ||
      u.hostname.startsWith("[") || u.hostname.endsWith(".local")) return null;
    return u.href;
  } catch { return null; }
}
export function bookingPhone(value: unknown): string | null {
  if (typeof value !== "string" || !/^\+?[\d\s()\-]+$/.test(value)) return null;
  const phone = value.replace(/[\s()\-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? phone : null;
}

export async function bookingLine(host: Host, r: any): Promise<string> {
  if (!host.env.bookingEnabled || !venueId(r)) return "";
  const [task] = await host.sql`select * from booking_tasks where round_id = ${r.id}`;
  if (!task) return "\nБронирование: ответственный пока не назначен.\n";
  if (!sameTime(task.confirmed_at, r.confirmed_at) || task.venue_id !== venueId(r))
    return "\nБронирование: встреча изменена, прежнюю бронь нужно проверить у заведения.\n";
  const name = esc(task.assignee_name);
  const status = task.state === "proposed" ? `предложен(а) ${name}, ждём согласия` :
    task.state === "assigned" ? `${name}; бронь ещё не подтверждена` :
    task.state === "booked" ? `${name} отметил(а): забронировано` : "ответственный пока не назначен";
  return `\nБронирование: ${status}.\n`;
}

export async function handleBooking(host: Host, cb: any, ctx: Context) {
  if (!host.env.bookingEnabled) return host.answer(cb.id, "Бронирование пока не включено", true);
  const [kind, , action, revision] = String(cb.data).split(":");
  if (cb.message?.chat?.id !== ctx.m.chat_id) return host.answer(cb.id, "Это встреча другого чата", true);
  if (!Number.isSafeInteger(cb.from?.id) || cb.from.id <= 0 || cb.from.is_bot || !eligible(ctx, cb.from.id))
    return host.answer(cb.id, "Действие доступно участникам встречи", true);
  const user = cb.from.id, organizer = user === ctx.m.organizer_id;
  const mutating = kind === "bn" || !["open", "choose"].includes(action), expected = Number(revision);
  if ((kind !== "br" && kind !== "bn") || (kind === "br" && !["open", "choose", "claim", "accept", "release", "book"].includes(action)) ||
    (mutating && (!/^\d+$/.test(revision ?? "") || !Number.isSafeInteger(expected))))
    return host.answer(cb.id, "Некорректная кнопка", true);
  let task: any, notice = "", chooser = false;
  try {
    const result = await host.sql.begin(async (sql: any) => {
      const [r] = await sql`select r.*, m.status as meeting_status from rounds r join meetings m on m.id = r.meeting_id
        where r.id = ${ctx.r.id} and m.chat_id = ${ctx.m.chat_id} for update of r`;
      if (!r || r.status !== "confirmed" || r.meeting_status === "stopped" || !r.event_at || new Date(r.event_at) <= host.now() || !venueId(r))
        return { error: "Бронирование доступно для будущей назначенной встречи с выбранным заведением" };
      if (!sameTime(r.confirmed_at, ctx.r.confirmed_at) || venueId(r) !== venueId(ctx.r))
        return { error: "Встреча изменилась. Откройте актуальную карточку" };
      const members = await sql`select user_id, name, status from participants where round_id = ${r.id}`;
      if (user !== ctx.m.organizer_id && !members.some((p: any) => p.user_id === user && p.status === "going"))
        return { error: "Сначала подтвердите участие во встрече" };
      await sql`insert into booking_tasks (round_id, venue_id, confirmed_at) values (${r.id}, ${venueId(r)}, ${r.confirmed_at})
        on conflict (round_id) do update set venue_id = excluded.venue_id, confirmed_at = excluded.confirmed_at,
          revision = booking_tasks.revision + 1, state = 'open', assignee_id = null, assignee_name = null,
          needs_review = true, updated_at = ${host.now()}
        where booking_tasks.confirmed_at is distinct from excluded.confirmed_at or booking_tasks.venue_id <> excluded.venue_id`;
      const [state] = await sql`select * from booking_tasks where round_id = ${r.id} for update`;
      if (!mutating) {
        if (action === "choose" && !organizer) return { error: "Предложить ответственного может организатор" };
        return { task: state, chooser: action === "choose" && state.state === "open" };
      }
      if (expected !== state.revision) return { error: "Статус уже изменился. Откройте «Бронирование» заново" };
      let next = state.state, assignee = state.assignee_id, name = state.assignee_name, event = "", message = "";
      const mine = state.assignee_id === user, me = members.find((p: any) => p.user_id === user);
      if (kind === "bn") {
        if (!organizer || state.state !== "open" || !/^\d+$/.test(action)) return { error: "Сейчас нельзя предложить участника" };
        const candidate = members.find((p: any) => p.user_id === Number(action) && p.status === "going");
        if (!candidate) return { error: "Этот участник не подтвердил участие" };
        next = "proposed"; assignee = candidate.user_id; name = candidate.name ?? "Участник встречи"; event = "booking_proposed"; message = "Ждём согласия участника";
      } else if (action === "claim") {
        if (state.state !== "open") return { error: "Ответственный уже выбран или ждём его согласия" };
        next = "assigned"; assignee = user; name = me?.name ?? ctx.m.organizer_name ?? "Организатор"; event = "booking_claimed"; message = "Вы отвечаете за бронирование";
      } else if (action === "accept") {
        if (state.state !== "proposed" || !mine) return { error: "Принять предложение может только выбранный участник" };
        next = "assigned"; event = "booking_accepted"; message = "Ответственность принята";
      } else if (action === "release") {
        if (state.state === "open" || (!mine && !organizer)) return { error: "Отказаться может выбранный участник или организатор" };
        next = "open"; assignee = null; name = null; event = "booking_released";
        message = state.state === "booked" ? "Отметка снята. Отмените реальную бронь у заведения самостоятельно" : "Задача снова свободна";
      } else if (action === "book") {
        if (state.state !== "assigned" || !mine) return { error: "Отметить бронь может только ответственный" };
        next = "booked"; event = "booking_marked_booked"; message = "Записано с ваших слов. Бот бронь не проверяет";
      }
      const [updated] = await sql`update booking_tasks set state = ${next}, assignee_id = ${assignee}, assignee_name = ${name},
        revision = revision + 1, needs_review = ${state.needs_review || state.state === "booked" && action === "release"}, updated_at = ${host.now()}
        where round_id = ${r.id} and revision = ${expected} returning *`;
      if (!updated) return { error: "Статус изменился. Откройте панель заново" };
      await sql`insert into events (type, chat_id, meeting_id, round_id, user_id, is_test, props, ts)
        values (${event}, ${ctx.m.chat_id}, ${ctx.m.id}, ${r.id}, ${user}, ${r.is_test},
        ${sql.json({ revision: updated.revision, venue_id: venueId(r), assignee_id: assignee })}, ${host.now()})`;
      return { task: updated, notice: message };
    });
    if (result.error) return host.answer(cb.id, result.error, true);
    task = result.task; notice = result.notice ?? ""; chooser = result.chooser ?? false;
  } catch (e) {
    console.error("booking update failed", e);
    return host.answer(cb.id, "Не удалось сохранить бронирование. Попробуйте позже", true);
  }
  // После commit ошибка интерфейса не должна выглядеть как потеря сохранённой задачи.
  try {
    const [contact] = await host.sql`select * from venue_booking_contacts where venue_id = ${task.venue_id}`;
    const valid = contact && contact.verified_on && new Date(contact.verified_on) <= host.now() && bookingUrl(contact.source_url);
    const phone = valid ? bookingPhone(contact.phone) : null, link = valid ? bookingUrl(contact.booking_url) : null;
    const maps = bookingUrl(ctx.r.place?.chosen_url);
    const status = task.state === "open" ? "Ответственный пока не назначен" : task.state === "proposed" ?
      `Предложен(а): <b>${esc(task.assignee_name)}</b>. Ждём личного согласия.` : task.state === "assigned" ?
        `Ответственный: <b>${esc(task.assignee_name)}</b>. Бронь ещё не подтверждена.` :
        `<b>${esc(task.assignee_name)}</b> отметил(а): забронировано. Это сообщение участника, а не проверка ботом.`;
    const text = `<b>Бронирование · «${esc(ctx.m.title)}»</b>\n${esc(ctx.r.place?.chosen_title ?? ctx.r.place?.chosen_name)}\n${esc(ctx.r.place?.chosen_addr)}\n\n${status}` +
      (task.needs_review ? "\n<i>Встреча или отметка менялась. Проверьте прежнюю бронь у заведения; бот её не отменяет.</i>" : "") +
      (phone ? `\nТелефон: <code>${esc(phone)}</code>` : "") +
      (valid && (phone || link) ? `\n<i>Источник: ${esc(contact.source_url)}; проверено ${new Date(contact.verified_on).toISOString().slice(0, 10)}.</i>` :
        "\nПрямой контакт для бронирования не проверен. Уточните его на странице заведения.") +
      "\n\n<i>Открытие сайта или копирование телефона не создаёт бронь. После ответа заведения ответственный может отметить результат.</i>";
    const rows: any[][] = [], button = (text: string, action: string) => ({ text, callback_data: `br:${ctx.r.id}:${action}:${task.revision}` });
    if (task.state === "open") rows.push([button("Я забронирую", "claim"), button("Назначить ответственного", "choose")]);
    if (chooser) for (const p of ctx.ps.filter(p => p.status === "going").slice(0, 20))
      rows.push([{ text: `Предложить: ${String(p.name ?? "Участник встречи").slice(0, 40)}`, callback_data: `bn:${ctx.r.id}:${p.user_id}:${task.revision}` }]);
    if (task.state === "proposed") rows.push([button("Принять задачу", "accept"), button("Отказаться / освободить", "release")]);
    if (task.state === "assigned") rows.push([button("Забронировано", "book"), button("Освободить задачу", "release")]);
    if (task.state === "booked") rows.push([button("Снять отметку и освободить", "release")]);
    if (link) rows.push([{ text: new URL(link).hostname === "t.me" ? "Бот заведения для бронирования" : "Бронирование на сайте", url: link }]);
    if (phone) rows.push([{ text: "Скопировать телефон", copy_text: { text: phone } }]);
    if (!link && maps) rows.push([{ text: "Контакты на странице заведения", url: maps }]);
    rows.push([button("Обновить статус", "open")]);
    const key = `bookingpanel:${ctx.r.id}`, prior = await host.session(key), extra = { reply_markup: { inline_keyboard: rows } };
    const edited = prior?.id ? await host.edit(ctx.m.chat_id, prior.id, text, extra) : null;
    if (!edited) {
      const sent = await host.sendTemp(ctx.m.chat_id, ctx.r.id, text, extra);
      if (sent?.message_id) await host.setSession(key, { id: sent.message_id });
    }
    if (mutating) await host.refreshCard(ctx.r.id);
  } catch {
    return host.answer(cb.id, "Статус сохранён. Панель не обновилась — откройте «Бронирование» заново", true);
  }
  return host.answer(cb.id, notice || undefined);
}
