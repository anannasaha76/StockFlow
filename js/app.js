import { store } from './store.js';
import { computeDashboardMetrics } from './analytics.js';
import { renderDashboardSkeleton, renderDashboardView } from './views/dashboardView.js';
import { renderProductsView } from './views/productsView.js';
import { renderInventoryView } from './views/inventoryView.js';
import { renderOrdersView } from './views/ordersView.js';
import { renderActivityView } from './views/activityView.js';
import { showToast } from './utils.js';

const VIEW_META = {
    dashboard: {
        title: 'Dashboard',
        subtitle: 'Real-time store overview and inventory health',
    },
    products: {
        title: 'Products',
        subtitle: 'Manage catalog, pricing, SKUs, and categories',
    },
    inventory: {
        title: 'Inventory',
        subtitle: 'Monitor stock levels, thresholds, and adjustments',
    },
    orders: {
        title: 'Orders',
        subtitle: 'Create, track, and fulfill customer orders',
    },
    activity: {
        title: 'Activity Log',
        subtitle: 'Audit trail of product, inventory, and order events',
    },
};

let currentView = 'dashboard';

function updateSidebarBadges() {
    const badge = document.getElementById('nav-low-stock-badge');
    if (!badge) return;

    const { lowStockCount } = computeDashboardMetrics(store.getProducts(), store.getOrders());
    badge.textContent = String(lowStockCount);
    badge.classList.toggle('hidden', lowStockCount === 0);
}

function renderPlaceholderView(container, viewKey) {
    const meta = VIEW_META[viewKey] || { title: 'Module', subtitle: '' };
    container.innerHTML = `
        <div class="card">
            <div class="card-body-padded">
                <div class="empty-state">
                    <p class="empty-state-title">${meta.title} Module</p>
                    <p class="empty-state-desc">This module is ready to be implemented next. Your Dashboard is live and dynamically tracking LocalStorage data.</p>
                    <button class="btn btn-primary btn-sm" id="back-to-dashboard" type="button">Back to Dashboard</button>
                </div>
            </div>
        </div>
    `;
    document.getElementById('back-to-dashboard')?.addEventListener('click', () => navigateTo('dashboard'));
}

function navigateTo(viewKey, { showLoading = false } = {}) {
    currentView = VIEW_META[viewKey] ? viewKey : 'dashboard';

    document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.view === currentView);
    });

    const meta = VIEW_META[currentView];
    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.subtitle;

    const refreshBtn = document.getElementById('refresh-dashboard-btn');
    if (refreshBtn) {
        refreshBtn.classList.toggle('hidden', currentView !== 'dashboard');
    }

    closeMobileSidebar();

    const container = document.getElementById('app-content');
    if (!container) return;

    const renderCurrent = () => {
        const state = store.load();
        updateSidebarBadges();

        if (currentView === 'dashboard') {
            renderDashboardView(container, state, { onNavigate: navigateTo });
        } else if (currentView === 'products') {
            renderProductsView(container, { onDataChange: updateSidebarBadges });
        } else if (currentView === 'inventory') {
            renderInventoryView(container, { onDataChange: updateSidebarBadges });
        } else if (currentView === 'orders') {
            renderOrdersView(container, { onDataChange: updateSidebarBadges });
        } else if (currentView === 'activity') {
            renderActivityView(container);
        } else {
            renderPlaceholderView(container, currentView);
        }
    };

    if (showLoading && currentView === 'dashboard') {
        renderDashboardSkeleton(container);
        setTimeout(renderCurrent, 180);
    } else {
        renderCurrent();
    }
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    store.setTheme(theme);
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
}

function openMobileSidebar() {
    document.getElementById('sidebar')?.classList.add('open');
    document.getElementById('sidebar-backdrop')?.classList.add('open');
}

function closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('open');
}

function init() {
    applyTheme(store.getTheme());

    document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.addEventListener('click', () => navigateTo(btn.dataset.view));
    });

    document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
    document.getElementById('menu-toggle')?.addEventListener('click', openMobileSidebar);
    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

    document.getElementById('refresh-dashboard-btn')?.addEventListener('click', () => {
        navigateTo('dashboard', { showLoading: true });
        showToast('Dashboard metrics recalculated.', 'success');
    });

    navigateTo('dashboard', { showLoading: true });
}

document.addEventListener('DOMContentLoaded', init);
