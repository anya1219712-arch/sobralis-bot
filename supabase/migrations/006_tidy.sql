-- Режим «чистого чата»: бот удаляет сообщения участников после того, как записал их ответ.
-- Работает, только если бот — администратор группы с правом удалять сообщения.
alter table chats add column if not exists tidy boolean not null default false;
