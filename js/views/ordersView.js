import { store } from '../store.js';
import { ORDER_STATUSES, filterOrders } from '../orders.js';
import { escapeHtml, formatCurrency, formatDateTime, formatNumber, showToast } from '../utils.js';

const uiState = {
    search: '',
    statusFilter: 'all',
};

function getOrderStatusBadgeClass(status) {
    switch (status) {
        case 'Completed':
            return 'badge-success';
        case 'Shipped':
            return 'badge-info';
        case 'Processing':
            return 'badge-warning';
        case 'Cancelled':
            return 'badge-danger';
        case 'Pending':
        default:
            return 'badge-neutral';
    }
}

function renderOrdersTable(orders, totalOrdersCount) {
    if (totalOrdersCount === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No customer orders yet</p>
                <p class="empty-state-desc">Create your first order to automatically allocate stock and track fulfillment.</p>
                <button class="btn btn-primary btn-sm" id="empty-create-order-btn" type="button">Create Order</button>
            </div>
        `;
    }

    if (orders.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No matching orders</p>
                <p class="empty-state-desc">Try adjusting your search query or order status filter.</p>
                <button class="btn btn-secondary btn-sm" id="clear-order-filters-btn" type="button">Clear Filters</button>
            </div>
        `;
    }

    const rows = orders
        .map((order) => {
            const itemCount = (order.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
            const isCancelled = order.status === 'Cancelled';
            const isCompleted = order.status === 'Completed';

            const statusOptions = ORDER_STATUSES.map((status) => {
                const disabled = isCompleted && status === 'Pending' ? 'disabled' : '';
                const selected = order.status === status ? 'selected' : '';
                return `<option value="${status}" ${selected} ${disabled}>${status}</option>`;
            }).join('');

            return `
                <tr>
                    <td class="font-mono">${escapeHtml(order.id)}</td>
                    <td>
                        <strong>${escapeHtml(order.customerName)}</strong>
                        ${order.customerEmail ? `<div class="list-row-sub">${escapeHtml(order.customerEmail)}</div>` : ''}
                    </td>
                    <td>${formatNumber(itemCount)} ${itemCount === 1 ? 'item' : 'items'}</td>
                    <td class="text-right"><strong>${formatCurrency(order.total)}</strong></td>
                    <td>
                        <select
                            class="select status-select-sm"
                            data-action="status"
                            data-id="${escapeHtml(order.id)}"
                            aria-label="Status for ${escapeHtml(order.id)}"
                            ${isCancelled ? 'disabled' : ''}
                        >
                            ${statusOptions}
                        </select>
                    </td>
                    <td>${escapeHtml(formatDateTime(order.createdAt))}</td>
                    <td class="text-right">
                        <div class="table-actions">
                            <button class="btn btn-secondary btn-sm" data-action="view" data-id="${escapeHtml(order.id)}" type="button">
                                Details
                            </button>
                            ${
                                !isCancelled
                                    ? `<button class="btn btn-secondary btn-sm" data-action="cancel" data-id="${escapeHtml(order.id)}" type="button" style="color: var(--danger);">
                                            Cancel
                                       </button>`
                                    : ''
                            }
                        </div>
                    </td>
                </tr>
            `;
        })
        .join('');

    return `
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th class="text-right">Total</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th class="text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function openOrderDetailsModal(order) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const itemRows = (order.items || [])
        .map(
            (item) => `
            <tr>
                <td>
                    <strong>${escapeHtml(item.productName)}</strong>
                    <div class="list-row-sub font-mono">${escapeHtml(item.sku)}</div>
                </td>
                <td class="text-right">${formatCurrency(item.unitPrice)}</td>
                <td class="text-right">${formatNumber(item.quantity)}</td>
                <td class="text-right"><strong>${formatCurrency(item.quantity * item.unitPrice)}</strong></td>
            </tr>
        `
        )
        .join('');

    backdrop.innerHTML = `
        <div class="modal-card">
            <div class="modal-header">
                <h2 class="modal-title">Order ${escapeHtml(order.id)}</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close modal">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <div class="modal-body">
                <div class="detail-grid">
                    <div class="detail-item">
                        <span class="detail-label">Customer</span>
                        <strong>${escapeHtml(order.customerName)}</strong>
                        <span class="list-row-sub">${escapeHtml(order.customerEmail || 'No email provided')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Status</span>
                        <div>
                            <span class="badge ${getOrderStatusBadgeClass(order.status)}">${escapeHtml(order.status)}</span>
                        </div>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Created</span>
                        <span>${escapeHtml(formatDateTime(order.createdAt))}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Last Updated</span>
                        <span>${escapeHtml(formatDateTime(order.updatedAt))}</span>
                    </div>
                </div>

                <div class="table-responsive" style="border: 1px solid var(--border-color); border-radius: var(--radius-sm);">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th class="text-right">Unit Price</th>
                                <th class="text-right">Qty</th>
                                <th class="text-right">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>${itemRows}</tbody>
                    </table>
                </div>

                <div class="order-total-bar">
                    <span>Order Total</span>
                    <span>${formatCurrency(order.total)}</span>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-primary" data-close type="button">Close</button>
            </div>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    document.body.appendChild(backdrop);
}

function openCreateOrderModal(onCreated) {
    const products = store.getProducts();
    const availableProducts = products.filter((p) => (Number(p.stock) || 0) > 0);

    if (availableProducts.length === 0) {
        showToast('No in-stock products available to create an order.', 'warning');
        return;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const productOptionsHtml = products
        .map((p) => {
            const stock = Number(p.stock) || 0;
            const disabled = stock <= 0 ? 'disabled' : '';
            const label = `${p.name} (${formatCurrency(p.price)} · ${stock} in stock)`;
            return `<option value="${escapeHtml(p.id)}" ${disabled}>${escapeHtml(label)}</option>`;
        })
        .join('');

    backdrop.innerHTML = `
        <div class="modal-card">
            <div class="modal-header">
                <h2 class="modal-title">Create Customer Order</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close modal">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <form id="create-order-form" novalidate>
                <div class="modal-body">
                    <div class="form-grid">
                        <div class="form-field">
                            <label class="form-label" for="ord-customer-name">Customer Name *</label>
                            <input class="input" id="ord-customer-name" name="customerName" type="text" placeholder="e.g. Jordan Patel" required>
                            <span class="form-error" data-error="customerName"></span>
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="ord-customer-email">Customer Email</label>
                            <input class="input" id="ord-customer-email" name="customerEmail" type="email" placeholder="e.g. jordan@example.test">
                            <span class="form-error" data-error="customerEmail"></span>
                        </div>
                    </div>

                    <div style="margin-top: 12px;">
                        <div style="display: flex; align-items: center; justify-content: space-between;">
                            <span class="form-label">Order Items *</span>
                            <button class="btn btn-secondary btn-sm" id="add-order-line-btn" type="button">+ Add Item</button>
                        </div>
                        <div id="order-items-list" class="order-items-list"></div>
                        <span class="form-error" data-error="items"></span>
                    </div>

                    <div class="order-total-bar">
                        <span>Estimated Total</span>
                        <span id="order-live-total">$0.00</span>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" data-close type="button">Cancel</button>
                    <button class="btn btn-primary" type="submit">Place Order</button>
                </div>
            </form>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    const itemsListEl = backdrop.querySelector('#order-items-list');
    const totalEl = backdrop.querySelector('#order-live-total');
    const productPriceMap = new Map(products.map((p) => [p.id, Number(p.price) || 0]));

    const updateLiveTotal = () => {
        let sum = 0;
        itemsListEl.querySelectorAll('.order-item-row').forEach((row) => {
            const productId = row.querySelector('[data-field="productId"]')?.value;
            const qty = Number(row.querySelector('[data-field="quantity"]')?.value) || 0;
            if (productId && qty > 0) {
                sum += (productPriceMap.get(productId) || 0) * qty;
            }
        });
        totalEl.textContent = formatCurrency(sum);
    };

    const addItemRow = (defaultProductId = availableProducts[0]?.id || '') => {
        const row = document.createElement('div');
        row.className = 'order-item-row';
        row.innerHTML = `
            <select class="select" data-field="productId" aria-label="Select product">
                ${productOptionsHtml}
            </select>
            <input class="input" data-field="quantity" type="number" min="1" step="1" value="1" aria-label="Quantity">
            <button class="action-btn danger" data-remove-line type="button" title="Remove item" aria-label="Remove item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        `;

        const selectEl = row.querySelector('[data-field="productId"]');
        if (defaultProductId) selectEl.value = defaultProductId;

        selectEl.addEventListener('change', updateLiveTotal);
        row.querySelector('[data-field="quantity"]').addEventListener('input', updateLiveTotal);
        row.querySelector('[data-remove-line]').addEventListener('click', () => {
            if (itemsListEl.querySelectorAll('.order-item-row').length > 1) {
                row.remove();
                updateLiveTotal();
            } else {
                showToast('An order must have at least one item.', 'warning');
            }
        });

        itemsListEl.appendChild(row);
        updateLiveTotal();
    };

    addItemRow();
    backdrop.querySelector('#add-order-line-btn')?.addEventListener('click', () => addItemRow());

    const form = backdrop.querySelector('#create-order-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        form.querySelectorAll('.form-error').forEach((el) => {
            el.textContent = '';
        });

        const items = Array.from(itemsListEl.querySelectorAll('.order-item-row')).map((row) => ({
            productId: row.querySelector('[data-field="productId"]')?.value,
            quantity: row.querySelector('[data-field="quantity"]')?.value,
        }));

        const result = store.createOrder({
            customerName: form.elements.customerName.value,
            customerEmail: form.elements.customerEmail.value,
            items,
        });

        if (!result.ok) {
            for (const [field, message] of Object.entries(result.errors || {})) {
                const errEl = form.querySelector(`[data-error="${field}"]`);
                if (errEl) errEl.textContent = message;
            }
            showToast(result.errors?.items || 'Please check the order form.', 'error');
            return;
        }

        closeModal();
        showToast(`Created order ${result.order.id} (${formatCurrency(result.order.total)}).`, 'success');
        onCreated?.();
    });

    document.body.appendChild(backdrop);
    backdrop.querySelector('#ord-customer-name')?.focus();
}

