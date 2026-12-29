-- A parent may give a last name at sign-up; it is optional (AC1.4, decided by the owner on 2026-12-29).
-- A babysitter must still give one. When a last name is sent, it must be non-empty text, for both roles.
-- It is kept in contacts, so the rule that shows a phone only through an accepted booking shows it too (AC4.4).
create or replace function public.create_profile_from_sign_up() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  details jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  role_text text := details ->> 'role';
  first_name text := btrim(coalesce(details ->> 'first_name', ''));
  phone text := details ->> 'phone';
  last_name text := nullif(btrim(coalesce(details ->> 'last_name', '')), '');
  last_name_sent boolean := coalesce(jsonb_typeof(details -> 'last_name'), 'null') <> 'null';
  birth_text text := details ->> 'birth_date';
  birth date;
  israel_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if coalesce(details ->> 'adult', '') <> 'true' then raise exception 'adult_not_declared'; end if;
  if role_text is null or role_text not in ('parent', 'babysitter') then raise exception 'role_invalid'; end if;
  if jsonb_typeof(details -> 'first_name') is distinct from 'string' or first_name = '' then
    raise exception 'first_name_missing';
  end if;
  if phone is null or phone !~ '^05[0-9]{8}$' then raise exception 'phone_invalid'; end if;
  if (last_name_sent or role_text = 'babysitter')
    and (jsonb_typeof(details -> 'last_name') is distinct from 'string' or last_name is null) then
    raise exception 'last_name_missing';
  end if;

  if role_text = 'babysitter' then
    if birth_text is null or birth_text !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'birth_date_invalid'; end if;
    begin
      birth := birth_text::date;
    exception when others then
      raise exception 'birth_date_invalid';
    end;
    if birth > israel_today - interval '18 years' then raise exception 'younger_than_18'; end if;
  elsif birth_text is not null then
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

comment on column public.contacts.last_name is
  'Required for a babysitter, optional for a parent (AC1.4). Seen by the other side only through an accepted booking (AC4.4).';
