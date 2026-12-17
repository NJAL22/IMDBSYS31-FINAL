document.addEventListener("DOMContentLoaded", async function () {

    const signInLink = document.querySelector(".signin-btn");

    if (!signInLink) return;

    try {
        const response = await fetch("get_users.php", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            return;
        }

        const data = await response.json();

        if (data.success && data.name) {
            signInLink.textContent = data.name;
            signInLink.href = "profile.html";
            signInLink.setAttribute(
                "aria-label",
                "Open user profile"
            );
        }

    } catch (error) {
        console.error("Unable to load logged-in user:", error);
    }

});