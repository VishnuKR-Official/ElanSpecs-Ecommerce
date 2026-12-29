
document.addEventListener("DOMContentLoaded", () => {
    const modal = document.getElementById("accountAccessModal");
    const modalTitle = document.getElementById("accountAccessTitle");
    const modalMessage = document.getElementById("accountAccessMessage");
    const modalButton = document.getElementById("accountAccessButton");
    const modalSupportLink = document.getElementById(
        "accountAccessSupportLink"
    );

    let accessRevoked = false;
    let presenceInterval = null;

    const notificationMessages = {
        ACCOUNT_BLOCKED: {
            title: "Account Blocked by Administrator",
            message:
                "Your account has been blocked by the administrator. You can contact customer support if you believe this action was taken by mistake."
        },

        ACCOUNT_DELETED: {
            title: "Account Deleted by Administrator",
            message:
                "Your account has been deleted by the administrator. If you need clarification or assistance, please contact customer support."
        },

        TOKEN_EXPIRED: {
            title: "Session Expired",
            message:
                "Your session has expired. Please log in again to continue."
        },

        SESSION_INVALIDATED: {
            title: "Session Ended",
            message:
                "Your session is no longer valid. Please log in again."
        },

        INVALID_TOKEN: {
            title: "Session Invalid",
            message:
                "Your authentication session is invalid. Please log in again."
        }
    };

    const showAccessModal = (code) => {
        if (accessRevoked) return;

        accessRevoked = true;

        // Stop further heartbeat requests.
        if (presenceInterval) {
            clearInterval(presenceInterval);
        }

        // Remove the invalid customer session.
        localStorage.removeItem("elanCustomerToken");

        const notification = notificationMessages[code] || {
            title: "Account Access Unavailable",
            message:
                "Your account session is no longer available. Please log in again."
        };

        if (!modal || !modalTitle || !modalMessage || !modalButton) {
            window.location.replace("/login");
            return;
        }

        modalTitle.textContent = notification.title;
        modalMessage.textContent = notification.message;

        // Show customer support only for administrator restrictions.
        if (modalSupportLink) {
            modalSupportLink.hidden = ![
                "ACCOUNT_BLOCKED",
                "ACCOUNT_DELETED"
            ].includes(code);
        }

        modal.hidden = false;

        // Move keyboard focus into the notification.
        modalButton.focus();
    };

    const sendPresence = async () => {
        if (accessRevoked) return;

        const token = localStorage.getItem("elanCustomerToken");

        // Do not send heartbeat for logged-out visitors.
        if (!token) return;

        // Update presence only while the page is visible.
        if (document.visibilityState !== "visible") return;

        try {
            const response = await fetch("/api/v1/auth/presence", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Accept": "application/json"
                },
                cache: "no-store"
            });

            if (response.status === 401 || response.status === 403) {
                const result = await response.json().catch(() => null);

                showAccessModal(result?.code);
                return;
            }

            if (!response.ok) {
                console.error(
                    "Presence update failed:",
                    response.status
                );
            }

        } catch (error) {
            console.error("Presence update failed:", error);
        }
    };

    // Return to the login page after customer acknowledgement.
    if (modalButton) {
        modalButton.addEventListener("click", () => {
            window.location.replace("/login");
        });
    }

    // Send the first heartbeat.
    sendPresence();

    // Refresh presence every 30 seconds.
    presenceInterval = setInterval(sendPresence, 30000);

    // Resume presence updates when the visitor returns.
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            sendPresence();
        }
    });

    // Stop the interval when the page is unloaded.
    window.addEventListener("pagehide", () => {
        if (presenceInterval) {
            clearInterval(presenceInterval);
        }
    });
});
