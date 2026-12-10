/*
  Member 4 – Tenant Dashboard
  Course level: HTML + CSS + JavaScript (Units 1–3)
  Uses: variables, functions, arrays, objects, DOM, events, conditions, loops
  Data comes from RentEaseDB (Supabase or localStorage).
*/

var pendingPaymentId = null;

/* ---------- helpers ---------- */

function getToday() {
  var d = new Date();
  var y = d.getFullYear();
  var m = d.getMonth() + 1;
  var day = d.getDate();
  if (m < 10) m = "0" + m;
  if (day < 10) day = "0" + day;
  return y + "-" + m + "-" + day;
}

function formatMoney(amount) {
  var n = Number(amount);
  if (isNaN(n)) return "-";
  return "₹" + n.toLocaleString("en-IN");
}

function formatDate(iso) {
  if (!iso) return "-";
  var parts = String(iso).slice(0, 10).split("-");
  if (parts.length !== 3) return iso;
  return parts[2] + "/" + parts[1] + "/" + parts[0];
}

function formatMonth(ym) {
  if (!ym || ym.length < 7) return ym || "-";
  var months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  var y = ym.split("-")[0];
  var m = Number(ym.split("-")[1]) - 1;
  return months[m] + " " + y;
}

function getAgreementStatus(agreement) {
  if (!agreement || !agreement.endDate) return "Expired";
  if (agreement.endDate < getToday()) return "Expired";
  return "Active";
}

function getPaymentStatus(payment) {
  if (payment.paidDate || payment.status === "Paid") return "Paid";
  if (payment.dueDate && payment.dueDate < getToday()) return "Overdue";
  return "Pending";
}

function badgeClass(status) {
  if (status === "Paid" || status === "Active") return "badge badge-paid";
  if (status === "Pending") return "badge badge-pending";
  if (status === "Overdue" || status === "Expired") return "badge badge-overdue";
  return "badge";
}

function setText(id, value) {
  var el = document.getElementById(id);
  if (el) el.textContent = value;
}

function setBadge(id, status) {
  var el = document.getElementById(id);
  if (!el) return;
  el.textContent = status;
  el.className = badgeClass(status);
}

/* ---------- payment schedule ---------- */

function addMonths(ym, count) {
  var parts = ym.split("-");
  var y = Number(parts[0]);
  var m = Number(parts[1]) - 1 + count;
  var d = new Date(y, m, 1);
  var mm = d.getMonth() + 1;
  if (mm < 10) mm = "0" + mm;
  return d.getFullYear() + "-" + mm;
}

function dueDateForMonth(ym) {
  return ym + "-05";
}

function currentYearMonth() {
  return getToday().slice(0, 7);
}

async function ensurePayments(agreement, payments) {
  if (!agreement || !agreement.startDate) return payments;

  var startYm = agreement.startDate.slice(0, 7);
  var endYm = agreement.endDate ? agreement.endDate.slice(0, 7) : currentYearMonth();
  var lastYm = endYm < currentYearMonth() ? endYm : currentYearMonth();

  var existing = {};
  for (var i = 0; i < payments.length; i++) {
    if (payments[i].agreementId === agreement.agreementId) {
      existing[payments[i].month] = true;
    }
  }

  var added = false;
  var ym = startYm;
  var guard = 0;
  while (ym <= lastYm && guard < 48) {
    if (!existing[ym]) {
      var due = dueDateForMonth(ym);
      payments.push({
        id: "pay_" + agreement.agreementId + "_" + ym,
        agreementId: agreement.agreementId,
        tenantEmail: agreement.tenantEmail,
        month: ym,
        amount: Number(agreement.monthlyRent) || 0,
        dueDate: due,
        paidDate: null,
        status: due < getToday() ? "Overdue" : "Pending",
        method: null
      });
      added = true;
    }
    ym = addMonths(ym, 1);
    guard = guard + 1;
  }

  if (added) {
    await RentEaseDB.savePayments(payments);
  }
  return payments;
}

