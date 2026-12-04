/**
 * Pure business logic for Order Management:
 * order validation, stock availability checks, status transitions, and filtering.
 */

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Completed', 'Cancelled'];

export function generateOrderId(existingOrders = []) {
    let maxNum = 5000;
    for (const o of existingOrders) {
        const match = /^ORD-(\d+)$/i.exec(String(o.id || ''));
        if (match) {
            const num = Number(match[1]);
            if (num > maxNum) maxNum = num;
        }
    }
    return `ORD-${maxNum + 1}`;
}

/**
 * Validate order creation payload against current product catalog & stock.
 * Aggregates duplicate product selections so total requested quantity is checked atomically.
 */
export function validateOrderInput({ customerName, customerEmail = '', items = [] }, products = []) {
    const errors = {};
    const name = String(customerName ?? '').trim();
    const email = String(customerEmail ?? '').trim();

    if (!name) {
        errors.customerName = 'Customer name is required.';
    } else if (name.length < 2 || name.length > 80) {
        errors.customerName = 'Customer name must be 2–80 characters.';
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.customerEmail = 'Please enter a valid email address.';
    }

    if (!Array.isArray(items) || items.length === 0) {
        errors.items = 'Please add at least one product to the order.';
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    const aggregated = new Map();

    for (const rawItem of items || []) {
        const productId = String(rawItem?.productId || '').trim();
        const qty = Number(rawItem?.quantity);

        if (!productId) {
            errors.items = 'Every order line must have a selected product.';
            break;
        }
        if (!Number.isInteger(qty) || qty <= 0) {
            errors.items = 'Order quantities must be whole numbers greater than 0.';
            break;
        }

        const product = productMap.get(productId);
        if (!product) {
            errors.items = `Selected product (${productId}) no longer exists.`;
            break;
        }

        const prevQty = aggregated.get(productId) || 0;
        aggregated.set(productId, prevQty + qty);
    }

    const normalizedItems = [];
    let total = 0;

    if (!errors.items) {
        for (const [productId, quantity] of aggregated.entries()) {
            const product = productMap.get(productId);
            const available = Number(product.stock) || 0;
            if (quantity > available) {
                errors.items = `Insufficient stock for "${product.name}" (requested ${quantity}, available ${available}).`;
                break;
            }

            const unitPrice = Number(product.price) || 0;
            total += quantity * unitPrice;
            normalizedItems.push({
                productId: product.id,
                productName: product.name,
                sku: product.sku,
                quantity,
                unitPrice,
            });
        }
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        data: {
            customerName: name,
            customerEmail: email,
            items: normalizedItems,
            total: Math.round(total * 100) / 100,
        },
    };
}

/**
 * Validate order status transitions.
 * Enforces:
 * - Completed orders cannot move back to Pending.
 * - Cancelled orders are terminal (stock already restored).
 */
export function validateOrderStatusTransition(currentStatus, nextStatus) {
    if (!ORDER_STATUSES.includes(nextStatus)) {
        return { valid: false, error: `Invalid order status "${nextStatus}".` };
    }

    if (currentStatus === nextStatus) {
        return { valid: true };
    }

    if (currentStatus === 'Cancelled') {
        return {
            valid: false,
            error: 'Cancelled orders cannot change status after stock has been restored.',
        };
    }

    if (currentStatus === 'Completed' && nextStatus === 'Pending') {
        return {
            valid: false,
            error: 'A completed order cannot be moved back to Pending.',
        };
    }

    return { valid: true };
}

export function filterOrders(orders = [], { search = '', statusFilter = 'all' } = {}) {
    const query = String(search).trim().toLowerCase();

    return [...orders]
        .filter((order) => {
            if (statusFilter !== 'all' && order.status !== statusFilter) {
                return false;
            }
            if (query) {
                const itemsText = (order.items || [])
                    .map((i) => `${i.productName} ${i.sku}`)
                    .join(' ');
                const haystack = `${order.id} ${order.customerName} ${order.customerEmail || ''} ${itemsText}`.toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
