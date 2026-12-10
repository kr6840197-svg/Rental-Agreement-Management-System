
document.addEventListener("DOMContentLoaded", function () {

    console.log("Welcome to RentEase!");

    // Smooth navigation
    const navLinks = document.querySelectorAll(".nav-links a");

    navLinks.forEach(function (link) {
        link.addEventListener("click", function () {
            console.log("Navigating to:", link.textContent);
        });
    });

    // Get Started button
    const getStarted = document.querySelector(".nav-btn");

    getStarted.addEventListener("click", function () {
        console.log("Choose your dashboard.");
    });

});
