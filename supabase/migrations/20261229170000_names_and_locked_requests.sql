-- Two rules that a direct call could break, found by the breaker agent on 2026-12-29.

-- A text without the blanks around it. btrim alone removes only ordinary spaces. The app has the same
-- list in src/lib/sign-up.ts.
create function public.trimmed(value text) returns text
language sql immutable set search_path = ''
as $$
  select btrim(value, U&'\0009\000A\000B\000C\000D\0020\0085\00A0\00AD\061C\1680\180E\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\200B\200C\200D\200E\200F\2028\2029\202A\202B\202C\202D\202E\202F\205F\2060\2061\2062\2063\2064\2066\2067\2068\2069\3000\3164\FEFF');
$$;

-- A name needs at least one letter, in any alphabet, so that one made of blank or invisible signs is
-- missing (AC1.2, AC1.4). Unicode counts four Hangul fillers as letters, although they show nothing.
create function public.has_letter(value text) returns boolean
language sql immutable set search_path = ''
as $$
  select translate(value, U&'\115F\1160\3164\FFA0', '') collate pg_catalog."und-x-icu" ~ '[[:alpha:]]';
$$;

revoke execute on function public.trimmed(text), public.has_letter(text) from public, anon, authenticated;

-- As before, with trimmed instead of btrim, and with has_letter.
create or replace function public.create_profile_from_sign_up() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  details jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  role_text text := details ->> 'role';
  first_name text := public.trimmed(coalesce(details ->> 'first_name', ''));
  phone text := details ->> 'phone';
  last_name text := nullif(public.trimmed(coalesce(details ->> 'last_name', '')), '');
  last_name_sent boolean := coalesce(jsonb_typeof(details -> 'last_name'), 'null') <> 'null';
  birth_text text := details ->> 'birth_date';
  birth date;
  israel_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if coalesce(details ->> 'adult', '') <> 'true' then raise exception 'adult_not_declared'; end if;
  if role_text is null or role_text not in ('parent', 'babysitter') then raise exception 'role_invalid'; end if;
  if jsonb_typeof(details -> 'first_name') is distinct from 'string' or not public.has_letter(first_name) then
    raise exception 'first_name_missing';
  end if;
  if phone is null or phone !~ '^05[0-9]{8}$' then raise exception 'phone_invalid'; end if;
  if (last_name_sent or role_text = 'babysitter')
    and (jsonb_typeof(details -> 'last_name') is distinct from 'string' or last_name is null or not public.has_letter(last_name)) then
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

-- As before, and also refused when the request is locked, like accepting (AC4.13). It takes the same lock
-- as accept_request and delete_free_hours, so that the state cannot change while she declines.
create or replace function public.decline_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  perform 1 from public.profiles where user_id = auth.uid() for no key update;

  select * into found_request from public.requests
  where id = request_id and sitter_id = auth.uid() for update;

  if not found then raise exception 'request_not_found'; end if;
  if found_request.status <> 'pending' then raise exception 'request_already_answered'; end if;
  if found_request.starts_at <= now() then raise exception 'request_expired'; end if;
  case public.request_state(found_request)
    when 'booked' then raise exception 'hours_already_booked';
    when 'unavailable' then raise exception 'hours_not_available';
    else null;
  end case;

  update public.requests set status = 'declined' where id = found_request.id;
end;
$$;
