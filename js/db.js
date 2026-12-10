/**
 * RentEase data layer — Supabase when configured, else localStorage.
 * Exposes window.RentEaseDB
 */
(function (global) {
  "use strict";

  const STORAGE = {
    agreements: "ram_agreements",
    legacyAgreements: "rentalAgreements",
    payments: "ram_payments",
    currentTenant: "ram_current_tenant_email",
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function deriveStatus(agreement) {
    if (!agreement || !agreement.endDate) return "Expired";
    return agreement.endDate < todayISO() ? "Expired" : "Active";
  }

  function normalizeAgreement(raw) {
    const startDate = raw.startDate || raw.start_date || "";
    const endDate = raw.endDate || raw.end_date || "";
    return {
      agreementId: String(raw.agreementId || raw.agreement_id || "").trim(),
      ownerName: String(raw.ownerName || raw.owner_name || "").trim(),
      ownerUserId: raw.ownerUserId || raw.owner_user_id || null,
      tenantName: String(raw.tenantName || raw.tenant_name || "").trim(),
      tenantEmail: String(raw.tenantEmail || raw.tenant_email || "").trim(),
      tenantPhone: String(raw.tenantPhone || raw.tenant_phone || "").trim(),
      tenantType: raw.tenantType || raw.tenant_type || "Individual",
      propertyAddress: String(
        raw.propertyAddress || raw.property_address || ""
      ).trim(),
      monthlyRent: Number(raw.monthlyRent ?? raw.monthly_rent) || 0,
      securityDeposit: Number(raw.securityDeposit ?? raw.security_deposit) || 0,
      startDate,
      endDate,
      renewalPeriod: raw.renewalPeriod || raw.renewal_period || "11 Months",
      status: deriveStatus({ endDate }),
      documentName: raw.documentName || raw.document_name || "agreement.pdf",
      createdAt:
        raw.createdAt ||
        raw.created_at ||
        new Date().toISOString(),
      _sample: Boolean(raw._sample),
    };
  }

  function normalizePayment(raw) {
    return {
      id: String(raw.id || "").trim(),
      agreementId: String(raw.agreementId || raw.agreement_id || "").trim(),
      tenantEmail: String(raw.tenantEmail || raw.tenant_email || "").trim(),
      month: String(raw.month || "").trim(),
      amount: Number(raw.amount) || 0,
      dueDate: raw.dueDate || raw.due_date || null,
      paidDate: raw.paidDate || raw.paid_date || null,
      status: raw.status || "Pending",
      method: raw.method || null,
      _sample: Boolean(raw._sample),
    };
  }

  function agreementToRow(a) {
    const n = normalizeAgreement(a);
    const row = {
      agreement_id: n.agreementId,
      owner_name: n.ownerName,
      tenant_name: n.tenantName,
      tenant_email: n.tenantEmail,
      tenant_phone: n.tenantPhone,
      tenant_type: n.tenantType,
      property_address: n.propertyAddress,
      monthly_rent: n.monthlyRent,
      security_deposit: n.securityDeposit,
      start_date: n.startDate || null,
      end_date: n.endDate || null,
      renewal_period: n.renewalPeriod,
      status: n.status,
      document_name: n.documentName,
      created_at: n.createdAt,
    };
    if (n.ownerUserId) {
      row.owner_user_id = n.ownerUserId;
    }
    return row;
  }

  function paymentToRow(p) {
    const n = normalizePayment(p);
    return {
      id: n.id,
      agreement_id: n.agreementId,
      tenant_email: n.tenantEmail,
      month: n.month,
      amount: n.amount,
      due_date: n.dueDate,
      paid_date: n.paidDate,
      status: n.status,
      method: n.method,
    };
  }

  function migrateLegacyLocal() {
    let list = readJson(STORAGE.agreements, []);
    if (!Array.isArray(list)) list = [];
    const legacy = readJson(STORAGE.legacyAgreements, []);
    if (Array.isArray(legacy) && legacy.length) {
      const byId = new Map(
        list.map((a) => [String(a.agreementId || ""), normalizeAgreement(a)])
      );
      for (const item of legacy) {
        const n = normalizeAgreement(item);
        if (!n.agreementId) continue;
        if (!byId.has(n.agreementId)) byId.set(n.agreementId, n);
      }
      list = [...byId.values()];
      writeJson(STORAGE.agreements, list);
      localStorage.removeItem(STORAGE.legacyAgreements);
    }
    return list.map(normalizeAgreement);
  }

  function getClient() {
    const cfg = global.RENTEASE_CONFIG || {};
    const url = (cfg.supabaseUrl || "").trim();
    const key = (cfg.supabaseAnonKey || "").trim();
    if (!url || !key) return null;
    if (!global.supabase || typeof global.supabase.createClient !== "function") {
      console.warn("Supabase JS SDK missing; using localStorage.");
      return null;
    }
    if (!global.__renteaseSupabase) {
      try {
        global.__renteaseSupabase = global.supabase.createClient(url, key, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storage: global.localStorage,
          },
        });
      } catch (err) {
        console.error("Supabase client init failed; using localStorage.", err);
        return null;
      }
    }
    return global.__renteaseSupabase;
  }

  async function getLoggedInOwnerId() {
    const client = getClient();
    if (!client) return null;
    try {
      // getUser() validates the session with Auth; more reliable than getSession alone
      const userRes = await client.auth.getUser();
      if (userRes.data && userRes.data.user && userRes.data.user.id) {
        return userRes.data.user.id;
      }
    } catch (e) {
      console.warn("getLoggedInOwnerId failed", e);
    }
    try {
      const sessionRes = await client.auth.getSession();
      const user =
        sessionRes.data &&
        sessionRes.data.session &&
        sessionRes.data.session.user;
      return user && user.id ? user.id : null;
    } catch (e) {
      return null;
    }
  }

  function isRemote() {
    return Boolean(getClient());
  }

  function setBackendBadge() {
    const el = document.getElementById("backendStatus");
    if (!el) return;
    if (isRemote()) {
      el.hidden = false;
      el.textContent = "Connected to Supabase";
      el.className = "sample-banner";
    } else {
      el.hidden = false;
      el.textContent =
        "Using browser storage only. Add Supabase URL + anon key in js/config.js to sync to the cloud.";
      el.className = "sample-banner";
    }
  }

  async function listAgreements() {
    migrateLegacyLocal();
    const client = getClient();
    if (!client) {
      return migrateLegacyLocal();
    }
    const { data, error } = await client
      .from("agreements")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Supabase listAgreements:", error);
      return migrateLegacyLocal();
    }
    const list = (data || []).map(normalizeAgreement);
    writeJson(STORAGE.agreements, list);
    return list;
  }

  async function upsertAgreement(agreement) {
    const normalized = normalizeAgreement(agreement);
    const client = getClient();

    // Attach logged-in owner id — required by Supabase RLS
    if (client) {
      const ownerId = await getLoggedInOwnerId();
      if (!ownerId) {
        const err = new Error(
          "You must stay logged in as an owner to save to Supabase. Open Owner Login and sign in again."
        );
        err.code = "NO_OWNER_SESSION";
        err.localSaved = false;
        throw err;
      }
      normalized.ownerUserId = ownerId;
    }

    // Always mirror locally
    const local = migrateLegacyLocal();
    const idx = local.findIndex((a) => a.agreementId === normalized.agreementId);
    if (idx >= 0) {
      local[idx] = {
        ...local[idx],
        ...normalized,
        createdAt: local[idx].createdAt || normalized.createdAt,
      };
    } else {
      local.push(normalized);
    }
    writeJson(STORAGE.agreements, local);
    localStorage.setItem(STORAGE.currentTenant, normalized.tenantEmail);

    if (!client) return normalized;

    const row = agreementToRow(normalized);
    row.owner_user_id = normalized.ownerUserId;

    const { error } = await client
      .from("agreements")
      .upsert(row, { onConflict: "agreement_id" });
    if (error) {
      console.error("Supabase upsertAgreement:", error);
      let message = error.message || "Cloud save failed";
      if (error.code === "42501") {
        message =
          "Supabase blocked this save (RLS). Use a unique Agreement ID, stay logged in, and make sure owner-isolation.sql was run.";
      }
      const err = new Error(message);
      err.code = error.code;
      err.localSaved = true;
      throw err;
    }
    return normalized;
  }

  async function listPayments() {
    const client = getClient();
    if (!client) {
      const list = readJson(STORAGE.payments, []);
      return Array.isArray(list) ? list.map(normalizePayment) : [];
    }
    const { data, error } = await client.from("payments").select("*");
    if (error) {
      console.error("Supabase listPayments:", error);
      const list = readJson(STORAGE.payments, []);
      return Array.isArray(list) ? list.map(normalizePayment) : [];
    }
    const list = (data || []).map(normalizePayment);
    writeJson(STORAGE.payments, list);
    return list;
  }

  async function savePayments(payments) {
    const normalized = (payments || []).map(normalizePayment);
    writeJson(STORAGE.payments, normalized);

    const client = getClient();
    if (!client || normalized.length === 0) return normalized;

    const { error } = await client
      .from("payments")
      .upsert(normalized.map(paymentToRow), { onConflict: "id" });
    if (error) {
      console.error("Supabase savePayments:", error);
      throw error;
    }
    return normalized;
  }

  async function upsertPayment(payment) {
    const all = await listPayments();
    const n = normalizePayment(payment);
    const idx = all.findIndex((p) => p.id === n.id);
    if (idx >= 0) all[idx] = { ...all[idx], ...n };
    else all.push(n);
    return savePayments(all);
  }

  function getCurrentTenantEmail() {
    return localStorage.getItem(STORAGE.currentTenant) || "";
  }

  function setCurrentTenantEmail(email) {
    if (email) localStorage.setItem(STORAGE.currentTenant, email);
  }

  global.RentEaseDB = {
    STORAGE,
    isRemote,
    setBackendBadge,
    normalizeAgreement,
    normalizePayment,
    deriveStatus,
    listAgreements,
    upsertAgreement,
    listPayments,
    savePayments,
    upsertPayment,
    getCurrentTenantEmail,
    setCurrentTenantEmail,
    migrateLegacyLocal,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setBackendBadge);
  } else {
    setBackendBadge();
  }
})(window);
