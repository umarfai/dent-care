-- Контент сайта: услуги, цены, врачи, отзывы, данные клиники (docs/spec/admin-cabinet.md).
-- Начальные данные загружает scripts/import-content.mjs.

-- Текст на двух языках: {"ru": "...", "kk": "..."}, оба заполнены.
create function public.is_localized(p_value jsonb, p_max integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(p_value -> 'ru') = 'string'
      and jsonb_typeof(p_value -> 'kk') = 'string'
      and char_length(btrim(p_value ->> 'ru')) between 1 and p_max
      and char_length(btrim(p_value ->> 'kk')) between 1 and p_max,
    false
  );
$$;

-- Список, в каждом элементе которого есть указанные тексты на двух языках.
create function public.is_localized_list(p_value jsonb, p_keys text[], p_max integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(p_value) = 'array' then
    jsonb_array_length(p_value) <= 20 and not exists (
      select 1
      from jsonb_array_elements(p_value) as item, unnest(p_keys) as key
      where not public.is_localized(item -> key, p_max)
    )
  else false end;
$$;

-- Фото: файл сайта (/images/...) или загруженный в админке (имя файла в хранилище content).
create function public.is_photo(p_value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_value ~ '^(/images/[a-z0-9/_-]+\.(svg|png|jpg|webp|avif)|[0-9a-f-]{36}\.jpg)$';
$$;

-- slug - адрес страницы. После создания не меняется, поэтому он же первичный ключ.
create table public.services (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,50}$'),
  position integer not null default 0,
  hidden boolean not null default false,
  icon text not null check (icon ~ '^[a-z-]{1,30}$'),
  title jsonb not null check (public.is_localized(title, 100)),
  short jsonb not null check (public.is_localized(short, 300)),
  duration jsonb not null check (public.is_localized(duration, 100)),
  about jsonb not null check (public.is_localized(about, 3000)),
  photo text not null check (public.is_photo(photo)),
  steps jsonb not null default '[]' check (public.is_localized_list(steps, array['title', 'text'], 1000)),
  faq jsonb not null default '[]' check (public.is_localized_list(faq, array['question', 'answer'], 2000))
);

-- service null - раздел «Консультация и диагностика». Цена «от» у услуги - её самая низкая цена отсюда.
create table public.prices (
  id uuid primary key default gen_random_uuid(),
  service text references public.services (slug),
  position integer not null default 0,
  name jsonb not null check (public.is_localized(name, 200)),
  price integer not null check (price between 0 and 100000000),
  is_from boolean not null default false
);

create index prices_service_idx on public.prices (service);

create table public.doctors (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,50}$'),
  position integer not null default 0,
  hidden boolean not null default false,
  name jsonb not null check (public.is_localized(name, 100)),
  role jsonb not null check (public.is_localized(role, 100)),
  experience integer not null check (experience between 0 and 70),
  photo text not null check (public.is_photo(photo)),
  about jsonb not null check (public.is_localized(about, 3000)),
  education jsonb not null default '[]' check (public.is_localized_list(education, array['title'], 300)),
  services text[] not null default '{}'
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  rating integer not null check (rating between 1 and 5),
  date date not null,
  text jsonb not null check (public.is_localized(text, 2000))
);

-- Всегда одна строка: id может быть только true.
create table public.clinic (
  id boolean primary key default true check (id),
  phone text not null check (phone ~ '^\+7[0-9]{10}$'),
  email text not null check (char_length(email) between 3 and 200),
  city jsonb not null check (public.is_localized(city, 100)),
  address jsonb not null check (public.is_localized(address, 300)),
  schedule jsonb not null check (jsonb_typeof(schedule) = 'array'),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  socials jsonb not null default '[]' check (jsonb_typeof(socials) = 'array')
);

-- Журнал ведёт сама база: любое изменение контента попадает в audit_log, обойти это из приложения нельзя.
-- В details - прежнее и новое значение каждого изменённого поля, по ним можно вернуть случайно стёртое.
create function public.log_content_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  before_row jsonb := case when tg_op = 'INSERT' then '{}' else to_jsonb(old) end;
  after_row jsonb := case when tg_op = 'DELETE' then '{}' else to_jsonb(new) end;
  changes jsonb;
begin
  select coalesce(
      jsonb_object_agg(key, jsonb_build_object('from', before_row -> key, 'to', after_row -> key)),
      '{}'
    )
    into changes
    from jsonb_object_keys(before_row || after_row) as key
    where before_row -> key is distinct from after_row -> key;

  if changes <> '{}' then
    insert into public.audit_log (admin_id, admin_email, action, entity, entity_id, details)
      values (
        auth.uid(),
        auth.jwt() ->> 'email',
        lower(tg_op),
        tg_table_name,
        coalesce(after_row ->> 'slug', after_row ->> 'id', before_row ->> 'slug', before_row ->> 'id'),
        changes
      );
  end if;
  return null;
end;
$$;

revoke all on function public.log_content_change() from public, anon, authenticated;

-- Права. Гостю таблицы недоступны: сайт читает их на сервере секретным ключом.
-- Услуги и врачей можно только скрыть, адрес страницы (slug) изменить нельзя: на это просто нет прав.
do $$
declare
  t text;
begin
  foreach t in array array['services', 'prices', 'doctors', 'reviews', 'clinic'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated, service_role', t);
    execute format('grant select, insert on table public.%I to service_role', t);
    execute format('grant select on table public.%I to authenticated', t);
    execute format(
      'create policy "admins only" on public.%I for all to authenticated
        using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create trigger log_change after insert or update or delete on public.%I
        for each row execute function public.log_content_change()', t);
  end loop;
end;
$$;

grant insert on table public.services, public.doctors, public.prices, public.reviews to authenticated;
grant update (position, hidden, icon, title, short, duration, about, photo, steps, faq)
  on table public.services to authenticated;
grant update (position, hidden, name, role, experience, photo, about, education, services)
  on table public.doctors to authenticated;
grant update (position, name, price, is_from), delete on table public.prices to authenticated;
grant update (name, rating, date, text), delete on table public.reviews to authenticated;
grant update (phone, email, city, address, schedule, latitude, longitude, socials)
  on table public.clinic to authenticated;

-- Сохраняет цены одной услуги сразу: либо всё, либо ничего.
-- p_removed - строки, которые администратор удалил сам. Цены, добавленные в это время в другой вкладке, остаются.
create function public.save_prices(p_service text, p_items jsonb, p_removed uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Нет доступа' using errcode = '42501';
  end if;

  delete from public.prices
    where service is not distinct from p_service
      and id = any (p_removed);

  insert into public.prices as saved (id, service, position, name, price, is_from)
    select (item ->> 'id')::uuid, p_service, number, item -> 'name', (item ->> 'price')::integer,
      (item ->> 'is_from')::boolean
    from jsonb_array_elements(p_items) with ordinality as list (item, number)
    on conflict (id) do update
      set position = excluded.position, name = excluded.name, price = excluded.price, is_from = excluded.is_from
      where saved.service is not distinct from excluded.service;
end;
$$;

revoke all on function public.save_prices(text, jsonb, uuid[]) from public, anon;
grant execute on function public.save_prices(text, jsonb, uuid[]) to authenticated;

-- Хранилище фото. Смотреть может любой, загружать - только администратор, и только JPEG до 1 МБ.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('content', 'content', true, 1048576, array['image/jpeg']);

create policy "admins upload content" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'content' and (select public.is_admin()));