/* ---------- sample data ---------- */

async function loadSampleData() {
  var agreement = {
    agreementId: "AGR-2025-0142",
    ownerName: "Priya Sharma",
    tenantName: "Arjun Mehta",
    tenantEmail: "arjun.mehta@email.com",
    tenantPhone: "+91 9876543210",
    tenantType: "Individual",
    propertyAddress: "Flat 4B, Lakeview Residency, Indiranagar, Bengaluru",
    monthlyRent: 28000,
    securityDeposit: 84000,
    startDate: "2025-04-01",
    endDate: "2026-02-28",
    renewalPeriod: "11 Months",
    documentName: "agreement.pdf",
    createdAt: "2025-03-28T10:00:00.000Z",
    _sample: true
  };

  await RentEaseDB.upsertAgreement(agreement);

  var payments = [
    {
      id: "pay_AGR-2025-0142_2025-10",
      agreementId: "AGR-2025-0142",
      tenantEmail: "arjun.mehta@email.com",
      month: "2025-10",
      amount: 28000,
      dueDate: "2025-10-05",
      paidDate: "2025-10-05",
      status: "Paid",
      method: "UPI",
      _sample: true
    },
    {
      id: "pay_AGR-2025-0142_2025-11",
      agreementId: "AGR-2025-0142",
      tenantEmail: "arjun.mehta@email.com",
      month: "2025-11",
      amount: 28000,
      dueDate: "2025-11-05",
      paidDate: "2025-11-05",
      status: "Paid",
      method: "Bank Transfer",
      _sample: true
    },
    {
      id: "pay_AGR-2025-0142_2025-12",
      agreementId: "AGR-2025-0142",
      tenantEmail: "arjun.mehta@email.com",
      month: "2025-12",
      amount: 28000,
      dueDate: "2025-12-05",
      paidDate: null,
      status: "Overdue",
      method: null,
      _sample: true
    }
  ];

  await RentEaseDB.savePayments(payments);
  RentEaseDB.setCurrentTenantEmail("arjun.mehta@email.com");
  alert("Sample data loaded.");
  await refreshDashboard();
}

/* ---------- UI ---------- */

function fillTenantSelect(agreements, selectedEmail) {
  var select = document.getElementById("tenantSelect");
  select.innerHTML = "";

  // Keep email as the value (for lookup), show tenant name in the list
  var tenants = [];
  var seen = {};
  for (var i = 0; i < agreements.length; i++) {
    var email = (agreements[i].tenantEmail || "").trim();
    if (!email) continue;
    var key = email.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    tenants.push({
      email: email,
      name: (agreements[i].tenantName || "").trim() || email
    });
  }

  if (tenants.length === 0) {
    var opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No tenants found";
    select.appendChild(opt);
    return;
  }

  for (var j = 0; j < tenants.length; j++) {
    var option = document.createElement("option");
    option.value = tenants[j].email;
    option.textContent = tenants[j].name;
    if (
      selectedEmail &&
      tenants[j].email.toLowerCase() === selectedEmail.toLowerCase()
    ) {
      option.selected = true;
    }
    select.appendChild(option);
  }
}

function findAgreement(agreements, email) {
  var match = null;
  for (var i = 0; i < agreements.length; i++) {
    if ((agreements[i].tenantEmail || "").toLowerCase() === (email || "").toLowerCase()) {
      if (!match || getAgreementStatus(agreements[i]) === "Active") {
        match = agreements[i];
      }
    }
  }
  return match;
}

function showEmpty() {
  document.getElementById("dashboard").hidden = true;
  document.getElementById("emptyState").hidden = false;
}

function showDashboard() {
  document.getElementById("emptyState").hidden = true;
  document.getElementById("dashboard").hidden = false;
}

