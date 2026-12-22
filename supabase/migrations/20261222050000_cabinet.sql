-- Кабинет пациента: профиль, связь записи с пациентом, отмена, перенос, удаление (docs/spec/admin-cabinet.md).

-- Кто вошёл как пациент. Только вход по коду из письма (otp): он доказывает, что почта действительно его.
-- Иначе можно было бы заранее завести аккаунт с паролем на чужую почту и потом читать чужие записи.
create function public.patient_id()
returns uuid
language sql
stable
security invoker
set search_path = ''
as $$
  select auth.uid()
  where exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]')) as login
    where login ->> 'method' = 'otp'
  );
$$;

revoke all on function public.patient_id() from public, anon;
grant execute on function public.patient_id() to authenticated;

-- Профиль: имя и телефон, которые пациент указал сам. Телефон не проверен, доступ к записям он не даёт.
create table public.patients (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) > 0 and char_length(name) <= 100),
  phone text not null check (phone ~ '^\+7[0-9]{10}$')
);

alter table public.patients enable row level security;
revoke all on table public.patients from anon, authenticated, service_role;
grant select, insert (user_id, name, phone), update (user_id, name, phone) on table public.patients to authenticated;
create policy "own row" on public.patients
  for all to authenticated
  using (user_id = (select public.patient_id())) with check (user_id = (select public.patient_id()));

-- Пусто, если запись сделал гость или администратор. По номеру телефона записи не связываем: номер не проверен.
alter table public.bookings
  add column patient_id uuid references auth.users (id) on delete set null;
create index bookings_patient_id_idx on public.bookings (patient_id) where patient_id is not null;

-- Записи вошедшего пациента. Прямого доступа к bookings у него нет намеренно:
-- политика открыла бы строку целиком, вместе с заметкой администратора.
create function public.my_bookings()
returns table (
  id uuid,
  created_at timestamptz,
  status text,
  preferred_time text,
  starts_at timestamptz,
  ends_at timestamptz,
  service text,
  service_title jsonb,
  doctor text,
  doctor_name jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, b.created_at, b.status, b.preferred_time, b.starts_at, b.ends_at,
    b.service, s.title, b.doctor, d.name
  from public.bookings b
    left join public.services s on s.slug = b.service
    left join public.doctors d on d.slug = b.doctor
  where b.patient_id = public.patient_id()
  order by coalesce(b.starts_at, b.created_at) desc, b.id
  limit 200;
$$;

revoke all on function public.my_bookings() from public, anon;
grant execute on function public.my_bookings() to authenticated;

-- Находит запись пациента, которую ещё можно менять, и блокирует её до конца транзакции.
-- Чужая запись и несуществующая неотличимы. DC024 - до приёма меньше 24 часов.
create function public.changeable_booking(p_patient uuid, p_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_row public.bookings;
begin
  select * into found_row from public.bookings
    where id = p_id and patient_id = p_patient and status in ('new', 'confirmed')
    for update;
  if not found then
    raise exception 'Запись не найдена' using errcode = 'P0002';
  end if;
  if found_row.starts_at < now() + interval '24 hours' then
    raise exception 'Меньше 24 часов до приёма' using errcode = 'DC024';
  end if;
  return found_row;
end;
$$;

revoke all on function public.changeable_booking(uuid, uuid) from public, anon, authenticated, service_role;

-- Отмена. Возвращает прежнюю запись для уведомления администратора.
create function public.cancel_my_booking(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row public.bookings := public.changeable_booking(public.patient_id(), p_id);
begin
  update public.bookings set status = 'cancelled' where id = p_id;
  insert into public.audit_log (action, entity, entity_id, details)
    values ('update', 'booking', p_id::text, jsonb_build_object(
      'by', 'patient', 'status', jsonb_build_object('from', old_row.status, 'to', 'cancelled')));
  return jsonb_build_object('name', old_row.name, 'phone', old_row.phone,
    'doctor', old_row.doctor, 'starts_at', old_row.starts_at);
end;
$$;

revoke all on function public.cancel_my_booking(uuid) from public, anon;
grant execute on function public.cancel_my_booking(uuid) to authenticated;

-- Перенос к тому же врачу. Рабочие часы проверяет сервер сайта, поэтому вызвать функцию может только он:
-- p_patient он берёт из проверенного входа. Администратор подтверждает новое время заново.
create function public.move_patient_booking(
  p_patient uuid,
  p_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row public.bookings := public.changeable_booking(p_patient, p_id);
begin
  -- Заявку «перезвоните мне» переносить некуда: времени у неё нет.
  if old_row.starts_at is null then
    raise exception 'Запись не найдена' using errcode = 'P0002';
  end if;

  update public.bookings set starts_at = p_starts_at, ends_at = p_ends_at, status = 'new' where id = p_id;
  insert into public.audit_log (action, entity, entity_id, details)
    values ('update', 'booking', p_id::text, jsonb_build_object(
      'by', 'patient', 'starts_at', jsonb_build_object('from', old_row.starts_at, 'to', p_starts_at)));
  return jsonb_build_object('name', old_row.name, 'phone', old_row.phone,
    'doctor', old_row.doctor, 'starts_at', old_row.starts_at);
end;
$$;

revoke all on function public.move_patient_booking(uuid, uuid, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.move_patient_booking(uuid, uuid, timestamptz, timestamptz) to service_role;

-- Стирает профиль и все записи пациента. Сам аккаунт следом удаляет сервер сайта.
-- Возвращает предстоящие записи: администратор должен узнать, что время освободилось.
create function public.delete_my_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  who uuid := public.patient_id();
  upcoming jsonb;
begin
  -- Администратор, вошедший в кабинет, не должен случайно удалить доступ к админке.
  if who is null or exists (select 1 from public.admins where user_id = who) then
    raise exception 'Нет доступа' using errcode = '42501';
  end if;

  with removed as (
    delete from public.bookings where patient_id = who returning *
  ), logged as (
    insert into public.audit_log (action, entity, entity_id, details)
      select 'delete', 'booking', id::text, '{"by": "patient"}' from removed
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'name', name, 'phone', phone, 'doctor', doctor, 'starts_at', starts_at) order by starts_at), '[]')
    into upcoming
    from removed
    where status in ('new', 'confirmed') and (starts_at is null or starts_at > now());

  delete from public.patients where user_id = who;
  return upcoming;
end;
$$;

revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
