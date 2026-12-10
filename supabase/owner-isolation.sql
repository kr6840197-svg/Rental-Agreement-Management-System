-- Per-owner data isolation
-- Each logged-in owner only sees/edits their own agreements & related payments.
-- Tenants (anon) can still read for the tenant dashboard (filtered by email in the UI).
-- Rows with NULL owner_user_id are legacy; any logged-in owner can see and claim them.

alter table public.agreements
  add column if not exists owner_user_id uuid references auth.users (id);

create index if not exists agreements_owner_user_id_idx
  on public.agreements (owner_user_id);

-- Replace older shared policies
drop policy if exists "agreements_owner_write" on public.agreements;
drop policy if exists "agreements_public_read" on public.agreements;
drop policy if exists "agreements_owner_select" on public.agreements;
drop policy if exists "agreements_owner_insert" on public.agreements;
drop policy if exists "agreements_owner_update" on public.agreements;
drop policy if exists "agreements_owner_delete" on public.agreements;
drop policy if exists "agreements_anon_select" on public.agreements;
drop policy if exists "agreements_anon_all" on public.agreements;

-- Tenants / public can read (tenant dashboard matches by email in the app)
create policy "agreements_anon_select"
  on public.agreements
  for select
  to anon
  using (true);

-- Owners only see their own rows (plus unclaimed legacy rows)
create policy "agreements_owner_select"
  on public.agreements
  for select
  to authenticated
  using (
    owner_user_id = (select auth.uid())
    or owner_user_id is null
  );

create policy "agreements_owner_insert"
  on public.agreements
  for insert
  to authenticated
  with check (owner_user_id = (select auth.uid()));

create policy "agreements_owner_update"
  on public.agreements
  for update
  to authenticated
  using (
    owner_user_id = (select auth.uid())
    or owner_user_id is null
  )
  with check (owner_user_id = (select auth.uid()));

create policy "agreements_owner_delete"
  on public.agreements
  for delete
  to authenticated
  using (owner_user_id = (select auth.uid()));

-- Payments: owners manage rows tied to their agreements
drop policy if exists "payments_owner_write" on public.payments;
drop policy if exists "payments_public_read" on public.payments;
drop policy if exists "payments_owner_select" on public.payments;
drop policy if exists "payments_owner_mutate" on public.payments;
drop policy if exists "payments_anon_select" on public.payments;
drop policy if exists "payments_anon_all" on public.payments;

create policy "payments_anon_select"
  on public.payments
  for select
  to anon
  using (true);

create policy "payments_owner_select"
  on public.payments
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.agreements a
      where a.agreement_id = payments.agreement_id
        and (
          a.owner_user_id = (select auth.uid())
          or a.owner_user_id is null
        )
    )
  );

create policy "payments_owner_mutate"
  on public.payments
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.agreements a
      where a.agreement_id = payments.agreement_id
        and (
          a.owner_user_id = (select auth.uid())
          or a.owner_user_id is null
        )
    )
  )
  with check (
    exists (
      select 1
      from public.agreements a
      where a.agreement_id = payments.agreement_id
        and (
          a.owner_user_id = (select auth.uid())
          or a.owner_user_id is null
        )
    )
  );

-- Keep anon insert/update for tenant "Pay now" / schedule generation
-- (policies payments_anon_update / payments_anon_insert from auth-policies.sql)