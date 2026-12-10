/**
 * Owner overview — reads shared ram_agreements (and legacy rentalAgreements).
 */

(function () {
  "use strict";

  const STORAGE = {
    agreements: "ram_agreements",
    legacyAgreements: "rentalAgreements",
  };

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function deriveStatus(agreement) {
    if (!agreement || !agreement.endDate) return "Expired";
    return agreement.endDate < todayISO() ? "Expired" : "Active";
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

  function readAgreements() {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(STORAGE.agreements) || "[]");
    } catch {
      list = [];
    }
    if (!Array.isArray(list)) list = [];

    try {
      const legacy = JSON.parse(
        localStorage.getItem(STORAGE.legacyAgreements) || "[]"
      );
      if (Array.isArray(legacy) && legacy.length) {
        const byId = new Map(list.map((a) => [String(a.agreementId || ""), a]));
        for (const item of legacy) {
          const id = String(item.agreementId || "").trim();
          if (id && !byId.has(id)) byId.set(id, item);
        }
        list = [...byId.values()];
        localStorage.setItem(STORAGE.agreements, JSON.stringify(list));
        localStorage.removeItem(STORAGE.legacyAgreements);
      }
    } catch {
      /* ignore */
    }

    return list;
  }

  function badgeClass(status) {
    return status === "Active" ? "badge badge-active" : "badge badge-expired";
  }

  const agreements = readAgreements();
  const active = agreements.filter((a) => deriveStatus(a) === "Active").length;
  const expired = agreements.length - active;

  document.getElementById("statTotal").textContent = String(agreements.length);
  document.getElementById("statActive").textContent = String(active);
  document.getElementById("statExpired").textContent = String(expired);

  const body = document.getElementById("ownerTableBody");
  const empty = document.getElementById("ownerEmpty");
  body.innerHTML = "";

  if (!agreements.length) {
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  for (const a of agreements) {
    const status = deriveStatus(a);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHTML(a.agreementId || "—")}</td>
      <td>${escapeHTML(a.tenantName || "—")}<br>
        <span style="color:var(--muted);font-size:0.85rem">${escapeHTML(
          a.tenantEmail || ""
        )}</span>
      </td>
      <td>${escapeHTML(a.propertyAddress || "—")}</td>
      <td class="amount">${escapeHTML(formatMoney(a.monthlyRent))}</td>
      <td><span class="${badgeClass(status)}">${escapeHTML(status)}</span></td>
    `;
    body.appendChild(tr);
  }
})();
