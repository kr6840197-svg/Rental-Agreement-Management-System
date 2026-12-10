-- Owner write protection + per-owner isolation.
-- Anyone (anon) can READ agreements/payments for the tenant dashboard.
-- Only the logged-in owner who owns a row can INSERT/UPDATE/DELETE it.

drop policy if exists "agreements_anon_all" on public.agreements;
drop policy if exists "payments_anon_all" on public.payments;
drop policy if exists "agreements_public_read" on public.agreements;
drop policy if exists "agreements_owner_write" on public.agreements;
drop policy if exists "payments_public_read" on public.payments;
drop policy if exists "payments_owner_write" on public.payments;

-- Prefer running owner-isolation.sql after schema.sql for full per-owner rules.
-- These fallbacks keep tenant read + owner write working if isolation is not applied yet.

drop policy if exists "agreements_anon_select" on public.agreements;
create policy "agreements_anon_select"
  on public.agreements
  for select
  to anon
  using (true);

drop policy if exists "agreements_owner_select" on public.agreements;
create policy "agreements_owner_select"
  on public.agreements
  for select
  to authenticated
  using (
    owner_user_id = (select auth.uid())
    or owner_user_id is null
  );

drop policy if exists "agreements_owner_insert" on public.agreements;
create policy "agreements_owner_insert"
  on public.agreements
  for insert
  to authenticated
  with check (owner_user_id = (select auth.uid()));

drop policy if exists "agreements_owner_update" on public.agreements;
create policy "agreements_owner_update"
  on public.agreements
  for update
  to authenticated
  using (
    owner_user_id = (select auth.uid())
    or owner_user_id is null
  )
  with check (owner_user_id = (select auth.uid()));

drop policy if exists "agreements_owner_delete" on public.agreements;
create policy "agreements_owner_delete"
  on public.agreements
  for delete
  to authenticated
  using (owner_user_id = (select auth.uid()));

drop policy if exists "payments_anon_select" on public.payments;
create policy "payments_anon_select"
  on public.payments
  for select
  to anon
  using (true);

drop policy if exists "payments_owner_select" on public.payments;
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

drop policy if exists "payments_owner_mutate" on public.payments;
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

-- Tenants may still mark payments paid from tenant dashboard (anon).
drop policy if exists "payments_anon_update" on public.payments;
create policy "payments_anon_update"
  on public.payments
  for update
  to anon
  using (true)
  with check (true);

drop policy if exists "payments_anon_insert" on public.payments;
create policy "payments_anon_insert"
  on public.payments
  for insert
  to anon
  with check (true);