
document.addEventListener("DOMContentLoaded", async () => {
    // =========================================
    // CUSTOMER ACCOUNT NAME
    // =========================================

    const accountName = document.querySelector(".alexander-vance");

    const token = localStorage.getItem("elanCustomerToken");

    if (!token) {
        if (accountName) {
            accountName.textContent = "MY ACCOUNT";
        }
    } else {
        try {
            const response = await fetch("/api/v1/profile", {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const result = await response.json();

            if (!response.ok || !result.success || !result.data) {
                throw new Error("Unable to fetch customer profile.");
            }

            const { firstName, lastName } = result.data;

            const fullName = [firstName, lastName]
                .filter(Boolean)
                .join(" ")
                .trim();

            if (accountName) {
                accountName.textContent = fullName
                    ? fullName.toUpperCase()
                    : "MY ACCOUNT";
            }

        } catch (error) {
            console.error("HOMEPAGE CUSTOMER NAME ERROR:", error);

            if (accountName) {
                accountName.textContent = "MY ACCOUNT";
            }
        }
    }


    // =========================================
    // CUSTOMER WELCOME MODAL
    // =========================================

    const welcomeModal = document.getElementById(
        "customerWelcomeModal"
    );

    const welcomeMessage = document.getElementById(
        "welcomeModalMessage"
    );

    const closeWelcomeButton = document.getElementById(
        "closeWelcomeModal"
    );

    const welcomeData = sessionStorage.getItem(
        "elanShowWelcomeOnce"
    );

    if (welcomeData && welcomeModal) {
        // Consume the welcome flag so refreshes don't show it again.
        sessionStorage.removeItem("elanShowWelcomeOnce");

        try {
            const customer = JSON.parse(welcomeData);

            const firstName = customer.firstName || "Customer";

            if (welcomeMessage) {
                welcomeMessage.textContent =
                    `Hello, ${firstName}! We're delighted to have you with us. Enjoy exploring ÉLAN SPECS.`;
            }

            welcomeModal.hidden = false;

            const closeWelcome = () => {
                welcomeModal.hidden = true;
            };

            if (closeWelcomeButton) {
                closeWelcomeButton.addEventListener(
                    "click",
                    closeWelcome
                );

                closeWelcomeButton.focus();
            }

            welcomeModal.addEventListener("click", (event) => {
                if (event.target === welcomeModal) {
                    closeWelcome();
                }
            });

            document.addEventListener("keydown", (event) => {
                if (event.key === "Escape" && !welcomeModal.hidden) {
                    closeWelcome();
                }
            });

        } catch (error) {
            console.error("WELCOME MODAL ERROR:", error);
        }
    }

    
    // =========================================
    // CUSTOMER NOTIFICATIONS
    // =========================================

    const notificationButton =
        document.getElementById("notificationButton");

    const notificationPanel =
        document.getElementById("notificationPanel");

    const notificationCount =
        document.getElementById("notificationCount");

    const notificationList =
        document.getElementById("notificationList");

    const markAllButton =
        document.getElementById("markAllNotificationsRead");

    if (
        !notificationButton ||
        !notificationPanel ||
        !notificationCount ||
        !notificationList ||
        !token
    ) {
        return;
    }

    const notificationApi = "/api/v1/notifications";

    const notificationRequest = async (endpoint, options = {}) => {
        const response = await fetch(`${notificationApi}${endpoint}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                ...(options.headers || {})
            }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Notification request failed.");
        }

        return result;
    };

    // Update unread notification badge
    const updateUnreadCount = async () => {
        try {
            const result = await notificationRequest("/unread-count");

            const count = Number(result.count) || 0;

            notificationCount.textContent = count > 99 ? "99+" : count;
            notificationCount.hidden = count === 0;

        } catch (error) {
            console.error("NOTIFICATION COUNT ERROR:", error);
        }
    };

    // Display notification date
    const formatNotificationDate = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "";

        return parsedDate.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // Display notifications
    const loadNotifications = async () => {
        notificationList.innerHTML = "<p>Loading notifications...</p>";

        try {
            const result = await notificationRequest("?page=1&limit=20");

            const notifications = result.notifications || [];

            if (notifications.length === 0) {
                notificationList.innerHTML =
                    "<p>You have no notifications yet.</p>";
                return;
            }

            notificationList.replaceChildren();

            notifications.forEach((notification) => {
                const item = document.createElement("div");

                item.className = notification.isRead
                    ? "notification-item"
                    : "notification-item unread";

                const title = document.createElement("h4");
                title.textContent = notification.title;

                const message = document.createElement("p");
                message.textContent = notification.message;

                const date = document.createElement("small");
                date.textContent = formatNotificationDate(
                    notification.createdAt
                );

                item.append(title, message, date);

                if (!notification.isRead) {
                    const readButton = document.createElement("button");

                    readButton.type = "button";
                    readButton.textContent = "Mark as read";

                    readButton.addEventListener("click", async () => {
                        try {
                            await notificationRequest(
                                `/${encodeURIComponent(notification._id)}/read`,
                                { method: "PATCH" }
                            );

                            await loadNotifications();
                            await updateUnreadCount();

                        } catch (error) {
                            console.error("MARK AS READ ERROR:", error);
                        }
                    });

                    item.appendChild(readButton);
                }

                notificationList.appendChild(item);
            });

        } catch (error) {
            console.error("LOAD NOTIFICATIONS ERROR:", error);

            notificationList.textContent =
                "Unable to load notifications. Please try again.";
        }
    };

    // Toggle notification panel
    notificationButton.addEventListener("click", async () => {
        const isOpening = notificationPanel.hidden;

        notificationPanel.hidden = !isOpening;

        notificationButton.setAttribute(
            "aria-expanded",
            String(isOpening)
        );

        if (isOpening) {
            await loadNotifications();
            await updateUnreadCount();
        }
    });

    // Mark all notifications as read
    markAllButton.addEventListener("click", async () => {
        try {
            await notificationRequest("/mark-all-read", {
                method: "PATCH"
            });

            await loadNotifications();
            await updateUnreadCount();

        } catch (error) {
            console.error("MARK ALL AS READ ERROR:", error);
        }
    });

    // Close panel when clicking outside
    document.addEventListener("click", (event) => {
        if (
            !event.target.closest(".notification-wrapper") &&
            !notificationPanel.hidden
        ) {
            notificationPanel.hidden = true;
            notificationButton.setAttribute("aria-expanded", "false");
        }
    });

    // Initial unread count
    await updateUnreadCount();

    // Refresh unread count periodically
    setInterval(updateUnreadCount, 60000);
});
