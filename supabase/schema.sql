-- ============================================================
-- JAY MURLIDHAR EDUCATION SERVICES LLP
-- Shree Murlidhar Career Institute (MCI School), Bhavnagar
-- Supabase PostgreSQL Schema (Free Tier Compatible)
-- ============================================================

-- 1. Receipts Table
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_no integer not null unique,
  student_name text not null,
  roll_no text not null,
  standard text not null,
  group_name text not null default 'General',
  medium text not null default 'GUJ',
  academic_year text not null default '2026-27',
  installment text not null default '1ST',
  course_type text not null default 'School + Foundation',
  fees_for text not null default 'Tuition & Coaching Fee',
  payment_date date not null,
  payment_mode text not null check (payment_mode in ('Online', 'Cash', 'Cheque')),
  payment_ref text default '',
  bank_name text default '',
  cheque_date date,
  gst_mode text not null default 'inclusive' check (gst_mode in ('inclusive', 'exclusive', 'exempt')),
  particular_label text not null,
  base_amount numeric(12, 2) not null,
  cgst_amount numeric(12, 2) not null default 0,
  sgst_amount numeric(12, 2) not null default 0,
  round_off numeric(12, 2) not null default 0,
  total_amount numeric(12, 2) not null,
  copy_type text not null default 'Original',
  remarks text default '',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_receipts_standard on public.receipts (standard);
create index if not exists idx_receipts_payment_date on public.receipts (payment_date desc);
create index if not exists idx_receipts_payment_mode on public.receipts (payment_mode);
create index if not exists idx_receipts_roll_no on public.receipts (roll_no);

-- 2. School Settings Table (Single Row id = 1)
create table if not exists public.school_settings (
  id integer primary key default 1 check (id = 1),
  legal_name text not null default 'JAY MURLIDHAR EDUCATION SERVICES LLP',
  institute_name text not null default 'SHREE MURLIDHAR CAREER INSTITUTE',
  tagline text not null default 'NEET | IIT - JEE | FOUNDATION',
  llp_no text not null default 'ACG - 1217',
  pan_no text not null default 'AAUFJ3070B',
  tan_no text not null default 'AHMJ12765E',
  gst_no text not null default '24AAUFJ3070B1ZJ',
  address text not null default 'Opposite Iskon Temple, Near Lila Circle, Sidsar Road, Bhavnagar',
  contact_no text not null default '9574969696',
  email text not null default 'dpahir9696@gmail.com',
  next_receipt_no integer not null default 1001,
  default_academic_year text not null default '2026-27',
  default_gst_mode text not null default 'exclusive',
  default_paper_theme text not null default 'white',
  updated_at timestamptz not null default now()
);

insert into public.school_settings (id)
values (1)
on conflict (id) do nothing;

-- 3. Standard-wise Fee Presets (Optional quick fill for Head)
create table if not exists public.standard_fee_presets (
  standard text primary key,
  default_total_fee numeric(12, 2) not null default 0,
  default_course text not null default 'School + Foundation',
  updated_at timestamptz not null default now()
);

-- 4. Enable Row Level Security (RLS)
alter table public.receipts enable row level security;
alter table public.school_settings enable row level security;
alter table public.standard_fee_presets enable row level security;

-- Only authenticated users (School Head / Admin logged into Supabase Auth) can read/write
create policy "Authenticated head full access to receipts"
  on public.receipts for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated head full access to school_settings"
  on public.school_settings for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated head full access to standard_fee_presets"
  on public.standard_fee_presets for all
  to authenticated
  using (true)
  with check (true);

-- 5. Auto-update updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_receipts_updated_at on public.receipts;
create trigger trg_receipts_updated_at
  before update on public.receipts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_settings_updated_at on public.school_settings;
create trigger trg_settings_updated_at
  before update on public.school_settings
  for each row execute function public.set_updated_at();
