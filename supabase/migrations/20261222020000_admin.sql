-- Админка: администраторы, заметка к заявке, журнал изменений (docs/spec/admin-cabinet.md).

-- Кто администратор. Добавляют только вручную в Supabase: из приложения строку создать нельзя.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;
grant select on table public.admins to authenticated;

-- Пользователь видит только собственную строку: так сайт узнаёт, администратор ли он.
create policy "own row" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- true, если вошёл администратор и он подтвердил вход вторым фактором (aal2).
-- security definer: проверка не зависит от политик самой таблицы admins.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Заметка администратора к заявке.
alter table public.bookings
  add column note text not null default '' check (char_length(note) <= 1000);

-- Администратор читает заявки напрямую, а меняет только через update_booking: мимо журнала не пройти.
grant select on table public.bookings to authenticated;
create policy "admins read" on public.bookings
  for select to authenticated
  using ((select public.is_admin()));

-- Журнал: кто, когда и что изменил. Текст заметок сюда не пишем, чтобы не копировать данные пациентов.
create table public.audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  admin_id uuid references auth.users (id) on delete set null,
  admin_email text,
  action text not null,
  entity text not null,
  entity_id text not null,
  details jsonb not null default '{}'
);

create index audit_log_entity_idx on public.audit_log (entity, entity_id, created_at desc);

alter table public.audit_log enable row level security;
revoke all on table public.audit_log from anon, authenticated, service_role;
grant select on table public.audit_log to authenticated, service_role;
create policy "admins read" on public.audit_log
  for select to authenticated
  using ((select public.is_admin()));

-- Список заявок, новые сверху. Это функция, а не обычный запрос, чтобы телефон из поиска
-- уходил в теле запроса и не попадал в журналы адресов.
-- p_before_at и p_before_id - последняя показанная заявка, для кнопки «Показать ещё».
create function public.list_bookings(
  p_status text default null,
  p_from date default null,
  p_to date default null,
  p_phones text[] default null,
  p_before_at timestamptz default null,
  p_before_id uuid default null,
  p_limit integer default 50
)
returns table (
  id uuid,
  created_at timestamptz,
  name text,
  phone text,
  service text,
  preferred_time text,
  locale text,
  status text,
  note text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select b.id, b.created_at, b.name, b.phone, b.service, b.preferred_time, b.locale, b.status, b.note
  from public.bookings b
  where (p_status is null or b.status = p_status)
    and (p_from is null or b.created_at >= p_from::timestamp at time zone 'Asia/Almaty')
    and (p_to is null or b.created_at < (p_to + 1)::timestamp at time zone 'Asia/Almaty')
    and (p_phones is null or exists (
      select 1 from unnest(p_phones) as part where strpos(b.phone, part) > 0
    ))
    and (p_before_at is null or (b.created_at, b.id) < (p_before_at, p_before_id))
  order by b.created_at desc, b.id desc
  limit least(greatest(p_limit, 1), 101);
$$;

revoke all on function public.list_bookings(text, date, date, text[], timestamptz, uuid, integer) from public, anon;
grant execute on function public.list_bookings(text, date, date, text[], timestamptz, uuid, integer) to authenticated;

-- Меняет статус и заметку и в той же транзакции пишет в журнал. null - поле не менять.
create function public.update_booking(p_id uuid, p_status text default null, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_status text;
  old_note text;
  changes jsonb := '{}';
begin
  if not public.is_admin() then
    raise exception 'Нет доступа' using errcode = '42501';
  end if;

  select status, note into old_status, old_note from public.bookings where id = p_id for update;
  if not found then
    raise exception 'Заявка не найдена' using errcode = 'P0002';
  end if;

  if p_status is distinct from old_status and p_status is not null then
    changes := changes || jsonb_build_object('status', jsonb_build_object('from', old_status, 'to', p_status));
  end if;
  if p_note is distinct from old_note and p_note is not null then
    changes := changes || jsonb_build_object('note_changed', true);
  end if;
  if changes = '{}' then
    return;
  end if;

  update public.bookings
    set status = coalesce(p_status, status), note = coalesce(p_note, note)
    where id = p_id;

  insert into public.audit_log (admin_id, admin_email, action, entity, entity_id, details)
    values (auth.uid(), auth.jwt() ->> 'email', 'update', 'booking', p_id::text, changes);
end;
$$;

revoke all on function public.update_booking(uuid, text, text) from public, anon;
grant execute on function public.update_booking(uuid, text, text) to authenticated;
