# Rental-Agreement-Management-System

Rental Agreement and Property Management Web Application

## Modules on this branch (`Member4(dilip)`)

| File | Owner |
| --- | --- |
| `tenant.html`, `js/tenant.js` | Member 4 |
| `agreement.html`, `js/agreement.js` | Member 3 (merged + fixed) |
| `css/style.css` | Shared theme |

## Fixes applied when merging `membe3`

- Moved `agreement.js` from the incorrect `css/js/` path to `js/agreement.js`
- Removed the nested `Rental-Agreement-Management-System/` folder duplicate
- Aligned storage to shared keys: `ram_agreements`, `ram_payments`, `ram_current_tenant_email`
- Migrates legacy `rentalAgreements` automatically
- Added Active / Expired status, print/PDF, and nav consistent with the tenant dashboard

## Run locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open `tenant.html` or `agreement.html`.

## Integration flow

1. Create an agreement on `agreement.html` (include tenant email).
2. Open `tenant.html` — select that tenant to see rent, status, and payment tracking.
