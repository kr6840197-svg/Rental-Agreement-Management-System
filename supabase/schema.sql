-- RentEase schema — run in Supabase SQL Editor (Project → SQL → New query)

create table if not exists public.agreements (
  agreement_id text primary key,
  owner_name text not null default '',
  owner_user_id uuid references auth.users (id),
  tenant_name text not null default '',
  tenant_email text not null default '',
  tenant_phone text not null default '',
  tenant_type text not null default 'Individual',
  property_address text not null default '',
  monthly_rent numeric not null default 0,
  security_deposit numeric not null default 0,
  start_date date,
  end_date date,
  renewal_period text not null default '11 Months',
  status text not null default 'Active',
  document_name text not null default 'agreement.pdf',
  created_at timestamptz not null default now()
);

create index if not exists agreements_owner_user_id_idx
  on public.agreements (owner_user_id);

create table if not exists public.payments (
  id text primary key,
  agreement_id text not null references public.agreements (agreement_id) on delete cascade,
  tenant_email text not null default '',
  month text not null,
  amount numeric not null default 0,
  due_date date,
  paid_date date,
  status text not null default 'Pending',
  method text,
  unique (agreement_id, month)
);

create index if not exists payments_tenant_email_idx on public.payments (tenant_email);
create index if not exists agreements_tenant_email_idx on public.agreements (tenant_email);

alter table public.agreements enable row level security;
alter table public.payments enable row level security;

-- Prototype policies: public anon read/write (no auth UI yet).
-- Tighten these when you add real login.
drop policy if exists "agreements_anon_all" on public.agreements;
create policy "agreements_anon_all"
  on public.agreements
  for all
  to anon
  using (true)
  with check (true);

drop policy if exists "payments_anon_all" on public.payments;
create policy "payments_anon_all"
  on public.payments
  for all
  to anon
  using (true)
  with check (true);

grant select, insert, update, delete on public.agreements to anon, authenticated;
grant select, insert, update, delete on public.payments to anon, authenticated;
