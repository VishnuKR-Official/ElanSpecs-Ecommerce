
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("forgotPasswordForm");
    const emailInput = document.getElementById("email");
    const emailError = document.getElementById("emailError");
    const message = document.getElementById("forgotPasswordMessage");
    const submitButton = document.getElementById("forgotPasswordButton");

    let currentEmail = "";
    let otpStage = false;
    let redirecting = false;
    let resendInterval = null;
    let expiryInterval = null;
    let resendSeconds = 60;

    function showMessage(text, type) {
        message.textContent = text;
        message.className = `form-message ${type}`;
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "form-message";
    }

    // =========================================
    // OTP RESEND COUNTDOWN
    // =========================================

    function startResendCountdown(seconds = 60) {
        const resendButton = document.getElementById("resendResetOtp");
        const countdown = document.getElementById("resendCountdown");

        if (!resendButton || !countdown) return;

        clearInterval(resendInterval);

        resendSeconds = seconds;
        resendButton.disabled = true;

        function updateCountdown() {
            countdown.textContent = `Resend available in ${resendSeconds}s`;

            if (resendSeconds <= 0) {
                clearInterval(resendInterval);
                resendButton.disabled = false;
                countdown.textContent = "You can request a new OTP now.";
                return;
            }

            resendSeconds--;
        }

        updateCountdown();
        resendInterval = setInterval(updateCountdown, 1000);
    }

    function startOtpExpiryCountdown(seconds = 600) {
        const expiryDisplay = document.getElementById("otpExpiryCountdown");

        if (!expiryDisplay) return;

        clearInterval(expiryInterval);

        let remainingSeconds = seconds;

        function updateExpiry() {
            const minutes = Math.floor(remainingSeconds / 60);
            const secs = remainingSeconds % 60;

            expiryDisplay.textContent =
                `OTP expires in ${minutes}:${String(secs).padStart(2, "0")}`;

            if (remainingSeconds <= 0) {
                clearInterval(expiryInterval);
                expiryDisplay.textContent =
                    "OTP expired. Please request a new OTP.";
                return;
            }

            remainingSeconds--;
        }

        updateExpiry();
        expiryInterval = setInterval(updateExpiry, 1000);
    }
    // =========================================
    // CREATE OTP STAGE
    // =========================================

    function showOtpStage() {
        otpStage = true;

        const group = document.createElement("div");
        group.className = "form-group";

        const label = document.createElement("label");
        label.htmlFor = "resetOtp";
        label.textContent = "6-Digit Verification Code";

        const input = document.createElement("input");
        input.type = "text";
        input.id = "resetOtp";
        input.name = "otp";
        input.inputMode = "numeric";
        input.autocomplete = "one-time-code";
        input.maxLength = 6;
        input.placeholder = "Enter your 6-digit code";
        input.required = true;

        const error = document.createElement("small");
        error.className = "field-error";
        error.id = "resetOtpError";

        input.addEventListener("input", () => {
            input.value = input.value.replace(/\D/g, "").slice(0, 6);
            error.textContent = "";
        });

        group.append(label, input, error);

        const expiryDisplay = document.createElement("small");
        expiryDisplay.id = "otpExpiryCountdown";
        expiryDisplay.className = "otp-countdown";
        group.appendChild(expiryDisplay);

        // Resend OTP controls
        const resendContainer = document.createElement("div");
        resendContainer.className = "otp-resend-section";

        const resendButton = document.createElement("button");
        resendButton.type = "button";
        resendButton.id = "resendResetOtp";
        resendButton.className = "otp-resend-button";
        resendButton.textContent = "RESEND OTP";
        resendButton.disabled = true;

        const countdown = document.createElement("small");
        countdown.id = "resendCountdown";
        countdown.className = "otp-countdown";

        resendContainer.append(resendButton, countdown);

        resendButton.addEventListener("click", resendOtp);

        emailInput.disabled = true;

        form.insertBefore(group, message);
        form.insertBefore(resendContainer, submitButton);

        submitButton.textContent = "VERIFY OTP";

        startResendCountdown(60);
        startOtpExpiryCountdown(600);

        // =========================================
        // OTP EXPIRY COUNTDOWN
        // =========================================

        function startOtpExpiryCountdown(seconds = 600) {
            const expiryDisplay = document.getElementById("otpExpiryCountdown");

            if (!expiryDisplay) return;

            clearInterval(expiryInterval);

            let remainingSeconds = seconds;

            function updateExpiry() {
                const minutes = Math.floor(remainingSeconds / 60);
                const secs = remainingSeconds % 60;

                expiryDisplay.textContent =
                    `OTP expires in ${minutes}:${String(secs).padStart(2, "0")}`;

                if (remainingSeconds <= 0) {
                    clearInterval(expiryInterval);
                    expiryDisplay.textContent =
                        "OTP expired. Please request a new OTP.";
                    return;
                }

                remainingSeconds--;
            }

            updateExpiry();
            expiryInterval = setInterval(updateExpiry, 1000);
        }
    }

    // =========================================
    // REQUEST PASSWORD RESET OTP
    // =========================================

    async function requestOtp() {
        const response = await fetch("/api/v1/auth/forgot-password", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: currentEmail })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to request OTP.");
        }

        if (!otpStage) {
            showOtpStage();
        } else {
            startResendCountdown(60);
            startOtpExpiryCountdown(600);
        }

        showMessage(
            result.message || "If an account exists, a reset OTP has been sent.",
            "success"
        );
    }

    // =========================================
    // RESEND OTP
    // =========================================

    async function resendOtp() {
        const resendButton = document.getElementById("resendResetOtp");

        if (!resendButton || resendButton.disabled) return;

        clearMessage();
        resendButton.disabled = true;
        resendButton.textContent = "SENDING...";

        try {
            await requestOtp();
            resendButton.textContent = "RESEND OTP";
        } catch (error) {
            showMessage(
                error.message || "Unable to resend OTP.",
                "error"
            );

            resendButton.textContent = "RESEND OTP";

            // Do not restart the cooldown after a rejected request.
            resendButton.disabled = false;
        }
    }

    // =========================================
    // VERIFY OTP
    // =========================================

    async function verifyOtp() {
        const otpInput = document.getElementById("resetOtp");
        const otpError = document.getElementById("resetOtpError");
        const otp = otpInput.value.trim();

        if (!/^\d{6}$/.test(otp)) {
            otpError.textContent = "Please enter a valid 6-digit OTP.";
            return;
        }

        const response = await fetch("/api/v1/auth/verify-reset-otp", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: currentEmail,
                otp
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "OTP verification failed.");
        }

        const resetToken = result.data?.resetToken;

        if (!resetToken) {
            throw new Error("The server did not return a reset token.");
        }

        sessionStorage.setItem("elanPasswordResetToken", resetToken);

        clearInterval(resendInterval);
        clearInterval(expiryInterval);

        showMessage("OTP verified successfully. Redirecting...", "success");

        redirecting = true;
        submitButton.disabled = true;

        setTimeout(() => {
            window.location.href = "/reset-password";
        }, 1000);
    }

    // =========================================
    // FORM SUBMISSION
    // =========================================

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearMessage();
        emailError.textContent = "";

        if (!otpStage) {
            currentEmail = emailInput.value.trim().toLowerCase();

            if (!currentEmail) {
                emailError.textContent = "Email address is required.";
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(currentEmail)) {
                emailError.textContent = "Please enter a valid email address.";
                return;
            }
        }

        submitButton.disabled = true;
        submitButton.textContent = otpStage ? "VERIFYING..." : "SENDING...";

        try {
            if (otpStage) {
                await verifyOtp();
            } else {
                await requestOtp();
            }
        } catch (error) {
            console.error("PASSWORD RECOVERY ERROR:", error);
            showMessage(
                error.message || "Something went wrong. Please try again.",
                "error"
            );
        } finally {
            if (!redirecting) {
                submitButton.disabled = false;
                submitButton.textContent = otpStage
                    ? "VERIFY OTP"
                    : "SEND VERIFICATION CODE";
            }
        }
    });
});
