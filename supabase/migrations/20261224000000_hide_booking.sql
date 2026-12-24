-- Пациент убирает прошлую или отменённую запись из своего кабинета (docs/spec/admin-cabinet.md).
-- Сама запись остаётся: администратору нужна история.
alter table public.bookings add column patient_hidden_at timestamptz;

-- Предстоящая запись: её можно отменить или перенести, но не убрать из кабинета.
create function public.is_upcoming_booking(p_status text, p_ends_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_status in ('new', 'confirmed') and (p_ends_at is null or p_ends_at > now());
$$;

revoke all on function public.is_upcoming_booking(text, timestamptz) from public, anon, authenticated, service_role;

-- Если администратор вернул убранную запись в работу, пациент снова её видит.
create or replace function public.my_bookings()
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
    and (b.patient_hidden_at is null or public.is_upcoming_booking(b.status, b.ends_at))
  order by coalesce(b.starts_at, b.created_at) desc, b.id
  limit 200;
$$;

-- Чужая, предстоящая и несуществующая запись неотличимы.
create function public.hide_my_booking(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.bookings set patient_hidden_at = now()
    where id = p_id and patient_id = public.patient_id()
      and not public.is_upcoming_booking(status, ends_at);
  if not found then
    raise exception 'Запись не найдена' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.hide_my_booking(uuid) from public, anon;
grant execute on function public.hide_my_booking(uuid) to authenticated;