function openCancelConfirmModal(order, onConfirmed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
        <div class="modal-card modal-sm">
            <div class="modal-header">
                <h2 class="modal-title">Cancel Order</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close dialog">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <div class="modal-body">
                <p class="confirm-text">
                    Cancel order <strong class="font-mono">${escapeHtml(order.id)}</strong> for
                    <strong>${escapeHtml(order.customerName)}</strong>?
                    All ordered quantities will be restored to product stock.
                </p>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" data-close type="button">Keep Order</button>
                <button class="btn btn-danger" id="confirm-cancel-order-btn" type="button">Cancel Order</button>
            </div>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    backdrop.querySelector('#confirm-cancel-order-btn')?.addEventListener('click', () => {
        const result = store.cancelOrder(order.id);
        closeModal();
        if (result.ok) {
            showToast(`Order ${order.id} cancelled and stock restored.`, 'success');
            onConfirmed?.();
        } else {
            showToast(result.error || 'Could not cancel order.', 'error');
        }
    });

    document.body.appendChild(backdrop);
}

export function renderOrdersView(container, { onDataChange } = {}) {
    const statusFilterOptions = ORDER_STATUSES.map(
        (s) => `<option value="${s}" ${uiState.statusFilter === s ? 'selected' : ''}>${s}</option>`
    ).join('');

    container.innerHTML = `
        <div class="module-header">
            <div class="card-title-group">
                <h2 class="card-title">Customer Orders</h2>
                <p class="card-subtitle">Create orders, update fulfillment status, and manage cancellations</p>
            </div>
            <button class="btn btn-primary" id="create-order-btn" type="button">
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>Create Order</span>
            </button>
        </div>

        <div class="card">
            <div class="toolbar">
                <div class="search-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="11" cy="11" r="8"/>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    </svg>
                    <input
                        id="order-search-input"
                        class="input"
                        type="search"
                        placeholder="Search by order ID, customer, or product..."
                        value="${escapeHtml(uiState.search)}"
                        aria-label="Search orders"
                    >
                </div>

                <div class="filter-group">
                    <select id="order-status-filter" class="select filter-select" aria-label="Filter orders by status">
                        <option value="all">All Statuses</option>
                        ${statusFilterOptions}
                    </select>
                </div>
            </div>

            <div class="summary-bar">
                <span id="orders-summary-text"></span>
            </div>

            <div id="orders-table-container" class="card-body"></div>
        </div>
    `;

    const rerenderAll = () => {
        onDataChange?.();
        renderOrdersView(container, { onDataChange });
    };

    const refreshTable = () => {
        const allOrders = store.getOrders();
        const filtered = filterOrders(allOrders, uiState);

        const summaryEl = container.querySelector('#orders-summary-text');
        if (summaryEl) {
            summaryEl.textContent = `Showing ${filtered.length} of ${allOrders.length} orders`;
        }

        const tableContainer = container.querySelector('#orders-table-container');
        if (!tableContainer) return;

        tableContainer.innerHTML = renderOrdersTable(filtered, allOrders.length);

        tableContainer.querySelector('#empty-create-order-btn')?.addEventListener('click', () => {
            openCreateOrderModal(rerenderAll);
        });

        tableContainer.querySelector('#clear-order-filters-btn')?.addEventListener('click', () => {
            uiState.search = '';
            uiState.statusFilter = 'all';
            renderOrdersView(container, { onDataChange });
        });

        tableContainer.querySelectorAll('[data-action="view"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const order = store.getOrders().find((o) => o.id === btn.dataset.id);
                if (order) openOrderDetailsModal(order);
            });
        });

        tableContainer.querySelectorAll('[data-action="cancel"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const order = store.getOrders().find((o) => o.id === btn.dataset.id);
                if (order) openCancelConfirmModal(order, rerenderAll);
            });
        });

        tableContainer.querySelectorAll('[data-action="status"]').forEach((selectEl) => {
            selectEl.addEventListener('change', (e) => {
                const orderId = selectEl.dataset.id;
                const nextStatus = e.target.value;
                const order = store.getOrders().find((o) => o.id === orderId);
                if (!order) return;

                if (nextStatus === 'Cancelled') {
                    // Revert select until user confirms cancellation in modal
                    selectEl.value = order.status;
                    openCancelConfirmModal(order, rerenderAll);
                    return;
                }

                const result = store.updateOrderStatus(orderId, nextStatus);
                if (!result.ok) {
                    selectEl.value = order.status;
                    showToast(result.error, 'error');
                    return;
                }

                showToast(`Order ${orderId} updated to ${nextStatus}.`, 'success');
                rerenderAll();
            });
        });
    };

    container.querySelector('#create-order-btn')?.addEventListener('click', () => {
        openCreateOrderModal(rerenderAll);
    });

    container.querySelector('#order-search-input')?.addEventListener('input', (e) => {
        uiState.search = e.target.value;
        refreshTable();
    });

    container.querySelector('#order-status-filter')?.addEventListener('change', (e) => {
        uiState.statusFilter = e.target.value;
        refreshTable();
    });

    refreshTable();
}
