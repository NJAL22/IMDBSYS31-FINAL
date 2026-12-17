
document.addEventListener("DOMContentLoaded", function () {

    // NAVIGATION DROPDOWNS
    const dropdowns = document.querySelectorAll(".nav-dropdown");

    function closeDropdowns() {
        dropdowns.forEach(dropdown => dropdown.classList.remove("open"));

        document.querySelectorAll(".about-group").forEach(group => {
            group.classList.remove("open");
        });
    }

    dropdowns.forEach(dropdown => {
        const toggle = dropdown.querySelector(":scope > .dropdown-toggle");

        if (!toggle) return;

        toggle.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();

            const wasOpen = dropdown.classList.contains("open");

            closeDropdowns();

            if (!wasOpen) {
                dropdown.classList.add("open");
            }
        });
    });

    document.querySelectorAll(".about-group-toggle").forEach(toggle => {
        toggle.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();

            const group = toggle.closest(".about-group");
            const menu = toggle.closest(".about-menu");

            if (!group || !menu) return;

            const wasOpen = group.classList.contains("open");

            menu.querySelectorAll(".about-group").forEach(item => {
                item.classList.remove("open");
            });

            if (!wasOpen) {
                group.classList.add("open");
            }
        });
    });

    document.addEventListener("click", function (event) {
        if (!event.target.closest(".nav-dropdown")) {
            closeDropdowns();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeDropdowns();
        }
    });


    // FILTER ACCORDIONS
    document.querySelectorAll(".filter-toggle").forEach(toggle => {
        toggle.addEventListener("click", function () {
            const group = toggle.closest(".filter-group");

            if (!group) return;

            group.classList.toggle("open");

            const symbol = toggle.querySelector("span");

            if (symbol) {
                symbol.textContent = group.classList.contains("open") ? "−" : "+";
            }
        });
    });


    // DOG ELEMENTS
    const dogGrid = document.getElementById("dogGrid");
    const dogCount = document.getElementById("dogCount");
    const noResults = document.getElementById("noResults");

    const searchInput = document.getElementById("dogSearch");
    const searchButton = document.getElementById("searchButton");
    const sortSelect = document.getElementById("sortDogs");

    let dogPets = [];


    // ESCAPE HTML
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[char];
        });
    }


    // IMAGE PATH
    function getPetImage(imageUrl) {
        if (!imageUrl) {
            return "images/default-pet.png";
        }

        const path = String(imageUrl).trim();

        if (/^(https?:\/\/|data:image\/)/i.test(path)) {
            return path;
        }

        return path.replace(/^\/+/, "");
    }


    // GET SELECTED FILTER VALUES
    function getSelectedValues(selector) {
        return Array.from(document.querySelectorAll(selector + ":checked"))
            .map(input => input.value);
    }


    // CREATE DOG CARD
    function createDogCard(dog) {

        const name = escapeHTML(dog.name);
        const breed = escapeHTML(dog.breed);

        // ACTUAL AGE AND AGE CATEGORY ARE SEPARATE
        const age = escapeHTML(dog.age || "Not specified");
        const ageCategory = escapeHTML(dog.age_category || "Not specified");

        const gender = escapeHTML(dog.gender);
        const description = escapeHTML(
            dog.description || "No description available."
        );

        const image = escapeHTML(getPetImage(dog.image_url));

        const goodWith = Array.isArray(dog.good_with)
            ? dog.good_with.join(" ")
            : String(dog.good_with || "");

        const card = document.createElement("article");

        card.className = "cat-card";

        card.dataset.id = dog.id;
        card.dataset.name = dog.name || "";
        card.dataset.breed = dog.breed || "";

        // FILTERS USE AGE CATEGORY, NOT ACTUAL AGE
        card.dataset.age = dog.age_category || "";

        card.dataset.gender = dog.gender || "";
        card.dataset.size = dog.size || "";
        card.dataset.coat = dog.coat || "";
        card.dataset.good = goodWith;

        card.innerHTML = `
            <div class="cat-image">
                <img src="${image}" alt="${name}" loading="lazy"
                     onerror="this.onerror=null;this.src='images/default-pet.png';">

                <span class="pet-status">Available</span>

                <button class="heart-button" type="button"
                        aria-label="Add ${name} to favorites">♡</button>
            </div>

            <div class="cat-info">
                <h3>${name}</h3>

                <p class="cat-breed">${breed}</p>

                <div class="cat-details">
                    <span>${gender === "Male" ? "♂" : "♀"} ${gender}</span>
                    <span>${age} years old</span>
                    <span>${ageCategory}</span>
                </div>

                <p class="cat-description">${description}</p>

                <button class="view-profile" type="button">
                    MEET ${name}
                </button>
            </div>
        `;

        return card;
    }


    // LOAD DOGS FROM DATABASE
    async function loadDatabaseDogs() {

        dogGrid.innerHTML = "<p>Loading available dogs...</p>";

        try {
            const response = await fetch("get_public_pets.php?type=Dog", {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!response.ok) {
                throw new Error("Unable to retrieve dogs from the database.");
            }

            const result = await response.json();

            if (!result.success) {
                throw new Error(result.message || "Unable to load dogs.");
            }

            dogPets = Array.isArray(result.pets) ? result.pets : [];

            dogGrid.innerHTML = "";

            if (dogPets.length === 0) {
                dogCount.textContent = "0";
                noResults.style.display = "block";
                return;
            }

            dogPets.forEach(dog => {
                dogGrid.appendChild(createDogCard(dog));
            });

            filterDogs();

        } catch (error) {
            console.error("Dogs loading error:", error);

            dogGrid.innerHTML = "";
            dogCount.textContent = "0";
            noResults.style.display = "block";

            const message = noResults.querySelector("p");

            if (message) {
                message.textContent =
                    "Unable to load dogs. Please check your database connection.";
            }
        }
    }


    // FILTER DOGS
    function filterDogs() {

        const searchValue = searchInput.value.trim().toLowerCase();

        const ages = getSelectedValues(".age-filter");
        const genders = getSelectedValues(".gender-filter");
        const sizes = getSelectedValues(".size-filter");
        const coats = getSelectedValues(".coat-filter");
        const goodWith = getSelectedValues(".good-filter");

        let visibleCount = 0;

        const cards = Array.from(dogGrid.querySelectorAll(".cat-card"));

        cards.forEach(card => {

            const name = (card.dataset.name || "").toLowerCase();
            const breed = (card.dataset.breed || "").toLowerCase();

            const age = card.dataset.age || "";
            const gender = card.dataset.gender || "";
            const size = card.dataset.size || "";
            const coat = card.dataset.coat || "";

            const good = (card.dataset.good || "")
                .split(/[\s,]+/)
                .filter(Boolean);

            const matchesSearch =
                searchValue === "" ||
                name.includes(searchValue) ||
                breed.includes(searchValue);

            const matchesAge =
                ages.length === 0 || ages.includes(age);

            const matchesGender =
                genders.length === 0 || genders.includes(gender);

            const matchesSize =
                sizes.length === 0 || sizes.includes(size);

            const matchesCoat =
                coats.length === 0 || coats.includes(coat);

            // SAME AS CATS: ALL SELECTED VALUES MUST MATCH
            const matchesGood =
                goodWith.length === 0 ||
                goodWith.every(value => good.includes(value));

            const visible =
                matchesSearch &&
                matchesAge &&
                matchesGender &&
                matchesSize &&
                matchesCoat &&
                matchesGood;

            card.style.display = visible ? "" : "none";

            if (visible) {
                visibleCount++;
            }
        });

        dogCount.textContent = visibleCount;

        noResults.style.display =
            visibleCount === 0 ? "block" : "none";
    }


    // SEARCH
    searchButton.addEventListener("click", filterDogs);
    searchInput.addEventListener("input", filterDogs);


    // FILTER CHANGE EVENTS
    document.querySelectorAll(
        ".age-filter, .gender-filter, .size-filter, .coat-filter, .good-filter"
    ).forEach(input => {
        input.addEventListener("change", filterDogs);
    });


    // CLEAR FILTERS
    function clearAllFilters() {

        document.querySelectorAll(
            ".filter-options input[type='checkbox']"
        ).forEach(input => {
            input.checked = false;
        });

        searchInput.value = "";

        filterDogs();
    }

    document.getElementById("clearFilters")
        .addEventListener("click", clearAllFilters);

    document.getElementById("resetSearch")
        .addEventListener("click", clearAllFilters);


    // SORT DOGS
    sortSelect.addEventListener("change", function () {

        const cards = Array.from(dogGrid.querySelectorAll(".cat-card"));

        if (sortSelect.value === "name") {
            cards.sort((a, b) => {
                return a.dataset.name.localeCompare(b.dataset.name);
            });
        } else {
            cards.sort((a, b) => {
                return Number(b.dataset.id) - Number(a.dataset.id);
            });
        }

        cards.forEach(card => dogGrid.appendChild(card));

        filterDogs();
    });


    // FAVORITE AND PROFILE BUTTONS
    dogGrid.addEventListener("click", function (event) {

        const favoriteButton = event.target.closest(".heart-button");

        if (favoriteButton) {
            favoriteButton.classList.toggle("favorited");

            favoriteButton.textContent =
                favoriteButton.classList.contains("favorited") ? "♥" : "♡";

            return;
        }

        const profileButton = event.target.closest(".view-profile");

        if (profileButton) {
            const card = profileButton.closest(".cat-card");

            alert(
                "You selected " + card.dataset.name +
                "! A dog profile and adoption application can be connected here."
            );
        }
    });


    // INITIALIZE
    loadDatabaseDogs();

});
