
document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // CONFIGURATION
    // =========================================

    const API_URL = "/api/v1/profile";
    const token = localStorage.getItem("elanCustomerToken");

    if (!token) {
        window.location.href = "/login";
        return;
    }

    // =========================================
    // DOM ELEMENTS
    // =========================================

    const profileForm = document.getElementById("profileForm");
    const profileMessage = document.getElementById("profileMessage");

    const firstNameInput = document.getElementById("firstName");
    const lastNameInput = document.getElementById("lastName");
    const emailInput = document.getElementById("email");
    const settingsEmailInput = document.getElementById("settingsEmail");
    // Email change and OTP verification elements
    const emailSettingsForm = document.getElementById("emailSettingsForm");
    const newEmailInput = document.getElementById("newEmail");
    const emailOtpSection = document.getElementById("emailOtpSection");
    const emailChangeOtpInput = document.getElementById("emailChangeOtp");
    const resendEmailOtpButton = document.getElementById("resendEmailOtpButton");
    const emailOtpExpiryCountdown = document.getElementById("emailOtpExpiryCountdown");
    const emailOtpResendCountdown = document.getElementById("emailOtpResendCountdown");

    let emailOtpExpiryInterval = null;
    let emailOtpResendInterval = null;
    const requestEmailOtpButton = document.getElementById("requestEmailOtpButton");
    const verifyEmailOtpButton = document.getElementById("verifyEmailOtpButton");
    const emailSettingsMessage = document.getElementById("emailSettingsMessage");
    const phoneInput = document.getElementById("phone");
    const frameFitInput = document.getElementById("defaultFrameFit");
    const caliberInput = document.getElementById("defaultCaliber");

    const sidebarAvatar = document.getElementById("sidebarAvatar");
    const sidebarCustomerName = document.getElementById("sidebarCustomerName");

    const profilePhotoImage = document.getElementById("profilePhotoImage");
    const profilePhotoInitials = document.getElementById("profilePhotoInitials");

    const profileImageInput = document.getElementById("profileImageInput");
    const chooseProfileImage = document.getElementById("chooseProfileImage");
    const uploadProfileImage = document.getElementById("uploadProfileImage");
    const deleteProfileImage = document.getElementById("deleteProfileImage");
    const profileImageMessage = document.getElementById("profileImageMessage");
    // Confirmation modal elements
    const profileConfirmModal = document.getElementById("profileConfirmModal");
    // Account settings - address form elements
    const addressFormContainer = document.getElementById("addressFormContainer");
    const addressSettingsForm = document.getElementById("addressSettingsForm");
    const addAddressButton = document.getElementById("addAddressButton");
    const cancelAddressButton = document.getElementById("cancelAddressButton");
    // Address management elements
    const savedAddressesList = document.getElementById("savedAddressesList");
    const addressSettingsMessage = document.getElementById("addressSettingsMessage");
    const saveAddressButton = document.getElementById("saveAddressButton");

    const addressTypeInput = document.getElementById("addressType");
    const addressRecipientInput = document.getElementById("addressRecipient");
    const addressPhoneInput = document.getElementById("addressPhone");
    const addressLine1Input = document.getElementById("addressLine1");
    const addressLine2Input = document.getElementById("addressLine2");
    const addressCityInput = document.getElementById("addressCity");
    const addressStateInput = document.getElementById("addressState");
    const addressPostalCodeInput = document.getElementById("addressPostalCode");
    const addressCountryInput = document.getElementById("addressCountry");
    const addressIsDefaultInput = document.getElementById("addressIsDefault");

    const googleConnectionStatus = document.getElementById("googleConnectionStatus");
    // Password settings elements
    const passwordSettingsDescription = document.getElementById("passwordSettingsDescription");
    const passwordSettingsForm = document.getElementById("passwordSettingsForm");
    const currentPasswordGroup = document.getElementById("currentPasswordGroup");
    const currentPasswordInput = document.getElementById("currentPassword");
    const newPasswordInput = document.getElementById("newPassword");
    const confirmNewPasswordInput = document.getElementById("confirmNewPassword");
    const changePasswordButton = document.getElementById("changePasswordButton");
    const passwordSettingsMessage = document.getElementById("passwordSettingsMessage");
    const linkGoogleAccountButton = document.getElementById("linkGoogleAccountButton");
    const googleConnectionMessage = document.getElementById("googleConnectionMessage");
    // Delete account confirmation modal elements
    const deactivateAccountButton = document.getElementById("deactivateAccountButton");
    const deactivateAccountModal = document.getElementById("deactivateAccountModal");
    const closeDeactivateAccountModal = document.getElementById("closeDeactivateAccountModal");
    const cancelDeactivateAccount = document.getElementById("cancelDeactivateAccount");
    const confirmDeactivateAccount = document.getElementById("confirmDeactivateAccount");
    const deactivateAccountMessage = document.getElementById("deactivateAccountMessage");
    // Delete saved address modal elements
    const deleteAddressModal = document.getElementById("deleteAddressModal");
    const closeDeleteAddressModal = document.getElementById("closeDeleteAddressModal");
    const cancelDeleteAddress = document.getElementById("cancelDeleteAddress");
    const confirmDeleteAddress = document.getElementById("confirmDeleteAddress");
    const deleteAddressDetails = document.getElementById("deleteAddressDetails");
    const deleteAddressMessage = document.getElementById("deleteAddressMessage");

    // Currently selected address
    let selectedAddressId = null;


    // Address editing state
    let savedAddresses = [];
    let editingAddressId = null;
    const closeProfileModal = document.getElementById("closeProfileModal");
    const cancelProfileModal = document.getElementById("cancelProfileModal");
    const confirmProfileModal = document.getElementById("confirmProfileModal");

    const saveProfileButton = document.getElementById("saveProfile");
    const discardProfileButton = document.getElementById("discardProfile");

    let currentProfile = null;
    let selectedImage = null;
    let previewUrl = null;

    // =========================================
    // AUTHENTICATED API REQUEST
    // =========================================

    const apiRequest = async (url, options = {}) => {
        const headers = {
            Authorization: `Bearer ${token}`,
            ...options.headers
        };
        const response = await fetch(url, {
            ...options,
            headers
        });

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("elanCustomerToken");
            window.location.href = "/login";
            throw new Error("Your session has expired. Please sign in again.");
        }

        if (!response.ok || !result.success) {
            const error = new Error(
                result.message || "Something went wrong."
            );

            error.status = response.status;
            error.errors = result.errors || [];
            throw error;
        }
        return result;
    };

    const clearFieldErrors = (form) => {
        form.querySelectorAll(".field-error").forEach(error => error.remove());

        form.querySelectorAll(".input-invalid").forEach(input => {
            input.classList.remove("input-invalid");
            input.removeAttribute("aria-invalid");
        });
    };

    const showFieldErrors = (form, errors = []) => {
        clearFieldErrors(form);

        errors.forEach(({ field, message }) => {
            const input =
                form.querySelector(`[name="${field}"]`) ||
                form.querySelector(`#${field}`);

            if (!input) return;

            input.classList.add("input-invalid");
            input.setAttribute("aria-invalid", "true");

            const errorMessage = document.createElement("small");
            errorMessage.className = "field-error";
            errorMessage.textContent = message;

            input.insertAdjacentElement("afterend", errorMessage);
        });
    };

    // =========================================
    // EMAIL CHANGE OTP COUNTDOWNS
    // =========================================

    const startEmailOtpExpiryCountdown = (seconds = 600) => {
        clearInterval(emailOtpExpiryInterval);
        requestEmailOtpButton.hidden = true;

        let remaining = seconds;

        const update = () => {
            const minutes = Math.floor(remaining / 60);
            const secs = remaining % 60;

            emailOtpExpiryCountdown.textContent =
                `OTP expires in ${minutes}:${String(secs).padStart(2, "0")}`;

           if (remaining <= 0) {
    clearInterval(emailOtpExpiryInterval);

    emailOtpExpiryCountdown.textContent =
        "OTP expired. Please request a new code.";

    requestEmailOtpButton.hidden = false;
    return;
}

            remaining--;
        };

        update();
        emailOtpExpiryInterval = setInterval(update, 1000);
    };

    const startEmailOtpResendCountdown = (seconds = 60) => {
        clearInterval(emailOtpResendInterval);

        let remaining = seconds;

        resendEmailOtpButton.disabled = true;

        const update = () => {
            emailOtpResendCountdown.textContent =
                `You can resend the code in ${remaining} seconds.`;

            if (remaining <= 0) {
                clearInterval(emailOtpResendInterval);
                resendEmailOtpButton.disabled = false;
                emailOtpResendCountdown.textContent =
                    "You can request a new code now.";
                return;
            }

            remaining--;
        };

        update();
        emailOtpResendInterval = setInterval(update, 1000);
    };
    // Request OTP for changing registered email
    emailSettingsForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearFieldErrors(emailSettingsForm);
        emailSettingsMessage.textContent = "";

        const newEmail = newEmailInput.value.trim();

        if (!newEmail) {
            showFieldErrors(emailSettingsForm, [{
                field: "newEmail",
                message: "Please enter your new email address."
            }]);
            return;
        }

        requestEmailOtpButton.disabled = true;
        requestEmailOtpButton.textContent = "SENDING...";

        try {
            const result = await apiRequest(
                `${API_URL}/email/request-change`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ newEmail })
                }
            );

            emailOtpSection.hidden = false;
            emailSettingsMessage.textContent = result.message;
            emailSettingsMessage.style.color = "#287a45";

            startEmailOtpExpiryCountdown(600);
            startEmailOtpResendCountdown(60);

        } catch (error) {
            if (error.errors?.length) {
                showFieldErrors(emailSettingsForm, error.errors);
            }

            emailSettingsMessage.textContent = error.message;
            emailSettingsMessage.style.color = "#a33";

        } finally {
            requestEmailOtpButton.disabled = false;
            requestEmailOtpButton.textContent = "SEND VERIFICATION CODE";
        }
    });


    // Verify OTP and update registered email
    verifyEmailOtpButton.addEventListener("click", async () => {

        clearFieldErrors(emailSettingsForm);
        emailSettingsMessage.textContent = "";

        const otp = emailChangeOtpInput.value.trim();

        if (!/^\d{6}$/.test(otp)) {
            showFieldErrors(emailSettingsForm, [{
                field: "otp",
                message: "Enter a valid 6-digit verification code."
            }]);
            return;
        }

        verifyEmailOtpButton.disabled = true;
        verifyEmailOtpButton.textContent = "VERIFYING...";

        try {
            const result = await apiRequest(
                `${API_URL}/email/verify-change`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ otp })
                }
            );

            if (settingsEmailInput) {
                settingsEmailInput.value = result.data.email;
            }

            if (emailInput) {
                emailInput.value = result.data.email;
            }

            newEmailInput.value = "";
            emailChangeOtpInput.value = "";
            emailOtpSection.hidden = true;
            requestEmailOtpButton.hidden = false;

            clearInterval(emailOtpExpiryInterval);
            clearInterval(emailOtpResendInterval);

            resendEmailOtpButton.disabled = true;
            emailOtpExpiryCountdown.textContent = "";
            emailOtpResendCountdown.textContent = "";

            emailSettingsMessage.textContent = result.message;
            emailSettingsMessage.style.color = "#287a45";

        } catch (error) {
            if (error.errors?.length) {
                showFieldErrors(emailSettingsForm, error.errors);
            }

            emailSettingsMessage.textContent = error.message;
            emailSettingsMessage.style.color = "#a33";

        } finally {
            verifyEmailOtpButton.disabled = false;
            verifyEmailOtpButton.textContent = "VERIFY AND UPDATE EMAIL";
        }
    });

    // =========================================
    // RESEND EMAIL CHANGE OTP
    // =========================================

    resendEmailOtpButton.addEventListener("click", async () => {
        emailSettingsMessage.textContent = "";

        resendEmailOtpButton.disabled = true;
        resendEmailOtpButton.textContent = "SENDING...";

        try {
            const result = await apiRequest(
                `${API_URL}/email/request-change`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        newEmail: newEmailInput.value.trim()
                    })
                }
            );

            emailSettingsMessage.textContent = result.message;
            emailSettingsMessage.style.color = "#287a45";

            startEmailOtpExpiryCountdown(600);
            startEmailOtpResendCountdown(60);

        } catch (error) {
            emailSettingsMessage.textContent = error.message;
            emailSettingsMessage.style.color = "#a33";

            resendEmailOtpButton.disabled = false;

        } finally {
            resendEmailOtpButton.textContent = "RESEND OTP";
        }
    });


    // Open deactivate-account confirmation modal
    deactivateAccountButton.addEventListener("click", () => {
        deactivateAccountMessage.textContent = "";
        confirmDeactivateAccount.disabled = false;
        confirmDeactivateAccount.textContent = "YES, DEACTIVATE MY ACCOUNT";
        deactivateAccountModal.hidden = false;
        confirmDeactivateAccount.focus();
    });

    // Close modal helper
    const closeDeactivateAccountConfirmation = () => {
        if (confirmDeactivateAccount.disabled) return;

        deactivateAccountModal.hidden = true;
        deactivateAccountMessage.textContent = "";
        deactivateAccountButton.focus();
    };

    // Close modal using close and cancel buttons
    closeDeactivateAccountModal.addEventListener(
        "click",
        closeDeactivateAccountConfirmation
    );

    cancelDeactivateAccount.addEventListener(
        "click",
        closeDeactivateAccountConfirmation
    );

    // Close modal when clicking the background
    deactivateAccountModal.addEventListener("click", (event) => {
        if (event.target === deactivateAccountModal) {
            closeDeactivateAccountConfirmation();
        }
    });

    // Close modal using Escape
    document.addEventListener("keydown", (event) => {
        if (
            event.key === "Escape" &&
            !deactivateAccountModal.hidden
        ) {
            closeDeactivateAccountConfirmation();
        }
    });

    // Deactivate the account after confirmation
    confirmDeactivateAccount.addEventListener("click", async () => {
        confirmDeactivateAccount.disabled = true;
        confirmDeactivateAccount.textContent = "DEACTIVATING...";
        deactivateAccountMessage.textContent = "";

        try {
            await apiRequest(`${API_URL}/account/deactivate`, {
                method: "PATCH"
            });

            localStorage.removeItem("elanCustomerToken");
            sessionStorage.removeItem("elanPasswordResetToken");

            window.location.href = "/login";
        } catch (error) {
            deactivateAccountMessage.textContent =
                error.message || "Unable to deactivate your account. Please try again.";

            confirmDeactivateAccount.disabled = false;
            confirmDeactivateAccount.textContent = "YES, DEACTIVATE MY ACCOUNT";
        }
    });

    // =========================================
    // PROFILE INITIALS
    // =========================================

    const getInitials = (firstName, lastName) => {

        const firstInitial = firstName?.trim()?.charAt(0) || "";
        const lastInitial = lastName?.trim()?.charAt(0) || "";

        return (firstInitial + lastInitial).toUpperCase() || "EL";
    };

    // =========================================
    // PROFILE IMAGE DISPLAY
    // =========================================

    const displayProfileImage = (imageUrl, initials) => {

        // Update the main profile picture
        if (imageUrl) {

            profilePhotoImage.src = imageUrl;
            profilePhotoImage.hidden = false;
            profilePhotoInitials.hidden = true;

        } else {

            profilePhotoImage.removeAttribute("src");
            profilePhotoImage.hidden = true;
            profilePhotoInitials.hidden = false;
            profilePhotoInitials.textContent = initials;
        }

        // Update the sidebar avatar
        if (imageUrl) {

            const sidebarImage = document.createElement("img");

            sidebarImage.src = imageUrl;
            sidebarImage.alt = "Customer profile picture";
            sidebarImage.style.width = "100%";
            sidebarImage.style.height = "100%";
            sidebarImage.style.objectFit = "cover";
            sidebarImage.style.borderRadius = "50%";

            sidebarAvatar.replaceChildren(sidebarImage);

        } else {

            sidebarAvatar.textContent = initials;
        }
    };

    // =========================================
    // PROFILE FORM DISPLAY
    // =========================================

    const populateProfileForm = (profile) => {

        firstNameInput.value = profile.firstName || "";
        lastNameInput.value = profile.lastName || "";
        emailInput.value = profile.email || "";
        if (settingsEmailInput) {
            settingsEmailInput.value = profile.email || "";
        }
        phoneInput.value = profile.phone || "";
        frameFitInput.value = profile.defaultFrameFit || "";
        caliberInput.value = profile.defaultCaliber ?? "";

        const fullName = [
            profile.firstName,
            profile.lastName
        ].filter(Boolean).join(" ");

        sidebarCustomerName.textContent = fullName.toUpperCase() || "CUSTOMER NAME";

        const initials = getInitials(
            profile.firstName,
            profile.lastName
        );

        displayProfileImage(profile.profileImage, initials);

        deleteProfileImage.hidden = !profile.profileImage;

        // REFERRAL CODE DISPLAY
        const referralCodeElement = document.getElementById("customerReferralCode");

        if (referralCodeElement) {
            referralCodeElement.textContent = profile.referralCode || "Not available";
        }

        // COPY REFERRAL CODE
        const copyReferralCodeButton = document.getElementById("copyReferralCode");
        const referralCopyMessage = document.getElementById("referralCopyMessage");

        if (copyReferralCodeButton && !copyReferralCodeButton.dataset.listenerAdded) {

            copyReferralCodeButton.dataset.listenerAdded = "true";

            copyReferralCodeButton.addEventListener("click", async () => {

                const referralCode = referralCodeElement?.textContent;

                if (!referralCode || referralCode === "Not available") {
                    referralCopyMessage.textContent = "Referral code is not available.";
                    return;
                }

                try {
                    await navigator.clipboard.writeText(referralCode);

                    referralCopyMessage.textContent = "Referral code copied successfully.";

                } catch (error) {
                    referralCopyMessage.textContent =
                        "Unable to copy automatically. Please select and copy the code.";
                }
            });
        }
    };

    const configurePasswordSettings = (profile) => {
        const hasPassword = Boolean(profile.hasPassword);

        if (hasPassword) {
            currentPasswordGroup.hidden = false;
            currentPasswordInput.required = true;

            passwordSettingsDescription.textContent =
                "Update your ELAN password. Enter your current password to continue.";

            changePasswordButton.textContent = "CHANGE PASSWORD";

        } else {
            currentPasswordGroup.hidden = true;
            currentPasswordInput.required = false;
            currentPasswordInput.value = "";

            passwordSettingsDescription.textContent =
                "You signed in with Google and haven't set an ELAN password yet. Create one here to also sign in using your email and password.";

            changePasswordButton.textContent = "SET PASSWORD";
        }
    };
    // =========================================
    // LOAD CUSTOMER PROFILE
    // =========================================


    const loadProfile = async () => {

        try {

            const result = await apiRequest(API_URL);

            currentProfile = result.data;

            populateProfileForm(currentProfile);
            configurePasswordSettings(currentProfile);

            if (currentProfile.googleLinked) {
                googleConnectionStatus.textContent =
                    "Your Google account is connected to ELAN.";

                linkGoogleAccountButton.hidden = true;

            } else {
                googleConnectionStatus.textContent =
                    "Your ELAN account is not connected to Google.";

                linkGoogleAccountButton.hidden = false;
            }

        } catch (error) {

            console.error("LOAD PROFILE ERROR:", error);

            profileMessage.textContent = error.message;
            profileMessage.style.color = "#a33";

        }
    };


    const handleGoogleAccountLink = async (credential) => {

        try {

            googleConnectionMessage.textContent = "Connecting your Google account...";
            googleConnectionMessage.style.color = "#8a7358";

            const result = await apiRequest("/api/v1/auth/google/link", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ credential })
            });

            googleConnectionMessage.textContent =
                result.message || "Google account linked successfully.";

            googleConnectionMessage.style.color = "#58734f";

            await loadProfile();

        } catch (error) {

            console.error("GOOGLE ACCOUNT LINK ERROR:", error);

            googleConnectionMessage.textContent = error.message;
            googleConnectionMessage.style.color = "#a33";

        }
    };



    let googleLinkButtonInitialized = false;

    const initializeGoogleAccountLink = () => {

        if (!window.google?.accounts?.id) {
            setTimeout(initializeGoogleAccountLink, 100);
            return;
        }

        if (googleLinkButtonInitialized) {
            return;
        }

        const clientId = window.ELAN_GOOGLE_CLIENT_ID;

        if (!clientId) {
            googleConnectionMessage.textContent =
                "Google Sign-In is currently unavailable.";
            return;
        }

        window.google.accounts.id.initialize({
            client_id: clientId,
            callback: async (response) => {

                if (!response.credential) {
                    googleConnectionMessage.textContent =
                        "Google authentication failed. Please try again.";
                    return;
                }

                await handleGoogleAccountLink(response.credential);
            },
            auto_select: false
        });

        window.google.accounts.id.renderButton(
            linkGoogleAccountButton,
            {
                theme: "outline",
                size: "large",
                text: "continue_with",
                shape: "rectangular",
                width: 320
            }
        );

        googleLinkButtonInitialized = true;
    };



    // =========================================
    // UPDATE CUSTOMER PROFILE
    // =========================================

    profileForm.addEventListener("submit", async (event) => {

        event.preventDefault();
        clearFieldErrors(profileForm);

        saveProfileButton.disabled = true;
        saveProfileButton.textContent = "SAVING...";

        profileMessage.textContent = "";

        const profileData = {
            firstName: firstNameInput.value,
            lastName: lastNameInput.value,
            phone: phoneInput.value,
            defaultFrameFit: frameFitInput.value,
            defaultCaliber: caliberInput.value
        };

        try {

            const result = await apiRequest(API_URL, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(profileData)
            });

            currentProfile = result.data;

            populateProfileForm(currentProfile);

            profileMessage.textContent =
                result.message || "Profile updated successfully.";

            profileMessage.style.color = "#55734d";

        } catch (error) {
            console.error("UPDATE PROFILE ERROR:", error);

            if (error.errors?.length) {
                showFieldErrors(profileForm, error.errors);
            }

            profileMessage.textContent = error.message;
            profileMessage.style.color = "#a33";
        } finally {

            saveProfileButton.disabled = false;
            saveProfileButton.textContent = "SAVE CHANGES";
        }
    });

    // Change or set customer password
    passwordSettingsForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        passwordSettingsMessage.textContent = "";

        if (!currentProfile) {
            passwordSettingsMessage.textContent =
                "Unable to load your account details. Please refresh the page and try again.";

            passwordSettingsMessage.style.color = "#a33";
            return;
        }

        const currentPassword = currentPasswordInput.value;
        const newPassword = newPasswordInput.value;
        const confirmNewPassword = confirmNewPasswordInput.value;

        if (currentProfile.hasPassword && !currentPassword) {
            passwordSettingsMessage.textContent =
                "Please enter your current password.";

            passwordSettingsMessage.style.color = "#a33";
            return;
        }

        // Check password confirmation
        if (newPassword !== confirmNewPassword) {
            passwordSettingsMessage.textContent =
                "New password and confirmation do not match.";

            passwordSettingsMessage.style.color = "#a33";
            return;
        }

        // Validate password strength
        const passwordIsValid =
            newPassword.length >= 8 &&
            /[A-Z]/.test(newPassword) &&
            /[a-z]/.test(newPassword) &&
            /\d/.test(newPassword);

        if (!passwordIsValid) {
            passwordSettingsMessage.textContent =
                "Password must contain at least 8 characters, an uppercase letter, a lowercase letter, and a number.";

            passwordSettingsMessage.style.color = "#a33";
            return;
        }

        changePasswordButton.disabled = true;
        changePasswordButton.textContent = "SAVING...";

        const passwordData = {
            newPassword
        };

        if (currentProfile.hasPassword) {
            passwordData.currentPassword = currentPassword;
        }

        try {

            const result = await apiRequest(`${API_URL}/password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(passwordData)
            });

            currentProfile.hasPassword = true;

            currentPasswordInput.value = "";
            newPasswordInput.value = "";
            confirmNewPasswordInput.value = "";

            configurePasswordSettings(currentProfile);

            passwordSettingsMessage.textContent =
                result.message || "Your password has been saved successfully.";

            passwordSettingsMessage.style.color = "#55734d";

        } catch (error) {

            console.error("CHANGE PASSWORD ERROR:", error);

            passwordSettingsMessage.textContent = error.message;
            passwordSettingsMessage.style.color = "#a33";

        } finally {

            changePasswordButton.disabled = false;

            changePasswordButton.textContent =
                currentProfile.hasPassword
                    ? "CHANGE PASSWORD"
                    : "SET PASSWORD";
        }
    });

    // =========================================
    // DISCARD PROFILE CHANGES
    // =========================================

    discardProfileButton.addEventListener("click", () => {

        if (currentProfile) {

            populateProfileForm(currentProfile);

            profileMessage.textContent = "Changes discarded.";
            profileMessage.style.color = "#716657";
        }
    });

    // =========================================
    // CHOOSE PROFILE IMAGE
    // =========================================

    chooseProfileImage.addEventListener("click", () => {
        profileImageInput.click();
    });

    // =========================================
    // IMAGE VALIDATION AND PREVIEW
    // =========================================

    profileImageInput.addEventListener("change", () => {

        const file = profileImageInput.files[0];

        profileImageMessage.textContent = "";

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        const allowedExtensionPattern = /\.(jpe?g|png|webp)$/i;
        const maximumSize = 5 * 1024 * 1024;

        const resetInvalidSelection = (message) => {
            selectedImage = null;
            profileImageInput.value = "";
            uploadProfileImage.hidden = true;
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                previewUrl = null;
            }
            if (currentProfile) {
                const initials = getInitials(
                    currentProfile.firstName,
                    currentProfile.lastName
                );
                displayProfileImage(currentProfile.profileImage, initials);
            }
            profileImageMessage.textContent = message;
            profileImageMessage.style.color = "#a33";
        };

        if (
            !allowedTypes.includes(file.type) &&
            !(file.type === "" && allowedExtensionPattern.test(file.name))
        ) {
            resetInvalidSelection(
                "Please select a JPEG, PNG, or WebP image."
            );
            return;
        }

        if (file.size === 0) {
            resetInvalidSelection("The selected image file is empty.");
            return;
        }

        if (file.size > maximumSize) {
            resetInvalidSelection("Image size must not exceed 5 MB.");
            return;
        }

        selectedImage = file;

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }

        previewUrl = URL.createObjectURL(file);

        profilePhotoImage.src = previewUrl;
        profilePhotoImage.hidden = false;
        profilePhotoInitials.hidden = true;

        uploadProfileImage.hidden = false;

        profileImageMessage.textContent =
            "Image selected. Click Upload Photo to save.";

        profileImageMessage.style.color = "#55734d";
    });

    // =========================================
    // UPLOAD PROFILE IMAGE
    // =========================================

    uploadProfileImage.addEventListener("click", async () => {

        if (!selectedImage) {
            profileImageMessage.textContent = "Please select an image first.";
            return;
        }

        const formData = new FormData();

        formData.append("profileImage", selectedImage);

        uploadProfileImage.disabled = true;
        uploadProfileImage.textContent = "UPLOADING...";

        profileImageMessage.textContent = "";

        try {

            const result = await apiRequest(`${API_URL}/image`, {
                method: "POST",
                body: formData
            });

            currentProfile.profileImage = result.data.profileImage;

            const initials = getInitials(
                currentProfile.firstName,
                currentProfile.lastName
            );

            displayProfileImage(
                currentProfile.profileImage,
                initials
            );

            selectedImage = null;
            profileImageInput.value = "";

            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                previewUrl = null;
            }

            uploadProfileImage.hidden = true;
            deleteProfileImage.hidden = false;

            profileImageMessage.textContent =
                result.message || "Profile picture uploaded successfully.";

            profileImageMessage.style.color = "#55734d";

        } catch (error) {

            console.error("PROFILE IMAGE UPLOAD ERROR:", error);

            profileImageMessage.textContent = error.message;
            profileImageMessage.style.color = "#a33";

        } finally {

            uploadProfileImage.disabled = false;
            uploadProfileImage.textContent = "UPLOAD PHOTO";
        }
    });

    // =========================================
    // DELETE PROFILE IMAGE - CUSTOM MODAL
    // =========================================

    // Close the confirmation modal
    const closeConfirmationModal = () => {
        profileConfirmModal.hidden = true;
    };

    // Open the confirmation modal
    const openConfirmationModal = () => {
        profileConfirmModal.hidden = false;
        confirmProfileModal.focus();
    };

    // Open modal when Delete Photo is clicked
    deleteProfileImage.addEventListener("click", openConfirmationModal);

    // Close modal using the close button
    closeProfileModal.addEventListener("click", closeConfirmationModal);

    // Close modal using Cancel
    cancelProfileModal.addEventListener("click", closeConfirmationModal);

    // Close modal when clicking outside it
    profileConfirmModal.addEventListener("click", (event) => {
        if (
            event.target === profileConfirmModal &&
            !confirmProfileModal.disabled
        ) {
            closeConfirmationModal();
        }
    });

    // Close modal using Escape key
    document.addEventListener("keydown", (event) => {
        if (
            event.key === "Escape" &&
            !profileConfirmModal.hidden &&
            !confirmProfileModal.disabled
        ) {
            closeConfirmationModal();
        }
    });

    // Delete profile image after confirmation
    confirmProfileModal.addEventListener("click", async () => {

        confirmProfileModal.disabled = true;
        confirmProfileModal.textContent = "DELETING...";

        profileImageMessage.textContent = "";

        try {

            const result = await apiRequest(`${API_URL}/image`, {
                method: "DELETE"
            });

            currentProfile.profileImage = null;

            const initials = getInitials(
                currentProfile.firstName,
                currentProfile.lastName
            );

            displayProfileImage(null, initials);

            deleteProfileImage.hidden = true;

            closeConfirmationModal();

            profileImageMessage.textContent =
                result.message || "Profile picture deleted successfully.";

            profileImageMessage.style.color = "#55734d";

        } catch (error) {

            console.error("DELETE PROFILE IMAGE ERROR:", error);

            closeConfirmationModal();

            profileImageMessage.textContent = error.message;
            profileImageMessage.style.color = "#a33";

        } finally {

            confirmProfileModal.disabled = false;
            confirmProfileModal.textContent = "DELETE PHOTO";
        }
    });


    // =========================================
    // LOAD AND DISPLAY SAVED ADDRESSES
    // =========================================

    const loadSavedAddresses = async () => {

        savedAddressesList.textContent = "Loading saved addresses...";

        try {

            const result = await apiRequest(`${API_URL}/addresses`);

            savedAddresses = result.data || [];

            renderSavedAddresses();

        } catch (error) {

            console.error("LOAD ADDRESSES ERROR:", error);

            savedAddressesList.textContent = error.message;
        }
    };

    // Display saved addresses
    const renderSavedAddresses = () => {

        savedAddressesList.replaceChildren();
        const profileSavedAddressesList = document.getElementById(
            "profileSavedAddressesList"
        );

        if (profileSavedAddressesList) {
            profileSavedAddressesList.replaceChildren();
        }

        if (savedAddresses.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.textContent =
                "You haven't saved any delivery addresses yet.";

            savedAddressesList.appendChild(emptyMessage);

            if (profileSavedAddressesList) {

                const profileEmptyMessage = document.createElement("p");

                profileEmptyMessage.textContent =
                    "You haven't saved any delivery addresses yet.";

                profileSavedAddressesList.appendChild(profileEmptyMessage);
            }

            return;
        }

        savedAddresses.forEach((address) => {

            const addressCard = document.createElement("div");
            addressCard.className = "settings-address-card";

            const heading = document.createElement("div");
            heading.className = "settings-address-card-heading";

            const title = document.createElement("h3");

            const addressTitles = {
                home: "Home",
                office: "Office",
                secondary: "Secondary"
            };

            title.textContent =
                addressTitles[address.addressType] || "Delivery Address";

            heading.appendChild(title);

            if (address.isDefault) {

                const defaultBadge = document.createElement("span");

                defaultBadge.className = "settings-default-badge";
                defaultBadge.textContent = "DEFAULT ADDRESS";

                heading.appendChild(defaultBadge);
            }

            const details = document.createElement("p");

            details.textContent = [
                address.recipientName,
                address.phone,
                address.addressLine1,
                address.addressLine2,
                address.landmark,
                address.city,
                address.state,
                address.postalCode,
                address.country
            ].filter(Boolean).join(", ");

            const actions = document.createElement("div");
            actions.className = "settings-address-card-actions";

            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.textContent = "EDIT";

            editButton.addEventListener("click", () => {
                openAddressForEditing(address);
            });

            actions.appendChild(editButton);

            if (!address.isDefault) {

                const defaultButton = document.createElement("button");

                defaultButton.type = "button";
                defaultButton.textContent = "SET AS DEFAULT";

                defaultButton.addEventListener("click", () => {
                    makeAddressDefault(address._id);
                });

                actions.appendChild(defaultButton);
            }

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", () => {
                deleteSavedAddress(address._id);
            });

            actions.appendChild(deleteButton);

            addressCard.append(
                heading,
                details,
                actions
            );

            savedAddressesList.appendChild(addressCard);
            if (profileSavedAddressesList) {

                const profileAddressCard = addressCard.cloneNode(true);

                const profileActions = profileAddressCard.querySelector(
                    ".settings-address-card-actions"
                );

                if (profileActions) {
                    profileActions.remove();
                }

                profileSavedAddressesList.appendChild(profileAddressCard);
            }
        });
    };



    // =========================================
    // OPEN ADDRESS FORM FOR EDITING
    // =========================================

    const openAddressForEditing = (address) => {

        editingAddressId = address._id;

        addressTypeInput.value = address.addressType || "home";
        addressRecipientInput.value = address.recipientName || "";
        addressPhoneInput.value = address.phone || "";
        addressLine1Input.value = address.addressLine1 || "";
        addressLine2Input.value = address.addressLine2 || "";
        addressCityInput.value = address.city || "";
        addressStateInput.value = address.state || "";
        addressPostalCodeInput.value = address.postalCode || "";
        addressCountryInput.value = address.country || "India";
        addressIsDefaultInput.checked = Boolean(address.isDefault);

        addressSettingsMessage.textContent = "";

        saveAddressButton.textContent = "UPDATE ADDRESS";

        addressFormContainer.hidden = false;
        addAddressButton.hidden = true;

        addressFormContainer.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    };

    // =========================================
    // OPEN FORM FOR A NEW ADDRESS
    // =========================================

    const openNewAddressForm = () => {

        editingAddressId = null;

        addressSettingsForm.reset();

        addressCountryInput.value = "India";

        addressSettingsMessage.textContent = "";

        saveAddressButton.textContent = "SAVE ADDRESS";

        addressFormContainer.hidden = false;
        addAddressButton.hidden = true;

        addressFormContainer.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    };

    // =========================================
    // SET A SAVED ADDRESS AS DEFAULT
    // =========================================

    const makeAddressDefault = async (addressId) => {

        try {

            const result = await apiRequest(
                `${API_URL}/addresses/${addressId}/default`,
                {
                    method: "PATCH"
                }
            );

            savedAddresses = result.data || [];

            renderSavedAddresses();

        } catch (error) {

            console.error("SET DEFAULT ADDRESS ERROR:", error);

            alert(error.message);
        }
    };


    // =========================================
    // DELETE A SAVED ADDRESS
    // =========================================

    // Open confirmation modal for a saved address
    const deleteSavedAddress = (addressId) => {

        const selectedAddress = savedAddresses.find(
            (address) => address._id === addressId
        );

        if (!selectedAddress) return;

        selectedAddressId = addressId;

        const addressDetails = [
            selectedAddress.recipientName,
            selectedAddress.phone,
            selectedAddress.addressLine1,
            selectedAddress.addressLine2,
            selectedAddress.landmark,
            selectedAddress.city,
            selectedAddress.state,
            selectedAddress.postalCode,
            selectedAddress.country
        ].filter(Boolean).join(", ");

        deleteAddressDetails.textContent = addressDetails;

        deleteAddressMessage.textContent = "";

        confirmDeleteAddress.disabled = false;
        confirmDeleteAddress.textContent = "YES, DELETE ADDRESS";

        deleteAddressModal.hidden = false;

        confirmDeleteAddress.focus();
    };

    // Close saved-address confirmation modal
    const closeDeleteAddressConfirmation = () => {

        if (confirmDeleteAddress.disabled) return;

        deleteAddressModal.hidden = true;

        deleteAddressMessage.textContent = "";
        deleteAddressDetails.textContent = "";

        selectedAddressId = null;
    };

    // Close using the X button
    closeDeleteAddressModal.addEventListener(
        "click",
        closeDeleteAddressConfirmation
    );

    // Close using Cancel
    cancelDeleteAddress.addEventListener(
        "click",
        closeDeleteAddressConfirmation
    );

    // Close when clicking outside the modal
    deleteAddressModal.addEventListener("click", (event) => {

        if (event.target === deleteAddressModal) {
            closeDeleteAddressConfirmation();
        }
    });

    // Close using Escape
    document.addEventListener("keydown", (event) => {

        if (
            event.key === "Escape" &&
            !deleteAddressModal.hidden
        ) {
            closeDeleteAddressConfirmation();
        }
    });

    // Confirm and execute address deletion
    confirmDeleteAddress.addEventListener("click", async () => {

        if (!selectedAddressId) return;

        confirmDeleteAddress.disabled = true;
        confirmDeleteAddress.textContent = "DELETING...";

        deleteAddressMessage.textContent = "";

        try {

            const result = await apiRequest(
                `${API_URL}/addresses/${selectedAddressId}`,
                {
                    method: "DELETE"
                }
            );

            savedAddresses = result.data || [];

            renderSavedAddresses();

            deleteAddressModal.hidden = true;

            selectedAddressId = null;

        } catch (error) {

            console.error("DELETE ADDRESS ERROR:", error);

            deleteAddressMessage.textContent =
                error.message || "Unable to delete this address. Please try again.";

            confirmDeleteAddress.disabled = false;
            confirmDeleteAddress.textContent = "YES, DELETE ADDRESS";
        }
    });

    // =========================================
    // SAVE OR UPDATE DELIVERY ADDRESS
    // =========================================

    addressSettingsForm.addEventListener("submit", async (event) => {

        event.preventDefault();
        clearFieldErrors(addressSettingsForm);
        addressSettingsMessage.textContent = "";

        saveAddressButton.disabled = true;
        saveAddressButton.textContent = "SAVING...";

        const addressData = {
            addressType: addressTypeInput.value,
            recipientName: addressRecipientInput.value.trim(),
            phone: addressPhoneInput.value.trim(),
            addressLine1: addressLine1Input.value.trim(),
            addressLine2: addressLine2Input.value.trim(),
            city: addressCityInput.value.trim(),
            state: addressStateInput.value.trim(),
            postalCode: addressPostalCodeInput.value.trim(),
            country: addressCountryInput.value.trim(),
            isDefault: addressIsDefaultInput.checked
        };

        try {

            const url = editingAddressId
                ? `${API_URL}/addresses/${editingAddressId}`
                : `${API_URL}/addresses`;

            const method = editingAddressId ? "PATCH" : "POST";

            const result = await apiRequest(url, {
                method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(addressData)
            });

            savedAddresses = result.data || [];

            renderSavedAddresses();

            addressSettingsForm.reset();

            editingAddressId = null;

            addressCountryInput.value = "India";

            addressFormContainer.hidden = true;
            addAddressButton.hidden = false;

            saveAddressButton.textContent = "SAVE ADDRESS";

        } catch (error) {
            console.error("SAVE ADDRESS ERROR:", error);

            if (error.errors?.length) {
                showFieldErrors(addressSettingsForm, error.errors);
            }

            addressSettingsMessage.textContent = error.message;
        } finally {

            saveAddressButton.disabled = false;

            if (editingAddressId) {
                saveAddressButton.textContent = "UPDATE ADDRESS";
            } else {
                saveAddressButton.textContent = "SAVE ADDRESS";
            }
        }
    });



    // =========================================
    // ADDRESS FORM VISIBILITY
    // =========================================

    addAddressButton.addEventListener("click", () => {
        openNewAddressForm();
    });

    cancelAddressButton.addEventListener("click", () => {

        addressSettingsForm.reset();

        editingAddressId = null;

        addressCountryInput.value = "India";

        addressSettingsMessage.textContent = "";

        saveAddressButton.textContent = "SAVE ADDRESS";

        addressFormContainer.hidden = true;
        addAddressButton.hidden = false;
    });
    // =========================================
    // SIDEBAR SECTION NAVIGATION
    // =========================================

    const navigationButtons = document.querySelectorAll(
        ".profile-sidebar-navigation button[data-section]"
    );

    const profileSections = document.querySelectorAll(
        "[data-section-panel]"
    );

    navigationButtons.forEach((button) => {

        button.addEventListener("click", () => {

            const selectedSection = button.dataset.section;

            navigationButtons.forEach((item) => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            profileSections.forEach((section) => {

                section.classList.toggle(
                    "active",
                    section.dataset.sectionPanel === selectedSection
                );
            });
        });
    });

    // ADDRESS OVERVIEW → ACCOUNT SETTINGS → DELIVERY ADDRESSES
    const manageAddressesButton = document.querySelector(
        ".address-overview-button"
    );

    if (manageAddressesButton) {

        manageAddressesButton.addEventListener("click", () => {

            const settingsButton = document.querySelector(
                '.profile-sidebar-navigation button[data-section="settings"]'
            );

            const deliveryAddressesPanel = document.getElementById(
                "deliveryAddressesPanel"
            );

            if (settingsButton && deliveryAddressesPanel) {

                // Open Account Settings using existing navigation
                settingsButton.click();

                // Scroll directly to Delivery Addresses
                setTimeout(() => {
                    deliveryAddressesPanel.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }, 150);

            }

        });
    }



    // =========================================
    // LOGOUT
    // =========================================

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {

        logoutButton.addEventListener("click", async () => {

            const token = localStorage.getItem("elanCustomerToken");

            logoutButton.disabled = true;

            try {
                if (token) {
                    await fetch("/api/v1/auth/logout", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`,
                            "Accept": "application/json"
                        }
                    });
                }

            } catch (error) {
                console.error("Logout request failed:", error);

            } finally {
                localStorage.removeItem("elanCustomerToken");
                window.location.href = "/login";
            }
        });
    }

    // =========================================
    // CUSTOMER COUPONS
    // =========================================

    const customerCouponsList = document.getElementById("customerCouponsList");
    const couponCopyMessage = document.getElementById("couponCopyMessage");

    const formatCouponPurpose = (purpose) => {
        if (purpose === "REFERRAL_NEW_USER") return "WELCOME REFERRAL REWARD";
        if (purpose === "REFERRAL_REFERRER") return "REFERRAL REWARD";
        return "ELAN REWARD";
    };

    const formatCouponDiscount = (coupon) => {
        if (coupon.discountType === "PERCENTAGE") {
            return `${coupon.discountValue}% OFF`;
        }
        return `₹${coupon.discountValue} OFF`;
    };

    const formatCouponDate = (dateValue) => {
        if (!dateValue) return "—";
        const date = new Date(dateValue);
        if (Number.isNaN(date.getTime())) return "—";
        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    const copyTextWithFallback = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const tempInput = document.createElement("textarea");
        tempInput.value = text;
        tempInput.setAttribute("readonly", "");
        tempInput.style.position = "absolute";
        tempInput.style.left = "-9999px";
        document.body.appendChild(tempInput);
        tempInput.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(tempInput);
        if (!copied) {
            throw new Error("Copy failed");
        }
    };

    const renderCustomerCoupons = (coupons) => {
        if (!customerCouponsList) return;

        customerCouponsList.innerHTML = "";

        if (!Array.isArray(coupons) || coupons.length === 0) {
            const emptyState = document.createElement("p");
            emptyState.className = "coupons-empty-state";
            emptyState.textContent =
                "You do not have any coupons yet. Share your referral code with friends to earn exclusive rewards.";
            customerCouponsList.appendChild(emptyState);
            return;
        }

        coupons.forEach((coupon) => {
            const card = document.createElement("article");
            card.className = `coupon-card coupon-card--${coupon.status.toLowerCase()}`;

            const topRow = document.createElement("div");
            topRow.className = "coupon-card-top";

            const purposeBadge = document.createElement("span");
            purposeBadge.className = "coupon-purpose-badge";
            purposeBadge.textContent = formatCouponPurpose(coupon.couponPurpose);

            const statusBadge = document.createElement("span");
            statusBadge.className = `coupon-status-badge coupon-status-badge--${coupon.status.toLowerCase()}`;
            statusBadge.textContent = coupon.status;

            topRow.appendChild(purposeBadge);
            topRow.appendChild(statusBadge);

            const discountHeading = document.createElement("h2");
            discountHeading.className = "coupon-discount-value";
            discountHeading.textContent = formatCouponDiscount(coupon);

            const description = document.createElement("p");
            description.className = "coupon-description";
            description.textContent = coupon.description || "Exclusive ELAN referral reward";

            const meta = document.createElement("p");
            meta.className = "coupon-meta";
            const metaParts = [];
            if (coupon.discountType === "PERCENTAGE" && coupon.maxDiscountAmount) {
                metaParts.push(`Up to ₹${coupon.maxDiscountAmount} off`);
            }
            if (coupon.minOrderValue > 0) {
                metaParts.push(`Min. order ₹${coupon.minOrderValue}`);
            }
            const validityLabel = `Valid until ${formatCouponDate(coupon.expiresAt)}`;
            if (typeof coupon.daysRemaining === "number") {
                const daysText =
                    coupon.daysRemaining <= 0
                        ? "Expires today"
                        : `${coupon.daysRemaining} ${coupon.daysRemaining === 1 ? "day" : "days"} left`;
                metaParts.push(`${validityLabel} (${daysText})`);
            } else {
                metaParts.push(validityLabel);
            }
            meta.textContent = metaParts.join(" • ");

            const actions = document.createElement("div");
            actions.className = "coupon-card-actions";

            const codeBox = document.createElement("code");
            codeBox.className = "coupon-code-box";
            codeBox.textContent = coupon.code;

            const redeemButton = document.createElement("button");
            redeemButton.type = "button";
            redeemButton.className = "coupon-redeem-button";
            redeemButton.textContent =
                coupon.status === "ACTIVE"
                    ? "REDEEM & COPY"
                    : coupon.status;
            redeemButton.disabled = coupon.status !== "ACTIVE";

            if (coupon.status === "ACTIVE") {
                redeemButton.addEventListener("click", async () => {
                    if (couponCopyMessage) {
                        couponCopyMessage.textContent = "";
                    }

                    try {
                        await copyTextWithFallback(coupon.code);
                        redeemButton.textContent = "COPIED";
                        if (couponCopyMessage) {
                            couponCopyMessage.textContent =
                                `Coupon ${coupon.code} copied! Paste it on the checkout page before payment to apply your discount.`;
                            couponCopyMessage.style.color = "#55734d";
                        }
                        setTimeout(() => {
                            if (redeemButton.isConnected) {
                                redeemButton.textContent = "REDEEM & COPY";
                            }
                        }, 2000);
                    } catch (error) {
                        if (couponCopyMessage) {
                            couponCopyMessage.textContent =
                                `Unable to copy automatically. Please select and copy ${coupon.code}.`;
                            couponCopyMessage.style.color = "#a33";
                        }
                    }
                });
            }

            actions.appendChild(codeBox);
            actions.appendChild(redeemButton);

            card.appendChild(topRow);
            card.appendChild(discountHeading);
            card.appendChild(description);
            card.appendChild(meta);
            card.appendChild(actions);

            customerCouponsList.appendChild(card);
        });
    };

    const loadCustomerCoupons = async () => {
        if (!customerCouponsList) return;

        try {
            const result = await apiRequest(`${API_URL}/coupons`);
            renderCustomerCoupons(result.data || []);
        } catch (error) {
            console.error("LOAD COUPONS ERROR:", error);
            customerCouponsList.innerHTML = "";
            const errorState = document.createElement("p");
            errorState.className = "coupons-empty-state";
            errorState.textContent =
                error.message || "Unable to load your coupons right now.";
            customerCouponsList.appendChild(errorState);
        }
    };

    // =========================================
    // INITIALISE PROFILE PAGE
    // =========================================

    loadProfile();
    loadSavedAddresses();
    loadCustomerCoupons();
    initializeGoogleAccountLink();
});



// =========================================
// PASSWORD VISIBILITY TOGGLE
// =========================================

const passwordToggleButtons = document.querySelectorAll(
    ".password-toggle"
);

passwordToggleButtons.forEach((button) => {

    button.addEventListener("click", () => {

        const targetId = button.dataset.target;
        const passwordInput = document.getElementById(targetId);

        if (!passwordInput) return;

        const isPasswordHidden =
            passwordInput.type === "password";

        // Toggle password visibility
        passwordInput.type = isPasswordHidden
            ? "text"
            : "password";

        // Update accessibility state
        button.setAttribute(
            "aria-label",
            isPasswordHidden ? "Hide password" : "Show password"
        );

        button.setAttribute(
            "aria-pressed",
            String(isPasswordHidden)
        );

        // Toggle eye slash
        const slash = button.querySelector(".eye-slash");

        if (slash) {
            slash.style.display = isPasswordHidden
                ? "none"
                : "block";
        }

    });

});
