-- Пол пациента: указывает администратор при ручной записи, можно не указывать. m - мужской, f - женский.
alter table public.bookings
  add column gender text check (gender in ('m', 'f'));

-- Прежнюю функцию удаляем: две с одним именем база не смогла бы различить.
-- p_gender необязателен, поэтому прежняя версия сайта продолжает работать.
drop function public.admin_create_booking(text, text, text, text, timestamptz, timestamptz, text);

-- Ручная запись, например по звонку. Можно и вне рабочих часов, но не поверх другой записи.
create function public.admin_create_booking(
  p_name text,
  p_phone text,
  p_service text,
  p_doctor text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_note text,
  p_gender text default null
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

  insert into public.bookings (name, phone, service, doctor, starts_at, ends_at, note, gender, locale, status, source)
    values (p_name, p_phone, p_service, p_doctor, p_starts_at, p_ends_at, p_note, p_gender, 'ru', 'confirmed', 'admin')
    returning id into new_id;

  insert into public.audit_log (admin_id, admin_email, action, entity, entity_id)
    values (auth.uid(), auth.jwt() ->> 'email', 'insert', 'booking', new_id::text);
  return new_id;
end;
$$;

revoke all on function public.admin_create_booking(text, text, text, text, timestamptz, timestamptz, text, text)
  from public, anon;
grant execute on function public.admin_create_booking(text, text, text, text, timestamptz, timestamptz, text, text)
  to authenticated;
