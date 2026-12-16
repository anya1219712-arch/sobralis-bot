import { Bot, handleRequest } from "../supabase/functions/sobralis/bot.ts";

// Настоящие PostgreSQL и Bot.showCarousel; Telegram имитируется общим сквозным стендом.
export async function runMenuChecks(sql: any, bot: Bot, out: any[], check: (name: string, ok: boolean, extra?: unknown) => void) {
  const gid=-90817;
  await sql`insert into chats (id, title, is_test) values (${gid}, 'Проверка меню', true) on conflict (id) do nothing`;
  await sql`update chats set budget_v2=false where id=${gid}`;
  const r=await bot.startPlan(gid,{id:90817,first_name:'Тест'},'Кухня и меню');
  const [v]=await sql`select * from venues where name='Surf Coffee' and is_active limit 1`;
  await sql`update rounds set place=${sql.json({mentioned:[{id:v.id}],kind:'coffee'})} where id=${r.id}`;
  const before=JSON.stringify((await sql`select proposed_slots, picked_slot, confirmed_slot, status from rounds where id=${r.id}`)[0]);
  await bot.showCarousel(r.id,0,null);
  const card=[...out].reverse().find(x=>x.method==='sendMessage');
  check('меню: специализация и напитки видны в карточке',/Специализация: <b>кофе и напитки<\/b>/.test(card.text)&&/В меню: [^\n]*кофе/.test(card.text),card.text);
  check('меню: источник конкретного филиала в режиме прежнего бюджета',card.text.includes(`href="${String(v.maps_url).replace(/\/?$/, '/')}menu/">Открыть меню</a>`));
  check('меню: маршрут, фото, листание и типы мест сохранены',/Маршрут/.test(card.text)&&card.link_preview_options?.url===v.photo_url&&card.reply_markup.inline_keyboard[0].length===3&&card.reply_markup.inline_keyboard.flat().some((b:any)=>b.callback_data===`vk:${r.id}:bar`));
  await bot.showCarousel(r.id,0,card.message_id??777);
  check('меню: повтор обновляет существующее сообщение',out.at(-1)?.method==='editMessageText');
  const after=JSON.stringify((await sql`select proposed_slots, picked_slot, confirmed_slot, status from rounds where id=${r.id}`)[0]);
  check('меню: время и состояние встречи не изменены',before===after);
  const response=await handleRequest(new Request('https://test/sobralis/venues'),bot);
  const rows=await response.json();
  const known=rows.find((x:any)=>x.id===v.id);
  check('меню: API добавляет сведения к прежним данным',known?.name===v.name&&known?.metro===v.metro&&known?.maps_url===v.maps_url&&known?.menu_info?.status==='published'&&known?.menu_info?.url.startsWith(v.maps_url));
  check('меню: неизвестные места явно обозначены без придуманных блюд',rows.some((x:any)=>x.menu_info?.status==='unpublished'&&x.menu_info.highlights==='краткое меню пока не добавлено'&&x.menu_info.cuisine_keys.length===0));
  await sql`update chats set budget_v2=true where id=${gid}`;
  await bot.showCarousel(r.id,0,null);
  const modern=[...out].reverse().find(x=>x.method==='sendMessage');
  check('меню: сведения доступны с новой логикой бюджета',modern.text.includes('В меню:')&&modern.text.includes('menu/'));
}
