-- Sign-up (AC1.1 to AC1.4). The app signs up with Supabase Auth and sends the details with it.
-- A trigger checks them and creates the profile in the same transaction, so a wrong detail
-- creates no account at all. The app also checks the details first, to name the field to fix.

-- Apart from profiles and contacts, so that no query a parent can make returns it (AC4.12).
create table public.birth_dates (
  user_id uuid primary key references public.profiles (user_id) on delete cascade,
  birth_date date not null
);

alter table public.birth_dates enable row level security;
revoke all on public.birth_dates from anon, authenticated;
grant select on public.birth_dates to authenticated;
grant select, insert, update, delete on public.birth_dates to service_role;

create policy "A babysitter reads her own date of birth" on public.birth_dates
  for select to authenticated
  using (user_id = (select auth.uid()));

create function public.create_profile_from_sign_up() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  details jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  role_text text := details ->> 'role';
  first_name text := btrim(coalesce(details ->> 'first_name', ''));
  phone text := details ->> 'phone';
  last_name text := nullif(btrim(coalesce(details ->> 'last_name', '')), '');
  birth_text text := details ->> 'birth_date';
  birth date;
  israel_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if coalesce(details ->> 'adult', '') <> 'true' then raise exception 'adult_not_declared'; end if;
  if role_text is null or role_text not in ('parent', 'babysitter') then raise exception 'role_invalid'; end if;
  if first_name = '' then raise exception 'first_name_missing'; end if;
  if phone is null or phone !~ '^05[0-9]{8}$' then raise exception 'phone_invalid'; end if;

  if role_text = 'babysitter' then
    if last_name is null then raise exception 'last_name_missing'; end if;
    if birth_text is null or birth_text !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'birth_date_invalid'; end if;
    begin
      birth := birth_text::date;
    exception when others then
      raise exception 'birth_date_invalid';
    end;
    if birth > israel_today - interval '18 years' then raise exception 'younger_than_18'; end if;
  elsif last_name is not null or birth_text is not null then
    raise exception 'parent_details_invalid';
  end if;

  insert into public.profiles (user_id, role, first_name) values (new.id, role_text::public.user_role, first_name);
  insert into public.contacts (user_id, phone, last_name) values (new.id, phone, last_name);
  if birth is not null then
    insert into public.birth_dates (user_id, birth_date) values (new.id, birth);
  end if;
  return new;
end;
$$;

revoke execute on function public.create_profile_from_sign_up() from public, anon, authenticated;

create trigger create_profile_from_sign_up
  after insert on auth.users
  for each row execute function public.create_profile_from_sign_up();
