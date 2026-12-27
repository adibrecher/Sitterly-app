-- Search (AC3.1, AC3.2, AC3.9). A parent reaches a babysitter's details only through this function,
-- so the tables behind it stay closed to parents. It returns no phone number, last name,
-- date of birth or neighborhood.

-- The start and end of hours that were chosen in Israel time. An end that is not later than the start
-- is on the next day. Used for free hours and for search, so both mean the same.
create function public.chosen_hours(on_day date, start_time time, end_time time) returns tstzrange
language plpgsql stable set search_path = ''
as $$
declare
  local_start timestamp := on_day + start_time;
  local_end timestamp := on_day + end_time;
  chosen_start timestamptz;
  chosen_end timestamptz;
  chosen time;
begin
  -- An infinite date would give empty hours, which are inside any hours.
  if on_day is null or not isfinite(on_day) then raise exception 'hours_invalid'; end if;
  foreach chosen in array array[start_time, end_time] loop
    if chosen is null or chosen >= '24:00' or extract(epoch from chosen) % 1800 <> 0 then
      raise exception 'hours_invalid';
    end if;
  end loop;
  if start_time = end_time then raise exception 'hours_identical'; end if;
  if end_time < start_time then local_end := local_end + interval '1 day'; end if;

  chosen_start := local_start at time zone 'Asia/Jerusalem';
  chosen_end := local_end at time zone 'Asia/Jerusalem';
  -- When summer time starts, one hour is skipped. Such a time comes back as another one.
  if chosen_start at time zone 'Asia/Jerusalem' <> local_start
    or chosen_end at time zone 'Asia/Jerusalem' <> local_end then
    raise exception 'hour_does_not_exist';
  end if;
  if chosen_start <= now() then raise exception 'hours_already_started'; end if;
  return tstzrange(chosen_start, chosen_end, '[)');
end;
$$;

revoke execute on function public.chosen_hours(date, time, time) from public, anon, authenticated;

-- As before, with the checks of the hours moved to chosen_hours.
create or replace function public.add_free_hours(on_day date, start_time time, end_time time) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  hours tstzrange;
begin
  -- One change at a time for each babysitter, so two additions cannot block each other.
  perform 1 from public.profiles where user_id = auth.uid() and role = 'babysitter' for no key update;
  if not found then raise exception 'not_a_babysitter'; end if;

  hours := public.chosen_hours(on_day, start_time, end_time);
  insert into public.availability (sitter_id, starts_at, ends_at) values (auth.uid(), lower(hours), upper(hours));
exception
  when exclusion_violation then raise exception 'hours_overlap';
end;
$$;

-- Names are the same if they differ only in spaces and hyphens (AC3.9). The last one is the Hebrew hyphen.
-- A name with nothing else is no name, and matches nothing.
create function public.plain_name(name text) returns text
language sql immutable set search_path = ''
return nullif(regexp_replace(name, '[\s\-־]', '', 'g'), '');

revoke execute on function public.plain_name(text) from public, anon, authenticated;

-- The babysitters who are free for all of the hours, in the order of the results. The neighborhood
-- (`near`) changes only the order.
create function public.search_sitters(
  in_city public.city,
  on_day date,
  start_time time,
  end_time time,
  near text default null
) returns table (
  sitter_id uuid,
  first_name text,
  age integer,
  cities public.city[],
  experience_years integer,
  hourly_rate integer,
  description text,
  badge_shape public.badge_shape,
  badge_color public.badge_color
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  hours tstzrange;
  israel_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if not exists (select 1 from public.profiles p where p.user_id = auth.uid() and p.role = 'parent') then
    raise exception 'not_a_parent';
  end if;
  if in_city is null then raise exception 'city_missing'; end if;
  hours := public.chosen_hours(on_day, start_time, end_time);

  return query
  select
    s.user_id,
    p.first_name,
    extract(year from age(israel_today, b.birth_date))::integer,
    array(select c.city from public.sitter_cities c where c.sitter_id = s.user_id order by c.city),
    s.experience_years,
    s.hourly_rate,
    s.description,
    s.badge_shape,
    s.badge_color
  from public.sitter_profiles s -- a row here means a complete profile (AC2.5)
  join public.profiles p on p.user_id = s.user_id
  join public.birth_dates b on b.user_id = s.user_id
  where exists (select 1 from public.sitter_cities c where c.sitter_id = s.user_id and c.city = in_city)
    and exists (
      select 1 from public.availability a
      where a.sitter_id = s.user_id and tstzrange(a.starts_at, a.ends_at, '[]') @> hours
    )
    and not exists (
      select 1 from public.requests r
      where r.sitter_id = s.user_id
        and r.status = 'accepted'
        and tstzrange(r.starts_at, r.ends_at, '[)') && hours
    )
  order by
    exists (
      select 1 from public.sitter_neighborhoods n
      where n.sitter_id = s.user_id and n.city = in_city and public.plain_name(n.name) = public.plain_name(near)
    ) desc,
    s.hourly_rate,
    p.first_name,
    s.user_id;
end;
$$;

revoke execute on function public.search_sitters(public.city, date, time, time, text) from public, anon;
grant execute on function public.search_sitters(public.city, date, time, time, text) to authenticated;