function renderPayments(agreement, payments) {
  var body = document.getElementById("paymentTableBody");
  body.innerHTML = "";

  var rows = [];
  for (var i = 0; i < payments.length; i++) {
    if (payments[i].agreementId === agreement.agreementId) {
      var p = payments[i];
      p.status = getPaymentStatus(p);
      rows.push(p);
    }
  }

  // sort newest first (simple bubble by month string)
  rows.sort(function (a, b) {
    if (a.month < b.month) return 1;
    if (a.month > b.month) return -1;
    return 0;
  });

  var alertBox = document.getElementById("paymentAlert");
  var emptyBox = document.getElementById("paymentEmpty");

  if (rows.length === 0) {
    emptyBox.hidden = false;
    alertBox.hidden = true;
    setText("statMonthStatus", "-");
    return;
  }
  emptyBox.hidden = true;

  var overdueCount = 0;
  for (var o = 0; o < rows.length; o++) {
    if (rows[o].status === "Overdue") overdueCount = overdueCount + 1;
  }
  if (overdueCount > 0) {
    alertBox.hidden = false;
    alertBox.textContent = "You have " + overdueCount + " overdue payment(s).";
  } else {
    alertBox.hidden = true;
  }

  var thisMonth = currentYearMonth();
  var monthStatus = "-";
  for (var t = 0; t < rows.length; t++) {
    if (rows[t].month === thisMonth) {
      monthStatus = rows[t].status;
    }
  }
  setBadge("statMonthStatus", monthStatus);

  for (var r = 0; r < rows.length; r++) {
    var row = rows[r];
    var tr = document.createElement("tr");

    var tdMonth = document.createElement("td");
    tdMonth.textContent = formatMonth(row.month);
    tr.appendChild(tdMonth);

    var tdDue = document.createElement("td");
    tdDue.textContent = formatDate(row.dueDate);
    tr.appendChild(tdDue);

    var tdAmount = document.createElement("td");
    tdAmount.className = "amount";
    tdAmount.textContent = formatMoney(row.amount);
    tr.appendChild(tdAmount);

    var tdStatus = document.createElement("td");
    var span = document.createElement("span");
    span.className = badgeClass(row.status);
    span.textContent = row.status;
    tdStatus.appendChild(span);
    tr.appendChild(tdStatus);

    var tdPaid = document.createElement("td");
    tdPaid.textContent = row.paidDate ? formatDate(row.paidDate) : "-";
    tr.appendChild(tdPaid);

    var tdAction = document.createElement("td");
    if (row.status !== "Paid") {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn";
      btn.textContent = "Pay Now";
      (function (id, amount, month) {
        btn.onclick = function () {
          openPayModal(id, amount, month);
        };
      })(row.id, row.amount, row.month);
      tdAction.appendChild(btn);
    } else {
      tdAction.textContent = row.method || "Paid";
    }
    tr.appendChild(tdAction);

    body.appendChild(tr);
  }
}

function renderAgreement(agreement) {
  var status = getAgreementStatus(agreement);

  setText("heroName", agreement.tenantName || "Tenant");
  setText("heroEmail", agreement.tenantEmail || "");
  setText("heroProperty", "Property: " + (agreement.propertyAddress || "-"));
  setText("heroOwner", "Owner: " + (agreement.ownerName || "-"));
  setBadge("heroStatus", status);

  setText("statRent", formatMoney(agreement.monthlyRent));
  setText("statDeposit", formatMoney(agreement.securityDeposit));

  setText("infoTenantName", agreement.tenantName || "-");
  setText("infoEmail", agreement.tenantEmail || "-");
  setText("infoPhone", agreement.tenantPhone || "-");
  setText("infoType", agreement.tenantType || "-");
  setText("infoAddress", agreement.propertyAddress || "-");
  setText("infoOwner", agreement.ownerName || "-");
  setText("infoAgreementId", agreement.agreementId || "-");
  setText("infoRenewal", agreement.renewalPeriod || "-");
  setText("infoStart", formatDate(agreement.startDate));
  setText("infoEnd", formatDate(agreement.endDate));
  setText("infoRent", formatMoney(agreement.monthlyRent));
  setText("infoDeposit", formatMoney(agreement.securityDeposit));
  setText("infoDocument", agreement.documentName || "-");
  setBadge("agreementStatusBadge", status);
}

