import { store } from '../store.js';
import { escapeHtml, formatDateTime, showToast } from '../utils.js';

const uiState = {
    search: '',
    typeFilter: 'all',
};

function getActivityBadge(type) {
    switch (type) {
        case 'product':
            return '<span class="badge badge-info">Product</span>';
        case 'inventory':
            return '<span class="badge badge-warning">Inventory</span>';
        case 'order':
            return '<span class="badge badge-success">Order</span>';
        default:
            return '<span class="badge badge-neutral">System</span>';
    }
}

export function filterActivities(activities = [], { search = '', typeFilter = 'all' } = {}) {
    const query = String(search).trim().toLowerCase();

    return [...activities]
        .filter((act) => {
            if (typeFilter !== 'all' && act.type !== typeFilter) {
                return false;
            }
            if (query) {
                const haystack = `${act.type || ''} ${act.description || ''}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        })
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

function renderActivityList(activities, totalCount) {
    if (totalCount === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No activity recorded yet</p>
                <p class="empty-state-desc">Actions across products, inventory, and orders will appear here with timestamps.</p>
            </div>
        `;
    }

    if (activities.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No matching activity</p>
                <p class="empty-state-desc">Try clearing your search query or switching the event category filter.</p>
                <button class="btn btn-secondary btn-sm" id="clear-activity-filters-btn" type="button">Clear Filters</button>
            </div>
        `;
    }

    const rows = activities
        .map(
            (act) => `
            <tr>
                <td>${getActivityBadge(act.type)}</td>
                <td>${escapeHtml(act.description)}</td>
                <td class="text-right" style="white-space: nowrap;">${escapeHtml(formatDateTime(act.timestamp))}</td>
            </tr>
        `
        )
        .join('');

    return `
        <div class="table-responsive">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Category</th>
                        <th>Description</th>
                        <th class="text-right">Timestamp</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function openClearLogModal(onConfirmed) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
        <div class="modal-card modal-sm">
            <div class="modal-header">
                <h2 class="modal-title">Clear Activity Log</h2>
                <button class="icon-btn" data-close type="button" aria-label="Close dialog">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            </div>
            <div class="modal-body">
                <p class="confirm-text">
                    Are you sure you want to clear all recorded activity log entries? This action cannot be undone.
                </p>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" data-close type="button">Cancel</button>
                <button class="btn btn-danger" id="confirm-clear-log-btn" type="button">Clear Log</button>
            </div>
        </div>
    `;

    const closeModal = () => backdrop.remove();
    backdrop.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    backdrop.querySelector('#confirm-clear-log-btn')?.addEventListener('click', () => {
        store.clearActivities();
        closeModal();
        showToast('Activity log cleared.', 'success');
        onConfirmed?.();
    });

    document.body.appendChild(backdrop);
}

export function renderActivityView(container) {
    const allCount = store.getActivities().length;

    container.innerHTML = `
        <div class="module-header">
            <div class="card-title-group">
                <h2 class="card-title">System Activity Log</h2>
                <p class="card-subtitle">Audit trail of product, inventory, and order events</p>
            </div>
            <button
                class="btn btn-secondary btn-sm"
                id="clear-activity-log-btn"
                type="button"
                ${allCount === 0 ? 'disabled' : ''}
            >
                Clear Log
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
                        id="activity-search-input"
                        class="input"
                        type="search"
                        placeholder="Search activity descriptions..."
                        value="${escapeHtml(uiState.search)}"
                        aria-label="Search activity log"
                    >
                </div>

                <div class="filter-group">
                    <select id="activity-type-filter" class="select filter-select" aria-label="Filter by event category">
                        <option value="all" ${uiState.typeFilter === 'all' ? 'selected' : ''}>All Events</option>
                        <option value="product" ${uiState.typeFilter === 'product' ? 'selected' : ''}>Products</option>
                        <option value="inventory" ${uiState.typeFilter === 'inventory' ? 'selected' : ''}>Inventory</option>
                        <option value="order" ${uiState.typeFilter === 'order' ? 'selected' : ''}>Orders</option>
                    </select>
                </div>
            </div>

            <div class="summary-bar">
                <span id="activity-summary-text"></span>
            </div>

            <div id="activity-table-container" class="card-body"></div>
        </div>
    `;

    const refreshList = () => {
        const current = store.getActivities();
        const filtered = filterActivities(current, uiState);

        const summaryEl = container.querySelector('#activity-summary-text');
        if (summaryEl) {
            summaryEl.textContent = `Showing ${filtered.length} of ${current.length} events`;
        }

        const tableContainer = container.querySelector('#activity-table-container');
        if (!tableContainer) return;

        tableContainer.innerHTML = renderActivityList(filtered, current.length);

        tableContainer.querySelector('#clear-activity-filters-btn')?.addEventListener('click', () => {
            uiState.search = '';
            uiState.typeFilter = 'all';
            renderActivityView(container);
        });
    };

    container.querySelector('#clear-activity-log-btn')?.addEventListener('click', () => {
        openClearLogModal(() => renderActivityView(container));
    });

    container.querySelector('#activity-search-input')?.addEventListener('input', (e) => {
        uiState.search = e.target.value;
        refreshList();
    });

    container.querySelector('#activity-type-filter')?.addEventListener('change', (e) => {
        uiState.typeFilter = e.target.value;
        refreshList();
    });

    refreshList();
}
