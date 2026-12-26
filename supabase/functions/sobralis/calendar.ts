// Интеграция с Google Calendar (ДЗ 3).
//
// Процесс из пяти шагов:
//   1. Встреча назначена → в итоговой карточке кнопка «📅 В Google Календарь» (ссылка на /gcal?r=<раунд>&s=<подпись>).
//   2. /gcal проверяет подпись, пишет в журнал «start» и отправляет человека на вход через Google (OAuth).
//   3. /gcal/callback меняет код на токен доступа (токен нигде не хранится).
//   4. events.insert создаёт событие в основном календаре человека: название, дата, время в часовом поясе Москвы,
//      место с адресом и ссылкой на маршрут. ID события детерминированный — из раунда и Google-аккаунта,
//      поэтому повторное нажатие не создаёт дубль: Google отвечает 409, и бот возвращает уже созданное событие.
//   5. Человека перенаправляет на страницу результата со ссылкой на событие, а в карточке в чате появляется строка
//      «📅 В Google Календаре у: …». Каждая попытка записывается в calendar_log (/calendar-log — публичный журнал без личных данных).
//
// Ошибка: если Google не ответил или вернул ошибку, человек видит причину и кнопку «Повторить», попытка пишется в журнал
// со статусом error. В учебном режиме (/testmode) ошибку можно вызвать нарочно ссылкой с &fail=1.
//
// Ключи: GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET — в секретах Supabase Edge Functions.

export interface GoogleEnv {
  clientId: string;
  clientSecret: string;
  resultUrl: string;                 // страница результата на GitHub Pages
  fetch?: typeof fetch;              // для тестов
}

const SCOPES = "openid profile https://www.googleapis.com/auth/calendar.events";

export const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

