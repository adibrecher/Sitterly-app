-- A parent sends a request, sees their requests, and can cancel one that is still pending
-- (AC4.1, AC4.2, AC4.7, AC4.13, AC4.14).

alter table public.requests
  add column area public.city not null, -- there are no requests yet: until now nothing could send one
  add column note text check (note ~ '\S' and char_length(note) <= 200),
  -- Tells a request that was cancelled while pending from a booking that was cancelled.
  add column cancelled_before_answer boolean not null default false
    check (not cancelled_before_answer or status = 'cancelled');

-- One pending request for the same hours, also when two are sent at the same moment (AC4.2).
create unique index one_pending_request on public.requests (sitter_id, parent_id, starts_at, ends_at)
  where (status = 'pending');

create function public.send_request(
  to_sitter uuid,
  in_city public.city,
  on_day date,
  start_time time,
  end_time time,
  new_note text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  clean_note text := nullif(regexp_replace(new_note, '^\s+|\s+$', '', 'g'), '');
  hours tstzrange;
begin
  -- The search itself decides who is available, and refuses anyone who is not a parent. If the hours
  -- are taken right after this check, the request is shown as no longer available.
  if not exists (
    select 1 from public.search_sitters(in_city, on_day, start_time, end_time) s where s.sitter_id = to_sitter
  ) then
    raise exception 'hours_not_available';
  end if;
  if char_length(clean_note) > 200 then raise exception 'note_too_long'; end if;

  hours := public.chosen_hours(on_day, start_time, end_time);
  insert into public.requests (parent_id, sitter_id, area, starts_at, ends_at, note)
  values (auth.uid(), to_sitter, in_city, lower(hours), upper(hours), clean_note);
exception
  when unique_violation then raise exception 'request_already_sent';
end;
$$;

-- Apart from cancel_booking, so that a parent who meant to cancel a pending request does not cancel
-- a booking that was accepted a moment earlier (AC4.14).
create function public.cancel_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  select * into found_request from public.requests
  where id = request_id and parent_id = auth.uid() for update;

  if not found then raise exception 'request_not_found'; end if;
  if found_request.cancelled_before_answer then raise exception 'request_already_cancelled'; end if;
  if found_request.status <> 'pending' then raise exception 'request_already_answered'; end if;
  if found_request.starts_at <= now() then raise exception 'request_expired'; end if;

  update public.requests
  set status = 'cancelled', cancelled_by = auth.uid(), cancelled_before_answer = true
  where id = found_request.id;
end;
$$;

-- What a parent sees in My requests (S6), newest first. Expired and unavailable are calculated and not
-- stored, so a cancelled booking releases the requests it locked.
create function public.my_requests() returns table (
  id uuid,
  state text,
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
    case
      when r.status <> 'pending' then r.status::text
      when r.starts_at <= now() then 'expired'
      when not exists (
        select 1 from public.availability a
        where a.sitter_id = r.sitter_id
          and tstzrange(a.starts_at, a.ends_at, '[]') @> tstzrange(r.starts_at, r.ends_at, '[)')
      ) or exists (
        select 1 from public.requests b
        where b.sitter_id = r.sitter_id
          and b.status = 'accepted'
          and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(r.starts_at, r.ends_at, '[)')
      ) then 'unavailable'
      else 'pending'
    end,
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
  where r.parent_id = auth.uid()
  order by r.created_at desc, r.id;
$$;

revoke execute on function
  public.send_request(uuid, public.city, date, time, time, text), public.cancel_request(uuid), public.my_requests()
from public, anon;
grant execute on function
  public.send_request(uuid, public.city, date, time, time, text), public.cancel_request(uuid), public.my_requests()
to authenticated;
