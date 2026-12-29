document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("setupPasswordForm");

    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");

    const newPasswordError = document.getElementById("newPasswordError");
    const confirmPasswordError = document.getElementById("confirmPasswordError");

    const message = document.getElementById("setupPasswordMessage");
    const submitButton = document.getElementById("setupPasswordButton");

    // Read the secure setup token from the email link.
    const setupToken = new URLSearchParams(window.location.search)
        .get("token");

    function showMessage(text, type) {
        message.textContent = text;
        message.className = `form-message ${type}`;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "form-message";
    }

    if (!setupToken || !/^[a-f0-9]{64}$/i.test(setupToken)) {
        showMessage(
            "Invalid account setup link. Please request account verification again.",
            "error"
        );

        submitButton.disabled = true;
        return;
    }

    // Password visibility toggles.
    document.querySelectorAll(".password-toggle").forEach((button) => {
        button.addEventListener("click", () => {
            const input = document.getElementById(button.dataset.target);

            if (!input) return;

            const isPassword = input.type === "password";

            input.type = isPassword ? "text" : "password";

            button.setAttribute(
                "aria-label",
                isPassword ? "Hide password" : "Show password"
            );

            button.setAttribute("aria-pressed", String(isPassword));

            const slash = button.querySelector(".eye-slash");
            if (slash) {
                slash.style.display = isPassword ? "none" : "block";
            }
        });
    });

    newPasswordInput.addEventListener("input", () => {
        newPasswordError.textContent = "";
        clearMessage();
    });

    confirmPasswordInput.addEventListener("input", () => {
        confirmPasswordError.textContent = "";
        clearMessage();
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearMessage();

        newPasswordError.textContent = "";
        confirmPasswordError.textContent = "";

        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        let isValid = true;

        if (newPassword.length < 8) {
            newPasswordError.textContent =
                "Password must contain at least 8 characters.";
            isValid = false;
        } else if (
            !/[A-Z]/.test(newPassword) ||
            !/[a-z]/.test(newPassword) ||
            !/[0-9]/.test(newPassword)
        ) {
            newPasswordError.textContent =
                "Include uppercase, lowercase and a number.";
            isValid = false;
        }

        if (!confirmPassword) {
            confirmPasswordError.textContent =
                "Please confirm your password.";
            isValid = false;
        } else if (newPassword !== confirmPassword) {
            confirmPasswordError.textContent =
                "Passwords do not match.";
            isValid = false;
        }

        if (!isValid) return;

        submitButton.disabled = true;
        submitButton.textContent = "ACTIVATING ACCOUNT...";

        try {
            const response = await fetch("/api/v1/auth/setup-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    token: setupToken,
                    newPassword
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                showMessage(
                    result.message ||
                    "Unable to activate your account. Please try again.",
                    "error"
                );
                return;
            }

            showMessage(
                result.message ||
                "Your account is active. You can now log in.",
                "success"
            );

            setTimeout(() => {
                window.location.href = "/login";
            }, 1800);

        } catch (error) {
            console.error("ACCOUNT SETUP ERROR:", error);

            showMessage(
                "Unable to connect to the server. Please try again.",
                "error"
            );

        } finally {
            if (!message.classList.contains("success")) {
                submitButton.disabled = false;
                submitButton.textContent = "ACTIVATE ACCOUNT";
            }
        }
    });
});