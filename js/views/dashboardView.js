import { computeDashboardMetrics } from '../analytics.js';
import { escapeHtml, formatCurrency, formatDateTime, formatNumber } from '../utils.js';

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

export function renderDashboardSkeleton(container) {
    container.innerHTML = `
        <div class="skeleton-grid" aria-label="Loading dashboard metrics">
            <div class="skeleton-box"></div>
            <div class="skeleton-box"></div>
            <div class="skeleton-box"></div>
            <div class="skeleton-box"></div>
        </div>
    `;
}

function renderRecentOrdersSection(recentOrders) {
    if (recentOrders.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No orders recorded yet</p>
                <p class="empty-state-desc">Orders placed by customers will appear here with real-time status and totals.</p>
            </div>
        `;
    }

    const rows = recentOrders
        .map((order) => {
            const itemCount = (order.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
            const badgeClass = getOrderStatusBadgeClass(order.status);

            return `
                <tr>
                    <td class="font-mono">${escapeHtml(order.id)}</td>
                    <td>${escapeHtml(order.customerName)}</td>
                    <td>${formatNumber(itemCount)} ${itemCount === 1 ? 'item' : 'items'}</td>
                    <td class="text-right">${formatCurrency(order.total)}</td>
                    <td><span class="badge ${badgeClass}">${escapeHtml(order.status)}</span></td>
                    <td>${escapeHtml(formatDateTime(order.createdAt))}</td>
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
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function renderTopSellingSection(topSellingProducts) {
    if (topSellingProducts.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">No sales data yet</p>
                <p class="empty-state-desc">Top-selling products will be ranked automatically once non-cancelled orders exist.</p>
            </div>
        `;
    }

    const rows = topSellingProducts
        .map(
            (item, index) => `
            <div class="list-row">
                <div class="list-row-main">
                    <span class="rank-pill">${index + 1}</span>
                    <div class="list-row-info">
                        <span class="list-row-title">${escapeHtml(item.name)}</span>
                        <span class="list-row-sub">SKU: ${escapeHtml(item.sku)}</span>
                    </div>
                </div>
                <div class="list-row-right">
                    <span class="list-row-metric">${formatNumber(item.unitsSold)} sold</span>
                    <span class="list-row-sub">${formatCurrency(item.revenue)}</span>
                </div>
            </div>
        `
        )
        .join('');

    return `<div class="list-stack">${rows}</div>`;
}

function renderLowStockSection(lowStockProducts) {
    if (lowStockProducts.length === 0) {
        return `
            <div class="empty-state">
                <p class="empty-state-title">All stock levels healthy</p>
                <p class="empty-state-desc">No products are currently at or below their configured low-stock threshold.</p>
            </div>
        `;
    }

    const rows = lowStockProducts
        .map((product) => {
            const stock = Number(product.stock) || 0;
            const threshold = Number(product.lowStockThreshold) || 0;
            const isOut = stock === 0;
            const badgeClass = isOut ? 'badge-danger' : 'badge-warning';
            const badgeLabel = isOut ? 'Out of Stock' : 'Low Stock';

            return `
                <div class="list-row">
                    <div class="list-row-main">
                        <div class="list-row-info">
                            <span class="list-row-title">${escapeHtml(product.name)}</span>
                            <span class="list-row-sub">SKU: ${escapeHtml(product.sku)} &middot; Threshold: ${formatNumber(threshold)}</span>
                        </div>
                    </div>
                    <div class="list-row-right">
                        <span class="badge ${badgeClass}">${badgeLabel}</span>
                        <span class="list-row-sub">${formatNumber(stock)} left</span>
                    </div>
                </div>
            `;
        })
        .join('');

    return `<div class="list-stack">${rows}</div>`;
}

export function renderDashboardView(container, state, { onNavigate } = {}) {
    const metrics = computeDashboardMetrics(state.products, state.orders);

    container.innerHTML = `
        <section class="kpi-grid" aria-label="Key Performance Indicators">
            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Total Products</span>
                    <div class="kpi-icon accent" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
                            <line x1="7" y1="7" x2="7.01" y2="7"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-value">${formatNumber(metrics.totalProducts)}</div>
                <div class="kpi-meta">${formatNumber(metrics.totalUnits)} total units in stock</div>
            </article>

            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Total Orders</span>
                    <div class="kpi-icon info" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="9" cy="21" r="1"/>
                            <circle cx="20" cy="21" r="1"/>
                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-value">${formatNumber(metrics.totalOrders)}</div>
                <div class="kpi-meta">${formatNumber(metrics.pendingOrdersCount)} pending &middot; ${formatNumber(metrics.cancelledOrdersCount)} cancelled</div>
            </article>

            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Total Revenue</span>
                    <div class="kpi-icon success" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="12" y1="1" x2="12" y2="23"/>
                            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-value">${formatCurrency(metrics.totalRevenue)}</div>
                <div class="kpi-meta">From ${formatNumber(metrics.activeOrdersCount)} non-cancelled orders</div>
            </article>

            <article class="kpi-card">
                <div class="kpi-header">
                    <span class="kpi-label">Low-Stock Products</span>
                    <div class="kpi-icon ${metrics.outOfStockCount > 0 ? 'danger' : 'warning'}" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                            <line x1="12" y1="9" x2="12" y2="13"/>
                            <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-value">${formatNumber(metrics.lowStockCount)}</div>
                <div class="kpi-meta">${formatNumber(metrics.outOfStockCount)} out of stock</div>
            </article>
        </section>

        <section class="dashboard-grid">
            <div class="dashboard-column">
                <div class="card">
                    <div class="card-header">
                        <div class="card-title-group">
                            <h2 class="card-title">Recent Orders</h2>
                            <p class="card-subtitle">Latest 5 customer orders by creation time</p>
                        </div>
                        <button class="btn btn-secondary btn-sm" data-goto="orders" type="button">View All</button>
                    </div>
                    <div class="card-body">
                        ${renderRecentOrdersSection(metrics.recentOrders)}
                    </div>
                </div>
            </div>

            <div class="dashboard-column">
                <div class="card">
                    <div class="card-header">
                        <div class="card-title-group">
                            <h2 class="card-title">Low-Stock Alerts</h2>
                            <p class="card-subtitle">Products at or below threshold</p>
                        </div>
                        <button class="btn btn-secondary btn-sm" data-goto="inventory" type="button">Manage Stock</button>
                    </div>
                    <div class="card-body">
                        ${renderLowStockSection(metrics.lowStockProducts)}
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div class="card-title-group">
                            <h2 class="card-title">Top-Selling Products</h2>
                            <p class="card-subtitle">Ranked by units sold (excluding cancelled orders)</p>
                        </div>
                        <button class="btn btn-secondary btn-sm" data-goto="products" type="button">Catalog</button>
                    </div>
                    <div class="card-body">
                        ${renderTopSellingSection(metrics.topSellingProducts)}
                    </div>
                </div>
            </div>
        </section>
    `;

    if (typeof onNavigate === 'function') {
        container.querySelectorAll('[data-goto]').forEach((btn) => {
            btn.addEventListener('click', () => onNavigate(btn.dataset.goto));
        });
    }

    return metrics;
}