async function hmacHex(secret: string, data: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function sha256Hex(data: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Подпись ссылки из карточки: без неё чужой не сможет создавать события для произвольных встреч. */
export const linkSig = async (secret: string, roundId: string) => (await hmacHex(secret, `gcal:${roundId}`)).slice(0, 16);

/** ID события в Google Calendar: символы a–v и 0–9, одинаковый для пары «встреча + аккаунт» — защита от дублей. */
export const eventIdFor = async (roundId: string, subHash: string) => "sob" + (await sha256Hex(`${roundId}:${subHash}`)).slice(0, 40);

/** Локальное время Москвы для Google: «2026-12-10T19:00:00». */
export function mskLocal(d: Date) {
  const x = new Date(d.getTime() + 3 * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${x.getUTCFullYear()}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}T${p(x.getUTCHours())}:${p(x.getUTCMinutes())}:00`;
}

export interface CalendarDeps {
  // deno-lint-ignore no-explicit-any
  sql: any;
  secret: string;
  functionUrl: string;
  google: GoogleEnv;
  now: () => Date;
  onAdded?: (roundId: string) => Promise<void>;
}

// deno-lint-ignore no-explicit-any
async function log(d: CalendarDeps, row: Record<string, any>) {
  await d.sql`insert into calendar_log (round_id, step, status, event_id, error, sub_hash, ms, is_test, created_at)
    values (${row.round_id ?? null}, ${row.step}, ${row.status}, ${row.event_id ?? null}, ${row.error ?? null}, ${row.sub_hash ?? null},
            ${row.ms ?? null}, ${row.is_test ?? false}, ${d.now()})`;
}

const redirect = (to: string) => new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "no-store" } });

/** Время, которое лидирует в голосовании (при равенстве — выше в сводке). */
// deno-lint-ignore no-explicit-any
async function leaderSlot(d: CalendarDeps, r: any) {
  const vs: { option: string }[] = await d.sql`select option from votes where round_id = ${r.id} and kind = 'time'`;
  const n = (s: { dow: number; start: number }) => vs.filter((v) => v.option === `${s.dow}-${s.start}`).length;
  // deno-lint-ignore no-explicit-any
  return [...r.proposed_slots].sort((a: any, b: any) => n(b) - n(a))[0];
}
/** Дата и время варианта: окно планирования начинается в день старта (или пересборки сводки), время — по Москве. */
// deno-lint-ignore no-explicit-any
export function slotStart(r: any, slot: { dow: number; start: number }) {
  const ws = new Date(new Date(r.place?.window_start ?? r.created_at).getTime() + 180 * 60000);
  const dow = ws.getUTCDay() || 7;
  const days = (slot.dow - dow + 7) % 7;
  return new Date(Date.UTC(ws.getUTCFullYear(), ws.getUTCMonth(), ws.getUTCDate() + days) + (slot.start - 180) * 60000);
}

/** Что видит человек при сбое: по-человечески, без технических деталей (они остаются в журнале). */
export function humanReason(msg: string) {
  if (msg.startsWith("учебная ошибка")) return "Google Календарь не ответил, событие не создано. Нажмите «Повторить» — дубля не будет.";
  if (msg.startsWith("вход через Google")) return "Не удалось подтвердить вход в Google, событие не создано. Нажмите «Повторить».";
  return "Google Календарь сейчас не ответил, событие не создано. Нажмите «Повторить» — дубля не будет.";
}

function resultLink(d: CalendarDeps, q: Record<string, string | undefined>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v != null && v !== "") u.set(k, v);
  return `${d.google.resultUrl}?${u.toString()}`;
}

/** Шаг 2: ссылка из карточки → вход через Google. */
export async function gcalStart(d: CalendarDeps, url: URL) {
  const roundId = url.searchParams.get("r") ?? "";
  const sig = url.searchParams.get("s") ?? "";
  const fail = url.searchParams.get("fail") === "1";
  const [r] = /^[0-9a-f-]{36}$/.test(roundId) ? await d.sql`select id, status, is_test, proposed_slots from rounds where id = ${roundId}` : [];
  if (!r || sig !== await linkSig(d.secret, roundId)) {
    await log(d, { round_id: r?.id ?? null, step: "start", status: "error", error: "неверная ссылка" });
    return redirect(resultLink(d, { status: "error", reason: "Ссылка устарела или повреждена. Откройте кнопку из карточки встречи в Telegram." }));
  }
  if (r.status !== "confirmed" && !(r.status === "collecting" && r.proposed_slots?.length)) {
    await log(d, { round_id: r.id, step: "start", status: "error", error: "встреча не назначена", is_test: r.is_test });
    return redirect(resultLink(d, { status: "error", reason: "Варианты времени ещё не собраны. Нажмите «Обновить» в сводке, и кнопка заработает." }));
  }
  await log(d, { round_id: r.id, step: "start", status: "ok", is_test: r.is_test });
  const payload = JSON.stringify({ r: roundId, f: fail && r.is_test ? 1 : 0, e: d.now().getTime() + 15 * 60_000 });
  const state = `${b64url(payload)}.${(await hmacHex(d.secret, payload)).slice(0, 32)}`;
  const q = new URLSearchParams({
    client_id: d.google.clientId, redirect_uri: `${d.functionUrl}/gcal/callback`, response_type: "code",
    scope: SCOPES, state, prompt: "select_account", access_type: "online", include_granted_scopes: "true",
  });
  return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
}

/** Шаги 3–5: код → токен → событие → страница результата. */
export async function gcalCallback(d: CalendarDeps, url: URL) {
  const t0 = Date.now();
  const f = d.google.fetch ?? fetch;
  const [p64, sig] = (url.searchParams.get("state") ?? "").split(".");
  let st: { r: string; f: number; e: number } | null = null;
  try {
    const payload = unb64url(p64);
    if (sig && sig === (await hmacHex(d.secret, payload)).slice(0, 32)) st = JSON.parse(payload);
  } catch { /* повреждённый state */ }
  if (!st || st.e < d.now().getTime()) {
    await log(d, { step: "callback", status: "error", error: "state устарел или подделан" });
    return redirect(resultLink(d, { status: "error", reason: "Время входа истекло. Нажмите кнопку в карточке ещё раз." }));
  }
  const retry = `${d.functionUrl}/gcal?r=${st.r}&s=${await linkSig(d.secret, st.r)}`;
  const [r] = await d.sql`select * from rounds where id = ${st.r}`;
  const [m] = r ? await d.sql`select * from meetings where id = ${r.meeting_id}` : [];
  const confirmed = r?.status === "confirmed" && !!r.event_at;
  const tentative = r?.status === "collecting" && (r.proposed_slots?.length ?? 0) > 0;
  if (!r || !m || (!confirmed && !tentative)) {
    await log(d, { round_id: st.r, step: "callback", status: "error", error: "встреча не назначена", is_test: r?.is_test });
    return redirect(resultLink(d, { status: "error", reason: "Варианты времени ещё не собраны. Нажмите «Обновить» в сводке.", retry }));
  }
  if (url.searchParams.get("error")) {
    await log(d, { round_id: r.id, step: "auth", status: "error", error: `Google: ${url.searchParams.get("error")}`, is_test: r.is_test });
    return redirect(resultLink(d, { status: "error", reason: "Вход в Google не завершён, событие не создано. Можно попробовать ещё раз.", retry }));
  }

  let subHash: string | null = null;
  try {
    // шаг 3: код → токен доступа (не сохраняется)
    const tr = await f("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code: url.searchParams.get("code") ?? "", client_id: d.google.clientId, client_secret: d.google.clientSecret,
        redirect_uri: `${d.functionUrl}/gcal/callback`, grant_type: "authorization_code" }).toString(),
    });
    const tj = await tr.json();
    if (!tr.ok || !tj.access_token) throw new Error(`вход через Google: ${tj.error_description ?? tj.error ?? tr.status}`);
    const idt = JSON.parse(unb64url(String(tj.id_token ?? "").split(".")[1] ?? "e30"));
    subHash = (await sha256Hex(`${d.secret}:${idt.sub ?? tj.access_token}`)).slice(0, 24);
    const name = String(idt.given_name ?? idt.name ?? "участник").slice(0, 40);

    if (st.f) throw new Error("учебная ошибка: Google Календарь не ответил (вызвана нарочно в /testmode)");

    // шаг 4: событие с детерминированным ID
    const place = r.place ?? {};
    // назначенная встреча — её время; пока голосуют — время, которое лидирует (событие «предварительно»)
    const slot = confirmed ? r.confirmed_slot : r.picked_slot ?? await leaderSlot(d, r);
    const start = confirmed ? new Date(r.event_at) : slotStart(r, slot);
    const end = new Date(start.getTime() + Math.max(30, (slot?.end ?? 0) - (slot?.start ?? 0) || m.duration_min || 90) * 60_000);
    const [v] = place.chosen && place.chosen !== "none" ? await d.sql`select name, address, metro from venues where id = ${Number(place.chosen)}` : [];
    const ps: { name: string }[] = await d.sql`select name from participants where round_id = ${r.id} and status = 'going' order by updated_at`;
    const eventId = await eventIdFor(r.id, subHash);
    const body = {
      id: eventId,
      summary: confirmed ? m.title : `${m.title} · предварительно`,
      status: confirmed ? "confirmed" : "tentative",
      location: v ? [v.name, v.address, v.metro ? `м. ${v.metro}` : ""].filter(Boolean).join(", ") : (place.chosen === "none" && place.own ? String(place.own) : undefined),
      description: [
        confirmed ? "Встреча назначена в Telegram-боте «Собрались»." :
          "Предварительно: это время сейчас лидирует в голосовании в Telegram-боте «Собрались». Когда встречу назначат, нажмите «📅 В Google Календарь» в итоговой карточке — событие обновится, дубля не будет.",
        ps.length ? `Идут: ${ps.map((x) => x.name).join(", ")}.` : "",
        place.chosen_url ? `Маршрут: ${place.chosen_url}` : (place.chosen === "none" ? (place.own ? `Место: ${place.own}` : "Место — решите в чате.") : (confirmed ? "" : "Место пока выбирают в чате.")),
      ].filter(Boolean).join("\n"),
      start: { dateTime: mskLocal(start), timeZone: "Europe/Moscow" },
      end: { dateTime: mskLocal(end), timeZone: "Europe/Moscow" },
      reminders: { useDefault: true },
      source: { title: "Собрались", url: "https://t.me/sobralis_meet_bot" },
    };
    const auth = { Authorization: `Bearer ${tj.access_token}`, "Content-Type": "application/json" };
    const base = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
    let ev = await f(base, { method: "POST", headers: auth, body: JSON.stringify(body) });
    let step = confirmed ? "inserted" : "tentative";
    if (ev.status === 409) {
      // повтор: событие с этим ID уже есть — возвращаем его, а если человек его удалил — восстанавливаем
      // если встречу пересобрали и время или место поменялись — обновляем то же событие, а не создаём новое
      const got = await f(`${base}/${eventId}`, { headers: auth });
      const gj = await got.json();
      const same = got.ok && sameEvent(gj, body);
      if (same) { ev = new Response(JSON.stringify(gj), { status: 200 }); step = "existing"; }
      else {
        ev = await f(`${base}/${eventId}`, { method: "PUT", headers: auth, body: JSON.stringify(body) });
        step = got.ok && gj.status !== "cancelled" ? "updated" : "restored";
      }
    }
    const ej = await ev.json();
    if (!ev.ok || !ej.htmlLink) throw new Error(`Google Календарь: ${ej.error?.message ?? ev.status}`);

    await d.sql`insert into calendar_events (round_id, sub_hash, event_id, html_link, name, is_test, created_at)
      values (${r.id}, ${subHash}, ${eventId}, ${ej.htmlLink}, ${name}, ${r.is_test}, ${d.now()})
      on conflict (round_id, sub_hash) do update set html_link = excluded.html_link, name = excluded.name, created_at = excluded.created_at`;
    await log(d, { round_id: r.id, step, status: "ok", event_id: eventId, sub_hash: subHash, ms: Date.now() - t0, is_test: r.is_test });
    if (step !== "existing") await d.onAdded?.(r.id).catch(() => null);

    // шаг 5: страница результата
    return redirect(resultLink(d, {
      status: step === "existing" ? "existing" : "ok", link: ej.htmlLink, title: m.title,
      when: `${start.toISOString()}`, place: v ? [v.name, v.metro ? `м. ${v.metro}` : ""].filter(Boolean).join(", ") : (place.chosen === "none" ? (place.own ? String(place.own) : "место решите в чате") : (place.own ? String(place.own) : "")),
      id: eventId.slice(0, 11), pre: confirmed ? undefined : "1",
    }));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await log(d, { round_id: r.id, step: "insert", status: "error", error: msg.slice(0, 300), sub_hash: subHash, ms: Date.now() - t0, is_test: r.is_test });
    return redirect(resultLink(d, { status: "error", reason: humanReason(msg), retry, title: m.title }));
  }
}

/** Совпадает ли событие в календаре с тем, что бот отправил бы сейчас: начало, окончание, название, статус, место и описание
 *  (в описании — кто идёт и маршрут). Любое расхождение — обновляем то же событие, а не возвращаем старое. */
export function sameEvent(gj: any, body: { start: { dateTime: string }; end: { dateTime: string }; summary: string; status: string; location?: string; description: string }) {
  const t = (x: unknown) => String(x ?? "").slice(0, 16);
  const txt = (x: unknown) => String(x ?? "").replace(/\r\n/g, "\n").trim();
  return gj?.status !== "cancelled" &&
    t(gj?.start?.dateTime) === t(body.start.dateTime) &&
    t(gj?.end?.dateTime) === t(body.end.dateTime) &&
    gj?.summary === body.summary &&
    (gj?.status ?? "confirmed") === body.status &&
    txt(gj?.location) === txt(body.location) &&
    txt(gj?.description) === txt(body.description);
}

/** Публичный журнал без личных данных: время, встреча (первые символы ID), шаг, статус, ID события, ошибка. */
export async function calendarLog(d: CalendarDeps, includeTest: boolean) {
  return await d.sql`select to_char(l.created_at at time zone 'Europe/Moscow', 'YYYY-MM-DD HH24:MI:SS') as at_msk,
      left(l.round_id::text, 8) as meeting, l.step, l.status, left(l.event_id, 14) as event_id, l.error, l.ms, l.is_test,
      left(l.sub_hash, 6) as account
    from calendar_log l where ${includeTest} or not l.is_test order by l.id desc limit 100`;
}
