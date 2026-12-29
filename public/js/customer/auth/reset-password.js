
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("resetPasswordForm");

    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");

    const newPasswordError = document.getElementById("newPasswordError");
    const confirmPasswordError = document.getElementById("confirmPasswordError");

    const message = document.getElementById("resetPasswordMessage");
    const submitButton = document.getElementById("resetPasswordButton");

    // Retrieve the temporary password-reset token.
    const resetToken = sessionStorage.getItem("elanPasswordResetToken");

    // A valid reset token must exist before accessing this page.
    if (!resetToken) {
        showMessage(
            "Your password reset session is missing or expired. Please request a new OTP.",
            "error"
        );

        submitButton.disabled = true;

        setTimeout(() => {
            window.location.href = "/forgot-password";
        }, 2500);

        return;
    }

    function showMessage(text, type) {
        message.textContent = text;
        message.className = `form-message ${type}`;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "form-message";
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

            button.innerHTML = isPassword
                ? `<svg class="eye-icon" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" stroke-width="1.7"
                    stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 3l18 18"/>
                    <path d="M10.58 10.58a2 2 0 0 0 2.83 2.83"/>
                    <path d="M9.88 5.09A10.9 10.9 0 0 1 12 5
                    c6.5 0 10 7 10 7a15.7 15.7 0 0 1-4.1 4.85"/>
                    <path d="M6.61 6.61C3.67 8.4 2 12 2 12
                    s3.5 7 10 7a10.9 10.9 0 0 0 4.24-.84"/>
                </svg>`
                : `<svg class="eye-icon" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" stroke-width="1.7"
                    stroke-linecap="round" stroke-linejoin="round">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/>
                    <circle cx="12" cy="12" r="3"/>
                </svg>`;
        });
    });

    // Clear errors while typing.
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
                "Include at least one uppercase letter, lowercase letter and number.";
            isValid = false;
        }

        if (!confirmPassword) {
            confirmPasswordError.textContent =
                "Please confirm your new password.";
            isValid = false;
        } else if (newPassword !== confirmPassword) {
            confirmPasswordError.textContent =
                "Passwords do not match.";
            isValid = false;
        }

        if (!isValid) return;

        submitButton.disabled = true;
        submitButton.textContent = "RESETTING PASSWORD...";

        try {
            const response = await fetch("/api/v1/auth/reset-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    resetToken,
                    newPassword
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                showMessage(
                    result.message || "Unable to reset your password. Please try again.",
                    "error"
                );
                return;
            }

            // The token is no longer needed after a successful reset.
            sessionStorage.removeItem("elanPasswordResetToken");

            showMessage(
                result.message || "Password reset successfully!",
                "success"
            );

            setTimeout(() => {
                window.location.href = "/login";
            }, 1800);

        } catch (error) {
            console.error("RESET PASSWORD ERROR:", error);

            showMessage(
                "Unable to connect to the server. Please try again.",
                "error"
            );

        } finally {
            if (sessionStorage.getItem("elanPasswordResetToken")) {
                submitButton.disabled = false;
                submitButton.textContent = "RESET PASSWORD";
            }
        }
    });
});
