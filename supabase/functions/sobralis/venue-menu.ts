import { MENU_CATALOG, CATALOG_CUISINES, CATALOG_DATE } from "./venue-menu-catalog.ts";

/** Кухня и краткое меню. Индивидуальная доработка: Воронкова Таисия, группа 2, команда 08.
 * Краткие сведения взяты из опубликованного меню конкретного места; источник и дата сохранены.
 * Дополнительных таблиц, запросов к сторонним API и изменений голосования нет.
 */
export interface VenueMenu {
  cuisine: string;
  highlights: string;
  url: string;
  checked_on: string;
  scope: "network" | "venue";
  label: "Кухня" | "Специализация";
  cuisine_keys: CuisineKey[];
  cuisine_names?: string[];
  status?: "published" | "network" | "limited" | "unpublished" | "not_food";
  kitchen?: boolean;
  source_url?: string;
  browse_kind?: string;
  diet_keys?: DietKey[];
}
export const CUISINES: Record<string,string> = CATALOG_CUISINES;
export type CuisineKey = string;
export const DIETS = { vegetarian: "Есть вегетарианское", vegan: "Есть веганское" } as const;
export type DietKey = keyof typeof DIETS;
export const isDietKey = (key: unknown): key is DietKey => typeof key === "string" && Object.hasOwn(DIETS, key);
export const selectedDiet = (place: { diet?: unknown }): DietKey | null => isDietKey(place.diet) ? place.diet : null;
export const isCuisineKey = (key: unknown): key is CuisineKey => typeof key === "string" && Object.hasOwn(CUISINES, key);
export const supportsCuisineFilter = (kind: unknown) => kind === "restaurant" || kind === "bar" || kind === "cafe";
export const selectedCuisine = (place: { kind?: unknown; cuisine?: unknown }): CuisineKey | null => supportsCuisineFilter(place.kind) && isCuisineKey(place.cuisine) ? place.cuisine : null;
type Profile = VenueMenu & { aliases: string[]; surf?: boolean };
export const MENU_PROFILES: readonly Profile[] = [
  { cuisine_keys: [], aliases: ["Surf Coffee"], surf: true, label: "Специализация", cuisine: "кофе и напитки", highlights: "кофе, чай, фруктовые и молочные напитки", url: "https://surfmenu.ru/", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: [], aliases: ["Skuratov Coffee", "Skuratov на Усиевича", "Скуратов", "Скуратов кофе"], label: "Специализация", cuisine: "кофе и напитки", highlights: "кофе, авторские рафы, матча и какао", url: "https://skuratovcoffee.ru/msk/menu", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["italian", "european"], aliases: ["Villa Pasta", "Вилла Паста"], label: "Кухня", cuisine: "итальянская и европейская", highlights: "паста, пицца, горячие блюда", url: "https://villa-pasta.ru/menu", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["bbq"], aliases: ["Frank by Баста", "FRANK by BASTA", "Фрэнк бай Баста"], label: "Кухня", cuisine: "мясная, барбекю", highlights: "рёбра, бургеры, куриные крылья", url: "https://frankmeat.ru/menu", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["georgian"], aliases: ["Джонджоли"], label: "Кухня", cuisine: "грузинская", highlights: "хинкали, хачапури, блюда на мангале", url: "https://ch1ef.ru/restaurants", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: ["mexican"], aliases: ["Casa Agave", "Каса Агава"], label: "Кухня", cuisine: "мексиканская", highlights: "тако, буррито, начос", url: "https://casa-agave.ru/menu/", checked_on: "2026-12-17", scope: "venue" },
  { cuisine_keys: ["chinese"], aliases: ["Чихо", "Chiho"], label: "Кухня", cuisine: "китайская", highlights: "лапша, рис, супы и закуски", url: "https://chiho.ru/", checked_on: "2026-12-17", scope: "network" },
  { cuisine_keys: [], aliases: ["Кофемания", "Coffeemania"], label: "Специализация", cuisine: "кофейня-ресторан", highlights: "кофе, завтраки, десерты", url: "https://coffeemania.ru/menu", checked_on: "2026-12-17", scope: "network" },
];

