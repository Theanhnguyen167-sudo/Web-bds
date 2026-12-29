-- Supabase SQL Editor: run this entire transaction once, after identification_codes.sql
-- if using that legacy script. Do not reinstall the legacy trigger afterwards.
begin;
lock table public.listings in access exclusive mode;
alter table public.listings add column if not exists listing_code text;
create sequence if not exists public.seq_bds_code start 125 maxvalue 99999;
drop trigger if exists trg_generate_listing_code on public.listings;

-- Keep legacy public codes, including codes in older JSON fields.
update public.listings as l set listing_code = coalesce(
  case when to_jsonb(l)->>'code' ~* '^BDS-[0-9]{5}$' then to_jsonb(l)->>'code' end,
  case when to_jsonb(l)->>'propertyCode' ~* '^BDS-[0-9]{5}$' then to_jsonb(l)->>'propertyCode' end,
  case when to_jsonb(l)->>'property_code' ~* '^BDS-[0-9]{5}$' then to_jsonb(l)->>'property_code' end)
where listing_code is null or listing_code !~* '^BDS-[0-9]{5}$';

create unique index if not exists listings_bds_unique on public.listings (upper(listing_code));
create or replace function public.fn_generate_listing_code()
returns trigger language plpgsql security definer set search_path = pg_catalog as $$
declare
  n bigint;
begin
  if tg_op = 'UPDATE' and old.listing_code is not null then
    new.listing_code := old.listing_code;
    return new;
  end if;
  loop
    n := nextval('public.seq_bds_code');
    if n > 99999 then raise exception 'BDS codes exhausted'; end if;
    new.listing_code := 'BDS-' || lpad(n::text, 5, '0');
    exit when not exists (select 1 from public.listings where upper(listing_code) = new.listing_code);
  end loop;
  return new;
end $$;
create trigger trg_generate_listing_code before insert or update of listing_code on public.listings
for each row execute function public.fn_generate_listing_code();
update public.listings set listing_code = null where listing_code is null;
alter table public.listings alter column listing_code set not null;
commit;
