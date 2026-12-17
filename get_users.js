document.addEventListener("DOMContentLoaded", function () {

    const userAccountLink = document.getElementById("userAccountLink");

    if (!userAccountLink) {
        console.error("userAccountLink not found.");
        return;
    }

    fetch("get_users.php", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
    })
    .then(response => response.json())
    .then(user => {

        if (user.success) {
            userAccountLink.textContent = user.name;
            userAccountLink.href = "profile.html";
        } else {
            userAccountLink.textContent = "♟ SIGN IN";
            userAccountLink.href = "signin.html";
        }

    })
    .catch(error => {
        console.error("Error loading user:", error);
    });

});