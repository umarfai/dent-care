-- Календарь: длительность приёма, рабочие часы, выходные и запись на точное время (docs/spec/admin-cabinet.md).

-- Нужно, чтобы в одном запрете сравнивать и врача (равенство), и время (пересечение).
create extension if not exists btree_gist with schema extensions;

-- Сколько минут занимает приём по услуге. Текст duration остаётся для посетителей.
alter table public.services
  add column minutes integer not null default 30 check (minutes between 10 and 480 and minutes % 5 = 0);
update public.services set minutes = 60 where slug in ('caries', 'hygiene', 'implants', 'veneers', 'prosthetics');
update public.services set minutes = 90 where slug = 'whitening';
grant update (minutes) on table public.services to authenticated;

-- Рабочие часы: один день недели - одна строка. Нет строки - врач в этот день не принимает.
create table public.doctor_hours (
  doctor text not null references public.doctors (slug),
  -- 1 - понедельник, 7 - воскресенье
  weekday smallint not null check (weekday between 1 and 7),
  opens time not null,
  closes time not null,
  break_starts time,
  break_ends time,
  primary key (doctor, weekday),
  check (opens < closes),
  check ((break_starts is null) = (break_ends is null)),
  check (break_starts is null or (opens < break_starts and break_starts < break_ends and break_ends < closes))
);

-- Отпуск и выходные, обе даты включительно. doctor null - закрыта вся клиника.
create table public.days_off (
  id uuid primary key default gen_random_uuid(),
  doctor text references public.doctors (slug),
  starts date not null,
  ends date not null,
  check (starts <= ends and ends - starts <= 366)
);

create index days_off_ends_idx on public.days_off (ends);

-- Запись на точное время. У заявки «перезвоните мне» все три поля пустые.
alter table public.bookings
  add column doctor text references public.doctors (slug),
  add column starts_at timestamptz,
  add column ends_at timestamptz,
  add column source text not null default 'site' check (source in ('site', 'admin')),
  add constraint bookings_time_check check (
    num_nonnulls(doctor, starts_at, ends_at) in (0, 3)
    and (starts_at is null or (starts_at < ends_at and ends_at - starts_at <= interval '8 hours'))
  ),
  -- Главная защита: у врача не бывает двух записей на одно время, даже если запросы пришли одновременно.
  -- Отменённая запись время не занимает.
  add constraint bookings_no_overlap exclude using gist (
    doctor extensions.gist_text_ops with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled' and starts_at is not null);

-- Согласие с сайта обязательно. Администратор спрашивает его устно, поэтому время согласия не выдумываем.
alter table public.bookings
  alter column consent_at drop not null,
  add constraint bookings_consent_check check (source = 'admin' or consent_at is not null);

create index bookings_starts_at_idx on public.bookings (starts_at) where starts_at is not null;

alter table public.doctor_hours enable row level security;
alter table public.days_off enable row level security;
revoke all on table public.doctor_hours, public.days_off from anon, authenticated, service_role;
grant select on table public.doctor_hours, public.days_off to authenticated, service_role;
grant insert, delete on table public.days_off to authenticated;

-- Рабочие часы администратор меняет только через save_doctor_hours, поэтому здесь лишь чтение.
create policy "admins read" on public.doctor_hours
  for select to authenticated
  using ((select public.is_admin()));
create policy "admins only" on public.days_off
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger log_change after insert or update or delete on public.days_off
  for each row execute function public.log_content_change();

-- Всё для расчёта свободного времени одним ответом: обычный запрос обрезал бы длинный список записей,
-- и занятое время показалось бы свободным. Имён и телефонов здесь нет.
create function public.calendar_data(p_doctors text[], p_from date, p_to date)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object(
        'doctor', h.doctor,
        'weekday', h.weekday,
        'opens', to_char(h.opens, 'HH24:MI'),
        'closes', to_char(h.closes, 'HH24:MI'),
        'break_starts', to_char(h.break_starts, 'HH24:MI'),
        'break_ends', to_char(h.break_ends, 'HH24:MI')
      ) order by h.doctor, h.weekday)
      from public.doctor_hours h where h.doctor = any (p_doctors)
    ), '[]'),
    'days_off', coalesce((
      select jsonb_agg(to_jsonb(d) order by d.starts, d.id)
      from public.days_off d
      where (d.doctor is null or d.doctor = any (p_doctors)) and d.ends >= p_from and d.starts <= p_to
    ), '[]'),
    'busy', coalesce((
      select jsonb_agg(jsonb_build_object('doctor', b.doctor, 'starts_at', b.starts_at, 'ends_at', b.ends_at))
      from public.bookings b
      where b.doctor = any (p_doctors)
        and b.status <> 'cancelled'
        and b.ends_at > p_from::timestamp at time zone 'Asia/Almaty'
        and b.starts_at < (p_to + 1)::timestamp at time zone 'Asia/Almaty'
    ), '[]')
  );
$$;

revoke all on function public.calendar_data(text[], date, date) from public, anon, authenticated;
grant execute on function public.calendar_data(text[], date, date) to authenticated, service_role;

-- Заменяет рабочую неделю врача целиком и пишет в журнал.
create function public.save_doctor_hours(p_doctor text, p_hours jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Нет доступа' using errcode = '42501';
  end if;

  delete from public.doctor_hours where doctor = p_doctor;
  insert into public.doctor_hours (doctor, weekday, opens, closes, break_starts, break_ends)
    select p_doctor, (item ->> 'weekday')::smallint, (item ->> 'opens')::time, (item ->> 'closes')::time,
      (item ->> 'break_starts')::time, (item ->> 'break_ends')::time
    from jsonb_array_elements(p_hours) as item;

  insert into public.audit_log (admin_id, admin_email, action, entity, entity_id, details)
    values (auth.uid(), auth.jwt() ->> 'email', 'update', 'doctor_hours', p_doctor, jsonb_build_object('to', p_hours));
end;
$$;

revoke all on function public.save_doctor_hours(text, jsonb) from public, anon;
grant execute on function public.save_doctor_hours(text, jsonb) to authenticated;

-- Ручная запись, например по звонку. Можно и вне рабочих часов, но не поверх другой записи.
create function public.admin_create_booking(
  p_name text,
  p_phone text,
  p_service text,
  p_doctor text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Нет доступа' using errcode = '42501';
  end if;
  if p_doctor is null or p_starts_at is null or p_ends_at is null then
    raise exception 'Не указаны врач и время' using errcode = '23514';
  end if;

  insert into public.bookings (name, phone, service, doctor, starts_at, ends_at, note, locale, status, source)
    values (p_name, p_phone, p_service, p_doctor, p_starts_at, p_ends_at, p_note, 'ru', 'confirmed', 'admin')
    returning id into new_id;

  insert into public.audit_log (admin_id, admin_email, action, entity, entity_id)
    values (auth.uid(), auth.jwt() ->> 'email', 'insert', 'booking', new_id::text);
  return new_id;
end;
$$;

revoke all on function public.admin_create_booking(text, text, text, text, timestamptz, timestamptz, text)
  from public, anon;
grant execute on function public.admin_create_booking(text, text, text, text, timestamptz, timestamptz, text)
  to authenticated;

-- Список заявок теперь показывает врача и время записи. Состав ответа у функции поменять нельзя, только создать заново.
drop function public.list_bookings(text, date, date, text[], timestamptz, uuid, integer);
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
  note text,
  doctor text,
  starts_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select b.id, b.created_at, b.name, b.phone, b.service, b.preferred_time, b.locale, b.status, b.note,
    b.doctor, b.starts_at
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
