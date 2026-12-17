document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // PROFILE ELEMENTS
    // =====================================

    const displayName = document.getElementById("displayName");
    const displayEmail = document.getElementById("displayEmail");

    const infoName = document.getElementById("infoName");
    const infoEmail = document.getElementById("infoEmail");
    const infoPhone = document.getElementById("infoPhone");
    const infoLocation = document.getElementById("infoLocation");

    const profileImage = document.getElementById("profileImage");
    const modal = document.getElementById("editModal");


    // =====================================
    // LOAD PROFILE FROM DATABASE
    // =====================================

    async function loadProfile() {
        try {
            const response = await fetch("get_users.php", {
                method: "GET",
                credentials: "same-origin"
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                alert("Please log in first.");
                window.location.href = "signin.html";
                return;
            }

            const name = data.name || "Your Name";
            const email = data.email || "your@email.com";

            const phone = localStorage.getItem("userPhone") || "Not provided";
            const location = localStorage.getItem("userLocation") || "Not provided";
            const image = localStorage.getItem("userImage");

            if (displayName) displayName.textContent = name;
            if (displayEmail) displayEmail.textContent = email;

            if (infoName) infoName.textContent = name;
            if (infoEmail) infoEmail.textContent = email;
            if (infoPhone) infoPhone.textContent = phone;
            if (infoLocation) infoLocation.textContent = location;

            if (image && profileImage) {
                profileImage.src = image;
            }

            const editName = document.getElementById("editName");
            const editEmail = document.getElementById("editEmail");
            const editPhone = document.getElementById("editPhone");
            const editLocation = document.getElementById("editLocation");
            const editImage = document.getElementById("editImage");

            if (editName) editName.value = name;
            if (editEmail) editEmail.value = email;

            if (editPhone) {
                editPhone.value = phone === "Not provided" ? "" : phone;
            }

            if (editLocation) {
                editLocation.value = location === "Not provided" ? "" : location;
            }

            if (editImage) editImage.value = image || "";

        } catch (error) {
            console.error("Profile loading error:", error);
            alert("Unable to load profile. Please check your connection.");
        }
    }

    loadProfile();


    // =====================================
    // PROFILE MODAL
    // =====================================

    function openModal() {
        if (modal) modal.classList.add("show");
    }

    function closeModal() {
        if (modal) modal.classList.remove("show");
    }

    [
        "editProfileBtn",
        "editInfoBtn"
    ].forEach(function (id) {
        const button = document.getElementById(id);
        if (button) button.addEventListener("click", openModal);
    });

    const closeModalBtn = document.getElementById("closeModal");

    if (closeModalBtn) {
        closeModalBtn.addEventListener("click", closeModal);
    }

    if (modal) {
        modal.addEventListener("click", function (event) {
            if (event.target === modal) {
                closeModal();
            }
        });
    }


    // =====================================
    // SAVE PROFILE INFORMATION
    // =====================================

    const profileForm = document.getElementById("profileForm");

    if (profileForm) {
        profileForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const phone = document.getElementById("editPhone").value.trim();
            const location = document.getElementById("editLocation").value.trim();
            const image = document.getElementById("editImage").value.trim();

            localStorage.setItem("userPhone", phone);
            localStorage.setItem("userLocation", location);

            if (image) {
                localStorage.setItem("userImage", image);
            } else {
                localStorage.removeItem("userImage");
            }

            alert("Profile preferences saved!");

            closeModal();
            loadProfile();
        });
    }


    // =====================================
    // FAVORITES AND APPLICATION COUNTS
    // =====================================

    const favorites = JSON.parse(
        localStorage.getItem("favorites") || "[]"
    );

    const applications = JSON.parse(
        localStorage.getItem("applications") || "[]"
    );

    const favoriteCount = document.getElementById("favoriteCount");
    const applicationCount = document.getElementById("applicationCount");

    if (favoriteCount) favoriteCount.textContent = favorites.length;
    if (applicationCount) applicationCount.textContent = applications.length;


    // =====================================
    // ADD PET - CRUD ELEMENTS
    // =====================================

    const petForm = document.getElementById("petForm");
    const petFormHeading = document.getElementById("petFormHeading");
    const editPetId = document.getElementById("editPetId");

    const petImageInput = document.getElementById("petImage");
    const petImagePreview = document.getElementById("petImagePreview");

    const savePetBtn = document.getElementById("savePetBtn");
    const cancelPetEdit = document.getElementById("cancelPetEdit");

    let selectedPetImage = null;


    // =====================================
    // IMAGE UPLOAD PREVIEW
    // =====================================

    if (petImageInput) {

        petImageInput.addEventListener("change", function () {

            const file = this.files[0];

            selectedPetImage = file || null;

            if (!file) {
                if (petImagePreview) {
                    petImagePreview.removeAttribute("src");
                    petImagePreview.style.display = "none";
                }
                return;
            }

            if (!file.type.startsWith("image/")) {
                alert("Please select a valid image file.");
                this.value = "";
                selectedPetImage = null;
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                alert("Image size must not exceed 5MB.");
                this.value = "";
                selectedPetImage = null;
                return;
            }

            if (petImagePreview) {
                const reader = new FileReader();

                reader.onload = function (event) {
                    petImagePreview.src = event.target.result;
                    petImagePreview.style.display = "block";
                };

                reader.readAsDataURL(file);
            }
        });
    }


    // =====================================
    // CRUD BUTTONS / CONTENT PANELS
    // =====================================

    const crudButtons = {
        create: document.getElementById("showCreatePet"),
        read: document.getElementById("showReadPets"),
        update: document.getElementById("showUpdatePets"),
        delete: document.getElementById("showDeletePets")
    };

    const crudPanels = {
        create: document.getElementById("createPetPanel"),
        read: document.getElementById("readPetsPanel"),
        update: document.getElementById("updatePetsPanel"),
        delete: document.getElementById("deletePetsPanel")
    };

    function showPetPanel(panelName) {

        Object.keys(crudPanels).forEach(function (key) {
            const panel = crudPanels[key];

            if (panel) {
                panel.style.display = key === panelName ? "block" : "none";
            }

            const button = crudButtons[key];

            if (button) {
                button.classList.toggle("active", key === panelName);
            }
        });

        if (panelName === "read" ||
            panelName === "update" ||
            panelName === "delete") {
            loadMyPets();
        }
    }

    Object.keys(crudButtons).forEach(function (key) {
        const button = crudButtons[key];

        if (button) {
            button.addEventListener("click", function () {
                showPetPanel(key);
            });
        }
    });


    // =====================================
    // PET CARD CONTAINERS
    // =====================================

    const myPetsCards = document.getElementById("myPetsCards");
    const updatePetsCards = document.getElementById("updatePetsCards");
    const deletePetsCards = document.getElementById("deletePetsCards");


    // =====================================
    // LOAD USER'S PETS
    // =====================================

    async function loadMyPets() {

        try {
            const response = await fetch("get_my_pets.php", {
                method: "GET",
                credentials: "same-origin"
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load pets.");
            }

            const pets = Array.isArray(data.pets)
                ? data.pets
                : Array.isArray(data.data)
                    ? data.data
                    : [];

            renderPetCards(pets);

        } catch (error) {
            console.error("Load pets error:", error);

            [myPetsCards, updatePetsCards, deletePetsCards].forEach(function (container) {
                if (container) {
                    container.innerHTML = "<p>Unable to load your pets.</p>";
                }
            });
        }
    }


    // =====================================
    // RENDER PET CARDS
    // =====================================

    function renderPetCards(pets) {

        const containers = [
            myPetsCards,
            updatePetsCards,
            deletePetsCards
        ];

        containers.forEach(function (container) {
            if (container) container.innerHTML = "";
        });

        if (pets.length === 0) {
            containers.forEach(function (container) {
                if (container) {
                    container.innerHTML = "<p>You have not added any pets yet.</p>";
                }
            });
            return;
        }

        pets.forEach(function (pet) {

            const image = pet.image_url || "images/default-pet.png";

            const cardContent = `
                <div class="pet-management-image">
                    <img src="${escapeHTML(image)}"
                         alt="${escapeHTML(pet.name || "Pet")}"
                         onerror="this.src='images/default-pet.png'">
                </div>

                <div class="pet-management-info">
                    <h3>${escapeHTML(pet.name || "")}</h3>
                    <p>${escapeHTML(pet.pet_type || "")} · ${escapeHTML(pet.breed || "")}</p>
                    <p>Age: ${escapeHTML(pet.age || "Not provided")}</p>
                    <p>Gender: ${escapeHTML(pet.gender || "Not provided")}</p>
                    <p>Status: ${escapeHTML(pet.status || "Available")}</p>
                </div>
            `;

            if (myPetsCards) {
                const card = document.createElement("div");
                card.className = "pet-management-card";
                card.innerHTML = cardContent;
                myPetsCards.appendChild(card);
            }

            if (updatePetsCards) {
                const card = document.createElement("div");
                card.className = "pet-management-card";

                card.innerHTML = cardContent + `
                    <button type="button"
                            class="edit-pet-btn"
                            data-id="${Number(pet.id)}">
                        Edit Pet
                    </button>
                `;

                updatePetsCards.appendChild(card);
            }

            if (deletePetsCards) {
                const card = document.createElement("div");
                card.className = "pet-management-card";

                card.innerHTML = cardContent + `
                    <button type="button"
                            class="delete-pet-btn"
                            data-id="${Number(pet.id)}">
                        Delete Pet
                    </button>
                `;

                deletePetsCards.appendChild(card);
            }
        });

        attachPetCardEvents();
    }


    // =====================================
    // ESCAPE HTML
    // =====================================

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character];
        });
    }


    // =====================================
    // EDIT PET BUTTON
    // =====================================

    function attachPetCardEvents() {

        document.querySelectorAll(".edit-pet-btn").forEach(function (button) {

            button.addEventListener("click", async function () {

                const petId = this.dataset.id;

                try {
                    const response = await fetch("get_my_pets.php", {
                        credentials: "same-origin"
                    });

                    const data = await response.json();

                    const pets = data.pets || data.data || [];
                    const pet = pets.find(function (item) {
                        return String(item.id) === String(petId);
                    });

                    if (!pet) {
                        alert("Pet record not found.");
                        return;
                    }

                    fillPetForm(pet);
                    showPetPanel("create");

                    if (petFormHeading) {
                        petFormHeading.textContent = "Update Pet Information";
                    }

                    if (savePetBtn) {
                        savePetBtn.textContent = "Update Pet";
                    }

                    if (cancelPetEdit) {
                        cancelPetEdit.style.display = "inline-block";
                    }

                } catch (error) {
                    console.error("Edit pet error:", error);
                    alert("Unable to open pet information.");
                }
            });
        });


        // DELETE PET BUTTON

        document.querySelectorAll(".delete-pet-btn").forEach(function (button) {

            button.addEventListener("click", async function () {

                const petId = this.dataset.id;

                if (!confirm("Are you sure you want to delete this pet?")) {
                    return;
                }

                try {
                    const formData = new FormData();
                    formData.append("id", petId);

                    const response = await fetch("delete_pet.php", {
                        method: "POST",
                        body: formData,
                        credentials: "same-origin"
                    });

                    const data = await response.json();

                    if (!response.ok || !data.success) {
                        throw new Error(data.message || "Unable to delete pet.");
                    }

                    alert("Pet deleted successfully!");
                    loadMyPets();

                } catch (error) {
                    console.error("Delete pet error:", error);
                    alert(error.message || "Unable to delete pet.");
                }
            });
        });
    }


    // =====================================
    // FILL FORM FOR PET UPDATE
    // =====================================

    function fillPetForm(pet) {

        const fields = {
            editPetId: pet.id,
            petType: pet.pet_type,
            petName: pet.name,
            petBreed: pet.breed,
            petAge: pet.age,
            petAgeCategory: pet.age_category,
            petGender: pet.gender,
            petSize: pet.size,
            petCoat: pet.coat,
            petGoodWith: pet.good_with,
            petDescription: pet.description
        };

        Object.keys(fields).forEach(function (id) {
            const element = document.getElementById(id);

            if (element) {
                element.value = fields[id] || "";
            }
        });

        if (petImageInput) {
            petImageInput.value = "";
            selectedPetImage = null;
        }

        if (petImagePreview) {
            if (pet.image_url) {
                petImagePreview.src = pet.image_url;
                petImagePreview.style.display = "block";
            } else {
                petImagePreview.style.display = "none";
            }
        }
    }


    // =====================================
    // RESET PET FORM
    // =====================================

    function resetPetForm() {

        if (petForm) petForm.reset();

        if (editPetId) editPetId.value = "";

        selectedPetImage = null;

        if (petImagePreview) {
            petImagePreview.removeAttribute("src");
            petImagePreview.style.display = "none";
        }

        if (petFormHeading) {
            petFormHeading.textContent = "Add a New Pet";
        }

        if (savePetBtn) {
            savePetBtn.textContent = "Add Pet";
        }

        if (cancelPetEdit) {
            cancelPetEdit.style.display = "none";
        }
    }

    if (cancelPetEdit) {
        cancelPetEdit.addEventListener("click", resetPetForm);
    }


    // =====================================
    // CREATE / UPDATE PET
    // =====================================

    if (petForm) {

        petForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const formData = new FormData();

            const fields = [
                "petType",
                "petName",
                "petBreed",
                "petAge",
                "petAgeCategory",
                "petGender",
                "petSize",
                "petCoat",
                "petGoodWith",
                "petDescription"
            ];

            const fieldNames = {
                petType: "pet_type",
                petName: "name",
                petBreed: "breed",
                petAge: "age",
                petAgeCategory: "age_category",
                petGender: "gender",
                petSize: "size",
                petCoat: "coat",
                petGoodWith: "good_with",
                petDescription: "description"
            };

            fields.forEach(function (id) {
                const element = document.getElementById(id);

                if (element) {
                    formData.append(fieldNames[id], element.value.trim());
                }
            });

            const currentPetId = editPetId ? editPetId.value : "";

            if (currentPetId) {
                formData.append("id", currentPetId);
            }

            if (selectedPetImage) {
                formData.append("pet_image", selectedPetImage);
            }

            const endpoint = currentPetId
                ? "update_pet.php"
                : "add_pet.php";

            try {
                if (savePetBtn) {
                    savePetBtn.disabled = true;
                    savePetBtn.textContent = "Saving...";
                }

                const response = await fetch(endpoint, {
                    method: "POST",
                    body: formData,
                    credentials: "same-origin"
                });

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Unable to save pet.");
                }

                alert(currentPetId
                    ? "Pet updated successfully!"
                    : "Pet added successfully!"
                );

                resetPetForm();
                showPetPanel("read");
                loadMyPets();

            } catch (error) {
                console.error("Save pet error:", error);
                alert(error.message || "Unable to save pet.");

            } finally {
                if (savePetBtn) {
                    savePetBtn.disabled = false;
                    savePetBtn.textContent = editPetId && editPetId.value
                        ? "Update Pet"
                        : "Add Pet";
                }
            }
        });
    }


    // =====================================
    // INITIAL PET LOAD
    // =====================================

    if (document.getElementById("addPet")) {
        loadMyPets();
    }


    // =====================================
    // CHANGE PASSWORD
    // =====================================

    const changePasswordForm = document.getElementById("changePasswordForm");

    if (changePasswordForm) {
        changePasswordForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const currentPassword = document.getElementById("currentPassword").value;
            const newPassword = document.getElementById("newPassword").value;
            const confirmNewPassword = document.getElementById("confirmNewPassword").value;
            const changePasswordBtn = document.getElementById("changePasswordBtn");

            if (newPassword.length < 8) {
                alert("Your new password must be at least 8 characters.");
                return;
            }

            if (newPassword !== confirmNewPassword) {
                alert("New password and confirmation do not match.");
                return;
            }

            if (currentPassword === newPassword) {
                alert("Your new password must be different from your current password.");
                return;
            }

            const formData = new FormData();
            formData.append("current_password", currentPassword);
            formData.append("new_password", newPassword);
            formData.append("confirm_password", confirmNewPassword);

            try {
                if (changePasswordBtn) {
                    changePasswordBtn.disabled = true;
                    changePasswordBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
                }

                const response = await fetch("change_password.php", {
                    method: "POST",
                    body: formData,
                    credentials: "same-origin",
                    headers: {
                        "Accept": "application/json"
                    }
                });

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Unable to change password.");
                }

                alert("Password changed successfully!");
                changePasswordForm.reset();

            } catch (error) {
                console.error("Change password error:", error);
                alert(error.message || "Unable to change password. Please try again.");

            } finally {
                if (changePasswordBtn) {
                    changePasswordBtn.disabled = false;
                    changePasswordBtn.innerHTML = '<i class="fas fa-key"></i> Change Password';
                }
            }
        });
    }


    // =====================================
    // LOG OUT
    // =====================================

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async function (event) {

            event.preventDefault();

            const confirmLogout = confirm(
                "Are you sure you want to log out?"
            );

            if (!confirmLogout) return;

            try {
                const response = await fetch("logout.php", {
                    method: "GET",
                    credentials: "same-origin"
                });

                if (!response.ok) {
                    alert("Unable to log out. Please try again.");
                    return;
                }

                localStorage.removeItem("isLoggedIn");
                window.location.href = "signin.html";

            } catch (error) {
                console.error("Logout error:", error);
                alert("Unable to connect to the server.");
            }
        });
    }

});