-- Вход в админку только по почте и паролю, без кода из приложения (решение владельца, docs/spec/admin-cabinet.md).
-- true, если вошёл администратор и вошёл именно по паролю: код из письма для кабинета пациента админку не открывает.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]')) as login
      where login ->> 'method' = 'password'
    )
    and exists (select 1 from public.admins where user_id = auth.uid());
$$;
