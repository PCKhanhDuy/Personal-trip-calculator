-- ===========================================================================
--  Chia tiền chuyến đi — lược đồ cơ sở dữ liệu
--  Chạy một lần trong Supabase → SQL Editor → New query → Run.
--  Chạy lại nhiều lần cũng không sao (dùng "if not exists" / "or replace").
-- ===========================================================================

create extension if not exists "pgcrypto";   -- cho gen_random_uuid()

-- ------------------------------ Bảng dữ liệu ------------------------------

create table if not exists public.trips (
  id          uuid primary key default gen_random_uuid(),
  name        text        not null check (length(btrim(name)) > 0),
  round_unit  integer     not null default 1000 check (round_unit in (1, 1000, 10000)),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.people (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid        not null references public.trips (id) on delete cascade,
  name        text        not null check (length(btrim(name)) > 0),
  created_at  timestamptz not null default now()
);

create table if not exists public.expenses (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid        not null references public.trips (id) on delete cascade,
  title       text        not null check (length(btrim(title)) > 0),
  amount      bigint      not null check (amount >= 0),
  -- 'even': chia đều cho mọi người tham gia
  -- 'custom': mỗi người một mức, ghi ở expense_members.amount
  split_mode  text        not null default 'even' check (split_mode in ('even', 'custom')),
  -- Người ứng tiền rời nhóm thì khoản chi vẫn còn, chỉ mất thông tin ai ứng
  payer_id    uuid        references public.people (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- Ai cùng chịu khoản chi nào (quan hệ nhiều–nhiều)
create table if not exists public.expense_members (
  expense_id  uuid not null references public.expenses (id) on delete cascade,
  person_id   uuid not null references public.people (id)   on delete cascade,
  -- Chỉ dùng khi split_mode = 'custom': số tiền riêng của người này.
  -- Chia đều thì để null, mức chia tính từ amount / số người.
  amount      bigint check (amount is null or amount >= 0),
  primary key (expense_id, person_id)
);

-- --------- Bổ sung cho database đã tạo từ trước (chạy lại không sao) --------

alter table public.expenses
  add column if not exists split_mode text not null default 'even';

alter table public.expenses
  drop constraint if exists expenses_split_mode_check;
alter table public.expenses
  add constraint expenses_split_mode_check check (split_mode in ('even', 'custom'));

alter table public.expense_members
  add column if not exists amount bigint;

alter table public.expense_members
  drop constraint if exists expense_members_amount_check;
alter table public.expense_members
  add constraint expense_members_amount_check check (amount is null or amount >= 0);

create index if not exists people_trip_idx           on public.people (trip_id);
create index if not exists expenses_trip_idx         on public.expenses (trip_id);
create index if not exists expense_members_person_idx on public.expense_members (person_id);

-- --------------------------------- Bảo mật --------------------------------
-- Bật RLS và KHÔNG tạo policy nào: anon / authenticated không đọc ghi được gì.
-- Chỉ service_role (chạy ở server, key không bao giờ lộ ra trình duyệt) đi qua được.

alter table public.trips           enable row level security;
alter table public.people          enable row level security;
alter table public.expenses        enable row level security;
alter table public.expense_members enable row level security;

grant all on table public.trips, public.people, public.expenses, public.expense_members
  to service_role;

revoke all on table public.trips, public.people, public.expenses, public.expense_members
  from anon, authenticated;

-- ---------------------------- Kiểm tra nhanh ------------------------------
-- Chạy xong nên thấy 4 dòng:
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('trips', 'people', 'expenses', 'expense_members')
order by table_name;
