-- ДЗ 3: интеграция с Google Calendar.
-- calendar_events — созданные события (одно на пару «встреча + Google-аккаунт», повтор не создаёт дубль).
-- calendar_log — журнал каждой попытки: шаг, результат, ID события или текст ошибки, длительность.
-- Google-аккаунт хранится только как хэш (sub_hash); токены доступа не сохраняются.

create table if not exists calendar_events (
  round_id   uuid not null references rounds(id) on delete cascade,
  sub_hash   text not null,
  event_id   text not null,
  html_link  text not null,
  name       text,                      -- имя из Google для строки в карточке «В календаре у: …»
  is_test    boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (round_id, sub_hash)
);
alter table calendar_events enable row level security;

create table if not exists calendar_log (
  id         bigserial primary key,
  round_id   uuid,
  step       text not null,             -- start | auth | callback | insert | inserted | existing | updated | restored
  status     text not null check (status in ('ok', 'error')),
  event_id   text,
  error      text,
  sub_hash   text,
  ms         int,                       -- сколько заняла попытка от входа до ответа Google
  is_test    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists calendar_log_round on calendar_log(round_id);
alter table calendar_log enable row level security;