const norm = (value: string) => value.normalize("NFKC").toLowerCase().replace(/ё/g, "е").replace(/[®™«»“”"']/g, "").replace(/\s+/g, " ").trim();
const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Не угадываем кухню по названию. Только явные проверенные соответствия. */
export interface MenuVenue { id?: unknown; name?: unknown; city?: unknown; maps_url?: unknown; kind?: unknown; category?: unknown; }
export function venueMenu(venue: MenuVenue): VenueMenu | null {
  if (typeof venue?.name !== "string" || (venue.city != null && venue.city !== "Москва")) return null;
  const name = norm(venue.name);
  const profile = MENU_PROFILES.find(p => p.aliases.some(alias => norm(alias) === name) || (p.surf && /^surf coffee [xх×] .+$/u.test(name)));
  const record = Object.hasOwn(MENU_CATALOG, String(venue.id)) ? MENU_CATALOG[String(venue.id)] : undefined;
  const mapId = typeof venue.maps_url === "string" ? venue.maps_url.match(/\/maps\/org\/(?:[^/]+\/)?(\d+)/)?.[1] : undefined;
  // Both name and the exact venue URL must agree. Fixture IDs or another branch never inherit data.
  if (record && norm(record.n) === name && (!record.y || mapId === record.y)) {
    const diets = (record.d ?? []).filter(isDietKey);
    const keys = record.c.filter(isCuisineKey);
    const names = keys.map(k => CUISINES[k]);
    const summary = names.slice(0, 3).map(x => x.toLowerCase()).join(", ") + (names.length > 3 ? " и др." : "");
    const source = typeof venue.maps_url === "string" ? venue.maps_url.split("?")[0].replace(/\/?$/, "/") + "menu/" : undefined;
    if ((record.q === "unpublished" || record.q === "limited") && profile) {
      const { aliases: _aliases, surf: _surf, ...menu } = profile;
      const actualKeys = keys.length ? keys : [...menu.cuisine_keys];
      return { ...menu, cuisine: summary || menu.cuisine, cuisine_keys: actualKeys, cuisine_names: actualKeys.map(k=>CUISINES[k]), diet_keys: diets, status: "network", kitchen: record.k, source_url: menu.url, browse_kind: record.b };
    }
    return { label: keys.length ? "Кухня" : "Специализация", cuisine: summary || (record.b === "coffee" ? "кофе и напитки" : ""), highlights: record.h,
      cuisine_keys: keys, cuisine_names: names, diet_keys: diets, scope: "venue", url: record.u || source || mapsMenuSearch(venue.name), source_url: source,
      checked_on: CATALOG_DATE, status: record.q as VenueMenu["status"], kitchen: record.k, browse_kind: record.b };
  }
  if (profile) {
    const { aliases: _aliases, surf: _surf, ...menu } = profile;
    return { ...menu, cuisine_keys: [...menu.cuisine_keys], cuisine_names: menu.cuisine_keys.map(k=>CUISINES[k]), diet_keys: [], status: "network", kitchen: menu.cuisine_keys.length > 0 };
  }
  // No invented dishes: every real card has a useful source link and an explicit unpublished state.
  if (venue.id != null || venue.category || venue.maps_url) {
    const source = typeof venue.maps_url === "string" && /^https:\/\//.test(venue.maps_url) ? venue.maps_url.split("?")[0].replace(/\/?$/, "/") + "menu/" : mapsMenuSearch(venue.name);
    return { label: "Специализация", cuisine: "", highlights: "краткое меню пока не добавлено", cuisine_keys: [], cuisine_names: [], diet_keys: [], url: source, source_url: source,
      checked_on: CATALOG_DATE, scope: "venue", status: "unpublished", kitchen: false };
  }
  return null;
}

const mapsMenuSearch = (name: string) => "https://yandex.ru/maps/?text=" + encodeURIComponent(name + " Москва меню");

/** Separate full cafes from coffee shops without changing the original database category. */
export function browseKind(venue: MenuVenue): string {
  const menu = venueMenu(venue);
  return menu?.browse_kind || (venue.kind === "coffee" && menu?.kitchen ? "cafe" : String(venue.kind ?? ""));
}
export const matchesVenueKind = (venue: MenuVenue, kind: unknown) => !kind || browseKind(venue) === kind;

/** Не присваиваем кухню кофейне или неизвестному месту по категории/названию. */
export function matchesCuisine(venue: MenuVenue, key: CuisineKey): boolean {
  return venueMenu(venue)?.cuisine_keys.includes(key) ?? false;
}

/** Наличие явно отмеченных позиций, а не характеристика всего меню. Неизвестное не означает «нет». */
export function matchesDiet(venue: MenuVenue, key: DietKey): boolean {
  const keys = venueMenu(venue)?.diet_keys ?? [];
  return keys.includes(key) || (key === "vegetarian" && keys.includes("vegan"));
}
export const dietNote = (menu: VenueMenu | null, diet?: DietKey | null) => {
  const keys = menu?.diet_keys ?? [];
  const key = diet && (keys.includes(diet) || (diet === "vegetarian" && keys.includes("vegan"))) ? diet
    : keys.includes("vegan") ? "vegan" : keys.includes("vegetarian") ? "vegetarian" : null;
  return key === "vegan" ? "🌱 Есть веганские позиции" : key === "vegetarian" ? "🌱 Есть вегетарианские позиции" : "";
};

/** Кухня и меню; подтверждённые позиции — отдельной строкой после меню. */
export function menuLines(menu: VenueMenu | null, diet?: DietKey | null): string {
  if (!menu) return "";
  const prefix = menu.status === "limited" ? "По карточке" : menu.status === "not_food" ? "Формат" : menu.status === "unpublished" ? "Меню" : menu.scope === "network" ? "В меню сети" : "В меню";
  const note = dietNote(menu, diet);
  return (menu.cuisine ? `${menu.label}: <b>${escape(menu.cuisine)}</b>\n` : "") + `${prefix}: ${escape(menu.highlights)}\n` + (note ? `${note}\n` : "");
}

export const menuLinkLabel = (menu: VenueMenu) => menu.status === "unpublished" ? "Проверить меню" : menu.status === "not_food" ? "Карточка места" : menu.scope === "network" ? "Меню сети" : "Открыть меню";
