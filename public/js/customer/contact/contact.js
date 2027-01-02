document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('customerSupportForm');
    const messageEl = document.getElementById('supportFormMessage');
    const submitButton = form?.querySelector('button[type="submit"]');

    if (!form || !messageEl || !submitButton) {
        return;
    }

    const showFeedback = (text, type) => {
        messageEl.textContent = text;
        messageEl.className = `contact-feedback ${type}`;
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        showFeedback('', '');

        if (!form.reportValidity()) {
            return;
        }

        const formData = new FormData(form);
        const payload = {
            fullName: (formData.get('fullName') || '').toString().trim(),
            email: (formData.get('email') || '').toString().trim(),
            reason: (formData.get('reason') || '').toString().trim(),
            priority: (formData.get('priority') || 'NORMAL').toString().trim(),
            message: (formData.get('message') || '').toString().trim()
        };

        submitButton.disabled = true;
        submitButton.textContent = 'Submitting...';

        try {
            const response = await fetch('/api/v1/support', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json().catch(() => null);

            if (!response.ok || !result || !result.success) {
                const validationErrors = result?.errors
                    ?.map((err) => err.message)
                    .join(' ');

                throw new Error(
                    validationErrors ||
                    result?.message ||
                    'Unable to submit your support request. Please try again.'
                );
            }

            form.reset();
            showFeedback(
                result.message || 'Your support request has been submitted.',
                'success'
            );
        } catch (error) {
            showFeedback(
                error.message || 'Unable to submit your support request. Please try again.',
                'error'
            );
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Submit Support Request';
        }
    });

    // =========================================
    // RESOLVED SUPPORT ISSUES LOOKUP
    // =========================================

    const resolvedForm = document.getElementById('resolvedIssuesForm');
    const resolvedEmailInput = document.getElementById('resolvedEmail');
    const resolvedMessageEl = document.getElementById('resolvedIssuesMessage');
    const resolvedListEl = document.getElementById('resolvedIssuesList');
    const resolvedBtn = resolvedForm?.querySelector('button[type="submit"]');

    const setResolvedFeedback = (text, type) => {
        if (!resolvedMessageEl) return;
        resolvedMessageEl.textContent = text;
        resolvedMessageEl.className = type ? `contact-feedback ${type}` : 'contact-feedback';
    };

    const formatDate = (value) => {
        if (!value) return '';
        return new Date(value).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });
    };

    const renderResolvedIssues = (threads) => {
        if (!resolvedListEl) return;
        resolvedListEl.innerHTML = '';

        threads.forEach((thread) => {
            const card = document.createElement('article');
            card.className = 'resolved-issue-card';

            const header = document.createElement('div');
            header.className = 'resolved-issue-header';

            const title = document.createElement('span');
            title.className = 'resolved-issue-title';
            title.textContent = thread.subject || thread.reasonLabel;

            const badge = document.createElement('span');
            const statusValue = (thread.status || 'OPEN').toLowerCase();
            badge.className = `resolved-issue-badge status-${statusValue}`;
            badge.textContent = (thread.status || 'OPEN').replaceAll('_', ' ');

            header.appendChild(title);
            header.appendChild(badge);
            card.appendChild(header);

            const date = document.createElement('small');
            date.className = 'resolved-issue-date';
            date.textContent = `Updated ${formatDate(thread.updatedAt || thread.createdAt)}`;
            card.appendChild(date);

            const messagesWrap = document.createElement('div');
            messagesWrap.className = 'resolved-messages';

            (thread.messages || []).forEach((msg) => {
                const msgItem = document.createElement('div');
                msgItem.className = `resolved-message ${msg.senderType === 'STAFF' ? 'from-staff' : 'from-user'}`;

                const meta = document.createElement('div');
                meta.className = 'resolved-message-meta';

                const sender = document.createElement('span');
                sender.textContent = msg.senderType === 'STAFF' ? 'ELAN Support' : 'You';

                const time = document.createElement('span');
                time.textContent = formatDate(msg.createdAt || thread.createdAt);

                meta.appendChild(sender);
                meta.appendChild(time);

                const body = document.createElement('p');
                body.className = 'resolved-message-body';
                body.textContent = msg.body;

                msgItem.appendChild(meta);
                msgItem.appendChild(body);
                messagesWrap.appendChild(msgItem);
            });

            card.appendChild(messagesWrap);
            resolvedListEl.appendChild(card);
        });
    };

    if (resolvedForm && resolvedEmailInput && resolvedBtn) {
        resolvedForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            if (!resolvedForm.reportValidity()) return;

            const email = resolvedEmailInput.value.trim();

            resolvedBtn.disabled = true;
            resolvedBtn.textContent = 'Loading...';
            setResolvedFeedback('', '');
            if (resolvedListEl) resolvedListEl.innerHTML = '';

            try {
                const response = await fetch(
                    `/api/v1/support/resolved?email=${encodeURIComponent(email)}`,
                    {
                        method: 'GET',
                        headers: {
                            'Accept': 'application/json'
                        }
                    }
                );

                const result = await response.json().catch(() => null);

                if (!response.ok || !result || !result.success) {
                    throw new Error(
                        result?.message || 'Unable to retrieve resolved issues.'
                    );
                }

                if (!result.data || result.data.length === 0) {
                    setResolvedFeedback(
                        'No support messages found for this email address.',
                        ''
                    );
                    return;
                }

                renderResolvedIssues(result.data);
            } catch (error) {
                setResolvedFeedback(
                    error.message || 'Unable to retrieve resolved issues.',
                    'error'
                );
            } finally {
                resolvedBtn.disabled = false;
                resolvedBtn.textContent = 'View Messages';
            }
        });
    }
});
