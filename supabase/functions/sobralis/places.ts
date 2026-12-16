// Подбор места встречи: станции метро, «середина» между участниками, ранжирование мест.

export interface Station { name: string; lat: number; lng: number }
export interface Venue {
  id: number; name: string; address: string | null; metro: string;
  formats: string[]; vibes: string[]; description: string;
  source_title: string; source_url: string; source_date: string | Date;
  kind?: string | null; photo_url?: string | null; maps_url?: string | null;
  lat?: number | null; lng?: number | null; avg_check?: string | null; price_level?: number | null;
  ya_rating?: number | null; ya_reviews?: number | null; category?: string | null; moderation?: string;
}

/** Типы заведений для фильтра в карусели и на странице подборок */
export const KINDS: Record<string, string> = { coffee: "☕ Кофейни", cafe: "Кафе с кухней", restaurant: "🍽 Рестораны", bar: "🍸 Бары" };
/** Ценовой сегмент по среднему чеку */
export const PRICES: Record<string, string> = { "1": "💸 Недорого", "2": "💰 Средне", "3": "💎 Дорого" };
export const PRICE_HINT: Record<string, string> = { "1": "до 1000 ₽", "2": "1000–2500 ₽", "3": "от 2500 ₽" };
export function priceLevel(avg?: string | null): number | null {
  if (!avg) return null;
  const nums = (avg.replace(/[\s\u00a0\u202f]/g, "").match(/\d+/g) ?? []).map(Number).filter((n) => n >= 100);
  if (!nums.length) return null;
  const top = Math.max(...nums);
  return top <= 1000 ? 1 : top <= 2500 ? 2 : 3;
}

export const FORMATS: Record<string, string> = { work: "💼 Рабочая", friends: "🥂 Дружеская", party: "🎉 Тусовка" };
export const VIBES: Record<string, string> = { quiet: "🤫 Тихо", cozy: "🛋 Уютно", trendy: "✨ Модно, новое", loud: "🔊 Шумно, весело" };
/** Цель встречи (версия после доработки): вместо «формата» и «атмосферы» — зачем собираемся; задаёт тип мест и настрой подборки */
export const GOALS: Record<string, { label: string; format: string; kind: string | null; vibe: string | null }> = {
  laptops: { label: "Поработать с ноутбуками", format: "work", kind: "coffee", vibe: "quiet" },
  meeting: { label: "Деловая встреча", format: "work", kind: null, vibe: "quiet" },
  dinner: { label: "Поужинать и поговорить", format: "friends", kind: "restaurant", vibe: "cozy" },
  drinks: { label: "Посидеть в баре", format: "friends", kind: "bar", vibe: null },
  party: { label: "Потанцевать, потусоваться", format: "party", kind: "bar", vibe: "loud" },
};

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/[«»"'.,!?()]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
/** Основа слова: «Курская» → «курск», чтобы ловить «от Курской», «на Курскую» */
const stem = (w: string) => (w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2)));

/** Ищет в сообщении название станции. Возвращает самое длинное совпадение. */
export function matchStation(text: string, stations: Station[]): Station | null {
  const t = " " + norm(text) + " ";
  let best: Station | null = null; let bestLen = 0;
  for (const s of stations) {
    // «Деловой центр (Выставочная)» можно назвать и так, и так
    const inner = s.name.match(/\(([^)]+)\)/)?.[1];
    const variants = [s.name, s.name.replace(/\s*\([^)]*\)/, ""), ...(inner ? [inner] : [])];
    for (const variant of variants) {
      const words = norm(variant).split(" ").filter(Boolean);
      const ok = words.length > 0 && words.every((w) => {
        const st = stem(w);
        return st.length <= 3 ? new RegExp(`(^|\\s)${st}(\\s|$)`).test(t) : t.includes(" " + st);
      });
      const len = words.join(" ").length;
      if (ok && len > bestLen) { best = s; bestLen = len; }
    }
  }
  return best;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function midpoint(points: { lat: number; lng: number }[]) {
  if (!points.length) return { lat: 55.7558, lng: 37.6173 }; // центр Москвы
  return { lat: points.reduce((s, p) => s + p.lat, 0) / points.length, lng: points.reduce((s, p) => s + p.lng, 0) / points.length };
}

export function nearestStation(p: { lat: number; lng: number }, stations: Station[]) {
  let best = stations[0], d = Infinity;
  for (const s of stations) { const x = distanceKm(p, s); if (x < d) { d = x; best = s; } }
  return best;
}

export interface Ranked { venue: Venue; km: number; score: number; fits: boolean }

/**
 * Ранжирует места: ближе к середине — лучше; несовпадение формата — штраф 4 км,
 * несовпадение атмосферы — 2 км. Так сначала идут подходящие места поблизости.
 */
export function rankVenues(venues: Venue[], stations: Station[], mid: { lat: number; lng: number },
  format?: string, vibe?: string, exclude: number[] = []): Ranked[] {
  const byName = new Map(stations.map((s) => [norm(s.name), s]));
  const out: Ranked[] = [];
  for (const v of venues) {
    if (exclude.includes(v.id)) continue;
    const st = v.lat && v.lng ? { lat: v.lat, lng: v.lng } : byName.get(norm(v.metro));
    if (!st) continue;
    const km = distanceKm(mid, st);
    const fFit = !format || v.formats.includes(format);
    const vFit = !vibe || v.vibes.includes(vibe);
    out.push({ venue: v, km, score: km + (fFit ? 0 : 4) + (vFit ? 0 : 2), fits: fFit && vFit });
  }
  return out.sort((a, b) => a.score - b.score);
}

export function yandexMapsUrl(v: Venue, city = "Москва") {
  if (v.maps_url) return v.maps_url;
  return `https://yandex.ru/maps/?text=${encodeURIComponent(`${v.name} ${v.address ?? ""} ${city}`.trim())}`;
}

const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
export function sourceDate(d: string | Date) {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${MON[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
}

/** Загрузка станций Москвы из открытого API hh.ru */
export async function fetchMoscowStations(fetcher: typeof fetch = fetch): Promise<Station[]> {
  const res = await fetcher("https://api.hh.ru/metro/1", { headers: { "User-Agent": "sobralis-bot/1.0" } });
  const j = await res.json();
  const seen = new Map<string, Station>();
  for (const line of j.lines ?? []) for (const s of line.stations ?? []) {
    if (!seen.has(s.name)) seen.set(s.name, { name: s.name, lat: Number(s.lat), lng: Number(s.lng) });
  }
  return [...seen.values()];
}

