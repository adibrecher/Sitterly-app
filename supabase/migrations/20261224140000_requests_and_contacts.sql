-- People, their contact details, and booking requests.
-- Two rules are enforced here, so that no screen or direct call can go around them:
-- 1. A phone number and last name are readable by the other side only through an accepted booking (AC4.4).
-- 2. A babysitter never has two accepted bookings that overlap (AC4.6).

create extension if not exists btree_gist with schema extensions;

create type public.user_role as enum ('parent', 'babysitter');
create type public.request_status as enum ('pending', 'accepted', 'declined', 'cancelled');

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  first_name text not null check (btrim(first_name) <> '')
);

-- Apart from profiles, so that reading a profile can never return a phone number.
create table public.contacts (
  user_id uuid primary key references public.profiles (user_id) on delete cascade,
  phone text not null check (phone ~ '^05[0-9]{8}$'),
  last_name text check (btrim(last_name) <> '') -- babysitters only
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (user_id) on delete cascade,
  sitter_id uuid not null references public.profiles (user_id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  cancelled_by uuid references public.profiles (user_id) on delete cascade,
  check (ends_at > starts_at),
  check (parent_id <> sitter_id),
  check ((status = 'cancelled') = (cancelled_by is not null)),
  check (cancelled_by in (parent_id, sitter_id)),
  -- The end is not included, so a booking may start when another one ends.
  constraint no_double_booking exclude using gist (
    sitter_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status = 'accepted')
);

create index requests_parent_id_idx on public.requests (parent_id);
create index requests_sitter_id_idx on public.requests (sitter_id);

-- Who can read. Nobody can write directly: there is no write permission and no write rule.
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.requests enable row level security;

revoke all on public.profiles, public.contacts, public.requests from anon, authenticated;
grant select on public.profiles, public.contacts, public.requests to authenticated;
grant select, insert, update, delete on public.profiles, public.contacts, public.requests to service_role;

create policy "Users read their own profile" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users read the requests they are part of" on public.requests
  for select to authenticated
  using ((select auth.uid()) in (parent_id, sitter_id));

create policy "Users read their own contact details" on public.contacts
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "An accepted booking shows the other side's contact details" on public.contacts
  for select to authenticated
  using (
    exists (
      select 1
      from public.requests r
      where r.status = 'accepted'
        and (
          (r.parent_id = (select auth.uid()) and r.sitter_id = contacts.user_id)
          or (r.sitter_id = (select auth.uid()) and r.parent_id = contacts.user_id)
        )
    )
  );

-- The only way to answer or cancel. Each function finds out by itself who is calling.
create function public.accept_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  -- One answer at a time for each babysitter. The constraint above still decides.
  perform 1 from public.profiles where user_id = auth.uid() for no key update;

  select * into found_request from public.requests
  where id = request_id and sitter_id = auth.uid() for update;

  if not found then raise exception 'request_not_found'; end if;
  if found_request.status <> 'pending' then raise exception 'request_already_answered'; end if;
  if found_request.starts_at <= now() then raise exception 'request_expired'; end if;

  update public.requests set status = 'accepted' where id = found_request.id;
exception
  when exclusion_violation then raise exception 'hours_already_booked';
end;
$$;

create function public.decline_request(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  select * into found_request from public.requests
  where id = request_id and sitter_id = auth.uid() for update;

  if not found then raise exception 'request_not_found'; end if;
  if found_request.status <> 'pending' then raise exception 'request_already_answered'; end if;
  if found_request.starts_at <= now() then raise exception 'request_expired'; end if;

  update public.requests set status = 'declined' where id = found_request.id;
end;
$$;

create function public.cancel_booking(request_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  found_request public.requests;
begin
  select * into found_request from public.requests
  where id = request_id and auth.uid() in (parent_id, sitter_id) for update;

  if not found then raise exception 'request_not_found'; end if;
  if found_request.status <> 'accepted' then raise exception 'booking_not_accepted'; end if;
  if found_request.starts_at <= now() then raise exception 'booking_already_started'; end if;

  update public.requests set status = 'cancelled', cancelled_by = auth.uid() where id = found_request.id;
end;
$$;

revoke execute on function
  public.accept_request(uuid), public.decline_request(uuid), public.cancel_booking(uuid)
from public, anon;
grant execute on function
  public.accept_request(uuid), public.decline_request(uuid), public.cancel_booking(uuid)
to authenticated;
