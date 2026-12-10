-- Demo owners + sample data
-- Create Auth users first in Dashboard (or via Admin API):
--   owner1@rentease.demo / Owner1Pass!
--   owner2@rentease.demo / Owner2Pass!
-- Then replace :owner1_id and :owner2_id below, or use the DO block.

do $$
declare
  owner1_id uuid;
  owner2_id uuid;
begin
  select id into owner1_id from auth.users where email = 'owner1@rentease.demo';
  select id into owner2_id from auth.users where email = 'owner2@rentease.demo';

  if owner1_id is null or owner2_id is null then
    raise exception 'Create owner1@rentease.demo and owner2@rentease.demo Auth users first';
  end if;

  insert into public.agreements (
    agreement_id, owner_name, owner_user_id, tenant_name, tenant_email, tenant_phone,
    tenant_type, property_address, monthly_rent, security_deposit, start_date, end_date,
    renewal_period, status, document_name
  ) values
  (
    'AGR-O1-001', 'Priya Sharma', owner1_id, 'Aarav Mehta', 'aarav.mehta@email.com', '9876500001',
    'Individual', '12 Lake View Apts, Bengaluru', 22000, 44000, '2025-04-01', '2026-02-28',
    '11 Months', 'Active', 'agr-o1-001.pdf'
  ),
  (
    'AGR-O1-002', 'Priya Sharma', owner1_id, 'Nisha Patel', 'nisha.patel@email.com', '9876500002',
    'Individual', '45 Green Park, Bengaluru', 18500, 37000, '2025-06-01', '2026-04-30',
    '11 Months', 'Active', 'agr-o1-002.pdf'
  ),
  (
    'AGR-O2-001', 'Rahul Verma', owner2_id, 'Kabir Singh', 'kabir.singh@email.com', '9876500011',
    'Individual', '88 MG Road, Hyderabad', 25000, 50000, '2025-05-01', '2026-03-31',
    '11 Months', 'Active', 'agr-o2-001.pdf'
  ),
  (
    'AGR-O2-002', 'Rahul Verma', owner2_id, 'Ananya Rao', 'ananya.rao@email.com', '9876500012',
    'Family', '3 Jubilee Hills Villa, Hyderabad', 45000, 90000, '2025-01-15', '2025-12-14',
    '11 Months', 'Active', 'agr-o2-002.pdf'
  )
  on conflict (agreement_id) do update set
    owner_user_id = excluded.owner_user_id,
    owner_name = excluded.owner_name,
    tenant_name = excluded.tenant_name,
    tenant_email = excluded.tenant_email,
    tenant_phone = excluded.tenant_phone,
    property_address = excluded.property_address,
    monthly_rent = excluded.monthly_rent,
    security_deposit = excluded.security_deposit,
    start_date = excluded.start_date,
    end_date = excluded.end_date,
    status = excluded.status;

  update public.agreements
  set owner_user_id = owner1_id
  where owner_user_id is null;

  insert into public.payments (
    id, agreement_id, tenant_email, month, amount, due_date, paid_date, status, method
  ) values
  ('PAY-O1-001-NOV', 'AGR-O1-001', 'aarav.mehta@email.com', '2025-11', 22000, '2025-11-05', '2025-11-03', 'Paid', 'UPI'),
  ('PAY-O1-001-DEC', 'AGR-O1-001', 'aarav.mehta@email.com', '2025-12', 22000, '2025-12-05', null, 'Pending', null),
  ('PAY-O1-002-DEC', 'AGR-O1-002', 'nisha.patel@email.com', '2025-12', 18500, '2025-12-05', null, 'Pending', null),
  ('PAY-O2-001-NOV', 'AGR-O2-001', 'kabir.singh@email.com', '2025-11', 25000, '2025-11-05', '2025-11-04', 'Paid', 'Card'),
  ('PAY-O2-001-DEC', 'AGR-O2-001', 'kabir.singh@email.com', '2025-12', 25000, '2025-12-05', null, 'Pending', null),
  ('PAY-O2-002-DEC', 'AGR-O2-002', 'ananya.rao@email.com', '2025-12', 45000, '2025-12-05', null, 'Pending', null)
  on conflict (id) do update set
    status = excluded.status,
    amount = excluded.amount,
    paid_date = excluded.paid_date,
    method = excluded.method;
end $$;