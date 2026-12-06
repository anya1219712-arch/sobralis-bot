-- «Собрались» v3: тихий бот по команде.
-- Бот не отвечает на сообщения: молча собирает контекст, пока идёт планирование,
-- а по /collect присылает одну сводку. Участники — те, кто отметился в опросе Telegram.

alter table meetings drop constraint if exists meetings_status_check;
alter table meetings add constraint meetings_status_check check (status in ('draft','active','stopped','done'));

alter table rounds add column if not exists poll_id text;
alter table rounds add column if not exists poll_message_id bigint;
alter table rounds add column if not exists pin_message_id bigint;
alter table rounds add column if not exists summary_message_id bigint;
alter table rounds add column if not exists collects int not null default 0;
alter table rounds add column if not exists members_count int;
alter table rounds add column if not exists remind_every_days int not null default 1;   -- 0 = не напоминать
alter table rounds add column if not exists remind_hour int not null default 12;        -- час по Москве
alter table rounds add column if not exists last_nudge_at timestamptz;
alter table rounds add column if not exists event_at timestamptz;                      -- начало встречи
alter table rounds add column if not exists day_reminder text not null default 'morning'
  check (day_reminder in ('morning','day_before','2h','off'));
alter table rounds add column if not exists day_reminded_at timestamptz;
alter table rounds add column if not exists picked_slot jsonb;                          -- выбранное время до выбора места

alter table chats add column if not exists remind_every_days int not null default 1;
alter table chats add column if not exists day_reminder text not null default 'morning';

-- Кто идёт: голоса в опросе Telegram
create table if not exists participants (
  round_id   uuid not null references rounds(id) on delete cascade,
  user_id    bigint not null,
  name       text,
  status     text not null check (status in ('going','maybe','no')),
  is_test    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (round_id, user_id)
);

-- Переписка во время планирования. Хранится только пока встреча не назначена
-- и удаляется сразу после фиксации — бот читает её только для сводки.
create table if not exists chat_log (
  id         bigserial primary key,
  round_id   uuid not null references rounds(id) on delete cascade,
  user_id    bigint not null,
  name       text,
  text       text not null,
  ts         timestamptz not null default now()
);
create index if not exists chat_log_round on chat_log(round_id, ts);

alter table participants enable row level security;
alter table chat_log     enable row level security;

-- Встречи из прошлой версии (v1–v2) закрываем, чтобы новый бот не продолжал их опросы и повторы.
update rounds set status = 'closed', next_round_at = null where status = 'collecting' and poll_id is null;
update rounds set next_round_at = null where poll_id is null;
update meetings set status = 'done', recurrence = 'once' where status = 'active'
  and not exists (select 1 from rounds r where r.meeting_id = meetings.id and r.poll_id is not null);
