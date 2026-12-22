-- Ограничение частоты заявок с одного адреса (docs/spec/security.md).
-- IP не хранится: сервер присылает только его необратимый отпечаток (HMAC).
create table public.booking_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index booking_attempts_ip_hash_idx on public.booking_attempts (ip_hash, created_at);
create index booking_attempts_created_at_idx on public.booking_attempts (created_at);

-- Как и у bookings: из браузера таблица недоступна.
alter table public.booking_attempts enable row level security;
revoke all on table public.booking_attempts from anon, authenticated;
grant select, insert, delete on table public.booking_attempts to service_role;

-- Возвращает true и записывает попытку, если лимит не исчерпан: 5 заявок за 10 минут.
create function public.take_booking_attempt(p_ip_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Одновременные запросы с одного адреса проверяются по очереди.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_ip_hash, 0));

  -- Старые попытки больше не нужны: удаляем для всех адресов сразу.
  delete from public.booking_attempts where created_at < now() - interval '10 minutes';

  if (select count(*) from public.booking_attempts where ip_hash = p_ip_hash) >= 5 then
    return false;
  end if;

  insert into public.booking_attempts (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

revoke all on function public.take_booking_attempt(text) from public, anon, authenticated;
grant execute on function public.take_booking_attempt(text) to service_role;
