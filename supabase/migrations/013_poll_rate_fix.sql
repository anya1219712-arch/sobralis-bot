-- Исправление метрики «Отметились в опросе» (обратная связь по ДЗ 2).
-- Было: в числитель попадали все участники раунда, включая тех, кто пропустил опрос и сразу проголосовал
-- за время кнопкой (так в автотесте получалось 88% вместо фактических 75%).
-- Стало: у участника есть источник via — poll (ответил в опросе) или vote (вошёл голосом за время/место);
-- в метрику идут только ответившие в опросе. Если вошедший голосом потом ответит в опросе, via станет poll.

alter table participants add column if not exists via text not null default 'poll' check (via in ('poll', 'vote'));

-- Участники, которые попали в раунд без ответа в опросе: голосовали, но события poll_vote от них нет.
update participants p set via = 'vote'
where exists (select 1 from votes v where v.round_id = p.round_id and v.user_id = p.user_id)
  and not exists (select 1 from events e where e.round_id = p.round_id and e.user_id = p.user_id and e.type = 'poll_vote');

create or replace function sobralis_metrics(include_test boolean default false)
returns jsonb
language sql
stable
as $$
with
r as (select * from rounds where include_test or not is_test),
m as (select * from meetings where (include_test or not is_test) and status <> 'draft'),
ev as (select * from events where include_test or not is_test),
part as (select * from participants where include_test or not is_test),
rc as (select * from r where status = 'confirmed'),

ttc as (select extract(epoch from (confirmed_at - created_at)) / 3600.0 as hours from rc),

poll as (
  select sum(v)::numeric as voters, sum(greatest(members_count - 1, 1))::numeric as members
  from (select r.id, r.members_count, (select count(*) from part p where p.round_id = r.id and p.via = 'poll') as v
        from r where r.members_count is not null) x
),

cov as (
  select count(*) filter (where exists (select 1 from responses x where x.round_id = p.round_id and x.user_id = p.user_id and x.confirmed)) as with_time,
         count(*) as total
  from part p join rc on rc.id = p.round_id
  where p.status = 'going'
),

ret as (
  select count(*) filter (where exists (select 1 from r r2 where r2.meeting_id = m.id and r2.number = 2 and r2.status = 'confirmed')) as repeated,
         count(*) as eligible
  from m
  where m.recurrence = 'weekly'
    and exists (select 1 from r r1 where r1.meeting_id = m.id and r1.number = 1 and r1.status = 'confirmed' and r1.event_at < now() - interval '1 day')
)

select jsonb_build_object(
  'generated_at', now(),
  'include_test', include_test,
  'metrics', jsonb_build_array(
    jsonb_build_object('id','time_to_confirm','title','Время до договорённости',
      'value', (select round(percentile_cont(0.5) within group (order by hours)::numeric, 1) from ttc),
      'unit','ч (медиана)', 'n', (select count(*) from ttc),
      'what','Сколько проходит от /plan до момента, когда встреча зафиксирована (выбраны время и место).',
      'how','Медиана (rounds.confirmed_at − rounds.created_at) по зафиксированным встречам.',
      'source','таблица rounds'),
    jsonb_build_object('id','poll_rate','title','Отметились в опросе',
      'value', (select round(100.0 * voters / nullif(members,0), 0) from poll),
      'unit','% участников чата', 'n', (select coalesce(members,0) from poll),
      'what','Какая часть чата отвечает на опрос «Кто идёт?» — от этого зависит, чьё время бот учитывает.',
      'how','Сумма ответивших в самом опросе «Кто идёт?» (participants.via = poll) ÷ сумма участников чата без бота (rounds.members_count − 1) по всем планированиям. Кто вошёл кнопкой голосования за время или место, не считается.',
      'source','таблицы participants и rounds'),
    jsonb_build_object('id','time_coverage','title','Бот понял, когда могут',
      'value', (select round(100.0 * with_time / nullif(total,0), 0) from cov),
      'unit','% идущих', 'n', (select total from cov),
      'what','Для какой доли участников («Иду») бот сам нашёл в переписке, когда они могут — без отдельных вопросов.',
      'how','Участники со статусом going, у которых есть ответ в responses ÷ все going в зафиксированных встречах.',
      'source','таблицы participants и responses'),
    jsonb_build_object('id','collects_per_meeting','title','Сводок до договорённости',
      'value', (select round(avg(collects)::numeric, 1) from rc),
      'unit','раз', 'n', (select count(*) from rc),
      'what','Сколько раз группа вызывала /collect, пока не договорилась. Меньше — значит, первая же сводка помогает.',
      'how','Среднее rounds.collects по зафиксированным встречам.',
      'source','таблица rounds'),
    jsonb_build_object('id','place_rate','title','Место выбрано ботом',
      'value', (select round(100.0 * count(*) filter (where place->>'chosen' is not null and place->>'chosen' <> 'none') / nullif(count(*),0), 0) from rc),
      'unit','%', 'n', (select count(*) from rc),
      'what','Как часто группа берёт место из подборки бота, а не решает сама.',
      'how','Зафиксированные встречи с выбранным местом из базы ÷ все зафиксированные встречи.',
      'source','таблица rounds (поле place)'),
    jsonb_build_object('id','weekly_repeat','title','Дошли до 2-й недели',
      'value', (select round(100.0 * repeated / nullif(eligible,0), 0) from ret),
      'unit','%', 'n', (select eligible from ret),
      'what','Сколько встреч с повтором «каждую неделю» договорились и на следующей неделе.',
      'how','Еженедельные встречи с зафиксированным планированием №2 ÷ еженедельные встречи, у которых первая встреча уже прошла.',
      'source','таблицы meetings и rounds')
  ),
  'counts', jsonb_build_object(
    'meetings', (select count(*) from m),
    'rounds', (select count(*) from r),
    'rounds_confirmed', (select count(*) from rc),
    'poll_votes', (select count(*) from part),
    'responses_confirmed', (select count(*) from responses x where x.confirmed and (include_test or not x.is_test)),
    'events_by_type', (select coalesce(jsonb_object_agg(type, c), '{}'::jsonb) from (select type, count(*) c from ev group by type) t)
  )
);
$$;
