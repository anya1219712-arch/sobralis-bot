-- «Собрались» v2: подбор места встречи и станции метро.

alter table rounds add column if not exists place jsonb;   -- состояние выбора места для раунда

-- Станции метро с координатами. Бот сам загружает их из открытого API hh.ru при первом запросе.
create table if not exists stations (
  name  text primary key,
  lat   double precision not null,
  lng   double precision not null,
  city  text not null default 'Москва'
);

-- Места из свежих городских подборок. Каждое место — со ссылкой на источник и датой подборки,
-- чтобы было видно, насколько информация актуальна.
create table if not exists venues (
  id           serial primary key,
  city         text not null default 'Москва',
  name         text not null,
  address      text,
  metro        text not null,                 -- ближайшая станция (совпадает с stations.name)
  formats      text[] not null,               -- work | friends | party
  vibes        text[] not null,               -- quiet | cozy | trendy | loud
  description  text not null,
  source_title text not null,
  source_url   text not null,
  source_date  date not null,
  is_active    boolean not null default true,
  unique (city, name)
);

alter table stations enable row level security;
alter table venues   enable row level security;
