// Точка входа для Supabase Edge Functions (Deno).
import postgres from "npm:postgres@3.4.5";
import { Bot, handleRequest } from "./bot.ts";

const env = (k: string) => Deno.env.get(k) ?? "";

const sql = postgres(env("SUPABASE_DB_URL"), {
  prepare: false, // нужно для пула соединений Supabase
  max: 3,
  types: { bigint: { to: 20, from: [20], serialize: (x: number) => String(x), parse: (x: string) => Number(x) } },
});

const token = env("TELEGRAM_BOT_TOKEN");
const tg = async (method: string, params: Record<string, unknown>) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const j = await res.json();
  if (!j.ok) throw new Error(`Telegram ${method}: ${j.description}`);
  return j.result;
};

const bot = new Bot({
  sql,
  tg,
  env: {
    webhookSecret: env("WEBHOOK_SECRET"),
    bookingEnabled: env("BOOKING_ENABLED") !== "false",
    functionUrl: `${env("SUPABASE_URL")}/functions/v1/sobralis`,
    fileBase: `https://api.telegram.org/file/bot${token}`,
    dashboardUrl: env("DASHBOARD_URL") || undefined,
    placesUrl: env("PLACES_URL") || "https://anya1219712-arch.github.io/sobralis-bot/places.html",
    remindAfterHours: Number(env("REMIND_AFTER_HOURS") || 12),
    google: env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET")
      ? { clientId: env("GOOGLE_CLIENT_ID"), clientSecret: env("GOOGLE_CLIENT_SECRET"),
          resultUrl: env("CALENDAR_RESULT_URL") || "https://anya1219712-arch.github.io/sobralis-bot/calendar.html" }
      : null,
    llm: env("LLM_API_KEY") ? { apiKey: env("LLM_API_KEY"), baseUrl: env("LLM_BASE_URL") || undefined, model: env("LLM_MODEL") || undefined } : null,
  },
});

Deno.serve((req) => handleRequest(req, bot).catch((e) => {
  console.error(e);
  return new Response(JSON.stringify({ error: "internal" }), { status: 500, headers: { "Content-Type": "application/json" } });
}));
