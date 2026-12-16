-- Виноградова Алина: отдельная задача бронирования; прежние таблицы и данные не перезаписываются.
-- Применить до включения BOOKING_ENABLED=true. Повторное выполнение безопасно.
create table if not exists venue_booking_contacts (
  venue_id integer primary key references venues(id) on delete cascade,
  phone text,
  booking_url text,
  source_url text not null,
  verified_on date not null
);
create table if not exists booking_tasks (
  round_id uuid primary key references rounds(id) on delete cascade,
  venue_id integer not null references venues(id),
  confirmed_at timestamptz not null,
  revision integer not null default 0 check (revision >= 0),
  state text not null default 'open' check (state in ('open','proposed','assigned','booked')),
  assignee_id bigint,
  assignee_name text,
  needs_review boolean not null default false,
  updated_at timestamptz not null default now(),
  check ((state = 'open' and assignee_id is null and assignee_name is null)
      or (state <> 'open' and assignee_id is not null and assignee_id > 0 and assignee_name is not null))
);
alter table venue_booking_contacts enable row level security;
alter table booking_tasks enable row level security;
-- Официальный сайт: телефон, адрес и кнопка «Забронировать», проверено 16.12.2026.
-- Существующая ручная запись не затирается; другие заведения не получают вымышленные контакты.
insert into venue_booking_contacts (venue_id, phone, booking_url, source_url, verified_on)
select id, '+74956993952', 'https://delicatessen.bar/', 'https://delicatessen.bar/', date '2026-12-16'
from venues where city = 'Москва' and name = 'Delicatessen' and address = 'Садовая-Каретная ул., 20, стр. 2'
on conflict (venue_id) do nothing;
