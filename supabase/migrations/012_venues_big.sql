-- v6: большая база мест с Яндекс Карт (кофейни, рестораны, бары у станций метро), средний чек и ценовой сегмент.
-- Места загружаются через /import (POST, ключ WEBHOOK_SECRET); у каждого — ссылка на карточку и дата загрузки.

alter table venues add column if not exists lat double precision;
alter table venues add column if not exists lng double precision;
alter table venues add column if not exists avg_check text;          -- как на Яндекс Картах: «1000–1500 ₽»
alter table venues add column if not exists price_level smallint;    -- 1 недорого (до 1000 ₽) · 2 средне (до 2500 ₽) · 3 дорого
alter table venues add column if not exists ya_id text;
alter table venues add column if not exists ya_rating real;
alter table venues add column if not exists ya_reviews int;
alter table venues add column if not exists origin text not null default 'curated';  -- curated (подборки СМИ) | yandex

-- у сетей много заведений с одним названием — уникальность теперь по карточке Яндекса
alter table venues drop constraint if exists venues_city_name_key;
create unique index if not exists venues_ya_id on venues(ya_id) where ya_id is not null;
create index if not exists venues_kind on venues(kind) where is_active;

-- у отобранных мест из подборок уже есть ссылка на карточку Яндекса — привязываем, чтобы импорт дополнил их средним чеком
update venues set ya_id = substring(maps_url from '/(\d+)/$') where maps_url is not null and ya_id is null;
