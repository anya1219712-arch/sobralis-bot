-- Метрики «Собрались». Одна функция считает всё прямо из исходных таблиц.
-- Панель метрик вызывает её через бота; в SQL Editor можно проверить вручную:
--   select sobralis_metrics(false);   -- только реальные записи
--   select sobralis_metrics(true);    -- вместе с учебными (is_test)

create or replace function sobralis_metrics(include_test boolean default false)
returns jsonb
language sql
stable
as $$
with
r as (select * from rounds where include_test or not is_test),
m as (select * from meetings where (include_test or not is_test) and status <> 'draft'),
resp as (select * from responses where confirmed and (include_test or not is_test)),
ev as (select * from events where include_test or not is_test),

-- 1. Время от приглашения до подтверждённого времени встречи
ttc as (
  select extract(epoch from (confirmed_at - created_at)) / 3600.0 as hours
  from r where confirmed_at is not null
),

-- 2. Доля ответивших: участники раунда = все, кто хоть раз отвечал в этой встрече
--    в этом или прошлых раундах; ответившие = подтвердили ответ в этом раунде
part as (
  select r.id as round_id,
         (select count(distinct x.user_id) from resp x join rounds rr on rr.id = x.round_id
           where rr.meeting_id = r.meeting_id and rr.number <= r.number) as participants,
         (select count(*) from resp x where x.round_id = r.id) as answered
  from r
),

-- 3. Ответы, понятые с первой попытки (текстом, без «Исправить» и без кнопок)
parse as (
  select count(*) filter (where via = 'text' and attempts = 1) as first_try,
         count(*) filter (where via in ('text','buttons','llm'))  as typed_total
  from resp
),

-- 4. Напоминаний на раунд (среди раундов, где срок напоминания уже прошёл)
rem as (
  select (select count(*) from ev where type = 'reminder_sent') as reminders,
         (select count(*) from r where remind_at is not null and remind_at < now()) as rounds_due
),

-- 5. Повторяемость: еженедельные встречи, дошедшие до подтверждённого 2-го раунда,
--    среди тех, у кого с первого раунда прошло больше 7 дней
ret as (
  select count(*) filter (where exists (
            select 1 from r r2 where r2.meeting_id = m.id and r2.number = 2 and r2.status = 'confirmed')) as repeated,
         count(*) as eligible
  from m
  where m.recurrence = 'weekly'
    and exists (select 1 from r r1 where r1.meeting_id = m.id and r1.number = 1 and r1.created_at < now() - interval '7 days')
)

select jsonb_build_object(
  'generated_at', now(),
  'include_test', include_test,
  'metrics', jsonb_build_array(
    jsonb_build_object(
      'id','time_to_confirm',
      'title','Время до договорённости',
      'value', (select round(percentile_cont(0.5) within group (order by hours)::numeric, 1) from ttc),
      'unit','ч (медиана)',
      'n', (select count(*) from ttc),
      'what','Сколько проходит от приглашения бота в группе до момента, когда организатор подтвердил время.',
      'how','Медиана (rounds.confirmed_at − rounds.created_at) по подтверждённым раундам.',
      'source','таблица rounds'),
    jsonb_build_object(
      'id','response_rate',
      'title','Доля ответивших',
      'value', (select round(100.0 * sum(answered) / nullif(sum(participants),0), 0) from part),
      'unit','%',
      'n', (select coalesce(sum(participants),0) from part),
      'what','Какая часть участников встречи ответила боту в раунде.',
      'how','Сумма подтверждённых ответов ÷ сумма участников по раундам. Участник раунда — тот, кто отвечал в этой встрече в этом или прошлых раундах.',
      'source','таблицы responses (confirmed = true) и rounds'),
    jsonb_build_object(
      'id','parse_first_try',
      'title','Понял с первого раза',
      'value', (select round(100.0 * first_try / nullif(typed_total,0), 0) from parse),
      'unit','%',
      'n', (select typed_total from parse),
      'what','Как часто бот правильно понимает ответ обычным текстом без исправлений и кнопок.',
      'how','Ответы через текст с attempts = 1 ÷ все подтверждённые ответы (кроме «как в прошлый раз»).',
      'source','таблица responses (поля via, attempts)'),
    jsonb_build_object(
      'id','reminders_per_round',
      'title','Напоминаний на раунд',
      'value', (select round(reminders::numeric / nullif(rounds_due,0), 2) from rem),
      'unit','шт.',
      'n', (select rounds_due from rem),
      'what','Сколько раз боту приходится напоминать молчащим.',
      'how','Число событий reminder_sent ÷ число раундов, у которых наступило время напоминания.',
      'source','таблицы events и rounds'),
    jsonb_build_object(
      'id','weekly_repeat',
      'title','Дошли до 2-й недели',
      'value', (select round(100.0 * repeated / nullif(eligible,0), 0) from ret),
      'unit','%',
      'n', (select eligible from ret),
      'what','Сколько еженедельных встреч договорились и на следующей неделе — главная проверка идеи повторяющихся встреч.',
      'how','Еженедельные встречи с подтверждённым раундом №2 ÷ еженедельные встречи, у которых раунд №1 старше 7 дней.',
      'source','таблицы meetings и rounds')
  ),
  'counts', jsonb_build_object(
    'meetings', (select count(*) from m),
    'rounds', (select count(*) from r),
    'rounds_confirmed', (select count(*) from r where status = 'confirmed'),
    'responses_confirmed', (select count(*) from resp),
    'events_by_type', (select coalesce(jsonb_object_agg(type, c), '{}'::jsonb) from (select type, count(*) c from ev group by type) t)
  )
);
$$;
