-- «Собрались»: схема базы данных (Supabase / PostgreSQL)
-- Выполнить один раз в Supabase → SQL Editor.

create table if not exists chats (
  id          bigint primary key,            -- id группы в Telegram
  title       text,
  is_test     boolean not null default false, -- учебная группа: записи помечаются как тестовые
  created_at  timestamptz not null default now()
);

create table if not exists meetings (
  id            uuid primary key default gen_random_uuid(),
  chat_id       bigint not null references chats(id) on delete cascade,
  organizer_id  bigint not null,
  organizer_name text,
  title         text not null,
  duration_min  int not null default 90 check (duration_min between 15 and 600),
  recurrence    text not null default 'weekly' check (recurrence in ('weekly','once')),
  status        text not null default 'draft' check (status in ('draft','active','stopped')),
  is_test       boolean not null default false,
  created_at    timestamptz not null default now()
);

create table if not exists rounds (
  id                uuid primary key default gen_random_uuid(),
  meeting_id        uuid not null references meetings(id) on delete cascade,
  number            int not null,                 -- 1, 2, 3… (номер недели для повторяющейся встречи)
  starts_on         date not null,                -- первый день окна (7 дней)
  status            text not null default 'collecting' check (status in ('collecting','confirmed','closed')),
  invite_message_id bigint,
  remind_at         timestamptz,
  reminded_at       timestamptz,
  next_round_at     timestamptz,                  -- когда запустить следующий раунд (для weekly)
  proposed_slots    jsonb,
  confirmed_slot    jsonb,
  confirmed_at      timestamptz,
  is_test           boolean not null default false,
  created_at        timestamptz not null default now(),
  unique (meeting_id, number)
);

create table if not exists responses (
  id           uuid primary key default gen_random_uuid(),
  round_id     uuid not null references rounds(id) on delete cascade,
  user_id      bigint not null,
  user_name    text,
  raw_text     text,
  parsed       jsonb,
  via          text not null default 'text' check (via in ('text','buttons','repeat','llm')),
  attempts     int not null default 1,           -- сколько раз человек переписывал ответ
  confirmed    boolean not null default false,
  is_test      boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (round_id, user_id)                     -- один ответ на человека в раунде: повторное «Да» не создаёт дубль
);

-- Состояние диалога (мастер создания встречи, выбор кнопками)
create table if not exists sessions (
  key        text primary key,                   -- например 'new:<chat>:<user>' или 'grid:<round>:<user>'
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- События для метрик
create table if not exists events (
  id          bigserial primary key,
  ts          timestamptz not null default now(),
  type        text not null,
  chat_id     bigint,
  meeting_id  uuid,
  round_id    uuid,
  user_id     bigint,
  is_test     boolean not null default false,
  props       jsonb not null default '{}'::jsonb
);
create index if not exists events_type_ts on events(type, ts);
create index if not exists events_round on events(round_id);

-- Доступ: включаем RLS без политик. Анонимный ключ и посторонние не видят ничего,
-- читать и писать может только сам бот (серверная функция с сервисным доступом).
alter table chats     enable row level security;
alter table meetings  enable row level security;
alter table rounds    enable row level security;
alter table responses enable row level security;
alter table sessions  enable row level security;
alter table events    enable row level security;
