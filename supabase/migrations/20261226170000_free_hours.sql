-- The babysitter's free hours (AC2.2 to AC2.4). Times are stored in UTC and chosen in Israel time.

create table public.availability (
  id uuid primary key default gen_random_uuid(),
  sitter_id uuid not null references public.profiles (user_id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at),
  -- Both ends are included, so hours that only touch are refused too.
  constraint no_overlapping_hours exclude using gist (
    sitter_id with =,
    tstzrange(starts_at, ends_at, '[]') with &&
  )
);

-- Nobody writes directly. Parents will reach free hours only through search.
alter table public.availability enable row level security;
revoke all on public.availability from anon, authenticated;
grant select on public.availability to authenticated;
grant select, insert, update, delete on public.availability to service_role;

create policy "A babysitter reads her own free hours" on public.availability
  for select to authenticated
  using (sitter_id = (select auth.uid()));

-- An end that is not later than the start is on the next day.
create function public.add_free_hours(on_day date, start_time time, end_time time) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  local_start timestamp := on_day + start_time;
  local_end timestamp := on_day + end_time;
  new_start timestamptz;
  new_end timestamptz;
  chosen time;
begin
  -- One change at a time for each babysitter, so two additions cannot block each other.
  perform 1 from public.profiles where user_id = auth.uid() and role = 'babysitter' for no key update;
  if not found then raise exception 'not_a_babysitter'; end if;
  if on_day is null then raise exception 'hours_invalid'; end if;
  foreach chosen in array array[start_time, end_time] loop
    if chosen is null or chosen >= '24:00' or extract(epoch from chosen) % 1800 <> 0 then
      raise exception 'hours_invalid';
    end if;
  end loop;
  if start_time = end_time then raise exception 'hours_identical'; end if;
  if end_time < start_time then local_end := local_end + interval '1 day'; end if;

  new_start := local_start at time zone 'Asia/Jerusalem';
  new_end := local_end at time zone 'Asia/Jerusalem';
  -- When summer time starts, one hour is skipped. Such a time comes back as another one.
  if new_start at time zone 'Asia/Jerusalem' <> local_start
    or new_end at time zone 'Asia/Jerusalem' <> local_end then
    raise exception 'hour_does_not_exist';
  end if;
  if new_start <= now() then raise exception 'hours_already_started'; end if;

  insert into public.availability (sitter_id, starts_at, ends_at) values (auth.uid(), new_start, new_end);
exception
  when exclusion_violation then raise exception 'hours_overlap';
end;
$$;

create function public.delete_free_hours(hours_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  hours public.availability;
begin
  -- The same lock as in accept_request, so a request cannot be accepted while its hours are deleted.
  perform 1 from public.profiles where user_id = auth.uid() and role = 'babysitter' for no key update;
  if not found then raise exception 'not_a_babysitter'; end if;

  select * into hours from public.availability where id = hours_id and sitter_id = auth.uid();
  if not found then raise exception 'hours_not_found'; end if;

  if exists (
    select 1 from public.requests r
    where r.sitter_id = auth.uid()
      and r.status = 'accepted'
      and tstzrange(r.starts_at, r.ends_at, '[)') && tstzrange(hours.starts_at, hours.ends_at, '[)')
  ) then
    raise exception 'hours_booked';
  end if;

  delete from public.availability where id = hours.id;
end;
$$;

revoke execute on function public.add_free_hours(date, time, time), public.delete_free_hours(uuid) from public, anon;
grant execute on function public.add_free_hours(date, time, time), public.delete_free_hours(uuid) to authenticated;
