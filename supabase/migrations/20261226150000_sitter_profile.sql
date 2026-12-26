-- The babysitter's profile (AC2.1, AC2.7, AC2.9). It is saved whole or not at all, so a row in
-- sitter_profiles means that the profile is complete.

create type public.city as enum (
  'tel_aviv', 'ramat_gan', 'givatayim', 'holon', 'bat_yam',
  'rishon_lezion', 'petah_tikva', 'jerusalem', 'haifa', 'beer_sheva'
);
create type public.badge_shape as enum ('circle', 'rectangle', 'cloud');
create type public.badge_color as enum ('pink', 'blue', 'green');

create table public.sitter_profiles (
  user_id uuid primary key references public.profiles (user_id) on delete cascade,
  experience_years integer not null check (experience_years between 0 and 60),
  description text not null check (description ~ '\S' and char_length(description) <= 300),
  hourly_rate integer not null check (hourly_rate between 1 and 300),
  badge_shape public.badge_shape not null default 'circle',
  badge_color public.badge_color not null default 'pink'
);

create table public.sitter_cities (
  sitter_id uuid not null references public.sitter_profiles (user_id) on delete cascade,
  city public.city not null,
  primary key (sitter_id, city)
);

-- Names come from the list in docs/NEIGHBORHOODS.md or are typed. Only in a city she chose.
create table public.sitter_neighborhoods (
  sitter_id uuid not null,
  city public.city not null,
  name text not null check (name ~ '\S' and char_length(name) <= 40),
  primary key (sitter_id, city, name),
  foreign key (sitter_id, city) references public.sitter_cities (sitter_id, city) on delete cascade
);

-- Only the babysitter reads these for now. What parents may read comes with search.
-- Nobody writes directly: there is no write permission and no write rule.
alter table public.sitter_profiles enable row level security;
alter table public.sitter_cities enable row level security;
alter table public.sitter_neighborhoods enable row level security;

revoke all on public.sitter_profiles, public.sitter_cities, public.sitter_neighborhoods from anon, authenticated;
grant select on public.sitter_profiles, public.sitter_cities, public.sitter_neighborhoods to authenticated;
grant select, insert, update, delete
  on public.sitter_profiles, public.sitter_cities, public.sitter_neighborhoods to service_role;

create policy "A babysitter reads her own profile" on public.sitter_profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "A babysitter reads her own cities" on public.sitter_cities
  for select to authenticated
  using (sitter_id = (select auth.uid()));

create policy "A babysitter reads her own neighborhoods" on public.sitter_neighborhoods
  for select to authenticated
  using (sitter_id = (select auth.uid()));

-- The only way to save. It finds out by itself who is calling, and any wrong detail undoes all of it.
-- new_neighborhoods is a list of {"city": ..., "name": ...}.
create function public.save_sitter_profile(
  new_experience_years integer,
  new_description text,
  new_hourly_rate integer,
  new_cities public.city[],
  new_neighborhoods jsonb,
  new_badge_shape public.badge_shape,
  new_badge_color public.badge_color
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  sitter uuid := auth.uid();
begin
  -- One save at a time for each babysitter, so two of them cannot mix.
  perform 1 from public.profiles where user_id = sitter and role = 'babysitter' for no key update;
  if not found then raise exception 'not_a_babysitter'; end if;
  if coalesce(cardinality(new_cities), 0) = 0 then raise exception 'cities_missing'; end if;

  insert into public.sitter_profiles
    (user_id, experience_years, description, hourly_rate, badge_shape, badge_color)
  values (
    sitter, new_experience_years, new_description, new_hourly_rate,
    coalesce(new_badge_shape, 'circle'), coalesce(new_badge_color, 'pink')
  )
  on conflict (user_id) do update set
    experience_years = excluded.experience_years,
    description = excluded.description,
    hourly_rate = excluded.hourly_rate,
    badge_shape = excluded.badge_shape,
    badge_color = excluded.badge_color;

  -- Deleting a city deletes its neighborhoods with it.
  delete from public.sitter_cities where sitter_id = sitter;
  insert into public.sitter_cities (sitter_id, city)
    select distinct sitter, chosen from unnest(new_cities) as chosen;
  insert into public.sitter_neighborhoods (sitter_id, city, name)
    select distinct sitter, marked.city, marked.name
    from jsonb_to_recordset(coalesce(new_neighborhoods, '[]'::jsonb)) as marked (city public.city, name text);
end;
$$;

revoke execute on function public.save_sitter_profile(
  integer, text, integer, public.city[], jsonb, public.badge_shape, public.badge_color
) from public, anon;
grant execute on function public.save_sitter_profile(
  integer, text, integer, public.city[], jsonb, public.badge_shape, public.badge_color
) to authenticated;
