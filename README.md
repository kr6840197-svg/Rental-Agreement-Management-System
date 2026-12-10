# RentEase — Rental Agreement Management System

Web app for owners and tenants: create agreements, track rent payments, and view dashboards.

## Pages

| Page | File |
| --- | --- |
| Home | `index.html` |
| Owner overview | `owner.html` |
| Create agreements | `agreement.html` |
| Tenant dashboard | `tenant.html` |

## Shared data (`localStorage`)

- `ram_agreements` — agreements created in the Agreement module
- `ram_payments` — payment rows for the tenant dashboard
- `ram_current_tenant_email` — active tenant in the tenant view

Legacy key `rentalAgreements` is migrated automatically.

## Run locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`.

## Typical flow

1. Create an agreement on **Agreements** (include tenant email).
2. Open **Owner** to see Active / Expired counts.
3. Open **Tenant** and select that email to view rent and payment status.
