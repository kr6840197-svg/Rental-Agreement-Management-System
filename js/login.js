/*
  Owner login page logic (basic DOM + form events)
  Email + traditional password checks before Auth calls.
*/

// Traditional allowed special characters only
var ALLOWED_SPECIALS = "!@#$%^&*()_+-=[]{}|;:,.?";
var EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
var PASSWORD_ALLOWED = /^[A-Za-z0-9!@#$%^&*()_+\-=\[\]{}|;:,.?]+$/;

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

function isValidEmail(email) {
  if (!email || email.indexOf(" ") !== -1) return false;
  if (!EMAIL_PATTERN.test(email)) return false;
  // must have a real domain extension (e.g. .com, .in) — blocks "user@mail"
  var domain = email.split("@")[1] || "";
  if (domain.indexOf(".") === -1) return false;
  var tld = domain.split(".").pop() || "";
  if (tld.length < 2) return false;
  if (domain.indexOf("..") !== -1) return false;
  if (domain.charAt(0) === "." || domain.charAt(domain.length - 1) === ".") {
    return false;
  }
  return true;
}

function passwordHasDisallowedChars(password) {
  return !PASSWORD_ALLOWED.test(password);
}

function validatePasswordRules(password, forSignup) {
  if (!password) {
    return "Please enter a password.";
  }
  if (passwordHasDisallowedChars(password)) {
    return (
      "Password can only use letters, numbers, and these special characters: " +
      ALLOWED_SPECIALS
    );
  }
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (!forSignup) {
    return "";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number.";
  }
  var hasSpecial = false;
  for (var i = 0; i < password.length; i++) {
    if (ALLOWED_SPECIALS.indexOf(password.charAt(i)) !== -1) {
      hasSpecial = true;
      break;
    }
  }
  if (!hasSpecial) {
    return (
      "Password must include at least one special character from: " +
      ALLOWED_SPECIALS
    );
  }
  return "";
}

function validateCredentials(email, password, forSignup) {
  if (!email) {
    return "Please enter your email.";
  }
  if (!isValidEmail(email)) {
    return "Enter a valid email with a domain extension (example: name@email.com).";
  }
  return validatePasswordRules(password, forSignup);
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

  var error = validateCredentials(email, password, false);
  if (error) {
    showError(error);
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

  var error = validateCredentials(email, password, true);
  if (error) {
    showError(error);
    return;
  }

  document.getElementById("signupBtn").disabled = true;
  var result = await RentEaseAuth.ownerSignup(email, password);
  document.getElementById("signupBtn").disabled = false;

  if (!result.ok) {
    showError(result.message || "Could not create account.");
    return;
  }

  showInfo("Owner account ready. Redirecting...");
  window.location.href = getNextPage();
};

redirectIfAlreadyLoggedIn();
