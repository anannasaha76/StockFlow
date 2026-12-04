import { store } from '../store.js';
import { computeInventorySummary, filterInventory, getStockStatus } from '../inventory.js';
import { escapeHtml, formatDateTime, formatNumber, showToast } from '../utils.js';

const uiState = {
    search: '',
    statusFilter: 'all',
};

function renderStatusBadge(product) {
    const status = getStockStatus(product);
    if (status === 'out') return '<span class="badge badge-danger">Out of Stock</span>';
    if (status === 'low') return '<span class="badge badge-warning">Low Stock</span>';
    return '<span class="badge badge-success">In Stock</span>';
}

function renderInventoryTable(products, totalCount) {
    if (totalCount === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No products to track</p>
                <p class="empty-state-desc">Add products in the Products module to manage their stock and thresholds here.</p>
            </div>
        `;
    }

    if (products.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No matching inventory items</p>
                <p class="empty-state-desc">Try clearing your search or switching the stock status filter.</p>
                <button class="btn btn-secondary btn-sm" id="clear-inventory-filters-btn" type="button">Clear Filters</button>
            </div>
        `;
    }

    const rows = products
        .map((p) => {
            const stock = Number(p.stock) || 0;
            const threshold = Number(p.lowStockThreshold) || 0;

            return `
                <tr>
                    <td>
                        <strong>${escapeHtml(p.name)}</strong>
                        <div class="list-row-sub font-mono">${escapeHtml(p.id)} &middot; ${escapeHtml(p.sku)}</div>
                    </td>
                    <td><span class="badge badge-neutral">${escapeHtml(p.category)}</span></td>
                    <td>
                        <div class="stock-stepper">
                            <button
                                class="stepper-btn"
                                data-action="dec"
                                data-id="${escapeHtml(p.id)}"
                                type="button"
                                title="Decrease stock by 1"
                                aria-label="Decrease stock for ${escapeHtml(p.name)}"
                                ${stock <= 0 ? 'disabled' : ''}
                            >&minus;</button>
                            <span class="stepper-value">${formatNumber(stock)}</span>
                            <button
                                class="stepper-btn"
                                data-action="inc"
                                data-id="${escapeHtml(p.id)}"
                                type="button"
                                title="Increase stock by 1"
                                aria-label="Increase stock for ${escapeHtml(p.name)}"
                            >+</button>
                        </div>
                    </td>
                    <td class="text-right">${formatNumber(threshold)}</td>
                    <td>${renderStatusBadge(p)}</td>
                    <td class="text-right">
                        <div class="table-actions">
                            <button class="btn btn-secondary btn-sm" data-action="adjust" data-id="${escapeHtml(p.id)}" type="button">
                                Adjust
                            </button>
                            <button class="btn btn-secondary btn-sm" data-action="threshold" data-id="${escapeHtml(p.id)}" type="button">
                                Threshold
                            </button>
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
                        <th>Product</th>
                        <th>Category</th>
                        <th>Current Stock</th>
                        <th class="text-right">Low-Stock Threshold</th>
                        <th>Status</th>
                        <th class="text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function renderAdjustmentHistory(adjustments) {
    if (adjustments.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No stock adjustments yet</p>
                <p class="empty-state-desc">Every stock increase, decrease, or order allocation will be recorded here.</p>
            </div>
        `;
    }

    const rows = adjustments
        .slice(0, 50)
        .map((adj) => {
            const isPos = adj.delta > 0;
            const deltaText = isPos ? `+${formatNumber(adj.delta)}` : formatNumber(adj.delta);
            const deltaClass = isPos ? 'delta-pos' : 'delta-neg';

            return `
                <tr>
                    <td>${escapeHtml(formatDateTime(adj.createdAt))}</td>
                    <td>
                        <strong>${escapeHtml(adj.productName)}</strong>
                        <div class="list-row-sub font-mono">${escapeHtml(adj.sku)}</div>
                    </td>
                    <td class="text-right ${deltaClass}">${deltaText}</td>
                    <td class="text-right">${formatNumber(adj.previousStock)} &rarr; <strong>${formatNumber(adj.newStock)}</strong></td>
                    <td>${escapeHtml(adj.reason)}</td>
                </tr>
            `;
        })
        .join('');

    return `
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Date &amp; Time</th>
                        <th>Product</th>
                        <th class="text-right">Change</th>
                        <th class="text-right">Stock Level</th>
                        <th>Reason</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function openAdjustStockModal(product, onSaved) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
        <div class="modal-card modal-sm">
            <div class="modal-header">
                <h2 class="modal-title">Adjust Stock</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close modal">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <form id="adjust-stock-form" novalidate>
                <div class="modal-body">
                    <p class="confirm-text" style="margin-bottom: 14px;">
                        <strong>${escapeHtml(product.name)}</strong> (<span class="font-mono">${escapeHtml(product.sku)}</span>)<br>
                        Current stock: <strong>${formatNumber(product.stock)}</strong>
                    </p>
                    <div class="form-grid">
                        <div class="form-field">
                            <label class="form-label" for="adj-direction">Action</label>
                            <select class="select" id="adj-direction" name="direction">
                                <option value="add">Increase (+)</option>
                                <option value="remove">Decrease (&minus;)</option>
                            </select>
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="adj-qty">Quantity *</label>
                            <input class="input" id="adj-qty" name="quantity" type="number" min="1" step="1" value="1" required>
                        </div>
                        <div class="form-field full-width">
                            <label class="form-label" for="adj-reason">Reason</label>
                            <input class="input" id="adj-reason" name="reason" type="text" placeholder="e.g. Supplier restock, Damaged item, Audit">
                            <span class="form-error" id="adj-error"></span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" data-close type="button">Cancel</button>
                    <button class="btn btn-primary" type="submit">Apply Adjustment</button>
                </div>
            </form>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    const form = backdrop.querySelector('#adjust-stock-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const errorEl = form.querySelector('#adj-error');
        errorEl.textContent = '';

        const direction = form.elements.direction.value;
        const qty = Number(form.elements.quantity.value);
        const reason = form.elements.reason.value;

        if (!Number.isInteger(qty) || qty <= 0) {
            errorEl.textContent = 'Quantity must be a whole number greater than 0.';
            return;
        }

        const delta = direction === 'remove' ? -qty : qty;
        const result = store.adjustProductStock(product.id, delta, reason);
        if (!result.ok) {
            errorEl.textContent = result.error;
            showToast(result.error, 'error');
            return;
        }

        closeModal();
        showToast(
            `Updated "${product.name}" stock to ${result.product.stock}.`,
            'success'
        );
        onSaved?.();
    });

    document.body.appendChild(backdrop);
    backdrop.querySelector('#adj-qty')?.focus();
}

function openThresholdModal(product, onSaved) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
        <div class="modal-card modal-sm">
            <div class="modal-header">
                <h2 class="modal-title">Configure Threshold</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close modal">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <form id="threshold-form" novalidate>
                <div class="modal-body">
                    <p class="confirm-text" style="margin-bottom: 14px;">
                        Set low-stock alert threshold for <strong>${escapeHtml(product.name)}</strong>.
                    </p>
                    <div class="form-field">
                        <label class="form-label" for="threshold-input">Low-Stock Threshold *</label>
                        <input class="input" id="threshold-input" name="threshold" type="number" min="0" step="1" value="${escapeHtml(product.lowStockThreshold)}" required>
                        <span class="form-error" id="threshold-error"></span>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" data-close type="button">Cancel</button>
                    <button class="btn btn-primary" type="submit">Save Threshold</button>
                </div>
            </form>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    const form = backdrop.querySelector('#threshold-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const errorEl = form.querySelector('#threshold-error');
        errorEl.textContent = '';

        const result = store.updateLowStockThreshold(product.id, form.elements.threshold.value);
        if (!result.ok) {
            errorEl.textContent = result.error;
            showToast(result.error, 'error');
            return;
        }

        closeModal();
        showToast(
            `Threshold for "${product.name}" set to ${result.product.lowStockThreshold}.`,
            'success'
        );
        onSaved?.();
    });

    document.body.appendChild(backdrop);
    backdrop.querySelector('#threshold-input')?.focus();
}

export function renderInventoryView(container, { onDataChange } = {}) {
    const products = store.getProducts();
    const summary = computeInventorySummary(products);

    container.innerHTML = `
        <section class="kpi-grid" aria-label="Inventory Summary">
            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Tracked SKUs</span>
                </div>
                <div class="kpi-value">${formatNumber(summary.totalSkus)}</div>
                <div class="kpi-meta">${formatNumber(summary.healthyCount)} at healthy levels</div>
            </article>
            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Total Stock Units</span>
                </div>
                <div class="kpi-value">${formatNumber(summary.totalUnits)}</div>
                <div class="kpi-meta">Across all catalog products</div>
            </article>
            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Low-Stock Items</span>
                </div>
                <div class="kpi-value">${formatNumber(summary.lowStockCount)}</div>
                <div class="kpi-meta">At or below threshold (stock &gt; 0)</div>
            </article>
            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Out-of-Stock Items</span>
                </div>
                <div class="kpi-value">${formatNumber(summary.outOfStockCount)}</div>
                <div class="kpi-meta">Immediate restock needed</div>
            </article>
        </section>

        <div class="card">
            <div class="card-header">
                <div class="card-title-group">
                    <h2 class="card-title">Stock Levels &amp; Thresholds</h2>
                    <p class="card-subtitle">Quick-adjust quantities or configure low-stock alerts</p>
                </div>
            </div>

            <div class="toolbar">
                <div class="search-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="11" cy="11" r="8"/>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    </svg>
                    <input
                        id="inventory-search-input"
                        class="input"
                        type="search"
                        placeholder="Search by product name, SKU, or category..."
                        value="${escapeHtml(uiState.search)}"
                        aria-label="Search inventory"
                    >
                </div>

                <div class="filter-group">
                    <select id="inventory-status-filter" class="select filter-select" aria-label="Filter by stock status">
                        <option value="all" ${uiState.statusFilter === 'all' ? 'selected' : ''}>All Stock Statuses</option>
                        <option value="attention" ${uiState.statusFilter === 'attention' ? 'selected' : ''}>Needs Attention (Low &amp; Out)</option>
                        <option value="low" ${uiState.statusFilter === 'low' ? 'selected' : ''}>Low Stock Only</option>
                        <option value="out" ${uiState.statusFilter === 'out' ? 'selected' : ''}>Out of Stock Only</option>
                        <option value="healthy" ${uiState.statusFilter === 'healthy' ? 'selected' : ''}>In Stock (Healthy)</option>
                    </select>
                </div>
            </div>

            <div id="inventory-table-container" class="card-body"></div>
        </div>

        <div class="card">
            <div class="card-header">
                <div class="card-title-group">
                    <h2 class="card-title">Stock Adjustment History</h2>
                    <p class="card-subtitle">Most recent stock movements and reasons</p>
                </div>
            </div>
            <div id="inventory-history-container" class="card-body">
                ${renderAdjustmentHistory(store.getStockAdjustments())}
            </div>
        </div>
    `;

    const rerenderAll = () => {
        onDataChange?.();
        renderInventoryView(container, { onDataChange });
    };

    const refreshTable = () => {
        const currentProducts = store.getProducts();
        const filtered = filterInventory(currentProducts, uiState);
        const tableContainer = container.querySelector('#inventory-table-container');
        if (!tableContainer) return;

        tableContainer.innerHTML = renderInventoryTable(filtered, currentProducts.length);

        tableContainer.querySelector('#clear-inventory-filters-btn')?.addEventListener('click', () => {
            uiState.search = '';
            uiState.statusFilter = 'all';
            renderInventoryView(container, { onDataChange });
        });

        tableContainer.querySelectorAll('[data-action="inc"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const res = store.adjustProductStock(btn.dataset.id, 1, 'Quick increment (+1)');
                if (res.ok) {
                    showToast(`Increased "${res.product.name}" to ${res.product.stock}.`, 'success');
                    rerenderAll();
                } else {
                    showToast(res.error, 'error');
                }
            });
        });

        tableContainer.querySelectorAll('[data-action="dec"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const res = store.adjustProductStock(btn.dataset.id, -1, 'Quick decrement (-1)');
                if (res.ok) {
                    showToast(`Decreased "${res.product.name}" to ${res.product.stock}.`, 'success');
                    rerenderAll();
                } else {
                    showToast(res.error, 'error');
                }
            });
        });

        tableContainer.querySelectorAll('[data-action="adjust"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const product = store.getProducts().find((p) => p.id === btn.dataset.id);
                if (product) openAdjustStockModal(product, rerenderAll);
            });
        });

        tableContainer.querySelectorAll('[data-action="threshold"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const product = store.getProducts().find((p) => p.id === btn.dataset.id);
                if (product) openThresholdModal(product, rerenderAll);
            });
        });
    };

    container.querySelector('#inventory-search-input')?.addEventListener('input', (e) => {
        uiState.search = e.target.value;
        refreshTable();
    });

    container.querySelector('#inventory-status-filter')?.addEventListener('change', (e) => {
        uiState.statusFilter = e.target.value;
        refreshTable();
    });

    refreshTable();
}
