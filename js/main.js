document.addEventListener("DOMContentLoaded", function () {
  const navLinks = document.querySelectorAll(".landing-header .nav-links a");

  navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      // Smooth scroll is handled by CSS; keep a light console breadcrumb.
      console.log("Navigating to:", link.getAttribute("href"));
    });
  });

  const getStarted = document.querySelector(".nav-btn");
  if (getStarted) {
    getStarted.addEventListener("click", function () {
      console.log("Choose your dashboard.");
    });
  }
});
