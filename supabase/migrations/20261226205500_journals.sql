create table public.journals (
 owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 version integer not null check (version>0),
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=10000000)
);
alter table public.journals enable row level security;
revoke all on public.journals from public, anon, authenticated;
grant select,insert,update(version,data) on public.journals to authenticated;
create policy read_own on public.journals for select to authenticated using (owner_id=(select auth.uid()));
create policy add_own on public.journals for insert to authenticated with check (owner_id=(select auth.uid()));
create policy change_own on public.journals for update to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));

create schema if not exists private;
create table private.signup_windows (bucket text primary key, resets timestamptz not null, attempts int not null);
grant usage on schema private to service_role;
grant select,insert,update,delete on private.signup_windows to service_role;
create function public.signup_slot(ip_key text) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 delete from private.signup_windows where resets < now();
 insert into private.signup_windows values ('total',now()+interval '10 minutes',1)
 on conflict (bucket) do update set attempts=private.signup_windows.attempts+1 returning attempts into n;
 if n>100 then return false; end if;
 insert into private.signup_windows values (ip_key,now()+interval '10 minutes',1)
 on conflict (bucket) do update set attempts=private.signup_windows.attempts+1 returning attempts into n;
 return n<=8;
end $$;
revoke all on function public.signup_slot(text) from public,anon,authenticated;
grant execute on function public.signup_slot(text) to service_role;