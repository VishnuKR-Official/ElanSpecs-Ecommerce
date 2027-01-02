document.addEventListener('DOMContentLoaded', () => {
    const feedback = document.getElementById('inbox-feedback');
    const toggleComposeBtn = document.getElementById('toggle-compose-btn');
    const composePanel = document.getElementById('compose-panel');
    const cancelComposeBtn = document.getElementById('cancel-compose-btn');
    const composeForm = document.getElementById('compose-message-form');
    const sendComposeBtn = document.getElementById('send-compose-btn');
    const composeFeedback = document.getElementById('compose-feedback');

    const showFeedback = (element, message) => {
        if (!element) return;
        element.textContent = message;
        element.hidden = false;
    };

    // Toggle "Message Customer" panel
    if (toggleComposeBtn && composePanel) {
        toggleComposeBtn.addEventListener('click', () => {
            composePanel.hidden = !composePanel.hidden;
            if (!composePanel.hidden) {
                composeForm?.querySelector('input[name="email"]')?.focus();
            }
        });
    }

    if (cancelComposeBtn && composePanel) {
        cancelComposeBtn.addEventListener('click', () => {
            composePanel.hidden = true;
            composeForm?.reset();
            if (composeFeedback) composeFeedback.hidden = true;
        });
    }

    // Send direct message to any customer by email
    if (composeForm && sendComposeBtn) {
        composeForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            if (!composeForm.reportValidity()) return;

            const formData = new FormData(composeForm);
            const payload = {
                email: (formData.get('email') || '').toString().trim(),
                priority: (formData.get('priority') || 'NORMAL').toString().trim(),
                subject: (formData.get('subject') || '').toString().trim(),
                message: (formData.get('message') || '').toString().trim()
            };

            sendComposeBtn.disabled = true;
            sendComposeBtn.textContent = 'Sending...';
            if (composeFeedback) composeFeedback.hidden = true;

            try {
                const response = await fetch('/admin/inbox/send', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });

                const result = await response.json().catch(() => null);

                if (!response.ok || !result || !result.success) {
                    throw new Error(
                        result?.message || 'Unable to send message to customer.'
                    );
                }

                showFeedback(composeFeedback, result.message || 'Message sent.');
                composeForm.reset();
                window.location.reload();
            } catch (error) {
                showFeedback(
                    composeFeedback,
                    error.message || 'Unable to send message to customer.'
                );
                sendComposeBtn.disabled = false;
                sendComposeBtn.textContent = 'Send Notification';
            }
        });
    }

    // Inline reply to an existing thread
    document.addEventListener('submit', async (event) => {
        const replyForm = event.target.closest('form.inbox-reply-form');
        if (!replyForm) return;

        event.preventDefault();

        const threadId = replyForm.dataset.replyId;
        const textarea = replyForm.querySelector('textarea[name="message"]');
        const submitBtn = replyForm.querySelector('button[type="submit"]');
        const message = (textarea?.value || '').trim();

        if (!message) {
            showFeedback(feedback, 'Please enter a reply message.');
            return;
        }

        const originalText = submitBtn?.textContent || 'Send Reply';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
        }

        try {
            const response = await fetch(`/admin/inbox/${encodeURIComponent(threadId)}/reply`, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ message })
            });

            const result = await response.json().catch(() => null);

            if (!response.ok || !result || !result.success) {
                throw new Error(
                    result?.message || 'Unable to send reply.'
                );
            }

            showFeedback(feedback, result.message || 'Reply sent.');
            window.location.reload();
        } catch (error) {
            showFeedback(feedback, error.message || 'Unable to send reply.');
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        }
    });

    // Update thread status
    document.addEventListener('click', async (event) => {
        const button = event.target.closest('button[data-status][data-id]');
        if (!button) return;

        const { id, status } = button.dataset;
        const originalText = button.textContent;

        button.disabled = true;
        button.textContent = 'Updating...';

        try {
            const response = await fetch(`/admin/inbox/${encodeURIComponent(id)}/status`, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ status })
            });

            const result = await response.json().catch(() => null);

            if (!response.ok || !result || !result.success) {
                throw new Error(
                    result?.message || 'Unable to update message status.'
                );
            }

            showFeedback(feedback, result.message || 'Status updated.');
            window.location.reload();
        } catch (error) {
            showFeedback(feedback, error.message || 'Unable to update message status.');
            button.disabled = false;
            button.textContent = originalText;
        }
    });
});

// Mark unread inbox thread as read
document.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-mark-read-id]');
    if (!button) return;

    const id = button.dataset.markReadId;
    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = 'Marking...';

    try {
        const response = await fetch(`/admin/inbox/${encodeURIComponent(id)}/read`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json'
            }
        });

        const result = await response.json().catch(() => null);

        if (!response.ok || !result || !result.success) {
            throw new Error(result?.message || 'Unable to mark message as read.');
        }

        window.location.reload();
    } catch (error) {
        const feedback = document.getElementById('inbox-feedback');
        if (feedback) {
            feedback.textContent = error.message || 'Unable to mark message as read.';
            feedback.hidden = false;
        }
        button.disabled = false;
        button.textContent = originalText;
    }
});
