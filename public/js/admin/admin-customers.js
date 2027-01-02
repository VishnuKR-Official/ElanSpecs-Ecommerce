
document.addEventListener('DOMContentLoaded', () => {
    // =========================================
    // CUSTOMER ACTION CONFIRMATION MODAL
    // =========================================

    const modal = document.getElementById('customer-confirm-modal');
    const modalTitle = document.getElementById('customer-modal-title');
    const modalMessage = document.getElementById('customer-modal-message');
    const cancelButton = document.getElementById('customer-modal-cancel');
    const confirmButton = document.getElementById('customer-modal-confirm');
    const feedback = document.getElementById('customer-action-feedback');

    if (!modal || !modalTitle || !modalMessage || !cancelButton || !confirmButton) {
        console.error('Customer confirmation modal elements are missing.');
        return;
    }

    let pendingAction = null;

    const actionConfig = {
        block: {
            title: 'Block customer?',
            message: name => `${name} will no longer be able to access their account.`,
            button: 'Block customer',
            status: 'BLOCKED',
            url: id => `/admin/customers/${encodeURIComponent(id)}/status`
        },
        unblock: {
            title: 'Unblock customer?',
            message: name => `${name} will regain access to their account.`,
            button: 'Unblock customer',
            status: 'ACTIVE',
            url: id => `/admin/customers/${encodeURIComponent(id)}/status`
        }
    };

    function openModal(action, id, name, selectElement = null) {
        const config = actionConfig[action];

        if (!config) return;

        pendingAction = { action, id, name, config, selectElement };

        modalTitle.textContent = config.title;
        modalMessage.textContent = config.message(name);
        confirmButton.textContent = config.button;

        feedback.hidden = true;
        modal.hidden = false;
        cancelButton.focus();
    }

    function closeModal() {
        if (pendingAction?.selectElement) {
            pendingAction.selectElement.value = pendingAction.selectElement.dataset.currentStatus;
        }
        modal.hidden = true;
        pendingAction = null;
    }

    function showFeedback(message) {
        feedback.textContent = message;
        feedback.hidden = false;
    }

    document.addEventListener('click', event => {
        const actionButton = event.target.closest('button[data-action]');

        if (!actionButton) return;

        const { action, id, name } = actionButton.dataset;

        openModal(action, id, name);
    });

    document.addEventListener('change', event => {
        const select = event.target.closest('select[data-status-select]');

        if (!select) return;

        const { id, name, currentStatus } = select.dataset;
        const selectedStatus = select.value;

        if (selectedStatus === currentStatus) return;

        const action = selectedStatus === 'BLOCKED' ? 'block' : 'unblock';
        openModal(action, id, name, select);
    });

    cancelButton.addEventListener('click', closeModal);

    modal.addEventListener('click', event => {
        if (event.target === modal && !confirmButton.disabled) {
            closeModal();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !modal.hidden && !confirmButton.disabled) {
            closeModal();
        }
    });

    confirmButton.addEventListener('click', async () => {
        if (!pendingAction) return;

        const { action, id, config } = pendingAction;

        confirmButton.disabled = true;
        cancelButton.disabled = true;
        confirmButton.textContent = 'Processing...';

        try {
            const options = {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: config.status })
            };

            const response = await fetch(config.url(id), options);
            const result = await response.json().catch(() => null);

            if (!response.ok || !result || !result.success) {
                throw new Error(
                    result?.message || 'The action could not be completed.'
                );
            }

            if (pendingAction?.selectElement) {
                pendingAction.selectElement.dataset.currentStatus = config.status;
                pendingAction.selectElement.value = config.status;
            }
            closeModal();
            showFeedback(result.message || 'Action completed successfully.');

            window.location.reload();

        } catch (error) {
            modalMessage.textContent = error.message;
            confirmButton.disabled = false;
            cancelButton.disabled = false;
            confirmButton.textContent = config.button;
        }
    });


    // =========================================
    // ADD CUSTOMER MODAL
    // =========================================

    const addModal = document.getElementById('add-customer-modal');
    const openAddButton = document.getElementById('open-add-customer');
    const cancelAddButton = document.getElementById('cancel-add-customer');
    const addForm = document.getElementById('add-customer-form');
    const addError = document.getElementById('add-customer-error');
    const submitAddButton = document.getElementById('submit-add-customer');

    if (!addModal || !openAddButton || !cancelAddButton ||
        !addForm || !addError || !submitAddButton) {
        console.error('Add customer modal elements are missing.');
        return;
    }

    function openAddModal() {
        addError.hidden = true;
        addError.textContent = '';
        addModal.hidden = false;

        document.getElementById('new-customer-first-name').focus();
    }

    function closeAddModal() {
        addModal.hidden = true;
        addForm.reset();
        addError.hidden = true;
        addError.textContent = '';
    }

    openAddButton.addEventListener('click', openAddModal);

    cancelAddButton.addEventListener('click', closeAddModal);

    addModal.addEventListener('click', event => {
        if (event.target === addModal && !submitAddButton.disabled) {
            closeAddModal();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' &&
            !addModal.hidden &&
            !submitAddButton.disabled) {
            closeAddModal();
        }
    });

    addForm.addEventListener('submit', async event => {
        event.preventDefault();

        addError.hidden = true;
        addError.textContent = '';

        if (!addForm.reportValidity()) return;

        submitAddButton.disabled = true;
        cancelAddButton.disabled = true;
        submitAddButton.textContent = 'Creating...';

        const formData = new FormData(addForm);

        const customerData = {
            firstName: formData.get('firstName').trim(),
            lastName: formData.get('lastName').trim(),
            email: formData.get('email').trim(),
            phone: formData.get('phone').trim()
        };

        try {
            const response = await fetch('/admin/customers/create', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(customerData)
            });

            const result = await response.json().catch(() => null);

            if (!response.ok || !result || !result.success) {
                const validationMessages = result?.errors
                    ?.map(error => error.message)
                    .join(' ');

                throw new Error(
                    validationMessages ||
                    result?.message ||
                    'Unable to create the customer.'
                );
            }

            closeAddModal();

            showFeedback(
                result.message || 'Customer created successfully.'
            );

            window.location.reload();

        } catch (error) {
            addError.textContent = error.message;
            addError.hidden = false;

        } finally {
            submitAddButton.disabled = false;
            cancelAddButton.disabled = false;
            submitAddButton.textContent = 'Create Customer';
        }
    });
        // =========================================
    // LIVE CUSTOMER PRESENCE REFRESH
    // =========================================

    const updateCustomerPresence = async () => {
        try {
            const response = await fetch(
                `/admin/customers/presence${window.location.search}`,
                {
                    method: 'GET',
                    credentials: 'same-origin',
                    headers: {
                        'Accept': 'application/json'
                    },
                    cache: 'no-store'
                }
            );

            if (!response.ok) {
                console.error(
                    'Unable to refresh customer presence:',
                    response.status
                );
                return;
            }

            const result = await response.json();

            if (!result.success || !Array.isArray(result.data)) {
                return;
            }

            const currentTime = Date.now();

            result.data.forEach(customer => {
                const row = document.querySelector(
                    `tr[data-customer-id="${customer.id}"]`
                );

                if (!row) return;

                const indicator = row.querySelector(
                    '[data-presence-status]'
                );

                if (!indicator) return;

                const lastSeen = customer.lastSeenAt
                    ? new Date(customer.lastSeenAt).getTime()
                    : 0;

                const isOnline =
                    customer.status === 'ACTIVE' &&
                    lastSeen > 0 &&
                    currentTime - lastSeen < 90000;

                indicator.textContent = isOnline ? 'Online' : 'Offline';

                indicator.classList.toggle('online', isOnline);
                indicator.classList.toggle('offline', !isOnline);
            });

        } catch (error) {
            console.error(
                'Customer presence refresh failed:',
                error
            );
        }
    };

    // Refresh immediately and every 30 seconds.
    updateCustomerPresence();

    setInterval(updateCustomerPresence, 30000);
});
