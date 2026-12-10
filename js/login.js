/*
  Owner login page logic (basic DOM + form events)
*/

function getNextPage() {
  var params = new URLSearchParams(window.location.search);
  var next = params.get("next") || "owner.html";
  // only allow local app pages
  if (next.indexOf("owner") === 0 || next.indexOf("agreement") === 0) {
    return next;
  }
  return "owner.html";
}

function showError(message) {
  var box = document.getElementById("loginError");
  var info = document.getElementById("loginInfo");
  info.hidden = true;
  box.hidden = false;
  box.textContent = message;
}

function showInfo(message) {
  var box = document.getElementById("loginInfo");
  var err = document.getElementById("loginError");
  err.hidden = true;
  box.hidden = false;
  box.textContent = message;
}

async function redirectIfAlreadyLoggedIn() {
  var session = await RentEaseAuth.getOwnerSession();
  if (session) {
    window.location.href = getNextPage();
  }
}

document.getElementById("loginForm").onsubmit = async function (event) {
  event.preventDefault();
  var email = document.getElementById("email").value.trim();
  var password = document.getElementById("password").value;

  if (!email || !password) {
    showError("Please enter email and password.");
    return;
  }

  document.getElementById("loginBtn").disabled = true;
  var result = await RentEaseAuth.ownerLogin(email, password);
  document.getElementById("loginBtn").disabled = false;

  if (!result.ok) {
    showError(result.message || "Login failed.");
    return;
  }

  window.location.href = getNextPage();
};

document.getElementById("signupBtn").onclick = async function () {
  var email = document.getElementById("email").value.trim();
  var password = document.getElementById("password").value;

  if (!email || password.length < 6) {
    showError("Enter a valid email and password (min 6 characters).");
    return;
  }

  var result = await RentEaseAuth.ownerSignup(email, password);
  if (!result.ok) {
    showError(result.message || "Could not create account.");
    return;
  }

  showInfo("Owner account ready. Redirecting...");
  window.location.href = getNextPage();
};

redirectIfAlreadyLoggedIn();
