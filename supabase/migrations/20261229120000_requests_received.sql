-- The babysitter's Requests received (S8), answers that check the free hours again, and deleting a
-- request from one's own list (AC2.8, AC4.3, AC4.13, AC4.14, AC4.15).

-- Each side hides a request only from its own list (AC4.15). Nobody writes these directly.
alter table public.requests
  add column hidden_by_parent boolean not null default false,
  add column hidden_by_sitter boolean not null default false;

-- The state that both lists show. It is calculated and not stored, so that a cancelled booking
-- releases the requests it locked, and a booking ends by itself.
-- booked: another accepted booking overlaps it (D5). unavailable: her free hours no longer cover it.
create function public.request_state(r public.requests) returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when r.status = 'accepted' and r.ends_at <= now() then 'ended'
    when r.status <> 'pending' then r.status::text
    when r.starts_at <= now() then 'expired'
    when exists (
      select 1 from public.requests b
      where b.sitter_id = r.sitter_id
        and b.status = 'accepted'
        and b.id <> r.id
        and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(r.starts_at, r.ends_at, '[)')
    ) then 'booked'
    when not exists (
      select 1 from public.availability a
      where a.sitter_id = r.sitter_id
        and tstzrange(a.starts_at, a.ends_at, '[]') @> tstzrange(r.starts_at, r.ends_at, '[)')
    ) then 'unavailable'
    else 'pending'
  end;
$$;

revoke execute on function public.request_state(public.requests) from public, anon, authenticated;

-- As before, and also refused when her free hours no longer cover the request (AC4.13).
create or replace function public.accept_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  -- One answer at a time for each babysitter, and the same lock as in delete_free_hours.
  perform 1 from public.profiles where user_id = auth.uid() for no key update;

  select * into found_request from public.requests
  where id = request_id and sitter_id = auth.uid() for update;

  if not found then raise exception 'request_not_found'; end if;
  if found_request.status <> 'pending' then raise exception 'request_already_answered'; end if;
  if found_request.starts_at <= now() then raise exception 'request_expired'; end if;
  if not exists (
    select 1 from public.availability a
    where a.sitter_id = found_request.sitter_id
      and tstzrange(a.starts_at, a.ends_at, '[]') @> tstzrange(found_request.starts_at, found_request.ends_at, '[)')
  ) then
    raise exception 'hours_not_available';
  end if;

  update public.requests set status = 'accepted' where id = found_request.id;
exception
  when exclusion_violation then raise exception 'hours_already_booked';
end;
$$;

-- What a parent sees in My requests (S6), newest first. For the parent, booked hours are also
-- "no longer available" (AC4.13). sitter_id lets the screen find the phone of an accepted booking,
-- which the rule on contacts shows only then.
drop function public.my_requests();
create function public.my_requests() returns table (
  id uuid,
  state text,
  sitter_id uuid,
  first_name text,
  badge_shape public.badge_shape,
  badge_color public.badge_color,
  area public.city,
  starts_at timestamptz,
  ends_at timestamptz,
  note text,
  cancelled_by_me boolean,
  cancelled_before_answer boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    r.id,
    case public.request_state(r) when 'booked' then 'unavailable' else public.request_state(r) end,
    r.sitter_id,
    p.first_name,
    s.badge_shape,
    s.badge_color,
    r.area,
    r.starts_at,
    r.ends_at,
    r.note,
    r.cancelled_by is not null and r.cancelled_by = r.parent_id,
    r.cancelled_before_answer
  from public.requests r
  join public.profiles p on p.user_id = r.sitter_id
  join public.sitter_profiles s on s.user_id = r.sitter_id
  where r.parent_id = auth.uid() and not r.hidden_by_parent
  order by r.created_at desc, r.id;
$$;

-- What a babysitter sees in Requests received (S8): waiting requests first, the soonest first, then
-- the others, newest first. Only once her profile is complete (AC2.8).
create function public.requests_received() returns table (
  id uuid,
  state text,
  parent_id uuid,
  first_name text,
  area public.city,
  starts_at timestamptz,
  ends_at timestamptz,
  note text,
  cancelled_by_me boolean,
  cancelled_before_answer boolean
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid() and role = 'babysitter') then
    raise exception 'not_a_babysitter';
  end if;
  if not exists (select 1 from public.sitter_profiles where user_id = auth.uid()) then
    raise exception 'profile_incomplete';
  end if;

  return query
    select
      r.id,
      public.request_state(r),
      r.parent_id,
      p.first_name,
      r.area,
      r.starts_at,
      r.ends_at,
      r.note,
      r.cancelled_by is not null and r.cancelled_by = r.sitter_id,
      r.cancelled_before_answer
    from public.requests r
    join public.profiles p on p.user_id = r.parent_id
    where r.sitter_id = auth.uid() and not r.hidden_by_sitter
    order by
      public.request_state(r) = 'pending' desc,
      case when public.request_state(r) = 'pending' then r.starts_at end,
      r.created_at desc,
      r.id;
end;
$$;

-- The parent cancels a request that waits, as before (AC4.14). The babysitter can cancel one only
-- when she cannot answer it, because its hours are booked or no longer free (AC4.13).
create or replace function public.cancel_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  -- The same lock as in accept_request and delete_free_hours, so that the state that lets the babysitter
  -- cancel cannot change while she does.
  perform 1 from public.profiles p
  join public.requests r on r.sitter_id = p.user_id
  where r.id = request_id and auth.uid() in (r.parent_id, r.sitter_id)
  for no key update of p;

  select * into found_request from public.requests
  where id = request_id and auth.uid() in (parent_id, sitter_id) for update;

  if not found then raise exception 'request_not_found'; end if;
  if found_request.cancelled_before_answer then raise exception 'request_already_cancelled'; end if;
  if found_request.status <> 'pending' then raise exception 'request_already_answered'; end if;
  if found_request.starts_at <= now() then raise exception 'request_expired'; end if;
  if auth.uid() = found_request.sitter_id
    and public.request_state(found_request) not in ('booked', 'unavailable') then
    raise exception 'request_can_be_answered';
  end if;

  update public.requests
  set status = 'cancelled', cancelled_by = auth.uid(), cancelled_before_answer = true
  where id = found_request.id;
end;
$$;

-- Hides a request from the caller's list only, once it can no longer happen (AC4.15).
create function public.hide_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  select * into found_request from public.requests
  where id = request_id and auth.uid() in (parent_id, sitter_id) for update;

  if not found then raise exception 'request_not_found'; end if;
  if public.request_state(found_request) not in ('declined', 'expired', 'cancelled', 'ended') then
    raise exception 'request_still_open';
  end if;

  if auth.uid() = found_request.parent_id then
    update public.requests set hidden_by_parent = true where id = found_request.id;
  else
    update public.requests set hidden_by_sitter = true where id = found_request.id;
  end if;
end;
$$;

revoke execute on function public.my_requests(), public.requests_received(), public.hide_request(uuid) from public, anon;
grant execute on function public.my_requests(), public.requests_received(), public.hide_request(uuid) to authenticated;
