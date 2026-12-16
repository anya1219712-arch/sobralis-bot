import assert from "node:assert/strict";
import { MENU_PROFILES, venueMenu, menuLines } from "../supabase/functions/sobralis/venue-menu.ts";

let count = 0;
function test(name: string, fn: () => void) { fn(); count++; console.log(`✅ меню: ${name}`); }
test("явная кухня ресторана", () => assert.equal(venueMenu({ name: "Вилла Паста" })?.cuisine, "итальянская и европейская"));
test("грузинская кухня и краткое меню", () => assert.match(venueMenu({ name: "Джонджоли" })!.highlights, /хинкали/));
test("напитки кофейни не названы национальной кухней", () => assert.equal(venueMenu({ name: "Surf Coffee" })?.label, "Специализация"));
test("регистр и внешние пробелы", () => assert.equal(venueMenu({ name: "  SURF   coffee  " })?.url, "https://surfmenu.ru/"));
test("именованный спот Surf", () => assert.equal(venueMenu({ name: "Surf Coffee x Flow" })?.scope, "network"));
test("русская х в споте Surf", () => assert.ok(venueMenu({ name: "Surf Coffee х Flow" })));
test("несвязанные похожие названия не совпадают", () => assert.equal(venueMenu({ name: "Frank's Other Restaurant" }), null));
test("другой проект той же группы не получает чужое меню", () => assert.equal(venueMenu({ name: "Кофемания Bez Tarelok" }), null));
test("неизвестное место не получает вымышленную кухню", () => assert.equal(venueMenu({ name: "Незнакомое кафе" }), null));
test("кухня не выводится из произвольного имени", () => assert.equal(venueMenu({ name: "Итальянские встречи" }), null));
test("другой город не получает московские сведения", () => assert.equal(venueMenu({ name: "Джонджоли", city: "Казань" }), null));
test("пустые и неверные данные безопасны", () => { for (const name of [undefined, null, 123, ""]) assert.equal(venueMenu({ name }), null); });
test("старое место без полей меню даёт пустую добавку", () => assert.equal(menuLines(null), ""));
test("меню сети явно обозначено", () => assert.match(menuLines(venueMenu({ name: "Чихо" })), /В меню сети:/));
test("меню конкретного заведения обозначено отдельно", () => assert.match(menuLines(venueMenu({ name: "Casa Agave" })), /В меню:/));
test("строго две короткие строки", () => { for (const p of MENU_PROFILES) { const text = menuLines(p); assert.equal(text.trim().split("\n").length, 2); assert.ok(text.length < 230); } });
test("каждый профиль имеет источник HTTPS и дату", () => { for (const p of MENU_PROFILES) { assert.equal(new URL(p.url).protocol, "https:"); assert.match(p.checked_on, /^\d{4}-\d{2}-\d{2}$/); assert.ok(p.aliases.length); } });
test("сводка не обещает цены и диетические гарантии", () => { for (const p of MENU_PROFILES) assert.doesNotMatch(menuLines(p), /₽|без аллергенов|гарантирован/i); });
test("данные не меняются при многократном обращении", () => { const before = JSON.stringify(MENU_PROFILES); for (let i=0;i<10;i++) menuLines(venueMenu({ name: "Surf Coffee" })); assert.equal(JSON.stringify(MENU_PROFILES), before); });
test("результат не открывает запись каталога для изменения", () => { const v = venueMenu({ name: "Чихо" })!; v.cuisine="changed"; assert.equal(venueMenu({ name: "Чихо" })?.cuisine,"китайская"); });
test("HTML экранируется", () => { const m={...venueMenu({name:"Чихо"})!,cuisine:'<script>&"',highlights:'<b>test</b>'};const t=menuLines(m);assert.doesNotMatch(t,/<script>|<b>test/);assert.match(t,/&lt;script&gt;&amp;&quot;/); });
console.log(`\n${count} проверка меню: успешно`);
