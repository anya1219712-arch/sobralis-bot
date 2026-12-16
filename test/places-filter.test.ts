import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Выполняем фактический script страницы. DOM-заглушка нужна только для кнопок и текста.
const source=readFileSync(new URL('../docs/places.html',import.meta.url),'utf8').match(/<script>([\s\S]*?)<\/script>/)![1];
const rows=[
 {name:'Вилла Паста',kind:'restaurant',price_level:3,menu_info:{diet_keys:['vegetarian','vegan'],cuisine_keys:['italian','european'],label:'Кухня',cuisine:'итальянская и европейская',highlights:'паста, пицца',url:'https://villa-pasta.ru/menu'}},
 {name:'Джонджоли',kind:'restaurant',price_level:1,menu_info:{cuisine_keys:['georgian'],label:'Кухня',cuisine:'грузинская',highlights:'хинкали, хачапури',url:'https://ch1ef.ru/restaurants'}},
 {name:'Ресторан без данных',kind:'restaurant',price_level:1},
 {name:'Surf Coffee',kind:'coffee',price_level:1,menu_info:{diet_keys:['vegetarian','vegan'],cuisine_keys:[],label:'Специализация',cuisine:'кофе',highlights:'напитки',url:'https://surfmenu.ru/'}},
 {name:'Дринкит',kind:'coffee',price_level:1},
 {name:'Casa Agave',kind:'bar',price_level:2,menu_info:{cuisine_keys:['mexican'],label:'Кухня',cuisine:'мексиканская',highlights:'тако, начос',url:'https://casa-agave.ru/menu/'}},
 {name:'Кафе с едой',kind:'coffee',browse_kind:'cafe',price_level:1,menu_info:{diet_keys:['vegetarian'],cuisine_keys:['russian'],cuisine_names:['Русская'],label:'Кухня',cuisine:'русская',highlights:'супы, салаты',url:'https://example.org/menu'}}
].map((v,i)=>({...v,id:i+1,rating_n:0,ya_reviews:0,metro:'Тест',origin:'yandex'}));
function page(search=''){
 const els=new Map<string,any>();
 const el=(id:string)=>{if(!els.has(id))els.set(id,{innerHTML:'',textContent:'',hidden:true,querySelectorAll(){return this.buttons=this.innerHTML.includes('<button')?[...this.innerHTML.matchAll(/data-k="([^"]*)"/g)].map((m:any)=>({dataset:{k:m[1]},onclick:null})):[];}});return els.get(id);};
 const ctx=vm.createContext({document:{getElementById:el},location:{search},URLSearchParams,fetch:()=>Promise.resolve({json:()=>Promise.resolve(rows)}),console});
 vm.runInContext(source,ctx);return {el,ctx,choose(id:string,key:string){if(id==='cuisines'||id==='diets'){assert.ok(el(id).innerHTML.includes(`value="${key}"`));el(id).value=key;el(id).onchange();return;}const b=el(id).buttons.find((b:any)=>b.dataset.k===key);assert.ok(b,`Missing ${id}:${key}`);b.onclick();}};
}
const flush=()=>new Promise(r=>setImmediate(r));
let n=0;function check(name:string,fn:()=>void){fn();n++;console.log('✅ страница: '+name);}
const p=page();await flush();
check('в общей выдаче кухни скрыты',()=>assert.ok(p.el('cuisine-filter').hidden));
p.choose('kinds','coffee');
check('Surf и Дринкит без фильтра кухни',()=>{assert.ok(p.el('cuisine-filter').hidden);assert.match(p.el('grid').innerHTML,/Surf Coffee/);assert.match(p.el('grid').innerHTML,/Дринкит/);});
p.choose('kinds','restaurant');
check('рестораны показывают только известные кухни',()=>{assert.equal(p.el('cuisine-filter').hidden,false);assert.match(p.el('cuisines').innerHTML,/Итальянская/);assert.doesNotMatch(p.el('cuisines').innerHTML,/Мексиканская/);});
p.choose('cuisines','italian');
check('выбранная кухня исключает неизвестные рестораны',()=>{assert.match(p.el('grid').innerHTML,/Вилла Паста/);assert.doesNotMatch(p.el('grid').innerHTML,/Джонджоли|Ресторан без данных|Surf/);});
p.choose('prices','1');
check('пустая комбинация сохраняет доступный сброс',()=>{assert.match(p.el('grid').innerHTML,/не нашлось/);assert.equal(p.el('cuisine-filter').hidden,false);assert.match(p.el('cuisines').innerHTML,/value=""/);});
p.choose('cuisines','');
check('сброс восстанавливает прежние места',()=>assert.match(p.el('grid').innerHTML,/Ресторан без данных/));
p.choose('kinds','coffee');
check('смена типа скрывает кухню и восстанавливает кофе',()=>{assert.ok(p.el('cuisine-filter').hidden);assert.match(p.el('grid').innerHTML,/Surf Coffee/);});
const linked=page('?kind=restaurant&cuisine=italian');await flush();
check('ссылка из бота сохраняет кухню',()=>{assert.match(linked.el('grid').innerHTML,/Вилла Паста/);assert.doesNotMatch(linked.el('grid').innerHTML,/Джонджоли/);});
const stale=page('?kind=coffee&cuisine=italian');await flush();
check('старая ссылка с кухней не скрывает кофейни',()=>{assert.ok(stale.el('cuisine-filter').hidden);assert.match(stale.el('grid').innerHTML,/Дринкит/);});
const invalid=page('?kind=restaurant&cuisine=constructor');await flush();
check('неверный параметр не ломает выдачу',()=>assert.match(invalid.el('grid').innerHTML,/Ресторан без данных/));
p.choose('kinds','cafe');
check('полноценные кафе отделены от кофеен',()=>{assert.match(p.el('grid').innerHTML,/Кафе с едой/);assert.doesNotMatch(p.el('grid').innerHTML,/Surf Coffee|Дринкит/);assert.equal(p.el('cuisine-filter').hidden,false);});
p.choose('cuisines','russian');
check('кухни из API доступны кафе',()=>assert.match(p.el('grid').innerHTML,/Кафе с едой/));
const dynamic=page('?kind=cafe&cuisine=russian');await flush();
check('новая кухня передаётся по ссылке',()=>{assert.match(dynamic.el('grid').innerHTML,/Кафе с едой/);assert.equal(dynamic.el('cuisines').value,'russian');});
const d=page('?diet=vegan');await flush();
check('веганский фильтр исключает неизвестные места',()=>{assert.match(d.el('grid').innerHTML,/Вилла Паста|Surf Coffee/);assert.doesNotMatch(d.el('grid').innerHTML,/Ресторан без данных|Дринкит|Кафе с едой/);});
d.choose('kinds','coffee');
check('кофейни с веганскими позициями доступны отдельно от кухни',()=>{assert.ok(d.el('cuisine-filter').hidden);assert.equal(d.el('diet-filter').hidden,false);assert.match(d.el('grid').innerHTML,/Surf Coffee/);assert.doesNotMatch(d.el('grid').innerHTML,/Дринкит/);});
d.choose('kinds','restaurant');d.choose('cuisines','italian');d.choose('prices','1');
check('пустая комбинация диеты, кухни и бюджета имеет сброс',()=>{assert.match(d.el('grid').innerHTML,/Любые позиции/);assert.equal(d.el('diet-filter').hidden,false);assert.match(d.el('diets').innerHTML,/value=""/);});
d.choose('diets','');d.choose('cuisines','');
check('сброс диеты и кухни сохраняет бюджет',()=>{assert.match(d.el('grid').innerHTML,/Ресторан без данных/);assert.doesNotMatch(d.el('grid').innerHTML,/Вилла Паста/);});
const veg=page('?diet=vegetarian');await flush();
check('вегетарианский фильтр включает веганские позиции',()=>{assert.match(veg.el('grid').innerHTML,/Вилла Паста/);assert.match(veg.el('grid').innerHTML,/Кафе с едой/);});
check('каждая карточка в вегетарианской выдаче подтверждает выбранный фильтр',()=>{const cards=veg.el('grid').innerHTML.match(/<article[\s\S]*?<\/article>/g)!;assert.ok(cards.length>0);for(const card of cards){assert.match(card,/<div class="diet-badge">🌱 Есть вегетарианские позиции<\/div>/);assert.doesNotMatch(card,/Есть веганские позиции/);assert.match(card,/В меню[^<]+<\/div>\s*<div class="diet-badge">/);}});
veg.choose('diets','vegan');
check('смена фильтра обновляет пометку во всех карточках',()=>{const cards=veg.el('grid').innerHTML.match(/<article[\s\S]*?<\/article>/g)!;assert.ok(cards.length>0);for(const card of cards){assert.match(card,/<div class="diet-badge">🌱 Есть веганские позиции<\/div>/);assert.doesNotMatch(card,/Есть вегетарианские позиции/);assert.match(card,/В меню[^<]+<\/div>\s*<div class="diet-badge">/);}});
const badDiet=page('?diet=constructor');await flush();
check('неверный параметр диеты игнорируется',()=>assert.match(badDiet.el('grid').innerHTML,/Ресторан без данных/));
const onlyVeg=page('?kind=cafe&diet=vegan');await flush();
check('вегетарианское кафе не выдаётся как веганское',()=>assert.doesNotMatch(onlyVeg.el('grid').innerHTML,/В меню: супы/));
console.log(`${n} проверок фильтра страницы: успешно`);
