-- v4: время и место выбирают голосованием всех участников, а не первый нажавший.
-- Один голос = одна строка; повторное нажатие снимает голос. Можно голосовать за несколько вариантов.
create table if not exists votes (
  round_id   uuid not null references rounds(id) on delete cascade,
  user_id    bigint not null,
  name       text not null,
  kind       text not null check (kind in ('time', 'place')),
  option     text not null,               -- время: "<день недели>-<минуты>", место: id заведения или 'none'
  is_test    boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (round_id, user_id, kind, option)
);
alter table votes enable row level security;
