import { store } from '../store.js';
import { filterAndSortProducts, getProductCategories } from '../products.js';
import { escapeHtml, formatCurrency, formatNumber, showToast } from '../utils.js';

const uiState = {
    search: '',
    category: 'all',
    sortBy: 'newest',
};

function getStockBadge(product) {
    const stock = Number(product.stock) || 0;
    const threshold = Number(product.lowStockThreshold) || 0;
    if (stock === 0) return '<span class="badge badge-danger">Out of Stock</span>';
    if (stock <= threshold) return '<span class="badge badge-warning">Low Stock</span>';
    return '<span class="badge badge-success">In Stock</span>';
}

function renderProductsTable(products, totalCatalogCount) {
    if (totalCatalogCount === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No products in catalog</p>
                <p class="empty-state-desc">Add your first product to start tracking inventory and fulfilling orders.</p>
                <button class="btn btn-primary btn-sm" id="empty-add-product-btn" type="button">Add Product</button>
            </div>
        `;
    }

    if (products.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No matching products</p>
                <p class="empty-state-desc">Try adjusting your search query or category filter.</p>
                <button class="btn btn-secondary btn-sm" id="clear-product-filters-btn" type="button">Clear Filters</button>
            </div>
        `;
    }

    const rows = products
        .map(
            (p) => `
            <tr>
                <td class="font-mono">${escapeHtml(p.id)}</td>
                <td>
                    <strong>${escapeHtml(p.name)}</strong>
                </td>
                <td class="font-mono">${escapeHtml(p.sku)}</td>
                <td><span class="badge badge-neutral">${escapeHtml(p.category)}</span></td>
                <td class="text-right">${formatCurrency(p.price)}</td>
                <td class="text-right">${formatNumber(p.stock)}</td>
                <td class="text-right">${formatNumber(p.lowStockThreshold)}</td>
                <td>${getStockBadge(p)}</td>
                <td class="text-right">
                    <div class="table-actions">
                        <button class="action-btn" data-action="edit" data-id="${escapeHtml(p.id)}" type="button" title="Edit product" aria-label="Edit ${escapeHtml(p.name)}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="action-btn danger" data-action="delete" data-id="${escapeHtml(p.id)}" type="button" title="Delete product" aria-label="Delete ${escapeHtml(p.name)}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            </svg>
                        </button>
                    </div>
                </td>
            </tr>
        `
        )
        .join('');

    return `
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Product Name</th>
                        <th>SKU</th>
                        <th>Category</th>
                        <th class="text-right">Price</th>
                        <th class="text-right">Stock</th>
                        <th class="text-right">Threshold</th>
                        <th>Status</th>
                        <th class="text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function openProductModal({ product = null, categories = [], onSaved }) {
    const isEdit = Boolean(product);
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const categoryOptions = Array.from(new Set(['Electronics', 'Accessories', 'Office', 'Home', ...categories]))
        .sort((a, b) => a.localeCompare(b))
        .map((c) => `<option value="${escapeHtml(c)}"></option>`)
        .join('');

    backdrop.innerHTML = `
        <div class="modal-card">
            <div class="modal-header">
                <h2 class="modal-title">${isEdit ? `Edit Product (${escapeHtml(product.id)})` : 'Add New Product'}</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close modal">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <form id="product-form" novalidate>
                <div class="modal-body">
                    <div class="form-grid">
                        <div class="form-field full-width">
                            <label class="form-label" for="prod-name">Product Name *</label>
                            <input class="input" id="prod-name" name="name" type="text" placeholder="e.g. Wireless Ergonomic Mouse" value="${isEdit ? escapeHtml(product.name) : ''}" required>
                            <span class="form-error" data-error="name"></span>
                        </div>

                        <div class="form-field">
                            <label class="form-label" for="prod-sku">SKU *</label>
                            <input class="input font-mono" id="prod-sku" name="sku" type="text" placeholder="e.g. SF-EL-108" value="${isEdit ? escapeHtml(product.sku) : ''}" required>
                            <span class="form-error" data-error="sku"></span>
                        </div>

                        <div class="form-field">
                            <label class="form-label" for="prod-category">Category *</label>
                            <input class="input" id="prod-category" name="category" list="product-category-list" placeholder="e.g. Electronics" value="${isEdit ? escapeHtml(product.category) : ''}" required>
                            <datalist id="product-category-list">${categoryOptions}</datalist>
                            <span class="form-error" data-error="category"></span>
                        </div>

                        <div class="form-field">
                            <label class="form-label" for="prod-price">Unit Price (USD) *</label>
                            <input class="input" id="prod-price" name="price" type="number" step="0.01" min="0.01" placeholder="0.00" value="${isEdit ? escapeHtml(product.price) : ''}" required>
                            <span class="form-error" data-error="price"></span>
                        </div>

                        <div class="form-field">
                            <label class="form-label" for="prod-stock">Stock Quantity *</label>
                            <input class="input" id="prod-stock" name="stock" type="number" step="1" min="0" placeholder="0" value="${isEdit ? escapeHtml(product.stock) : '0'}" required>
                            <span class="form-error" data-error="stock"></span>
                        </div>

                        <div class="form-field full-width">
                            <label class="form-label" for="prod-threshold">Low-Stock Threshold *</label>
                            <input class="input" id="prod-threshold" name="lowStockThreshold" type="number" step="1" min="0" placeholder="5" value="${isEdit ? escapeHtml(product.lowStockThreshold) : '5'}" required>
                            <span class="form-error" data-error="lowStockThreshold"></span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" data-close type="button">Cancel</button>
                    <button class="btn btn-primary" type="submit">${isEdit ? 'Save Changes' : 'Create Product'}</button>
                </div>
            </form>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    const form = backdrop.querySelector('#product-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        // Clear previous errors
        form.querySelectorAll('.form-error').forEach((el) => {
            el.textContent = '';
        });
        form.querySelectorAll('.input-error').forEach((el) => {
            el.classList.remove('input-error');
        });

        const payload = {
            name: form.elements.name.value,
            sku: form.elements.sku.value,
            category: form.elements.category.value,
            price: form.elements.price.value,
            stock: form.elements.stock.value,
            lowStockThreshold: form.elements.lowStockThreshold.value,
        };

        const result = isEdit
            ? store.updateProduct(product.id, payload)
            : store.addProduct(payload);

        if (!result.ok) {
            for (const [field, message] of Object.entries(result.errors || {})) {
                const errorEl = form.querySelector(`[data-error="${field}"]`);
                const inputEl = form.elements[field];
                if (errorEl) errorEl.textContent = message;
                if (inputEl) inputEl.classList.add('input-error');
            }
            showToast('Please fix the highlighted product fields.', 'error');
            return;
        }

        closeModal();
        showToast(
            isEdit
                ? `Updated "${result.product.name}".`
                : `Added "${result.product.name}" (${result.product.id}).`,
            'success'
        );
        if (typeof onSaved === 'function') onSaved();
    });

    document.body.appendChild(backdrop);
    backdrop.querySelector('#prod-name')?.focus();
}

