/**
 * Owner overview — reads agreements via RentEaseDB (Supabase or localStorage).
 */

(function () {
  "use strict";

  const DB = window.RentEaseDB;
  if (!DB) {
    console.error("RentEaseDB failed to load. Check js/db.js and js/config.js.");
    return;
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

  function badgeClass(status) {
    return status === "Active" ? "badge badge-active" : "badge badge-expired";
  }

  async function render() {
    const session = await window.RentEaseAuth.requireOwnerLogin();
    if (!session) return;
    window.RentEaseAuth.showOwnerBar(session.user && session.user.email);

    const agreements = await DB.listAgreements();
    const active = agreements.filter((a) => DB.deriveStatus(a) === "Active")
      .length;
    const expired = agreements.length - active;

    document.getElementById("statTotal").textContent = String(
      agreements.length
    );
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
      const status = DB.deriveStatus(a);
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
  }

  render();
})();
