import { parseAvailability, describe, findSlots } from "../supabase/functions/sobralis/parser.ts";
const cases = [
 "чт после 19, пт не могу","вт после 18","ср 12-15","как обычно","в будни после 19","выходные весь день",
 "любой день кроме среды","не смогу на этой неделе","с пн по ср вечером","пятница с 18:30 до 21","могу в среду в 19",
 "после 7","четверг или пятница вечером","в субботу утром, в воскресенье не могу","завтра после 20","пн, вт до 15",
 "не могу в пятницу","среда днем","вторник 10.00-14.00","может быть в четверг","привет","пас",
];
for (const c of cases) { const p = parseAvailability(c, 5); console.log(JSON.stringify(c).padEnd(42), p ? describe(p) : "— не понял"); }
const ppl = [
 {userId:1,name:"a",parsed:parseAvailability("чт после 19, пт не могу")!},
 {userId:2,name:"b",parsed:parseAvailability("в будни после 18")!},
 {userId:3,name:"c",parsed:parseAvailability("чт или вт вечером")!},
];
console.log(findSlots(ppl, 90, [5,6,7,1,2,3,4]));
for (const c of ["чт после 19 и пт после 20","четверг или пятница вечером","во вторник или в среду с 18 до 20","пн не могу а вт после 19"]) { const p = parseAvailability(c, 5); console.log(c.padEnd(40), p ? describe(p) : "—"); }
