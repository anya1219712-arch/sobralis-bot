-- Индивидуальный проект — Анна Платонова. «Бюджет каждого участника».
-- Дружеские встречи и тусовки: каждый тихо отмечает комфортный бюджет; бот учитывает самый осторожный из названных.
-- Рабочие встречи: бюджет задаёт организатор (обычно платит компания).
-- Личные бюджеты никогда не показываются в чате и не попадают в публичные метрики.

create table if not exists budgets (
  round_id   uuid not null references rounds(id) on delete cascade,
  user_id    bigint not null,
  level      smallint not null check (level between 0 and 3), -- 0 без разницы · 1 до 1000 ₽ · 2 до 2500 ₽ · 3 от 2500 ₽
  is_test    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (round_id, user_id)
);
alter table budgets enable row level security;

-- Переключатель версии для сравнения «до / после» на пользовательских проверках (только в учебном режиме)
alter table chats add column if not exists budget_v2 boolean not null default true;