async function refreshDashboard() {
  if (!window.RentEaseDB) {
    alert("Data layer not loaded.");
    return;
  }

  var agreements = await RentEaseDB.listAgreements();
  if (!agreements || agreements.length === 0) {
    fillTenantSelect([], "");
    showEmpty();
    return;
  }

  var current = RentEaseDB.getCurrentTenantEmail() || agreements[0].tenantEmail;
  fillTenantSelect(agreements, current);
  var emailInput = document.getElementById("tenantEmailInput");
  if (emailInput && current) emailInput.value = current;

  var agreement = findAgreement(agreements, current);
  if (!agreement) {
    showEmpty();
    return;
  }

  RentEaseDB.setCurrentTenantEmail(agreement.tenantEmail);
  showDashboard();
  renderAgreement(agreement);

  var payments = await RentEaseDB.listPayments();
  payments = await ensurePayments(agreement, payments);
  renderPayments(agreement, payments);
}

/* ---------- payment modal ---------- */

function openPayModal(id, amount, month) {
  pendingPaymentId = id;
  document.getElementById("payModalDesc").textContent =
    "Confirm payment of " + formatMoney(amount) + " for " + formatMonth(month) + ".";
  document.getElementById("payModal").hidden = false;
  document.getElementById("payModal").classList.add("open");
}

function closePayModal() {
  pendingPaymentId = null;
  document.getElementById("payModal").classList.remove("open");
  document.getElementById("payModal").hidden = true;
}

async function confirmPayment() {
  if (!pendingPaymentId) return;

  var payments = await RentEaseDB.listPayments();
  for (var i = 0; i < payments.length; i++) {
    if (payments[i].id === pendingPaymentId) {
      payments[i].status = "Paid";
      payments[i].paidDate = getToday();
      payments[i].method = document.getElementById("payMethod").value;
    }
  }

  try {
    await RentEaseDB.savePayments(payments);
  } catch (err) {
    alert("Saved locally. Cloud sync failed.");
  }

  closePayModal();
  await refreshDashboard();
}

/* ---------- events ---------- */

async function findTenantByEmail() {
  var input = document.getElementById("tenantEmailInput");
  var email = (input.value || "").trim();
  var err = RentEaseValidate.emailError(email);
  if (err) {
    alert(err);
    return;
  }

  RentEaseDB.setCurrentTenantEmail(email);
  var select = document.getElementById("tenantSelect");
  if (select) select.value = email;

  var agreements = await RentEaseDB.listAgreements();
  var agreement = findAgreement(agreements, email);
  if (!agreement) {
    alert("No agreement found for that email.");
    showEmpty();
    return;
  }

  await refreshDashboard();
}

document.getElementById("findTenantBtn").onclick = function () {
  findTenantByEmail();
};

document.getElementById("tenantEmailInput").onkeydown = function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    findTenantByEmail();
  }
};

document.getElementById("tenantSelect").onchange = async function () {
  var email = document.getElementById("tenantSelect").value;
  if (email) {
    RentEaseDB.setCurrentTenantEmail(email);
    var input = document.getElementById("tenantEmailInput");
    if (input) input.value = email;
  }
  await refreshDashboard();
};

document.getElementById("refreshBtn").onclick = function () {
  refreshDashboard();
};

document.getElementById("seedDemoBtn").onclick = function () {
  loadSampleData();
};

document.getElementById("confirmPayBtn").onclick = function () {
  confirmPayment();
};

document.getElementById("cancelPayBtn").onclick = function () {
  closePayModal();
};

document.getElementById("payModal").onclick = function (e) {
  if (e.target === document.getElementById("payModal")) {
    closePayModal();
  }
};

/* ---------- start ---------- */

async function start() {
  var agreements = await RentEaseDB.listAgreements();
  if (!agreements || agreements.length === 0) {
    // keep empty; user can load sample or create agreement
  }
  await refreshDashboard();
}

start();
