-- A daily job calls this so that the free project is not paused for inactivity.
-- It reads no table and returns no data, so the public key is enough.
create function public.keep_alive() returns boolean
language sql stable set search_path = ''
as $$ select true $$;

revoke execute on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;
