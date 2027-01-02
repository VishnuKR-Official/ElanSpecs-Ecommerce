
document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");

    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");

    const loginMessage = document.getElementById("loginMessage");
    const loginButton = document.getElementById("loginButton");
    const verifyAccountButton = document.getElementById("verifyAccountButton");

    // Display login messages.
    function showMessage(message, type) {
        loginMessage.textContent = message;
        loginMessage.className = `form-message ${type}`;
    }

    function clearMessage() {
        loginMessage.textContent = "";
        loginMessage.className = "form-message";
        verifyAccountButton.hidden = true;
    }

    // Handle pending account verification.
    verifyAccountButton.addEventListener("click", async () => {
        const email = emailInput.value.trim().toLowerCase();

        if (!email) {
            showMessage("Please enter your email address first.", "error");
            emailInput.focus();
            return;
        }

        verifyAccountButton.disabled = true;
        verifyAccountButton.textContent = "SENDING OTP...";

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
                    result.message || "Unable to send verification OTP.",
                    "error"
                );
                return;
            }

            showMessage(result.message, "success");

            setTimeout(() => {
                window.location.href =
                    `/verify-otp?email=${encodeURIComponent(email)}`;
            }, 800);

        } catch (error) {
            console.error("ACCOUNT VERIFICATION ERROR:", error);

            showMessage(
                "Unable to connect to the server. Please try again.",
                "error"
            );

        } finally {
            verifyAccountButton.disabled = false;
            verifyAccountButton.textContent = "VERIFY ACCOUNT";
        }
    });

    // Add a customer support link for restricted accounts.
    function addSupportLink(container) {
        const supportLink = document.createElement("a");

        supportLink.href = "/contact";
        supportLink.textContent = "Contact Customer Support";
        supportLink.className = "account-support-link";

        const supportParagraph = document.createElement("p");
        supportParagraph.appendChild(supportLink);

        container.appendChild(supportParagraph);
    }

    function showReactivateOption(container, message, onConfirm) {
        container.textContent = message;
        container.className = "form-message error";

        const wrapper = document.createElement("p");
        const reactivateBtn = document.createElement("button");
        reactivateBtn.type = "button";
        reactivateBtn.className = "reactivate-account-button";
        reactivateBtn.textContent = "REACTIVATE MY ACCOUNT";
        reactivateBtn.addEventListener("click", async () => {
            reactivateBtn.disabled = true;
            reactivateBtn.textContent = "REACTIVATING...";
            await onConfirm();
        });

        wrapper.appendChild(reactivateBtn);
        container.appendChild(wrapper);
        addSupportLink(container);
    }

    // Display blocked/deactivated account messages with support access.
    function showAccountRestriction(container, message, code) {
        container.textContent = message;
        container.className = "form-message error";

        if (
            code === "ACCOUNT_BLOCKED" ||
            code === "ACCOUNT_DEACTIVATED"
        ) {
            addSupportLink(container);
        }
    }

    // Password visibility toggle.
    document.querySelectorAll(".password-toggle").forEach((button) => {
        button.addEventListener("click", () => {
            const targetId = button.dataset.target;
            const input = document.getElementById(targetId);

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

    // Clear individual field errors while typing.
    emailInput.addEventListener("input", () => {
        emailError.textContent = "";
        clearMessage();
    });

    passwordInput.addEventListener("input", () => {
        passwordError.textContent = "";
        clearMessage();
    });

    // Handle login form submission.
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearMessage();

        emailError.textContent = "";
        passwordError.textContent = "";

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        let isValid = true;

        if (!email) {
            emailError.textContent = "Email address is required.";
            isValid = false;
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            emailError.textContent = "Please enter a valid email address.";
            isValid = false;
        }

        if (!password) {
            passwordError.textContent = "Password is required.";
            isValid = false;
        }

        if (!isValid) return;

        loginButton.disabled = true;
        loginButton.textContent = "SIGNING IN...";

        try {
            const response = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {

                if (result.code === "ACCOUNT_NOT_ACTIVE") {
                    showMessage(
                        result.message || "Please verify your account before logging in.",
                        "error"
                    );

                    verifyAccountButton.hidden = false;

                } else if (result.code === "ACCOUNT_DEACTIVATED") {
                    showReactivateOption(
                        loginMessage,
                        result.message,
                        async () => {
                            const retryResponse = await fetch("/api/v1/auth/login", {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    email,
                                    password,
                                    reactivate: true
                                })
                            });

                            const retryResult = await retryResponse.json().catch(() => null);

                            if (!retryResponse.ok || !retryResult?.success || !retryResult.data?.token) {
                                showMessage(
                                    retryResult?.message || "Unable to reactivate your account. Please try again.",
                                    "error"
                                );
                                return;
                            }

                            localStorage.setItem("elanCustomerToken", retryResult.data.token);
                            sessionStorage.setItem("elanShowWelcomeOnce", "true");
                            window.location.href = "/";
                        }
                    );
                } else if (result.code === "ACCOUNT_BLOCKED") {
                    showAccountRestriction(
                        loginMessage,
                        result.message,
                        result.code
                    );
                } else {
                    showMessage(
                        result.message || "Unable to sign in. Please try again.",
                        "error"
                    );
                }

                return;
            }

            const customer = result.data;

            if (!customer || !customer.token) {
                showMessage(
                    "Login response was incomplete. Please try again.",
                    "error"
                );
                return;
            }

            // Store the JWT for authenticated customer requests.
            localStorage.setItem("elanCustomerToken", customer.token);

            sessionStorage.setItem(
                "elanShowWelcomeOnce",
                JSON.stringify({
                    firstName: customer.firstName || "Customer",
                    lastName: customer.lastName || ""
                })
            );

            showMessage("Login successful. Welcome back!", "success");

            setTimeout(() => {
                window.location.replace("/");
            }, 1000);

        } catch (error) {
            console.error("LOGIN ERROR:", error);

            showMessage(
                "Unable to connect to the server. Please try again.",
                "error"
            );

        } finally {
            loginButton.disabled = false;
            loginButton.textContent = "SIGN IN";
        }
    });

    // =========================================
    // GOOGLE SIGN-IN
    // =========================================

    const googleContainer = document.getElementById(
        "googleSignInContainer"
    );

    const googleAuthMessage = document.getElementById(
        "googleAuthMessage"
    );

    if (googleContainer) {
        const initializeGoogleSignIn = () => {
            // Wait until Google's library has loaded.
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

        // Handle the credential returned by Google.
        async function handleGoogleCredential(response) {
            googleAuthMessage.textContent =
                "Signing in with Google...";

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

                    if (result.code === "ACCOUNT_DEACTIVATED") {
                        showReactivateOption(
                            googleAuthMessage,
                            result.message,
                            async () => {
                                const retryResponse = await fetch(
                                    "/api/v1/auth/google",
                                    {
                                        method: "POST",
                                        headers: {
                                            "Content-Type": "application/json"
                                        },
                                        body: JSON.stringify({
                                            credential: response.credential,
                                            reactivate: true
                                        })
                                    }
                                );

                                const retryResult = await retryResponse.json().catch(() => null);

                                if (!retryResponse.ok || !retryResult?.success || !retryResult.data?.token) {
                                    googleAuthMessage.textContent =
                                        retryResult?.message || "Unable to reactivate your account. Please try again.";
                                    googleAuthMessage.className = "form-message error";
                                    return;
                                }

                                localStorage.setItem("elanCustomerToken", retryResult.data.token);
                                sessionStorage.setItem("elanShowWelcomeOnce", "true");
                                window.location.href = "/";
                            }
                        );
                    } else if (result.code === "ACCOUNT_BLOCKED") {
                        showAccountRestriction(
                            googleAuthMessage,
                            result.message,
                            result.code
                        );

                    } else if (serverResponse.status === 409) {

                        googleAuthMessage.innerHTML = `
                            <strong>You already have an ELAN account.</strong>
                            <p>
                                An account with this email address already exists.
                                Please sign in using your ELAN email and password first.
                            </p>
                            <p>
                                After signing in, visit
                                <strong>Account Settings → Password & Security</strong>
                                to connect your Google account.
                            </p>
                        `;

                        googleAuthMessage.className = "form-message error";

                    } else {

                        googleAuthMessage.textContent =
                            result.message ||
                            "Google Sign-In failed. Please try again.";

                        googleAuthMessage.className = "form-message error";
                    }

                    return;
                }

                const customer = result.data;

                if (!customer || !customer.token) {
                    throw new Error(
                        "Google authentication response was incomplete."
                    );
                }

                // Store the JWT using the existing login convention.
                localStorage.setItem(
                    "elanCustomerToken",
                    customer.token
                );

                sessionStorage.setItem(
                    "elanShowWelcomeOnce",
                    JSON.stringify({
                        firstName: customer.firstName || "Customer",
                        lastName: customer.lastName || ""
                    })
                );

                googleAuthMessage.textContent =
                    "Google Sign-In successful!";

                googleAuthMessage.className =
                    "form-message success";

                setTimeout(() => {
                    window.location.href = "/";
                }, 1000);

            } catch (error) {
                console.error("GOOGLE SIGN-IN ERROR:", error);

                googleAuthMessage.textContent =
                    "Unable to sign in with Google. Please try again.";

                googleAuthMessage.className =
                    "form-message error";
            }
        }

        initializeGoogleSignIn();
    }

});
