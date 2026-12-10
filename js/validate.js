/*
  Shared form checks (email + phone)
*/

var RentEaseValidate = (function () {
  var EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  function isValidEmail(email) {
    if (!email || email.indexOf(" ") !== -1) return false;
    if (!EMAIL_PATTERN.test(email)) return false;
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

  function digitsOnly(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function isValidPhoneDigits(value) {
    var digits = digitsOnly(value);
    return digits.length === 10;
  }

  function buildPhone(countryCode, localNumber) {
    var code = String(countryCode || "+91").trim();
    if (code.charAt(0) !== "+") code = "+" + code;
    var digits = digitsOnly(localNumber);
    if (digits.length !== 10) return "";
    return code + " " + digits;
  }

  function emailError(email) {
    if (!email) return "Please enter an email.";
    if (!isValidEmail(email)) {
      return "Enter a valid email with a domain extension (example: name@email.com).";
    }
    return "";
  }

  function phoneError(localNumber) {
    var digits = digitsOnly(localNumber);
    if (!digits) return "Please enter a 10-digit phone number.";
    if (digits.length !== 10) {
      return "Phone number must be exactly 10 digits.";
    }
    return "";
  }

  return {
    isValidEmail: isValidEmail,
    isValidPhoneDigits: isValidPhoneDigits,
    digitsOnly: digitsOnly,
    buildPhone: buildPhone,
    emailError: emailError,
    phoneError: phoneError,
  };
})();
