-- Đối chiếu public.users, listings và appointments với lib/supabase/schema.sql trước khi áp dụng.
-- Chạy trên staging trước. Không tự ghép hồ sơ cũ theo email.
begin;
alter table public.listings drop constraint if exists listings_status_check;
alter table public.listings add constraint listings_status_check check (status in ('active','pending','sold','rejected','draft','expired','hidden')) not valid;
alter table public.listings add column if not exists listing_code text;
create sequence if not exists public.presentation_listing_code_seq start with 100000;
select setval('public.presentation_listing_code_seq',
  greatest((select last_value from public.presentation_listing_code_seq),
    coalesce((select max(substring(listing_code from 5)::bigint)+1 from public.listings where listing_code ~ '^BDS-[0-9]+$'),100000)), false);
alter table public.listings alter column listing_code set default ('BDS-' || nextval('public.presentation_listing_code_seq')::text);
-- Bảo toàn mã đã cấp, chỉ bổ sung mã cho căn còn thiếu.
update public.listings set listing_code = default where listing_code is null;
create unique index if not exists listings_code_guard on public.listings(listing_code);

alter table public.users add column if not exists firebase_uid text;
alter table public.users add column if not exists verification_status text default 'pending';
alter table public.users add column if not exists is_blocked boolean default false;
create unique index if not exists users_firebase_uid_unique on public.users(firebase_uid);
alter table public.users add column if not exists agent_code text;
alter table public.users add column if not exists owner_code text;
alter table public.users add column if not exists referred_by_agent_code text;
alter table public.listings add column if not exists rejection_reason text;
alter table public.listings add column if not exists submission_id uuid;
create unique index if not exists listing_request_unique on public.listings(user_id,submission_id);
alter table public.appointments add column if not exists broker_referral_code text;
create unique index if not exists appointment_active_slot_unique
  on public.appointments(listing_id, appointment_date, time_slot)
  where status in ('pending','confirmed');
-- Các API Next.js kiểm tra Firebase rồi truy vấn bằng khóa máy chủ.
-- Không cho trình duyệt tự sửa quyền, liên kết hoặc bỏ qua kiểm duyệt.
revoke insert, update, delete on public.users, public.listings, public.appointments, public.saved_listings from anon, authenticated;
revoke select on public.users, public.appointments, public.saved_listings from anon, authenticated;
alter table public.appointments add column if not exists idempotency_key text;
create unique index if not exists appointment_request_guard on public.appointments(idempotency_key);
create or replace function public.notify_listing_visit() returns trigger
language plpgsql security definer set search_path = '' as $visit$
declare
  recipient uuid;
begin
  if tg_op = 'INSERT' then
    select user_id into recipient from public.listings where id = new.listing_id and status = 'active' for share;
    if recipient is null or recipient is distinct from new.seller_id then
      raise exception 'Listing owner changed';
    end if;
  else
    if old.status = new.status then return new; end if;
    recipient := case when new.status = 'cancelled' and new.cancelled_by = new.buyer_id then new.seller_id else new.buyer_id end;
  end if;
  if recipient is not null then
    insert into public.notifications(recipient_user_id,category,type,title,content,listing_id,appointment_id,link)
    values (recipient::text, 'appointment', 'appointment_' || new.status,
      case new.status when 'pending' then 'Có lịch xem mới' when 'confirmed' then 'Đã xác nhận lịch xem'
        when 'cancelled' then 'Đã hủy lịch xem' else 'Cập nhật lịch xem' end,
      to_char(new.appointment_date,'DD/MM/YYYY') || ' ' || new.time_slot,new.listing_id,new.id,'/dashboard?tab=appointments');
  end if;
  return new;
end;
$visit$;
alter table public.appointments add column if not exists cancelled_by uuid;
drop trigger if exists notify_listing_visit on public.appointments;
create trigger notify_listing_visit after insert or update of status on public.appointments
  for each row execute function public.notify_listing_visit();
-- Thực hiện sau khi kiểm tra quyền và các policy hiện hữu trên staging.
alter table public.users add column if not exists referred_at timestamptz;
create unique index if not exists users_owner_code_unique on public.users(owner_code);
create unique index if not exists users_agent_code_unique on public.users(agent_code);
create sequence if not exists public.owner_profile_code_seq start with 10000;
select setval('public.owner_profile_code_seq',
  greatest((select last_value from public.owner_profile_code_seq),
    coalesce((select max(substring(owner_code from 4)::bigint)+1 from public.users where owner_code ~ '^CN-[0-9]+$'), 10000)), false);
create or replace function public.assign_firebase_owner_code() returns trigger
language plpgsql set search_path = '' as $owner$
begin
  if new.notification_preferences->>'business_role' = 'owner' and new.owner_code is null then
    new.owner_code := 'CN-' || nextval('public.owner_profile_code_seq')::text;
  end if;
  return new;
end;
$owner$;
drop trigger if exists assign_firebase_owner_code on public.users;
create trigger assign_firebase_owner_code before insert on public.users
  for each row execute function public.assign_firebase_owner_code();
alter table public.listings add column if not exists private_documents text[] default '{}';
alter table public.listings add column if not exists survey_date text;
alter table public.listings add column if not exists survey_time_slot text;
do $storage$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id,name,public)
      values ('private-listing-documents','private-listing-documents',false) on conflict(id) do nothing;
    if exists(select 1 from storage.buckets where id='private-listing-documents' and public) then
      raise exception 'Bucket riêng đã tồn tại ở chế độ công khai';
    end if;
    drop policy if exists prevent_public_visit_documents on storage.objects;
    create policy prevent_public_visit_documents on storage.objects as restrictive for all to anon,authenticated
      using (bucket_id <> 'private-listing-documents') with check (bucket_id <> 'private-listing-documents');
  end if;
end;
$storage$;
-- Chỉ cho phép đọc qua API đã loại giấy tờ và trường riêng tư.
revoke select on public.listings from public, anon, authenticated;
revoke all on public.notifications from public,anon,authenticated;
revoke insert, update, delete on public.listings from public;
create or replace function public.review_result_note() returns trigger
language plpgsql security definer set search_path = '' as $review$
begin
  if old.status is distinct from new.status and new.user_id is not null and new.status in ('active','rejected','hidden') then
    insert into public.notifications(recipient_user_id,category,type,title,content,listing_id,link)
    values(new.user_id::text,'listing','listing_' || new.status,
      case new.status when 'active' then 'Đã duyệt tin' when 'rejected' then 'Cần sửa hồ sơ' else 'Tin đã ẩn' end,
      new.title || case when new.status='rejected' then ' • ' || coalesce(new.rejection_reason,'') else '' end,
      new.id,'/dashboard?tab=listings');
  end if;
  return new;
end;
$review$;
drop trigger if exists notify_review_result on public.listings;
create trigger notify_review_result after update of status on public.listings
  for each row execute function public.review_result_note();
commit;
