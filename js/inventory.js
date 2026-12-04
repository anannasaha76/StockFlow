/**
 * Pure business logic for Inventory Management:
 * stock status classification, filtering, and non-negative validation.
 */

export function getStockStatus(product) {
    const stock = Number(product?.stock) || 0;
    const threshold = Number(product?.lowStockThreshold) || 0;
    if (stock <= 0) return 'out';
    if (stock <= threshold) return 'low';
    return 'healthy';
}

export function computeInventorySummary(products = []) {
    const list = Array.isArray(products) ? products : [];
    let totalUnits = 0;
    let outOfStockCount = 0;
    let lowStockCount = 0;
    let healthyCount = 0;

    for (const p of list) {
        const stock = Math.max(0, Number(p.stock) || 0);
        totalUnits += stock;
        const status = getStockStatus(p);
        if (status === 'out') outOfStockCount += 1;
        else if (status === 'low') lowStockCount += 1;
        else healthyCount += 1;
    }

    return {
        totalSkus: list.length,
        totalUnits,
        outOfStockCount,
        lowStockCount,
        attentionCount: outOfStockCount + lowStockCount,
        healthyCount,
    };
}

export function filterInventory(products = [], { search = '', statusFilter = 'all' } = {}) {
    const query = String(search).trim().toLowerCase();

    return products
        .filter((p) => {
            const status = getStockStatus(p);
            if (statusFilter === 'attention' && status === 'healthy') return false;
            if (statusFilter === 'low' && status !== 'low') return false;
            if (statusFilter === 'out' && status !== 'out') return false;
            if (statusFilter === 'healthy' && status !== 'healthy') return false;

            if (query) {
                const haystack = `${p.id} ${p.name} ${p.sku} ${p.category}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        })
        .sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
}

export function validateStockAdjustment(currentStock, deltaRaw, reasonRaw = '') {
    const stock = Number(currentStock);
    const delta = Number(deltaRaw);
    const reason = String(reasonRaw ?? '').trim() || 'Manual stock adjustment';

    if (!Number.isInteger(delta) || delta === 0) {
        return { valid: false, error: 'Adjustment quantity must be a non-zero whole number.' };
    }

    const newStock = stock + delta;
    if (newStock < 0) {
        return {
            valid: false,
            error: `Insufficient stock: cannot reduce by ${Math.abs(delta)} when only ${stock} in stock.`,
        };
    }

    return {
        valid: true,
        delta,
        previousStock: stock,
        newStock,
        reason,
    };
}

export function validateThreshold(thresholdRaw) {
    const threshold = Number(thresholdRaw);
    if (
        thresholdRaw === '' ||
        thresholdRaw === null ||
        thresholdRaw === undefined ||
        !Number.isInteger(threshold) ||
        threshold < 0
    ) {
        return { valid: false, error: 'Low-stock threshold must be a whole number (0 or greater).' };
    }
    return { valid: true, threshold };
}
