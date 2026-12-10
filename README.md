# RentEase — Rental Agreement Management System

Web app for owners and tenants: create agreements, track rent payments, and view dashboards.

## Pages

| Page | File |
| --- | --- |
| Home | `index.html` |
| Owner overview | `owner.html` |
| Create agreements | `agreement.html` |
| Tenant dashboard | `tenant.html` |

## Supabase setup (cloud storage)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** → New query → paste and run everything in `supabase/schema.sql`.
3. Open **Project Settings → API**.
4. Put these into `js/config.js`:

```js
window.RENTEASE_CONFIG = {
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_ANON_PUBLIC_KEY",
};
```

5. Refresh the site. Pages show **Connected to Supabase** when keys are set.

The **anon** key is meant for the browser (with RLS). Do not put the **service_role** key in the website.

If `js/config.js` is empty, the app still works with browser `localStorage`.

## Run locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`.

## Typical flow

1. Create an agreement on **Agreements** (include tenant email).
2. Open **Owner** to see Active / Expired counts.
3. Open **Tenant** and select that email to view rent and payment status.
