/**
 * Tenant Dashboard — loads agreements/payments via RentEaseDB
 * (Supabase when js/config.js is set, otherwise localStorage).
 */

(function () {
  "use strict";

  const DB = window.RentEaseDB;
  if (!DB) {
    console.error("RentEaseDB failed to load. Check js/db.js and js/config.js.");
    return;
  }

  /** @type {string | null} */
  let pendingPaymentId = null;

  const els = {
    sampleBanner: document.getElementById("sampleBanner"),
    tenantSelect: document.getElementById("tenantSelect"),
    seedDemoBtn: document.getElementById("seedDemoBtn"),
    emptySeedBtn: document.getElementById("emptySeedBtn"),
    refreshBtn: document.getElementById("refreshBtn"),
    emptyState: document.getElementById("emptyState"),
    dashboard: document.getElementById("dashboard"),
    heroName: document.getElementById("heroName"),
    heroEmail: document.getElementById("heroEmail"),
    heroProperty: document.getElementById("heroProperty"),
    heroOwner: document.getElementById("heroOwner"),
    heroStatus: document.getElementById("heroStatus"),
    statRent: document.getElementById("statRent"),
    statDeposit: document.getElementById("statDeposit"),
    statMonthStatus: document.getElementById("statMonthStatus"),
    infoTenantName: document.getElementById("infoTenantName"),
    infoEmail: document.getElementById("infoEmail"),
    infoPhone: document.getElementById("infoPhone"),
    infoType: document.getElementById("infoType"),
    infoAddress: document.getElementById("infoAddress"),
    infoOwner: document.getElementById("infoOwner"),
    infoAgreementId: document.getElementById("infoAgreementId"),
    infoRenewal: document.getElementById("infoRenewal"),
    infoStart: document.getElementById("infoStart"),
    infoEnd: document.getElementById("infoEnd"),
    infoRent: document.getElementById("infoRent"),
    infoDeposit: document.getElementById("infoDeposit"),
    infoDocument: document.getElementById("infoDocument"),
    infoCreated: document.getElementById("infoCreated"),
    agreementStatusBadge: document.getElementById("agreementStatusBadge"),
    paymentTableBody: document.getElementById("paymentTableBody"),
    paymentEmpty: document.getElementById("paymentEmpty"),
    paymentAlert: document.getElementById("paymentAlert"),
    payModal: document.getElementById("payModal"),
    payModalDesc: document.getElementById("payModalDesc"),
    payMethod: document.getElementById("payMethod"),
    confirmPayBtn: document.getElementById("confirmPayBtn"),
    cancelPayBtn: document.getElementById("cancelPayBtn"),
  };

  function formatMoney(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n)) return "—";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n);
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso + (String(iso).length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function formatMonthLabel(ym) {
    if (!ym || ym.length < 7) return ym || "—";
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function currentYearMonth() {
    return todayISO().slice(0, 7);
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function addMonths(ym, count) {
    const [y, m] = ym.split("-").map(Number);
    const date = new Date(y, m - 1 + count, 1);
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
  }

  function dueDateForMonth(ym, day) {
    const dueDay = day === undefined ? 5 : day;
    const [y, m] = ym.split("-").map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    const d = Math.min(dueDay, lastDay);
    return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  function computePaymentStatus(payment) {
    if (payment.paidDate || payment.status === "Paid") return "Paid";
    if (payment.dueDate && payment.dueDate < todayISO()) return "Overdue";
    return "Pending";
  }

  async function refreshPaymentStatuses(payments) {
    let changed = false;
    const next = payments.map((p) => {
      const status = computePaymentStatus(p);
      if (status !== p.status) {
        changed = true;
        return { ...p, status };
      }
      return p;
    });
    if (changed) await DB.savePayments(next);
    return next;
  }

  async function ensurePaymentSchedule(agreement, payments) {
    if (!agreement || !agreement.startDate) return payments;

    const startYm = agreement.startDate.slice(0, 7);
    const endCap = agreement.endDate
      ? agreement.endDate.slice(0, 7)
      : currentYearMonth();
    const lastYm =
      endCap < currentYearMonth() ? endCap : currentYearMonth();

    let ym = startYm;
    let guard = 0;
    const existing = new Set(
      payments
        .filter(
          (p) =>
            p.agreementId === agreement.agreementId ||
            (p.tenantEmail || "").toLowerCase() ===
              (agreement.tenantEmail || "").toLowerCase()
        )
        .map((p) => p.month)
    );

    const additions = [];
    while (ym <= lastYm && guard < 48) {
      if (!existing.has(ym)) {
        const due = dueDateForMonth(ym, 5);
        additions.push({
          id: `pay_${agreement.agreementId}_${ym}`,
          agreementId: agreement.agreementId,
          tenantEmail: agreement.tenantEmail,
          month: ym,
          amount: Number(agreement.monthlyRent) || 0,
          dueDate: due,
          paidDate: null,
          status: due < todayISO() ? "Overdue" : "Pending",
          method: null,
        });
      }
      ym = addMonths(ym, 1);
      guard += 1;
    }

    if (additions.length === 0) return payments;
    const merged = [...payments, ...additions];
    await DB.savePayments(merged);
    return merged;
  }

  function uniqueTenantEmails(agreements) {
    const map = new Map();
    for (const a of agreements) {
      const email = (a.tenantEmail || "").trim().toLowerCase();
      if (!email) continue;
      if (!map.has(email)) {
        map.set(email, {
          email: a.tenantEmail.trim(),
          name: a.tenantName || email,
        });
      }
    }
    return [...map.values()];
  }

  function pickAgreementForTenant(agreements, email) {
    const needle = (email || "").toLowerCase();
    const matches = agreements.filter(
      (a) => (a.tenantEmail || "").toLowerCase() === needle
    );
    if (matches.length === 0) return null;
    matches.sort((a, b) => {
      const sa = DB.deriveStatus(a) === "Active" ? 1 : 0;
      const sb = DB.deriveStatus(b) === "Active" ? 1 : 0;
      if (sb !== sa) return sb - sa;
      return String(b.createdAt || b.startDate || "").localeCompare(
        String(a.createdAt || a.startDate || "")
      );
    });
    return matches[0];
  }

  function badgeClass(status) {
    switch (status) {
      case "Paid":
      case "Active":
        return "badge badge-paid";
      case "Pending":
        return "badge badge-pending";
      case "Overdue":
      case "Expired":
        return "badge badge-overdue";
      default: {
        const _exhaustive = status;
        void _exhaustive;
        return "badge";
      }
    }
  }

  async function seedDemoData() {
    const agreements = [
      {
        agreementId: "AGR-2025-0142",
        ownerName: "Priya Sharma",
        tenantName: "Arjun Mehta",
        tenantEmail: "arjun.mehta@email.com",
        tenantPhone: "+91 98765 43210",
        tenantType: "Individual",
        propertyAddress: "Flat 4B, Lakeview Residency, Indiranagar, Bengaluru",
        monthlyRent: 28000,
        securityDeposit: 84000,
        startDate: "2025-04-01",
        endDate: "2026-02-28",
        renewalPeriod: "11 Months",
        documentName: "agreement.pdf",
        createdAt: "2025-03-28T10:00:00.000Z",
        _sample: true,
      },
      {
        agreementId: "AGR-2024-0088",
        ownerName: "Priya Sharma",
        tenantName: "Nexa Soft Pvt Ltd",
        tenantEmail: "accounts@nexasoft.in",
        tenantPhone: "+91 98001 12233",
        tenantType: "Company",
        propertyAddress: "Unit 12, Tech Park Phase 2, Whitefield, Bengaluru",
        monthlyRent: 95000,
        securityDeposit: 285000,
        startDate: "2024-01-01",
        endDate: "2024-11-30",
        renewalPeriod: "11 Months",
        documentName: "nexa-lease.pdf",
        createdAt: "2023-12-15T09:00:00.000Z",
        _sample: true,
      },
    ];

    const payments = [];
    for (const agr of agreements) {
      await DB.upsertAgreement(agr);
      let ym = agr.startDate.slice(0, 7);
      const endYm = agr.endDate.slice(0, 7);
      const last = endYm < currentYearMonth() ? endYm : currentYearMonth();
      let i = 0;
      while (ym <= last && i < 24) {
        const due = dueDateForMonth(ym, 5);
        const isPast = due < todayISO();
        const isCurrent = ym === currentYearMonth();
        let status = "Pending";
        let paidDate = null;
        let method = null;
        if (!isCurrent && isPast) {
          status = "Paid";
          paidDate = due;
          method = i % 2 === 0 ? "UPI" : "Bank Transfer";
        } else if (isPast) {
          status = "Overdue";
        }
        payments.push({
          id: `pay_${agr.agreementId}_${ym}`,
          agreementId: agr.agreementId,
          tenantEmail: agr.tenantEmail,
          month: ym,
          amount: agr.monthlyRent,
          dueDate: due,
          paidDate,
          status,
          method,
          _sample: true,
        });
        ym = addMonths(ym, 1);
        i += 1;
      }
    }

    await DB.savePayments(payments);
    DB.setCurrentTenantEmail("arjun.mehta@email.com");
  }

  function setBadge(el, status) {
    el.textContent = status;
    el.className = badgeClass(status);
  }

  function fillTenantSelect(tenants, selectedEmail) {
    const select = els.tenantSelect;
    select.innerHTML = "";
    if (tenants.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No tenants in storage";
      select.appendChild(opt);
      return;
    }
    for (const t of tenants) {
      const opt = document.createElement("option");
      opt.value = t.email;
      opt.textContent = `${t.name} (${t.email})`;
      if (
        selectedEmail &&
        t.email.toLowerCase() === selectedEmail.toLowerCase()
      ) {
        opt.selected = true;
      }
      select.appendChild(opt);
    }
  }

  function renderPayments(agreement, payments) {
    const body = els.paymentTableBody;
    body.innerHTML = "";

    const rows = payments
      .filter(
        (p) =>
          p.agreementId === agreement.agreementId ||
          (p.tenantEmail || "").toLowerCase() ===
            (agreement.tenantEmail || "").toLowerCase()
      )
      .map((p) => ({ ...p, status: computePaymentStatus(p) }))
      .sort((a, b) => String(b.month).localeCompare(String(a.month)));

    if (rows.length === 0) {
      els.paymentEmpty.hidden = false;
      els.paymentAlert.hidden = true;
      return;
    }
    els.paymentEmpty.hidden = true;

    const overdueCount = rows.filter((r) => r.status === "Overdue").length;
    if (overdueCount > 0) {
      els.paymentAlert.hidden = false;
      els.paymentAlert.textContent = `You have ${overdueCount} overdue payment${
        overdueCount > 1 ? "s" : ""
      }. Please clear dues to stay in good standing.`;
    } else {
      els.paymentAlert.hidden = true;
    }

    const current = currentYearMonth();
    const thisMonth = rows.find((r) => r.month === current);
    if (!thisMonth) {
      els.statMonthStatus.textContent =
        DB.deriveStatus(agreement) === "Expired" ? "N/A" : "—";
      els.statMonthStatus.className = "badge";
    } else {
      setBadge(els.statMonthStatus, thisMonth.status);
    }

    for (const row of rows) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${formatMonthLabel(row.month)}</td>
        <td>${formatDate(row.dueDate)}</td>
        <td class="amount">${formatMoney(row.amount)}</td>
        <td><span class="${badgeClass(row.status)}">${row.status}</span></td>
        <td>${row.paidDate ? formatDate(row.paidDate) : "—"}</td>
        <td class="no-print"></td>
      `;
      const actionCell = tr.lastElementChild;
      if (row.status !== "Paid") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn";
        btn.style.padding = "0.35rem 0.75rem";
        btn.style.fontSize = "0.82rem";
        btn.textContent = "Pay now";
        btn.addEventListener("click", () => openPayModal(row));
        actionCell.appendChild(btn);
      } else {
        actionCell.textContent = row.method || "Paid";
      }
      body.appendChild(tr);
    }
  }

  async function renderDashboard(agreement) {
    const status = DB.deriveStatus(agreement);

    els.heroName.textContent = agreement.tenantName || "Tenant";
    els.heroEmail.textContent = agreement.tenantEmail || "";
    els.heroProperty.textContent = `Property: ${
      agreement.propertyAddress || "—"
    }`;
    els.heroOwner.textContent = `Owner: ${agreement.ownerName || "—"}`;
    setBadge(els.heroStatus, status);

    els.statRent.textContent = formatMoney(agreement.monthlyRent);
    els.statDeposit.textContent = formatMoney(agreement.securityDeposit);

    els.infoTenantName.textContent = agreement.tenantName || "—";
    els.infoEmail.textContent = agreement.tenantEmail || "—";
    els.infoPhone.textContent = agreement.tenantPhone || "—";
    els.infoType.textContent = agreement.tenantType || "—";
    els.infoAddress.textContent = agreement.propertyAddress || "—";
    els.infoOwner.textContent = agreement.ownerName || "—";
    els.infoAgreementId.textContent = agreement.agreementId || "—";
    els.infoRenewal.textContent = agreement.renewalPeriod || "—";
    els.infoStart.textContent = formatDate(agreement.startDate);
    els.infoEnd.textContent = formatDate(agreement.endDate);
    els.infoRent.textContent = formatMoney(agreement.monthlyRent);
    els.infoDeposit.textContent = formatMoney(agreement.securityDeposit);
    els.infoDocument.textContent = agreement.documentName || "—";
    els.infoCreated.textContent = agreement.createdAt
      ? formatDate(String(agreement.createdAt).slice(0, 10))
      : "—";
    setBadge(els.agreementStatusBadge, status);

    let payments = await refreshPaymentStatuses(await DB.listPayments());
    payments = await ensurePaymentSchedule(agreement, payments);
    payments = await refreshPaymentStatuses(payments);
    renderPayments(agreement, payments);

    const showingSample = Boolean(agreement._sample);
    els.sampleBanner.hidden = !showingSample;
  }

  function showEmpty() {
    els.dashboard.hidden = true;
    els.emptyState.hidden = false;
    els.sampleBanner.hidden = true;
  }

  function showDashboard() {
    els.emptyState.hidden = true;
    els.dashboard.hidden = false;
  }

  async function refresh() {
    const agreements = await DB.listAgreements();
    if (agreements.length === 0) {
      fillTenantSelect([], "");
      showEmpty();
      return;
    }

    const tenants = uniqueTenantEmails(agreements);
    let current =
      DB.getCurrentTenantEmail() ||
      (tenants[0] && tenants[0].email) ||
      "";

    if (
      current &&
      !tenants.some((t) => t.email.toLowerCase() === current.toLowerCase())
    ) {
      current = tenants[0] ? tenants[0].email : "";
    }

    fillTenantSelect(tenants, current);

    const agreement = pickAgreementForTenant(agreements, current);
    if (!agreement) {
      showEmpty();
      return;
    }

    DB.setCurrentTenantEmail(agreement.tenantEmail);
    showDashboard();
    await renderDashboard(agreement);
  }

  function openPayModal(payment) {
    pendingPaymentId = payment.id;
    els.payModalDesc.textContent = `Confirm payment of ${formatMoney(
      payment.amount
    )} for ${formatMonthLabel(payment.month)}.`;
    els.payModal.hidden = false;
    els.payModal.classList.add("open");
    els.payMethod.focus();
  }

  function closePayModal() {
    pendingPaymentId = null;
    els.payModal.classList.remove("open");
    els.payModal.hidden = true;
  }

  async function confirmPayment() {
    if (!pendingPaymentId) return;
    const payments = await DB.listPayments();
    const idx = payments.findIndex((p) => p.id === pendingPaymentId);
    if (idx === -1) {
      closePayModal();
      return;
    }
    payments[idx] = {
      ...payments[idx],
      status: "Paid",
      paidDate: todayISO(),
      method: els.payMethod.value || "UPI",
    };
    try {
      await DB.savePayments(payments);
    } catch (err) {
      console.error(err);
      alert("Payment saved locally; cloud sync failed. Check Supabase config.");
    }
    closePayModal();
    await refresh();
  }

  async function onSeed() {
    await seedDemoData();
    await refresh();
  }

  els.tenantSelect.addEventListener("change", async () => {
    const email = els.tenantSelect.value;
    if (email) DB.setCurrentTenantEmail(email);
    await refresh();
  });

  els.seedDemoBtn.addEventListener("click", onSeed);
  if (els.emptySeedBtn) els.emptySeedBtn.addEventListener("click", onSeed);
  els.refreshBtn.addEventListener("click", () => {
    refresh();
  });
  els.confirmPayBtn.addEventListener("click", confirmPayment);
  els.cancelPayBtn.addEventListener("click", closePayModal);

  els.payModal.addEventListener("click", (e) => {
    if (e.target === els.payModal) closePayModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && els.payModal.classList.contains("open")) {
      closePayModal();
    }
  });

  (async function init() {
    const agreements = await DB.listAgreements();
    if (agreements.length === 0) {
      await seedDemoData();
    }
    await refresh();
  })();
})();
