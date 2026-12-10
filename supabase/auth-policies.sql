-- Owner write protection: anyone can READ (tenant dashboard),
-- only logged-in owners (authenticated) can INSERT/UPDATE/DELETE.

drop policy if exists "agreements_anon_all" on public.agreements;
drop policy if exists "payments_anon_all" on public.payments;

drop policy if exists "agreements_public_read" on public.agreements;
create policy "agreements_public_read"
  on public.agreements
  for select
  to anon, authenticated
  using (true);

drop policy if exists "agreements_owner_write" on public.agreements;
create policy "agreements_owner_write"
  on public.agreements
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "payments_public_read" on public.payments;
create policy "payments_public_read"
  on public.payments
  for select
  to anon, authenticated
  using (true);

drop policy if exists "payments_owner_write" on public.payments;
create policy "payments_owner_write"
  on public.payments
  for all
  to authenticated
  using (true)
  with check (true);

-- Tenants may still mark payments paid from tenant dashboard (anon).
-- Allow anon UPDATE on payments only (not delete agreements).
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
