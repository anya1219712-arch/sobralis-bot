/** Кухня и краткое меню. Индивидуальная доработка: Воронкова Таисия, группа 2, команда 08.
 * Данные проверяются вручную по сайтам заведений. Цены и наличие блюд не обещаем.
 * Дополнительных таблиц, запросов к сторонним API и изменений голосования нет.
 */
export interface VenueMenu {
  cuisine: string;
  highlights: string;
  url: string;
  checked_on: string;
  scope: "network" | "venue";
  label: "Кухня" | "Специализация";
}
type Profile = VenueMenu & { aliases: string[]; surf?: boolean };
export const MENU_PROFILES: readonly Profile[] = [
  { aliases: ["Surf Coffee"], surf: true, label: "Специализация", cuisine: "кофе и напитки", highlights: "кофе, чай, фруктовые и молочные напитки", url: "https://surfmenu.ru/", checked_on: "2026-12-17", scope: "network" },
  { aliases: ["Skuratov Coffee", "Skuratov на Усиевича", "Скуратов", "Скуратов кофе"], label: "Специализация", cuisine: "кофе и напитки", highlights: "кофе, авторские рафы, матча и какао", url: "https://skuratovcoffee.ru/msk/menu", checked_on: "2026-12-17", scope: "network" },
  { aliases: ["Villa Pasta", "Вилла Паста"], label: "Кухня", cuisine: "итальянская и европейская", highlights: "паста, пицца, горячие блюда", url: "https://villa-pasta.ru/menu", checked_on: "2026-12-17", scope: "network" },
  { aliases: ["Frank by Баста", "FRANK by BASTA", "Фрэнк бай Баста"], label: "Кухня", cuisine: "мясная, барбекю", highlights: "рёбра, бургеры, куриные крылья", url: "https://frankmeat.ru/menu", checked_on: "2026-12-17", scope: "network" },
  { aliases: ["Джонджоли"], label: "Кухня", cuisine: "грузинская", highlights: "хинкали, хачапури, блюда на мангале", url: "https://ch1ef.ru/restaurants", checked_on: "2026-12-17", scope: "network" },
  { aliases: ["Casa Agave", "Каса Агава"], label: "Кухня", cuisine: "мексиканская", highlights: "тако, буррито, начос", url: "https://casa-agave.ru/menu/", checked_on: "2026-12-17", scope: "venue" },
  { aliases: ["Чихо", "Chiho"], label: "Кухня", cuisine: "китайская", highlights: "лапша, рис, супы и закуски", url: "https://chiho.ru/", checked_on: "2026-12-17", scope: "network" },
  { aliases: ["Кофемания", "Coffeemania"], label: "Специализация", cuisine: "кофейня-ресторан", highlights: "кофе, завтраки, десерты", url: "https://coffeemania.ru/menu", checked_on: "2026-12-17", scope: "network" },
];

const norm = (value: string) => value.normalize("NFKC").toLowerCase().replace(/ё/g, "е").replace(/[®™«»“”"']/g, "").replace(/\s+/g, " ").trim();
const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Не угадываем кухню по названию. Только явные проверенные соответствия. */
export function venueMenu(venue: { name?: unknown; city?: unknown }): VenueMenu | null {
  if (typeof venue?.name !== "string" || (venue.city != null && venue.city !== "Москва")) return null;
  const name = norm(venue.name);
  const profile = MENU_PROFILES.find(p => p.aliases.some(alias => norm(alias) === name) || (p.surf && /^surf coffee [xх×] .+$/u.test(name)));
  if (!profile) return null;
  const { aliases: _aliases, surf: _surf, ...menu } = profile;
  return { ...menu };
}

/** В Telegram - две строки в существующем сообщении. Не создаёт кнопок и событий. */
export function menuLines(menu: VenueMenu | null): string {
  if (!menu) return "";
  return `${menu.label}: <b>${escape(menu.cuisine)}</b>\n${menu.scope === "network" ? "В меню сети" : "В меню"}: ${escape(menu.highlights)}\n`;
}
