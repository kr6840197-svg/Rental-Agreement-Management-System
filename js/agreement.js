/**
 * Agreement Module (Member 3)
 *
 * Shared localStorage contract with Member 4 (Tenant dashboard):
 *   ram_agreements  — Agreement[]
 *   ram_payments    — Payment[] (tenant module manages)
 *   ram_current_tenant_email
 *
 * Also migrates legacy key "rentalAgreements" if present.
 */

(function () {
  "use strict";

  const STORAGE = {
    agreements: "ram_agreements",
    legacyAgreements: "rentalAgreements",
    currentTenant: "ram_current_tenant_email",
  };

  const agreementForm = document.getElementById("agreementForm");
  const agreementOutput = document.getElementById("agreementOutput");
  const printButton = document.getElementById("printButton");
  const statusBadge = document.getElementById("statusBadge");
  const savedBody = document.getElementById("savedAgreementsBody");
  const savedEmpty = document.getElementById("savedEmpty");

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character];
    });
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function deriveStatus(agreement) {
    if (!agreement || !agreement.endDate) return "Expired";
    return agreement.endDate < todayISO() ? "Expired" : "Active";
  }

  function badgeClass(status) {
    if (status === "Active") return "badge badge-active";
    if (status === "Expired") return "badge badge-expired";
    return "badge";
  }

  function formatMoney(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n)) return "—";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n);
  }

  function readAgreements() {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(STORAGE.agreements) || "[]");
    } catch {
      list = [];
    }
    if (!Array.isArray(list)) list = [];

    // Migrate legacy Member 3 key once
    try {
      const legacy = JSON.parse(
        localStorage.getItem(STORAGE.legacyAgreements) || "[]"
      );
      if (Array.isArray(legacy) && legacy.length > 0) {
        const byId = new Map(
          list.map((a) => [String(a.agreementId || ""), a])
        );
        for (const item of legacy) {
          const normalized = normalizeAgreement(item);
          if (!normalized.agreementId) continue;
          if (!byId.has(normalized.agreementId)) {
            byId.set(normalized.agreementId, normalized);
          }
        }
        list = [...byId.values()];
        localStorage.setItem(STORAGE.agreements, JSON.stringify(list));
        localStorage.removeItem(STORAGE.legacyAgreements);
      }
    } catch {
      /* ignore legacy parse errors */
    }

    return list.map(normalizeAgreement);
  }

  function writeAgreements(agreements) {
    localStorage.setItem(STORAGE.agreements, JSON.stringify(agreements));
  }

  function normalizeAgreement(raw) {
    const startDate = raw.startDate || "";
    const endDate = raw.endDate || "";
    const status = deriveStatus({ endDate });
    return {
      agreementId: String(raw.agreementId || "").trim(),
      ownerName: String(raw.ownerName || "").trim(),
      tenantName: String(raw.tenantName || "").trim(),
      tenantEmail: String(raw.tenantEmail || "").trim(),
      tenantPhone: String(raw.tenantPhone || "").trim(),
      tenantType: raw.tenantType || "Individual",
      propertyAddress: String(raw.propertyAddress || "").trim(),
      monthlyRent: Number(raw.monthlyRent) || 0,
      securityDeposit: Number(raw.securityDeposit) || 0,
      startDate,
      endDate,
      renewalPeriod: raw.renewalPeriod || "11 Months",
      status,
      documentName: raw.documentName || "agreement.pdf",
      createdAt: raw.createdAt || new Date().toISOString(),
    };
  }

  function renderOutput(agreement) {
    const status = deriveStatus(agreement);
    statusBadge.hidden = false;
    statusBadge.textContent = status;
    statusBadge.className = badgeClass(status);

    agreementOutput.innerHTML = `
      <h3>Rental Agreement</h3>
      <p><strong>Agreement ID:</strong> ${escapeHTML(agreement.agreementId)}</p>
      <p><strong>Status:</strong> ${escapeHTML(status)}</p>
      <p><strong>Owner Name:</strong> ${escapeHTML(agreement.ownerName)}</p>
      <p><strong>Tenant Name:</strong> ${escapeHTML(agreement.tenantName)}</p>
      <p><strong>Tenant Email:</strong> ${escapeHTML(agreement.tenantEmail)}</p>
      <p><strong>Property Address:</strong> ${escapeHTML(
        agreement.propertyAddress
      )}</p>
      <p><strong>Monthly Rent:</strong> ${escapeHTML(
        formatMoney(agreement.monthlyRent)
      )}</p>
      <p><strong>Security Deposit:</strong> ${escapeHTML(
        formatMoney(agreement.securityDeposit)
      )}</p>
      <p><strong>Start Date:</strong> ${escapeHTML(agreement.startDate)}</p>
      <p><strong>End Date:</strong> ${escapeHTML(agreement.endDate)}</p>
      <p><strong>Renewal Period:</strong> ${escapeHTML(
        agreement.renewalPeriod
      )}</p>
    `;

    printButton.disabled = false;
  }

  function renderSavedList() {
    const agreements = readAgreements().sort((a, b) =>
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );
    savedBody.innerHTML = "";

    if (agreements.length === 0) {
      savedEmpty.hidden = false;
      return;
    }
    savedEmpty.hidden = true;

    for (const a of agreements) {
      const status = deriveStatus(a);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${escapeHTML(a.agreementId)}</td>
        <td>${escapeHTML(a.tenantName)}<br><span style="color:var(--muted);font-size:0.85rem">${escapeHTML(
          a.tenantEmail
        )}</span></td>
        <td>${escapeHTML(a.propertyAddress)}</td>
        <td class="amount">${escapeHTML(formatMoney(a.monthlyRent))}</td>
        <td><span class="${badgeClass(status)}">${escapeHTML(status)}</span></td>
      `;
      savedBody.appendChild(tr);
    }
  }

  agreementForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const agreement = normalizeAgreement({
      agreementId: document.getElementById("agreementId").value,
      ownerName: document.getElementById("ownerName").value,
      tenantName: document.getElementById("tenantName").value,
      tenantEmail: document.getElementById("tenantEmail").value,
      tenantPhone: document.getElementById("tenantPhone").value,
      propertyAddress: document.getElementById("propertyAddress").value,
      monthlyRent: document.getElementById("monthlyRent").value,
      securityDeposit: document.getElementById("securityDeposit").value,
      startDate: document.getElementById("startDate").value,
      endDate: document.getElementById("endDate").value,
      renewalPeriod: document.getElementById("renewalPeriod").value,
      createdAt: new Date().toISOString(),
    });

    if (new Date(agreement.endDate) < new Date(agreement.startDate)) {
      alert("End date must be after start date.");
      return;
    }

    if (!agreement.agreementId || !agreement.tenantEmail) {
      alert("Agreement ID and tenant email are required.");
      return;
    }

    const agreements = readAgreements();
    const existingIndex = agreements.findIndex(
      (item) => item.agreementId === agreement.agreementId
    );

    if (existingIndex >= 0) {
      agreements[existingIndex] = {
        ...agreements[existingIndex],
        ...agreement,
        createdAt: agreements[existingIndex].createdAt || agreement.createdAt,
      };
    } else {
      agreements.push(agreement);
    }

    writeAgreements(agreements);
    localStorage.setItem(STORAGE.currentTenant, agreement.tenantEmail);

    renderOutput(
      existingIndex >= 0 ? agreements[existingIndex] : agreement
    );
    renderSavedList();
    alert("Rental agreement generated and saved for the tenant dashboard.");
  });

  printButton.addEventListener("click", function () {
    window.print();
  });

  renderSavedList();
})();
