-- v5: отзывы участников о местах, рейтинг «от наших пользователей» и автоматическая модерация.
-- На следующий день после встречи бот спрашивает оценку места и атмосферы (1–5) и свободный комментарий.
-- Комментарий разбирает нейросеть: разовый ли это случай (официант, ЧП) или системная проблема места.

alter table rounds add column if not exists review_message_id bigint;
alter table rounds add column if not exists review_asked_at timestamptz;

create table if not exists reviews (
  round_id    uuid not null references rounds(id) on delete cascade,
  venue_id    int not null references venues(id) on delete cascade,
  chat_id     bigint not null,                 -- компания (группа), которая ходила
  user_id     bigint not null,
  name        text not null,
  place_score smallint check (place_score between 1 and 5),
  vibe_score  smallint check (vibe_score between 1 and 5),
  comment     text,
  sentiment   text check (sentiment in ('positive', 'neutral', 'negative')),
  issue       text check (issue in ('none', 'one_off', 'systemic')),  -- разовый случай или системная проблема
  tags        text[] not null default '{}',
  summary     text,                            -- короткая выжимка для карточки места
  via         text,                            -- llm | text
  is_test     boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (round_id, user_id)
);
create index if not exists reviews_venue on reviews(venue_id);
alter table reviews enable row level security;

-- ok — показываем; watch — на проверке (ниже в выдаче); hidden — скрыто автоматически
alter table venues add column if not exists moderation text not null default 'ok';
alter table venues add column if not exists moderation_note text;

-- Рейтинг места от наших пользователей. Жалоба = оценка места 1–2.
-- Жалобы, которые нейросеть отнесла к разовому случаю, в счёт «компаний с жалобами» не идут.
create or replace view venue_ratings as
select venue_id,
  count(place_score)::int                                   as n,
  round(avg(place_score)::numeric, 1)                       as place,
  round(avg(vibe_score)::numeric, 1)                        as vibe,
  count(distinct chat_id)::int                              as groups,
  count(*) filter (where place_score <= 2)::int             as complaints,
  count(distinct chat_id) filter (where place_score <= 2 and coalesce(issue, 'systemic') <> 'one_off')::int as complaint_groups,
  count(distinct chat_id) filter (where place_score <= 2 and issue = 'one_off')::int                         as one_off_groups
from reviews where not is_test
group by venue_id;

-- Метрики v5 = метрики v3 + две метрики отзывов
create or replace function sobralis_metrics_v5(include_test boolean default false)
returns jsonb language sql stable as $$
with base as (select sobralis_metrics(include_test) as m),
rc as (select * from rounds where status = 'confirmed' and (include_test or not is_test)
         and place->>'chosen' ~ '^\d+$' and review_asked_at is not null),
rv as (select * from reviews where include_test or not is_test)
select jsonb_set((select m from base), '{metrics}', ((select m from base)->'metrics') || jsonb_build_array(
  jsonb_build_object('id','review_rate','title','Встречи с отзывом',
    'value', (select round(100.0 * count(*) filter (where exists (select 1 from rv where rv.round_id = rc.id and rv.place_score is not null)) / nullif(count(*),0), 0) from rc),
    'unit','%', 'n', (select count(*) from rc),
    'what','После какой доли встреч в месте из подборки участники оставили оценку.',
    'how','Встречи, где бот спросил отзыв и есть хотя бы одна оценка ÷ все встречи, где бот спросил отзыв.',
    'source','таблицы rounds и reviews'),
  jsonb_build_object('id','place_score','title','Оценка мест пользователями',
    'value', (select round(avg(place_score)::numeric, 1) from rv),
    'unit','из 5', 'n', (select count(place_score) from rv),
    'what','Насколько людям нравятся места, которые рекомендует бот.',
    'how','Среднее всех оценок места (1–5).',
    'source','таблица reviews')
));
$$;
