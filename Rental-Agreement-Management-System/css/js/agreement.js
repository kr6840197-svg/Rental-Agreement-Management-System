
// Get HTML elements
const agreementForm = document.getElementById("agreementForm");
const agreementOutput = document.getElementById("agreementOutput");
const printButton = document.getElementById("printButton");

// Function to protect displayed text
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// Form submission
agreementForm.addEventListener("submit", function (event) {

    event.preventDefault();

    // Collect form data
    const agreement = {
        agreementId: document.getElementById("agreementId").value.trim(),
        ownerName: document.getElementById("ownerName").value.trim(),
        tenantName: document.getElementById("tenantName").value.trim(),
        tenantEmail: document.getElementById("tenantEmail").value.trim(),
        propertyAddress: document.getElementById("propertyAddress").value.trim(),
        monthlyRent: document.getElementById("monthlyRent").value,
        securityDeposit: document.getElementById("securityDeposit").value,
        startDate: document.getElementById("startDate").value,
        endDate: document.getElementById("endDate").value
    };

    // Validate dates
    if (new Date(agreement.endDate) < new Date(agreement.startDate)) {
        alert("End date must be after start date.");
        return;
    }

    // Get existing agreements
    const agreements = JSON.parse(
        localStorage.getItem("rentalAgreements") || "[]"
    );

    // Check whether agreement ID already exists
    const existingIndex = agreements.findIndex(
        item => item.agreementId === agreement.agreementId
    );

    // Update or add agreement
    if (existingIndex >= 0) {
        agreements[existingIndex] = agreement;
    } else {
        agreements.push(agreement);
    }

    // Save agreements in localStorage
    localStorage.setItem(
        "rentalAgreements",
        JSON.stringify(agreements)
    );

    // Display generated agreement
    agreementOutput.innerHTML = `
        <h3>Rental Agreement</h3>

        <p><strong>Agreement ID:</strong>
        ${escapeHTML(agreement.agreementId)}</p>

        <p><strong>Owner Name:</strong>
        ${escapeHTML(agreement.ownerName)}</p>

        <p><strong>Tenant Name:</strong>
        ${escapeHTML(agreement.tenantName)}</p>

        <p><strong>Tenant Email:</strong>
        ${escapeHTML(agreement.tenantEmail)}</p>

        <p><strong>Property Address:</strong>
        ${escapeHTML(agreement.propertyAddress)}</p>

        <p><strong>Monthly Rent:</strong>
        ₹${escapeHTML(agreement.monthlyRent)}</p>

        <p><strong>Security Deposit:</strong>
        ₹${escapeHTML(agreement.securityDeposit)}</p>

        <p><strong>Start Date:</strong>
        ${escapeHTML(agreement.startDate)}</p>

        <p><strong>End Date:</strong>
        ${escapeHTML(agreement.endDate)}</p>
    `;

    alert("Rental Agreement Generated Successfully!");
});

// Print agreement
printButton.addEventListener("click", function () {
    window.print();
});
