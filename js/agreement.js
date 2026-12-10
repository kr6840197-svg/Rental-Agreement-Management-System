/**
 * Agreement Module — stores via RentEaseDB (Supabase or localStorage).
 */

(function () {
  "use strict";

  const DB = window.RentEaseDB;
  if (!DB) {
    console.error("RentEaseDB failed to load. Check js/db.js and js/config.js.");
    return;
  }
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

  function renderOutput(agreement) {
    const status = DB.deriveStatus(agreement);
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

  async function renderSavedList() {
    const agreements = (await DB.listAgreements()).sort((a, b) =>
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );
    savedBody.innerHTML = "";

    if (agreements.length === 0) {
      savedEmpty.hidden = false;
      return;
    }
    savedEmpty.hidden = true;

    for (const a of agreements) {
      const status = DB.deriveStatus(a);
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

  const phoneInput = document.getElementById("tenantPhone");
  if (phoneInput) {
    phoneInput.addEventListener("input", function () {
      this.value = RentEaseValidate.digitsOnly(this.value).slice(0, 10);
    });
  }

  agreementForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const tenantEmail = document.getElementById("tenantEmail").value.trim();
    const phoneCode = document.getElementById("tenantPhoneCode").value;
    const phoneLocal = document.getElementById("tenantPhone").value.trim();

    const emailErr = RentEaseValidate.emailError(tenantEmail);
    if (emailErr) {
      alert(emailErr);
      return;
    }

    const phoneErr = RentEaseValidate.phoneError(phoneLocal);
    if (phoneErr) {
      alert(phoneErr);
      return;
    }

    const tenantPhone = RentEaseValidate.buildPhone(phoneCode, phoneLocal);

    const agreement = DB.normalizeAgreement({
      agreementId: document.getElementById("agreementId").value,
      ownerName: document.getElementById("ownerName").value,
      tenantName: document.getElementById("tenantName").value,
      tenantEmail: tenantEmail,
      tenantPhone: tenantPhone,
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

    try {
      const saved = await DB.upsertAgreement(agreement);
      renderOutput(saved);
      await renderSavedList();
      const where = DB.isRemote() ? "Supabase" : "browser storage";
      alert("Rental agreement saved to " + where + ".");
    } catch (err) {
      console.error(err);
      const detail = (err && err.message) || "Unknown error";
      if (err && err.code === "NO_OWNER_SESSION") {
        alert(detail);
        window.location.href = "login.html?next=agreement.html";
        return;
      }
      if (err && err.localSaved) {
        alert("Saved in this browser only. Cloud sync failed: " + detail);
      } else {
        alert("Could not save: " + detail);
      }
      renderOutput(agreement);
      await renderSavedList();
    }
  });

  printButton.addEventListener("click", function () {
    window.print();
  });

  (async function start() {
    const session = await window.RentEaseAuth.requireOwnerLogin();
    if (!session) return;
    window.RentEaseAuth.showOwnerBar(session.user && session.user.email);
    await renderSavedList();
  })();
})();
