
document.addEventListener("DOMContentLoaded", () => {
    const verifyOtpForm = document.getElementById("verifyOtpForm");
    const otpInput = document.getElementById("otp");
    const otpError = document.getElementById("otpError");
    const otpMessage = document.getElementById("otpMessage");
    const verificationEmail = document.getElementById("verificationEmail");
    const verifyOtpButton = document.getElementById("verifyOtpButton");
    const resendOtpButton = document.getElementById("resendOtpButton");
    const resendCountdown = document.getElementById("resendCountdown");

    const params = new URLSearchParams(window.location.search);
    const email = (params.get("email") || "").trim().toLowerCase();

    let countdownInterval = null;
    let expiryInterval = null;

    // Display the email address safely.
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage("A valid email address is missing. Please sign up again.", "error");

        verifyOtpButton.disabled = true;
        resendOtpButton.disabled = true;
        return;
    }

    verificationEmail.textContent = email;

    // Display messages.
    function showMessage(message, type) {
        otpMessage.textContent = message;
        otpMessage.className = `form-message ${type}`;
    }

    function clearMessage() {
        otpMessage.textContent = "";
        otpMessage.className = "form-message";
    }

    // Keep the OTP input numeric and limit it to six digits.
    otpInput.addEventListener("input", () => {
        otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
        otpError.textContent = "";
    });

    // Start or restart the resend countdown.
    function startCountdown(seconds = 60) {
        clearInterval(countdownInterval);
        clearInterval(expiryInterval);

        let remaining = seconds;

        resendOtpButton.disabled = true;
        resendCountdown.textContent = `You can resend the code in ${remaining} seconds.`;

        countdownInterval = setInterval(() => {
            remaining--;

            if (remaining <= 0) {
                clearInterval(countdownInterval);
                resendOtpButton.disabled = false;
                resendCountdown.textContent = "You can request a new code now.";
                return;
            }

            resendCountdown.textContent =
                `You can resend the code in ${remaining} seconds.`;
        }, 1000);
    }

    // Start or restart the OTP expiry countdown.
    function startOtpExpiryCountdown(seconds = 600) {
        let remaining = seconds;

        const expiryDisplay = document.getElementById("otpExpiryCountdown");

        if (!expiryDisplay) return;

        clearInterval(expiryInterval);

        function updateExpiry() {
            const minutes = Math.floor(remaining / 60);
            const secs = remaining % 60;

            expiryDisplay.textContent =
                `OTP expires in ${minutes}:${String(secs).padStart(2, "0")}`;

            if (remaining <= 0) {
                clearInterval(expiryInterval);
                expiryDisplay.textContent =
                    "OTP expired. Please request a new code.";
                return;
            }

            remaining--;
        }

        updateExpiry();
        expiryInterval = setInterval(updateExpiry, 1000);
    }

    // Verify the email OTP.
    verifyOtpForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearMessage();
        otpError.textContent = "";

        const otp = otpInput.value.trim();

        if (!/^\d{6}$/.test(otp)) {
            otpError.textContent = "Please enter a valid 6-digit OTP.";
            return;
        }

        verifyOtpButton.disabled = true;
        verifyOtpButton.textContent = "VERIFYING...";

        try {
            const response = await fetch("/api/v1/auth/verify-otp", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, otp })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                showMessage(
                    result.message || "OTP verification failed. Please try again.",
                    "error"
                );
                return;
            }

            // Stop the countdown after successful verification.
            clearInterval(countdownInterval);
            resendOtpButton.disabled = true;

            const requiresPasswordSetup =
                result.data?.requiresPasswordSetup === true;

            if (requiresPasswordSetup) {
                showMessage(
                    "Email verified successfully! Please check your inbox for the password setup link. The link is valid for 30 minutes.",
                    "success"
                );

                verifyOtpButton.disabled = true;
                verifyOtpButton.textContent = "EMAIL VERIFIED";

                return;
            }

            showMessage(
                result.message || "Email verified successfully! You can now log in.",
                "success"
            );

            setTimeout(() => {
                window.location.href = "/login";
            }, 1800);

        } catch (error) {
            console.error("OTP VERIFICATION ERROR:", error);
            showMessage("Unable to verify your email. Please try again.", "error");

        } finally {
            if (!verifyOtpButton.textContent.includes("EMAIL VERIFIED")) {
                verifyOtpButton.disabled = false;
                verifyOtpButton.textContent = "VERIFY EMAIL";
            }
        }
    });

    // Request a new OTP.
    resendOtpButton.addEventListener("click", async () => {
        clearMessage();

        resendOtpButton.disabled = true;
        resendOtpButton.textContent = "SENDING...";

        try {
            const response = await fetch("/api/v1/auth/resend-otp", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                showMessage(
                    result.message || "Unable to resend OTP. Please try again.",
                    "error"
                );

                // Allow another attempt after a short delay.
                startCountdown(10);
                return;
            }

            showMessage(
                result.message || "A new OTP has been sent to your email.",
                "success"
            );

            // Initial cooldown and OTP expiry countdown after signup.
            startCountdown(60);
            startOtpExpiryCountdown(600);

        } catch (error) {
            console.error("RESEND OTP ERROR:", error);
            showMessage("Unable to resend OTP. Please try again.", "error");

            startCountdown(10);

        } finally {
            resendOtpButton.textContent = "Resend OTP";
        }
    });

    // Initial cooldown after signup.
    startCountdown(60);
    startOtpExpiryCountdown(600);
});
