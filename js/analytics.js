/**
 * Dynamic business analytics calculations for the StockFlow Dashboard.
 * All metrics are derived directly from current application state (products & orders).
 */

/**
 * Compute all dashboard KPIs and summary lists.
 * @param {Array} products
 * @param {Array} orders
 * @param {Object} [options]
 * @param {number} [options.recentLimit=5]
 * @param {number} [options.topLimit=5]
 */
export function computeDashboardMetrics(products = [], orders = [], { recentLimit = 5, topLimit = 5 } = {}) {
    const safeProducts = Array.isArray(products) ? products : [];
    const safeOrders = Array.isArray(orders) ? orders : [];

    // 1. Total products & total inventory units
    const totalProducts = safeProducts.length;
    const totalUnits = safeProducts.reduce((sum, p) => sum + Math.max(0, Number(p.stock) || 0), 0);

    // 2. Total orders & status breakdown
    const totalOrders = safeOrders.length;
    const nonCancelledOrders = safeOrders.filter((o) => o.status !== 'Cancelled');
    const cancelledOrdersCount = totalOrders - nonCancelledOrders.length;
    const pendingOrdersCount = nonCancelledOrders.filter((o) => o.status === 'Pending').length;

    // 3. Total revenue (excludes Cancelled orders)
    const totalRevenue = nonCancelledOrders.reduce((sum, order) => {
        if (typeof order.total === 'number' && !Number.isNaN(order.total)) {
            return sum + order.total;
        }
        const itemsTotal = (order.items || []).reduce(
            (itemSum, item) => itemSum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
            0
        );
        return sum + itemsTotal;
    }, 0);

    // 4. Low-stock products (stock <= lowStockThreshold), sorted most urgent first
    const lowStockProducts = safeProducts
        .filter((p) => (Number(p.stock) || 0) <= (Number(p.lowStockThreshold) || 0))
        .sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));

    const outOfStockCount = lowStockProducts.filter((p) => (Number(p.stock) || 0) === 0).length;

    // 5. Recent orders (newest first)
    const recentOrders = [...safeOrders]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, recentLimit);

    // 6. Top-selling products (aggregated from non-cancelled orders)
    const productLookup = new Map(safeProducts.map((p) => [p.id, p]));
    const salesMap = new Map();

    for (const order of nonCancelledOrders) {
        for (const item of order.items || []) {
            const qty = Number(item.quantity) || 0;
            const unitPrice = Number(item.unitPrice) || 0;
            if (qty <= 0) continue;

            const existing = salesMap.get(item.productId);
            const catalogProduct = productLookup.get(item.productId);

            if (existing) {
                existing.unitsSold += qty;
                existing.revenue += qty * unitPrice;
            } else {
                salesMap.set(item.productId, {
                    productId: item.productId,
                    name: catalogProduct?.name || item.productName || 'Unknown Product',
                    sku: catalogProduct?.sku || item.sku || '—',
                    currentStock: catalogProduct ? Number(catalogProduct.stock) || 0 : null,
                    unitsSold: qty,
                    revenue: qty * unitPrice,
                });
            }
        }
    }

    const topSellingProducts = Array.from(salesMap.values())
        .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
        .slice(0, topLimit);

    return {
        totalProducts,
        totalUnits,
        totalOrders,
        activeOrdersCount: nonCancelledOrders.length,
        cancelledOrdersCount,
        pendingOrdersCount,
        totalRevenue,
        lowStockProducts,
        lowStockCount: lowStockProducts.length,
        outOfStockCount,
        recentOrders,
        topSellingProducts,
    };
}