function openDeleteConfirmModal(product, onConfirmed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
        <div class="modal-card modal-sm">
            <div class="modal-header">
                <h2 class="modal-title">Delete Product</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close dialog">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <div class="modal-body">
                <p class="confirm-text">
                    Are you sure you want to delete <strong>${escapeHtml(product.name)}</strong>
                    (<span class="font-mono">${escapeHtml(product.sku)}</span>)? This action cannot be undone.
                </p>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" data-close type="button">Cancel</button>
                <button class="btn btn-danger" id="confirm-delete-btn" type="button">Delete Product</button>
            </div>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    backdrop.querySelector('#confirm-delete-btn')?.addEventListener('click', () => {
        const result = store.deleteProduct(product.id);
        closeModal();
        if (result.ok) {
            showToast(`Deleted "${result.product.name}".`, 'success');
            if (typeof onConfirmed === 'function') onConfirmed();
        } else {
            showToast(result.error || 'Could not delete product.', 'error');
        }
    });

    document.body.appendChild(backdrop);
}

export function renderProductsView(container, { onDataChange } = {}) {
    const allProducts = store.getProducts();
    const categories = getProductCategories(allProducts);

    if (uiState.category !== 'all' && !categories.includes(uiState.category)) {
        uiState.category = 'all';
    }

    const categoryOptionsHtml = categories
        .map(
            (cat) =>
                `<option value="${escapeHtml(cat)}" ${uiState.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
        )
        .join('');

    container.innerHTML = `
        <div class="module-header">
            <div class="card-title-group">
                <h2 class="card-title">Product Catalog</h2>
                <p class="card-subtitle">Create, edit, search, filter, and sort your store products</p>
            </div>
            <button class="btn btn-primary" id="add-product-btn" type="button">
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>Add Product</span>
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
                        id="product-search-input"
                        class="input"
                        type="search"
                        placeholder="Search by name, SKU, ID, or category..."
                        value="${escapeHtml(uiState.search)}"
                        aria-label="Search products"
                    >
                </div>

                <div class="filter-group">
                    <select id="product-category-filter" class="select filter-select" aria-label="Filter by category">
                        <option value="all">All Categories</option>
                        ${categoryOptionsHtml}
                    </select>

                    <select id="product-sort-select" class="select filter-select" aria-label="Sort products">
                        <option value="newest" ${uiState.sortBy === 'newest' ? 'selected' : ''}>Sort: Newest</option>
                        <option value="name-asc" ${uiState.sortBy === 'name-asc' ? 'selected' : ''}>Name: A to Z</option>
                        <option value="price-asc" ${uiState.sortBy === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
                        <option value="price-desc" ${uiState.sortBy === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
                        <option value="stock-asc" ${uiState.sortBy === 'stock-asc' ? 'selected' : ''}>Stock: Low to High</option>
                        <option value="stock-desc" ${uiState.sortBy === 'stock-desc' ? 'selected' : ''}>Stock: High to Low</option>
                    </select>
                </div>
            </div>

            <div class="summary-bar">
                <span id="products-summary-text"></span>
            </div>

            <div id="products-table-container" class="card-body"></div>
        </div>
    `;

    const refreshTable = () => {
        const currentCatalog = store.getProducts();
        const filtered = filterAndSortProducts(currentCatalog, uiState);

        const summaryEl = container.querySelector('#products-summary-text');
        if (summaryEl) {
            summaryEl.textContent = `Showing ${filtered.length} of ${currentCatalog.length} products`;
        }

        const tableContainer = container.querySelector('#products-table-container');
        if (!tableContainer) return;

        tableContainer.innerHTML = renderProductsTable(filtered, currentCatalog.length);

        tableContainer.querySelector('#empty-add-product-btn')?.addEventListener('click', () => {
            openProductModal({
                categories: getProductCategories(store.getProducts()),
                onSaved: () => {
                    onDataChange?.();
                    renderProductsView(container, { onDataChange });
                },
            });
        });

        tableContainer.querySelector('#clear-product-filters-btn')?.addEventListener('click', () => {
            uiState.search = '';
            uiState.category = 'all';
            uiState.sortBy = 'newest';
            renderProductsView(container, { onDataChange });
        });

        tableContainer.querySelectorAll('[data-action="edit"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const product = store.getProducts().find((p) => p.id === btn.dataset.id);
                if (!product) return;
                openProductModal({
                    product,
                    categories: getProductCategories(store.getProducts()),
                    onSaved: () => {
                        onDataChange?.();
                        renderProductsView(container, { onDataChange });
                    },
                });
            });
        });

        tableContainer.querySelectorAll('[data-action="delete"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const product = store.getProducts().find((p) => p.id === btn.dataset.id);
                if (!product) return;
                openDeleteConfirmModal(product, () => {
                    onDataChange?.();
                    renderProductsView(container, { onDataChange });
                });
            });
        });
    };

    container.querySelector('#add-product-btn')?.addEventListener('click', () => {
        openProductModal({
            categories: getProductCategories(store.getProducts()),
            onSaved: () => {
                onDataChange?.();
                renderProductsView(container, { onDataChange });
            },
        });
    });

    container.querySelector('#product-search-input')?.addEventListener('input', (e) => {
        uiState.search = e.target.value;
        refreshTable();
    });

    container.querySelector('#product-category-filter')?.addEventListener('change', (e) => {
        uiState.category = e.target.value;
        refreshTable();
    });

    container.querySelector('#product-sort-select')?.addEventListener('change', (e) => {
        uiState.sortBy = e.target.value;
        refreshTable();
    });

    refreshTable();
}
