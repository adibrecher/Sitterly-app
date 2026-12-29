-- The mark and the dot that tell one side that the other side cancelled their booking (AC4.11).

-- Whether the side that did not cancel has seen the cancellation in its list. Only that side can set it,
-- through see_cancellations. Nobody writes it directly.
alter table public.requests add column cancel_seen boolean not null default false;

-- A booking that the other side cancelled, and that the caller has not seen yet. A request cancelled
-- before an answer gives no mark (AC4.14), and the side that cancelled gets none.
create function public.cancelled_new(r public.requests) returns boolean
language sql stable security definer set search_path = ''
as $$
  select r.status = 'cancelled'
    and not r.cancelled_before_answer
    and r.cancelled_by <> auth.uid()
    and auth.uid() in (r.parent_id, r.sitter_id)
    and not r.cancel_seen;
$$;

revoke execute on function public.cancelled_new(public.requests) from public, anon, authenticated;

-- As before, with cancelled_new.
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
  cancelled_before_answer boolean,
  cancelled_new boolean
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
    r.cancelled_before_answer,
    public.cancelled_new(r)
  from public.requests r
  join public.profiles p on p.user_id = r.sitter_id
  join public.sitter_profiles s on s.user_id = r.sitter_id
  where r.parent_id = auth.uid() and not r.hidden_by_parent
  order by r.created_at desc, r.id;
$$;

-- As before, with cancelled_new.
drop function public.requests_received();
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
  cancelled_before_answer boolean,
  cancelled_new boolean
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
      r.cancelled_before_answer,
      public.cancelled_new(r)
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

-- For the dot in the bar. It does not depend on what the side that cancelled deleted from its own
-- list; a booking that the caller deleted from its list is not counted, because it cannot be seen there.
create function public.unseen_cancellations() returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer from public.requests r
  where auth.uid() in (r.parent_id, r.sitter_id) -- so that only the caller's requests are read
    and r.status = 'cancelled'
    and public.cancelled_new(r)
    and not (r.parent_id = auth.uid() and r.hidden_by_parent)
    and not (r.sitter_id = auth.uid() and r.hidden_by_sitter);
$$;

-- A list marks the cancellations it has just shown, by their ids, so that one cancelled while the list
-- was being drawn is not marked before it is seen. Only for the side that did not cancel.
create function public.see_cancellations(request_ids uuid[]) returns void
language sql security definer set search_path = ''
as $$
  update public.requests r set cancel_seen = true
  where r.id = any(request_ids) and public.cancelled_new(r);
$$;

revoke execute on function public.my_requests(), public.requests_received(), public.unseen_cancellations(),
  public.see_cancellations(uuid[]) from public, anon;
grant execute on function public.my_requests(), public.requests_received(), public.unseen_cancellations(),
  public.see_cancellations(uuid[]) to authenticated;
