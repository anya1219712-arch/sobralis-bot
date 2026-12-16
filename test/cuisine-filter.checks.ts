import { Bot } from "../supabase/functions/sobralis/bot.ts";

export async function runCuisineFilterChecks(sql:any,bot:Bot,out:any[],check:(name:string,ok:boolean,extra?:unknown)=>void) {
  const gid=-90818, uid=90818;
  await sql`insert into chats(id,title,is_test,budget_v2) values(${gid},'Кухня: проверки',true,false) on conflict(id) do nothing`;
  const r=await bot.startPlan(gid,{id:uid,first_name:'Тест кухни'},'Фильтр кухни');
  const fixture = async(name:string,kind:string,price:number) => (await sql`insert into venues(city,name,address,metro,formats,vibes,description,source_title,source_url,source_date,kind,lat,lng,price_level)
    values('Москва',${name},'Учебный адрес','Китай-город','{friends}','{cozy}','Учебная карточка','Проверка','https://example.org','2026-12-17',${kind},55.757,37.631,${price}) returning id`)[0].id;
  const italian=await fixture('Вилла Паста','restaurant',3), georgian=await fixture('Джонджоли','restaurant',1), unknown=await fixture('Ресторан без проверенной кухни','restaurant',1);
  const coffee=await fixture('Дринкит','coffee',1), surf=await fixture('Surf Coffee','coffee',1), bar=await fixture('Casa Agave','bar',2);
  const save=async(p:any)=>sql`update rounds set place=${sql.json(p)} where id=${r.id}`;
  const state=async()=> (await sql`select * from rounds where id=${r.id}`)[0];
  const latest=(method='sendMessage')=>[...out].reverse().find(x=>x.method===method);
  const hasCuisine=(card:any)=>card?.reply_markup?.inline_keyboard.flat().some((x:any)=>x.callback_data===`cu:${r.id}:open`);
  const press=async(action:string,user=uid,chat=gid)=> {const c=await bot.session(`car:${r.id}`);return bot.onCallback({id:'cuisine-test',data:`${action.split(':')[0]}:${r.id}:${action.split(':')[1]}`,from:{id:user,first_name:'Тест'},message:{message_id:c?.id??55,chat:{id:chat}}});};
  await save({kind:'coffee',mentioned:[{id:surf}]});await bot.showCarousel(r.id,0,null);
  check('кухня: у кофеен нет кнопки фильтра',!hasCuisine(latest()));
  check('кухня: у кофеен нет списка кухонь',(await bot.cuisineChoices(r.id,{kind:'coffee'})).length===0);
  await save({kind:'restaurant'});await bot.showCarousel(r.id,0,null);
  check('кухня: у ресторанов появляется кнопка',hasCuisine(latest()));
  check('кухня: бар с подтверждённой едой предлагает мексиканскую',(await bot.cuisineChoices(r.id,{kind:'bar'})).some(x=>x[0]==='mexican'));
  const strict=await bot.candidates(r.id,{kind:'restaurant',cuisine:'italian',mentioned:[{id:unknown}]});
  check('кухня: строгая выдача включает нужное место и исключает неподтверждённое',strict.includes(italian)&&!strict.includes(unknown)&&!strict.includes(georgian)&&!strict.includes(coffee));
  check('кухня: устаревший фильтр не скрывает кофейни',(await bot.candidates(r.id,{kind:'coffee',cuisine:'italian'})).includes(coffee));
  check('кухня: фильтр передаётся на сайт',new URL(bot.placesLink({kind:'restaurant',cuisine:'italian'},2)).searchParams.get('cuisine')==='italian');
  check('кухня: в ссылке кофеен нет фильтра',!new URL(bot.placesLink({kind:'coffee',cuisine:'italian'})).searchParams.has('cuisine'));
  const before=JSON.stringify((await state()).picked_slot);
  await press('cu:georgian');
  check('кухня: участник выбирает кухню',(await state()).place.cuisine==='georgian');
  check('кухня: выбор не меняет время',JSON.stringify((await state()).picked_slot)===before);
  const snap=JSON.stringify((await state()).place);await press('cu:italian',-1);
  check('кухня: посторонний не меняет подборку',JSON.stringify((await state()).place)===snap);
  await press('cu:italian',uid,-999);check('кухня: кнопка из чужого чата отклонена',JSON.stringify((await state()).place)===snap);
  await press('cu:constructor');check('кухня: неверный ключ не сохраняется',JSON.stringify((await state()).place)===snap);
  await press('cu:all');check('кухня: сброс возвращает неподтверждённые места',(await bot.candidates(r.id,(await state()).place)).includes(unknown));
  await save({kind:'restaurant',cuisine:'italian',price:1});await bot.showCarousel(r.id,0,null);
  check('кухня: пустой результат даёт сброс вместо ошибки',/не нашлось/.test(latest().text)&&latest().reply_markup.inline_keyboard.flat().some((b:any)=>b.callback_data===`cu:${r.id}:all`));
  await save({kind:'restaurant',cuisine:'italian'});await press('vk:coffee');
  check('кухня: смена типа на кофейни сбрасывает кухню',!(await state()).place.cuisine&&!hasCuisine(latest('editMessageText')));
  // Общий опрос: смена кухни требует явного подтверждения, время и голоса за время сохраняются.
  const slot={dow:6,start:1080,end:1170,who:[uid],total:1};
  await sql`update rounds set picked_slot=${sql.json(slot)} where id=${r.id}`;
  await save({kind:'restaurant'});await bot.placePoll(r.id);await bot.showCarousel(r.id,0,null);
  await sql`insert into votes(round_id,user_id,name,kind,option,is_test) values(${r.id},${uid},'Тест','time','saved-time',true),(${r.id},${uid},'Тест','place',${String(unknown)},true) on conflict do nothing`;
  const oldPoll=(await state()).place.ppoll.id;
  await press('cu:italian');
  check('кухня: до подтверждения опрос и голоса сохранены',(await state()).place.ppoll.id===oldPoll&&(await sql`select 1 from votes where round_id=${r.id} and kind='place'`).length===1);
  check('кухня: предупреждение о переголосовании видно',/переголосовать/.test(latest('editMessageText').text));
  await press('ca:italian');
  const changed=await state();
  check('кухня: подтверждение обновляет опрос на нужные места',changed.place.ppoll.id!==oldPoll&&changed.place.ppoll.opts.includes(String(italian))&&!changed.place.ppoll.opts.includes(String(unknown)));
  check('кухня: время и его голоса сохраняются при обновлении',changed.picked_slot.start===slot.start&&changed.picked_slot.end===slot.end&&changed.picked_slot.dow===slot.dow&&(await sql`select 1 from votes where round_id=${r.id} and kind='time' and option='saved-time'`).length===1);
  check('кухня: голос за место сброшен после предупреждения',(await sql`select 1 from votes where round_id=${r.id} and kind='place'`).length===0);
  const chosen=changed.place.ppoll.id;await press('cu:italian');
  check('кухня: повтор той же кухни не создаёт новый опрос',(await state()).place.ppoll.id===chosen);
  await sql`update rounds set status='confirmed' where id=${r.id}`;const frozen=JSON.stringify((await state()).place);await press('ca:georgian');
  check('кухня: назначенную встречу фильтр не меняет',JSON.stringify((await state()).place)===frozen);
  const original=bot.cuisineChoices.bind(bot);
  try {
    bot.cuisineChoices=async()=>Array.from({length:24},(_,i)=>[`cuisine_${i}`,`Кухня ${i}`,24-i] as [string,string,number]);
    await bot.cuisineMenu(r.id,null,1);
    const panel=latest(), buttons=panel.reply_markup.inline_keyboard.flat();
    check('кухня: длинный список разбит на страницы',buttons.some((b:any)=>b.text==='2 / 3')&&buttons.some((b:any)=>b.callback_data===`cu:${r.id}:cuisine_10`)&&!buttons.some((b:any)=>b.callback_data===`cu:${r.id}:cuisine_0`));
    check('кухня: список остаётся компактным и имеет сброс',panel.reply_markup.inline_keyboard.length<=8&&buttons.every((b:any)=>Buffer.byteLength(b.callback_data)<=64)&&buttons.some((b:any)=>b.callback_data===`cu:${r.id}:all`));
  } finally { bot.cuisineChoices=original; }
}
