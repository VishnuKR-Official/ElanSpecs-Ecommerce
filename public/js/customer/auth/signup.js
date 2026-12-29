
document.addEventListener("DOMContentLoaded", () => {
    const signupForm = document.getElementById("signupForm");
    const signupMessage = document.getElementById("signupMessage");
    const submitButton = signupForm.querySelector(
        ".signup-submit-button"
    );

    const fields = [
        "firstName",
        "lastName",
        "email",
        "phone",
        "password",
        "confirmPassword",
        "referralCode"
    ];

    // Display an error beside a particular field
    const showFieldError = (field, message) => {
        const errorElement = document.getElementById(
            `${field}Error`
        );

        if (errorElement) {
            errorElement.textContent = message;
        }
    };

    // Clear all previous errors
    const clearErrors = () => {
        fields.forEach((field) => {
            showFieldError(field, "");
        });

        signupMessage.textContent = "";
        signupMessage.className = "form-message";
    };

    // Display general form messages
    const showMessage = (message, type = "error") => {
        signupMessage.textContent = message;
        signupMessage.className = `form-message ${type}`;
    };

    // Normalize Indian mobile number
    const normalizePhone = (phone) => {
        const cleaned = phone.replace(/[\s-]/g, "");

        if (!cleaned) return "";

        return cleaned.startsWith("+91")
            ? cleaned
            : `+91${cleaned}`;
    };

    // Client-side validation
    const validateForm = (data) => {
        let isValid = true;

        const setError = (field, message) => {
            showFieldError(field, message);
            isValid = false;
        };

        if (data.firstName.length < 2 ||
            data.firstName.length > 30) {
            setError(
                "firstName",
                "First name must contain 2–30 characters."
            );
        }

        if (data.lastName.length < 1 ||
            data.lastName.length > 30) {
            setError(
                "lastName",
                "Last name must contain 1–30 characters."
            );
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(data.email)) {
            setError(
                "email",
                "Please enter a valid email address."
            );
        }

        if (
            data.phone &&
            !/^\+91[6-9]\d{9}$/.test(data.phone)
        ) {
            setError(
                "phone",
                "Please enter a valid Indian mobile number."
            );
        }

        if (
            data.password.length < 8 ||
            !/[A-Z]/.test(data.password) ||
            !/[a-z]/.test(data.password) ||
            !/[0-9]/.test(data.password)
        ) {
            setError(
                "password",
                "Password must contain 8 characters, uppercase, lowercase and a number."
            );
        }

        if (data.confirmPassword !== data.password) {
            setError(
                "confirmPassword",
                "Passwords do not match."
            );
        }

        if (
            data.referralCode &&
            !/^ELAN-[A-Z0-9]{8}$/.test(data.referralCode)
        ) {
            setError(
                "referralCode",
                "Please enter a valid referral code."
            );
        }

        return isValid;
    };

    // Submit signup form
    signupForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearErrors();

        const data = {
            firstName: document.getElementById("firstName").value.trim(),
            lastName: document.getElementById("lastName").value.trim(),
            email: document.getElementById("email").value.trim().toLowerCase(),
            phone: normalizePhone(
                document.getElementById("phone").value.trim()
            ),
            password: document.getElementById("password").value,
            confirmPassword: document.getElementById("confirmPassword").value,
            referralCode: document.getElementById("referralCode").value
                .trim()
                .toUpperCase()
        };

        if (!data.phone) {
            delete data.phone;
        }

        if (!data.referralCode) {
            delete data.referralCode;
        }

        if (!validateForm(data)) {
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "CREATING ACCOUNT...";

        try {
            const response = await fetch("/api/v1/auth/signup", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok) {

                // Handle backend field validation errors
                if (Array.isArray(result.errors)) {
                    result.errors.forEach((error) => {
                        showFieldError(
                            error.field,
                            error.message
                        );
                    });
                }

                showMessage(
                    result.message || "Unable to create your account."
                );

                return;
            }

            showMessage(
                "Account created successfully. Redirecting to email verification...",
                "success"
            );

            window.location.assign(
                `/verify-otp?email=${encodeURIComponent(data.email)}`
            );

        } catch (error) {
            console.error("SIGNUP ERROR:", error);

            showMessage(
                "Unable to connect to the server. Please try again."
            );

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "CREATE ACCOUNT";
        }
    });

    // Password visibility toggle
    document.querySelectorAll(".password-toggle").forEach((button) => {
        button.addEventListener("click", () => {
            const targetId = button.dataset.target;
            const passwordInput = document.getElementById(targetId);

            const isPasswordHidden =
                passwordInput.type === "password";

            passwordInput.type = isPasswordHidden
                ? "text"
                : "password";

            button.setAttribute(
                "aria-label",
                isPasswordHidden ? "Hide password" : "Show password"
            );

            button.setAttribute(
                "aria-pressed",
                String(isPasswordHidden)
            );
        });
    });

    // =========================================
    // GOOGLE SIGN-IN / SIGNUP
    // =========================================

    const googleContainer = document.getElementById(
        "googleSignupContainer"
    );

    const googleAuthMessage = document.getElementById(
        "googleAuthMessage"
    );

    if (googleContainer) {
        const initializeGoogleSignIn = () => {
            if (!window.google?.accounts?.id) {
                setTimeout(initializeGoogleSignIn, 100);
                return;
            }

            const clientId = googleContainer.dataset.clientId;

            if (!clientId) {
                console.error("Google Client ID is missing.");

                googleAuthMessage.textContent =
                    "Google Sign-In is currently unavailable.";

                return;
            }

            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: handleGoogleCredential,
                auto_select: false
            });

            window.google.accounts.id.renderButton(
                googleContainer,
                {
                    theme: "outline",
                    size: "large",
                    text: "continue_with",
                    shape: "rectangular",
                    width: Math.min(
                        googleContainer.clientWidth || 320,
                        400
                    )
                }
            );
        };

        async function handleGoogleCredential(response) {
            googleAuthMessage.textContent =
                "Creating your account with Google...";

            googleAuthMessage.className = "form-message";

            try {
                const serverResponse = await fetch(
                    "/api/v1/auth/google",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            credential: response.credential
                        })
                    }
                );

                const result = await serverResponse.json();

                if (!serverResponse.ok || !result.success) {
                    googleAuthMessage.textContent =
                        result.message ||
                        "Google Sign-Up failed. Please try again.";

                    googleAuthMessage.className =
                        "form-message error";

                    return;
                }

                const customer = result.data;

                if (!customer || !customer.token) {
                    throw new Error(
                        "Google authentication response was incomplete."
                    );
                }

                localStorage.setItem(
                    "elanCustomerToken",
                    customer.token
                );

                googleAuthMessage.textContent =
                    "Welcome to ELAN! Your account is ready.";

                googleAuthMessage.className =
                    "form-message success";

                setTimeout(() => {
                    window.location.href = "/";
                }, 1000);

            } catch (error) {
                console.error("GOOGLE SIGNUP ERROR:", error);

                googleAuthMessage.textContent =
                    "Unable to create your account. Please try again.";

                googleAuthMessage.className =
                    "form-message error";
            }
        }

        initializeGoogleSignIn();
    }

});
