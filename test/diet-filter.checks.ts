import { Bot, handleRequest } from "../supabase/functions/sobralis/bot.ts";
import { MENU_CATALOG, type CatalogEntry } from "../supabase/functions/sobralis/venue-menu-catalog.ts";

/** Настоящий PostgreSQL, обработчики бота и проверенные записи каталога; Telegram имитируется. */
export async function runDietFilterChecks(sql:any,bot:Bot,out:any[],check:(name:string,ok:boolean,extra?:unknown)=>void) {
  const gid=-90819,uid=90819;
  await sql`insert into chats(id,title,is_test,budget_v2) values(${gid},'Позиции меню: проверки',true,false) on conflict(id) do nothing`;
  const r=await bot.startPlan(gid,{id:uid,first_name:'Тест меню'},'Фильтр позиций');
  const existing=new Set((await sql`select id from venues`).map((v:any)=>String(v.id)));
  const choose=(pred:(v:CatalogEntry)=>boolean)=>Object.entries(MENU_CATALOG).find(([id,v])=>Number(id)>1000&&!existing.has(id)&&pred(v))!;
  const vegan=choose(v=>v.b==='restaurant'&&!!v.d?.includes('vegan')&&v.c.includes('european'));
  const vegetarian=choose(v=>v.b==='restaurant'&&!!v.d?.includes('vegetarian')&&!v.d.includes('vegan')&&v.c.includes('european'));
  const coffee=choose(v=>v.b==='coffee'&&!!v.d?.includes('vegan'));
  const fixture=async([id,v]:[string,CatalogEntry],price:number)=>{
    existing.add(id);
    await sql`insert into venues(id,city,name,address,metro,formats,vibes,description,source_title,source_url,source_date,kind,maps_url,lat,lng,price_level)
      values(${Number(id)},'Москва',${v.n},'Учебный адрес','Китай-город','{friends}','{cozy}','Учебная карточка','Проверка','https://example.org','2026-12-17',${v.b},${`https://yandex.ru/maps/org/venue/${v.y}/`},55.757,37.631,${price})`;
    return Number(id);
  };
  const a=await fixture(vegan,3),b=await fixture(vegetarian,1),c=await fixture(coffee,1);
  const [un]=await sql`insert into venues(city,name,address,metro,formats,vibes,description,source_title,source_url,source_date,kind,lat,lng,price_level)
    values('Москва','Неизвестный состав меню','Учебный адрес','Китай-город','{friends}','{cozy}','Учебная карточка','Проверка','https://example.org','2026-12-17','restaurant',55.757,37.631,1) returning id`;
  const save=async(p:any)=>sql`update rounds set place=${sql.json(p)} where id=${r.id}`;
  const state=async()=> (await sql`select * from rounds where id=${r.id}`)[0];
  const latest=(method='sendMessage')=>[...out].reverse().find(x=>x.method===method);
  const press=async(action:string,user=uid,chat=gid)=>{const car=await bot.session(`car:${r.id}`);return bot.onCallback({id:'diet-test',data:`${action.split(':')[0]}:${r.id}:${action.split(':')[1]}`,from:{id:user,first_name:'Тест'},message:{message_id:car?.id??55,chat:{id:chat}}});};
  const strict=await bot.candidates(r.id,{kind:'restaurant',diet:'vegan'});
  check('позиции: веганский фильтр исключает вегетарианское и неизвестное',strict.includes(a)&&!strict.includes(b)&&!strict.includes(un.id)&&!strict.includes(c));
  const broader=await bot.candidates(r.id,{kind:'restaurant',diet:'vegetarian'});
  check('позиции: вегетарианский фильтр включает веганское',broader.includes(a)&&broader.includes(b)&&!broader.includes(un.id));
  check('позиции: диета сочетается с кухней',(await bot.candidates(r.id,{kind:'restaurant',cuisine:'european',diet:'vegan'})).includes(a));
  check('позиции: диета учитывает бюджет',!(await bot.candidates(r.id,{kind:'restaurant',diet:'vegan',price:1})).includes(a));
  check('позиции: доступны веганские позиции кофеен',(await bot.candidates(r.id,{kind:'coffee',diet:'vegan'})).includes(c));
  check('позиции: диета передаётся по ссылке из бота',new URL(bot.placesLink({kind:'coffee',diet:'vegan'},1)).searchParams.get('diet')==='vegan');
  check('позиции: неверное значение в ссылку не попадает',!new URL(bot.placesLink({diet:'constructor'})).searchParams.has('diet'));
  await save({kind:'coffee'});await bot.showCarousel(r.id,0,null);
  check('позиции: кнопка меню есть у кофеен',latest().reply_markup.inline_keyboard.flat().some((x:any)=>x.callback_data===`df:${r.id}:open`));
  await press('df:open');
  check('позиции: панель объясняет наличие, а не весь ресторан',/наличие явно отмеченных позиций/.test(latest('editMessageText').text));
  await save({kind:'restaurant',cuisine:'european'});await bot.showCarousel(r.id,0,null);
  const before=JSON.stringify((await state()).picked_slot);
  await press('df:vegan');
  check('позиции: участник выбирает фильтр',(await state()).place.diet==='vegan');
  check('позиции: кухня и время сохранены',(await state()).place.cuisine==='european'&&JSON.stringify((await state()).picked_slot)===before);
  const snapshot=JSON.stringify((await state()).place);
  await press('df:vegetarian',-1);check('позиции: посторонний не меняет подборку',JSON.stringify((await state()).place)===snapshot);
  await press('df:vegetarian',uid,-999);check('позиции: чужой чат отклонён',JSON.stringify((await state()).place)===snapshot);
  await press('df:constructor');check('позиции: неверный ключ отклонён',JSON.stringify((await state()).place)===snapshot);
  await press('df:all');check('позиции: сброс сохраняет кухню',(await state()).place.diet===null&&(await state()).place.cuisine==='european');
  await save({kind:'restaurant',diet:'vegan',price:1});await bot.showCarousel(r.id,0,null);
  check('позиции: пустая выдача имеет рабочую кнопку сброса',/не нашлось/.test(latest().text)&&latest().reply_markup.inline_keyboard.flat().some((x:any)=>x.callback_data===`df:${r.id}:all`));
  const slot={dow:6,start:1080,end:1170,who:[uid],total:1};
  await sql`update rounds set picked_slot=${sql.json(slot)} where id=${r.id}`;
  await save({kind:'restaurant'});await bot.placePoll(r.id);await bot.showCarousel(r.id,0,null);
  await sql`insert into votes(round_id,user_id,name,kind,option,is_test) values(${r.id},${uid},'Тест','time','saved-time',true),(${r.id},${uid},'Тест','place',${String(un.id)},true) on conflict do nothing`;
  const oldPoll=(await state()).place.ppoll.id;
  await press('df:vegan');
  check('позиции: смена фильтра сначала требует подтверждения',(await state()).place.ppoll.id===oldPoll&&/переголосовать/.test(latest('editMessageText').text));
  check('позиции: до подтверждения голоса сохранены',(await sql`select 1 from votes where round_id=${r.id} and kind='place'`).length===1);
  await press('da:vegan');const changed=await state();
  check('позиции: новый опрос содержит только нужные места',changed.place.ppoll.id!==oldPoll&&changed.place.ppoll.opts.includes(String(a))&&!changed.place.ppoll.opts.includes(String(b))&&!changed.place.ppoll.opts.includes(String(un.id)));
  check('позиции: время и голоса за время сохранены',changed.picked_slot.start===slot.start&&changed.picked_slot.end===slot.end&&(await sql`select 1 from votes where round_id=${r.id} and kind='time' and option='saved-time'`).length===1);
  check('позиции: голоса за место сброшены после подтверждения',(await sql`select 1 from votes where round_id=${r.id} and kind='place'`).length===0);
  await press('df:vegan');check('позиции: повтор не создаёт ещё один опрос',(await state()).place.ppoll.id===changed.place.ppoll.id);
  const api=await (await handleRequest(new Request('https://test/sobralis/venues'),bot)).json();
  check('позиции: API сохраняет тип, меню и новые отметки',api.find((v:any)=>v.id===a)?.menu_info?.diet_keys?.includes('vegan')&&api.find((v:any)=>v.id===c)?.browse_kind==='coffee');
  // Учебные отзывы существуют только в этой временной тестовой БД.
  await sql`insert into reviews(round_id,venue_id,chat_id,user_id,name,place_score,is_test) values(${r.id},${a},${gid},${uid+10},'Тест',4,false),(${r.id},${un.id},${gid},${uid+11},'Тест',5,false)`;
  const top=await bot.candidates(r.id,{kind:'top',diet:'vegan'});
  check('позиции: фильтр работает в рейтинге пользователей',top.includes(a)&&!top.includes(un.id));
  const noise=await sql`insert into venues(city,name,address,metro,formats,vibes,description,source_title,source_url,source_date,kind,lat,lng,price_level)
    select 'Москва','Учебное место без отметок '||i,'Учебный адрес','Китай-город','{friends}','{cozy}','Учебная карточка','Проверка','https://example.org','2026-12-17'::date,'restaurant',55.757,37.631,1 from generate_series(1,151) i returning id`;
  await sql`insert into reviews(round_id,venue_id,chat_id,user_id,name,place_score,is_test)
    select ${r.id},id,${gid},${uid+1000}+row_number() over(),'Тест',5,false from venues where id in ${sql(noise.map((v:any)=>v.id))}`;
  const initial=await bot.candidates(r.id,{kind:'restaurant'});
  check('позиции: подходящее место бывает за пределами первых 150',initial.length===150&&!initial.includes(a));
  check('позиции: фильтр доступен за пределами обычной подборки',(await bot.dietChoices(r.id,{kind:'restaurant'})).some(x=>x[0]==='vegan'&&x[2]>0));
  await sql`update rounds set status='confirmed' where id=${r.id}`;
  const frozen=JSON.stringify((await state()).place);await press('da:vegetarian');
  check('позиции: назначенная встреча защищена',JSON.stringify((await state()).place)===frozen);
}
