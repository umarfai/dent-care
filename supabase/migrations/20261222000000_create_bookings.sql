-- Заявки на запись с сайта (docs/spec/backend.md).
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) > 0 and char_length(name) <= 100),
  phone text not null check (phone ~ '^\+7[0-9]{10}$'),
  service text check (service ~ '^[a-z0-9-]{1,50}$'),
  preferred_time text check (char_length(preferred_time) <= 100),
  locale text not null check (locale in ('ru', 'kk')),
  consent_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'confirmed', 'done', 'cancelled'))
);

create index bookings_created_at_idx on public.bookings (created_at desc);

-- RLS включён, политик нет намеренно: из браузера таблица недоступна.
alter table public.bookings enable row level security;

-- Второй слой защиты: права есть только у серверной роли (секретный ключ).
revoke all on table public.bookings from anon, authenticated;
grant select, insert, update, delete on table public.bookings to service_role;
