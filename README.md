# RentEase — Rental Agreement Management System

Web app for owners and tenants: create agreements, track rent payments, and view dashboards.

## Pages

| Page | File |
| --- | --- |
| Home | `index.html` |
| Owner overview | `owner.html` |
| Create agreements | `agreement.html` |
| Tenant dashboard | `tenant.html` |

## Supabase (already linked)

This repo is configured for project `exyubesopyripkqubnbf` in `js/config.js`.

- Tables: `agreements`, `payments` (see `supabase/schema.sql`)
- Agreement / Owner / Tenant pages sync through `js/db.js`
- If Supabase is unreachable, the app automatically falls back to browser `localStorage`

Cursor Supabase MCP OAuth is optional and currently broken (`Unrecognized client_id`). The website does **not** need MCP to work.

The **anon** key is meant for the browser (with RLS). Do not put the **service_role** key in the website.

## Run locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`.

## Typical flow

1. Create an agreement on **Agreements** (include tenant email).
2. Open **Owner** to see Active / Expired counts.
3. Open **Tenant** and select that email to view rent and payment status.
