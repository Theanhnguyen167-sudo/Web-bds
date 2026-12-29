-- Run in Supabase SQL Editor for databases missing the MG trigger or older CTV codes.
-- Check that notification_preferences.business_role or role matches the registered role first.
begin;
lock table public.users in share row exclusive mode;
alter table public.users
  add column if not exists agent_code varchar(20),
  add column if not exists referred_by_agent_code varchar(20),
  add column if not exists referred_at timestamptz;
create unique index if not exists users_agent_code_ci on public.users (upper(agent_code))
  where agent_code is not null and trim(agent_code) <> '';
create index if not exists idx_users_referred_by on public.users (referred_by_agent_code);
create sequence if not exists public.seq_mg_code start with 102;

-- Run before the legacy identity trigger, so it skips already allocated codes.
create or replace function public.assign_saved_mg_code() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare
  candidate bigint;
begin
  if tg_op = 'UPDATE' and old.agent_code ~* '^MG-[0-9]{5}$' then
    new.agent_code := old.agent_code;
    return new;
  end if;
  if coalesce(new.notification_preferences->>'business_role', new.role::text, '')
     in ('agent', 'broker', 'agency', 'tpkd') then
    loop
      candidate := nextval('public.seq_mg_code');
      if candidate > 99999 then raise exception 'MG codes exhausted'; end if;
      new.agent_code := 'MG-' || lpad(candidate::text, 5, '0');
      exit when not exists (select 1 from public.users where upper(agent_code) = new.agent_code);
    end loop;
  end if;
  return new;
end $$;

drop trigger if exists assign_saved_mg on public.users;
create trigger assign_saved_mg before insert or update of agent_code, role, notification_preferences on public.users
for each row execute function public.assign_saved_mg_code();

update public.users set agent_code = null
where coalesce(notification_preferences->>'business_role', role::text) in ('agent','broker','agency','tpkd')
and (agent_code is null or agent_code !~* '^MG-[0-9]{5}$');
commit;
