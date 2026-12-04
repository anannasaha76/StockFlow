/**
 * Centralized LocalStorage state management and fictional seed data for StockFlow.
 */

import { generateProductId, validateProductInput } from './products.js';
import { validateStockAdjustment, validateThreshold } from './inventory.js';
import {
    generateOrderId,
    validateOrderInput,
    validateOrderStatusTransition,
} from './orders.js';

const STORAGE_KEY = 'stockflow_state_v1';
const THEME_KEY = 'stockflow_theme_v1';

function createSeedState() {
    const now = Date.now();
    const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

    const products = [
        {
            id: 'PRD-1001',
            name: 'Wireless Ergonomic Mouse',
            sku: 'SF-EL-101',
            category: 'Electronics',
            price: 49.99,
            stock: 42,
            lowStockThreshold: 10,
            createdAt: hoursAgo(240),
            updatedAt: hoursAgo(24),
        },
        {
            id: 'PRD-1002',
            name: 'Mechanical Keyboard TKL',
            sku: 'SF-EL-102',
            category: 'Electronics',
            price: 119.00,
            stock: 6,
            lowStockThreshold: 10,
            createdAt: hoursAgo(220),
            updatedAt: hoursAgo(12),
        },
        {
            id: 'PRD-1003',
            name: 'USB-C 7-in-1 Hub',
            sku: 'SF-AC-201',
            category: 'Accessories',
            price: 34.50,
            stock: 0,
            lowStockThreshold: 8,
            createdAt: hoursAgo(200),
            updatedAt: hoursAgo(6),
        },
        {
            id: 'PRD-1004',
            name: 'Aluminum Laptop Stand',
            sku: 'SF-OF-301',
            category: 'Office',
            price: 59.00,
            stock: 28,
            lowStockThreshold: 8,
            createdAt: hoursAgo(180),
            updatedAt: hoursAgo(48),
        },
        {
            id: 'PRD-1005',
            name: 'Noise-Canceling Headphones',
            sku: 'SF-EL-105',
            category: 'Electronics',
            price: 189.99,
            stock: 4,
            lowStockThreshold: 5,
            createdAt: hoursAgo(160),
            updatedAt: hoursAgo(8),
        },
        {
            id: 'PRD-1006',
            name: 'Desk Mat XL Wool Felt',
            sku: 'SF-OF-304',
            category: 'Office',
            price: 29.95,
            stock: 55,
            lowStockThreshold: 12,
            createdAt: hoursAgo(140),
            updatedAt: hoursAgo(30),
        },
        {
            id: 'PRD-1007',
            name: '27" 4K IPS Monitor',
            sku: 'SF-EL-109',
            category: 'Electronics',
            price: 349.00,
            stock: 11,
            lowStockThreshold: 5,
            createdAt: hoursAgo(120),
            updatedAt: hoursAgo(18),
        },
    ];

    const orders = [
        {
            id: 'ORD-5001',
            customerName: 'Avery Lin',
            customerEmail: 'avery.lin@example.test',
            items: [
                { productId: 'PRD-1001', productName: 'Wireless Ergonomic Mouse', sku: 'SF-EL-101', quantity: 3, unitPrice: 49.99 },
                { productId: 'PRD-1006', productName: 'Desk Mat XL Wool Felt', sku: 'SF-OF-304', quantity: 2, unitPrice: 29.95 },
            ],
            total: 209.87,
            status: 'Completed',
            stockRestored: false,
            createdAt: hoursAgo(72),
            updatedAt: hoursAgo(48),
        },
        {
            id: 'ORD-5002',
            customerName: 'Jordan Patel',
            customerEmail: 'jordan.patel@example.test',
            items: [
                { productId: 'PRD-1007', productName: '27" 4K IPS Monitor', sku: 'SF-EL-109', quantity: 2, unitPrice: 349.00 },
                { productId: 'PRD-1004', productName: 'Aluminum Laptop Stand', sku: 'SF-OF-301', quantity: 1, unitPrice: 59.00 },
            ],
            total: 757.00,
            status: 'Completed',
            stockRestored: false,
            createdAt: hoursAgo(50),
            updatedAt: hoursAgo(30),
        },
        {
            id: 'ORD-5003',
            customerName: 'Samira Hassan',
            customerEmail: 'samira.h@example.test',
            items: [
                { productId: 'PRD-1002', productName: 'Mechanical Keyboard TKL', sku: 'SF-EL-102', quantity: 4, unitPrice: 119.00 },
            ],
            total: 476.00,
            status: 'Shipped',
            stockRestored: false,
            createdAt: hoursAgo(26),
            updatedAt: hoursAgo(14),
        },
        {
            id: 'ORD-5004',
            customerName: 'Mateo Rivera',
            customerEmail: 'mateo.r@example.test',
            items: [
                { productId: 'PRD-1005', productName: 'Noise-Canceling Headphones', sku: 'SF-EL-105', quantity: 2, unitPrice: 189.99 },
                { productId: 'PRD-1001', productName: 'Wireless Ergonomic Mouse', sku: 'SF-EL-101', quantity: 2, unitPrice: 49.99 },
            ],
            total: 479.96,
            status: 'Processing',
            stockRestored: false,
            createdAt: hoursAgo(10),
            updatedAt: hoursAgo(8),
        },
        {
            id: 'ORD-5005',
            customerName: 'Chloe Bennett',
            customerEmail: 'chloe.b@example.test',
            items: [
                { productId: 'PRD-1003', productName: 'USB-C 7-in-1 Hub', sku: 'SF-AC-201', quantity: 5, unitPrice: 34.50 },
            ],
            total: 172.50,
            status: 'Pending',
            stockRestored: false,
            createdAt: hoursAgo(3),
            updatedAt: hoursAgo(3),
        },
        {
            id: 'ORD-5006',
            customerName: 'Noah Takahashi',
            customerEmail: 'noah.t@example.test',
            items: [
                { productId: 'PRD-1002', productName: 'Mechanical Keyboard TKL', sku: 'SF-EL-102', quantity: 1, unitPrice: 119.00 },
            ],
            total: 119.00,
            status: 'Cancelled',
            stockRestored: true,
            createdAt: hoursAgo(40),
            updatedAt: hoursAgo(35),
        },
    ];

    const stockAdjustments = [
        {
            id: 'ADJ-9001',
            productId: 'PRD-1003',
            productName: 'USB-C 7-in-1 Hub',
            sku: 'SF-AC-201',
            delta: -5,
            previousStock: 5,
            newStock: 0,
            reason: 'Order ORD-5005 allocation',
            createdAt: hoursAgo(3),
        },
    ];

    const activities = [
        {
            id: 'ACT-1',
            type: 'order',
            description: 'Order ORD-5005 created for Chloe Bennett ($172.50)',
            timestamp: hoursAgo(3),
        },
        {
            id: 'ACT-2',
            type: 'inventory',
            description: 'USB-C 7-in-1 Hub reached 0 units (Out of Stock)',
            timestamp: hoursAgo(3),
        },
        {
            id: 'ACT-3',
            type: 'order',
            description: 'Order ORD-5004 status updated to Processing',
            timestamp: hoursAgo(8),
        },
    ];

    return { products, orders, stockAdjustments, activities };
}

class Store {
    constructor() {
        this.state = this.load();
    }

    load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                const seed = createSeedState();
                this.save(seed);
                return seed;
            }
            const parsed = JSON.parse(raw);
            return {
                products: Array.isArray(parsed.products) ? parsed.products : [],
                orders: Array.isArray(parsed.orders) ? parsed.orders : [],
                stockAdjustments: Array.isArray(parsed.stockAdjustments) ? parsed.stockAdjustments : [],
                activities: Array.isArray(parsed.activities) ? parsed.activities : [],
            };
        } catch (err) {
            console.error('Failed to load StockFlow state, resetting to seed:', err);
            const seed = createSeedState();
            this.save(seed);
            return seed;
        }
    }

    save(nextState = this.state) {
        this.state = nextState;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    }

    getState() {
        return this.state;
    }

    getProducts() {
        return this.state.products;
    }

    getOrders() {
        return this.state.orders;
    }

    logActivity(type, description) {
        const entry = {
            id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            type,
            description,
            timestamp: new Date().toISOString(),
        };
        this.state.activities.unshift(entry);
    }

    addProduct(input) {
        const validation = validateProductInput(input, this.state.products, null);
        if (!validation.valid) {
            return { ok: false, errors: validation.errors };
        }

        const now = new Date().toISOString();
        const product = {
            id: generateProductId(this.state.products),
            ...validation.data,
            createdAt: now,
            updatedAt: now,
        };

        this.state.products.unshift(product);
        this.logActivity(
            'product',
            `Created product "${product.name}" (SKU: ${product.sku}, Stock: ${product.stock})`
        );
        this.save();
        return { ok: true, product };
    }

    updateProduct(id, input) {
        const index = this.state.products.findIndex((p) => p.id === id);
        if (index === -1) {
            return { ok: false, errors: { form: 'Product not found.' } };
        }

        const existing = this.state.products[index];
        const validation = validateProductInput(input, this.state.products, id);
        if (!validation.valid) {
            return { ok: false, errors: validation.errors };
        }

        const now = new Date().toISOString();
        const updated = {
            ...existing,
            ...validation.data,
            updatedAt: now,
        };

        this.state.products[index] = updated;

        if (existing.stock !== updated.stock) {
            this.state.stockAdjustments.unshift({
                id: `ADJ-${Date.now()}`,
                productId: updated.id,
                productName: updated.name,
                sku: updated.sku,
                delta: updated.stock - existing.stock,
                previousStock: existing.stock,
                newStock: updated.stock,
                reason: 'Updated via Product edit',
                createdAt: now,
            });
        }

        this.logActivity('product', `Updated product "${updated.name}" (${updated.id})`);
        this.save();
        return { ok: true, product: updated };
    }

    deleteProduct(id) {
        const index = this.state.products.findIndex((p) => p.id === id);
        if (index === -1) {
            return { ok: false, error: 'Product not found.' };
        }

        const [removed] = this.state.products.splice(index, 1);
        this.logActivity('product', `Deleted product "${removed.name}" (SKU: ${removed.sku})`);
        this.save();
        return { ok: true, product: removed };
    }

    getStockAdjustments() {
        return this.state.stockAdjustments;
    }

    adjustProductStock(productId, deltaRaw, reasonRaw = '') {
        const product = this.state.products.find((p) => p.id === productId);
        if (!product) {
            return { ok: false, error: 'Product not found.' };
        }

        const check = validateStockAdjustment(product.stock, deltaRaw, reasonRaw);
        if (!check.valid) {
            return { ok: false, error: check.error };
        }

        const now = new Date().toISOString();
        product.stock = check.newStock;
        product.updatedAt = now;

        const adjustment = {
            id: `ADJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            delta: check.delta,
            previousStock: check.previousStock,
            newStock: check.newStock,
            reason: check.reason,
            createdAt: now,
        };

        this.state.stockAdjustments.unshift(adjustment);
        const sign = check.delta > 0 ? `+${check.delta}` : String(check.delta);
        this.logActivity(
            'inventory',
            `Adjusted stock for "${product.name}" (${sign}): ${check.previousStock} -> ${check.newStock} (${check.reason})`
        );
        this.save();
        return { ok: true, product, adjustment };
    }

    updateLowStockThreshold(productId, thresholdRaw) {
        const product = this.state.products.find((p) => p.id === productId);
        if (!product) {
            return { ok: false, error: 'Product not found.' };
        }

        const check = validateThreshold(thresholdRaw);
        if (!check.valid) {
            return { ok: false, error: check.error };
        }

        const previous = Number(product.lowStockThreshold) || 0;
        if (previous === check.threshold) {
            return { ok: true, product };
        }

        product.lowStockThreshold = check.threshold;
        product.updatedAt = new Date().toISOString();
        this.logActivity(
            'inventory',
            `Updated low-stock threshold for "${product.name}" from ${previous} to ${check.threshold}`
        );
        this.save();
        return { ok: true, product };
    }

    createOrder(input) {
        const validation = validateOrderInput(input, this.state.products);
        if (!validation.valid) {
            return { ok: false, errors: validation.errors };
        }

        const now = new Date().toISOString();
        const orderId = generateOrderId(this.state.orders);
        const { customerName, customerEmail, items, total } = validation.data;

        // Deduct stock atomically after all items passed validation
        for (const item of items) {
            const product = this.state.products.find((p) => p.id === item.productId);
            if (!product) continue;

            const previousStock = Number(product.stock) || 0;
            const newStock = previousStock - item.quantity;
            product.stock = newStock;
            product.updatedAt = now;

            this.state.stockAdjustments.unshift({
                id: `ADJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                productId: product.id,
                productName: product.name,
                sku: product.sku,
                delta: -item.quantity,
                previousStock,
                newStock,
                reason: `Order ${orderId} created`,
                createdAt: now,
            });
        }

        const order = {
            id: orderId,
            customerName,
            customerEmail,
            items,
            total,
            status: 'Pending',
            stockRestored: false,
            createdAt: now,
            updatedAt: now,
        };

        this.state.orders.unshift(order);
        this.logActivity(
            'order',
            `Created order ${order.id} for ${order.customerName} ($${order.total.toFixed(2)})`
        );
        this.save();
        return { ok: true, order };
    }

    updateOrderStatus(orderId, nextStatus) {
        const order = this.state.orders.find((o) => o.id === orderId);
        if (!order) {
            return { ok: false, error: 'Order not found.' };
        }

        const check = validateOrderStatusTransition(order.status, nextStatus);
        if (!check.valid) {
            return { ok: false, error: check.error };
        }

        if (order.status === nextStatus) {
            return { ok: true, order };
        }

        if (nextStatus === 'Cancelled') {
            return this.cancelOrder(orderId);
        }

        const previousStatus = order.status;
        order.status = nextStatus;
        order.updatedAt = new Date().toISOString();

        this.logActivity(
            'order',
            `Order ${order.id} status changed from ${previousStatus} to ${nextStatus}`
        );
        this.save();
        return { ok: true, order };
    }

    cancelOrder(orderId) {
        const order = this.state.orders.find((o) => o.id === orderId);
        if (!order) {
            return { ok: false, error: 'Order not found.' };
        }

        // Idempotency guard: never restore stock twice
        if (order.status === 'Cancelled' || order.stockRestored === true) {
            return { ok: false, error: `Order ${order.id} is already cancelled.` };
        }

        const now = new Date().toISOString();

        for (const item of order.items || []) {
            const product = this.state.products.find((p) => p.id === item.productId);
            if (!product) continue;

            const previousStock = Number(product.stock) || 0;
            const qty = Math.max(0, Number(item.quantity) || 0);
            const newStock = previousStock + qty;
            product.stock = newStock;
            product.updatedAt = now;

            this.state.stockAdjustments.unshift({
                id: `ADJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                productId: product.id,
                productName: product.name,
                sku: product.sku,
                delta: qty,
                previousStock,
                newStock,
                reason: `Order ${order.id} cancelled (stock restored)`,
                createdAt: now,
            });
        }

        order.status = 'Cancelled';
        order.stockRestored = true;
        order.updatedAt = now;

        this.logActivity(
            'order',
            `Cancelled order ${order.id} for ${order.customerName} and restored stock`
        );
        this.save();
        return { ok: true, order };
    }

    getActivities() {
        return this.state.activities;
    }

    clearActivities() {
        this.state.activities = [];
        this.save();
        return { ok: true };
    }

    getTheme() {
        return localStorage.getItem(THEME_KEY) || 'light';
    }

    setTheme(theme) {
        localStorage.setItem(THEME_KEY, theme);
    }
}

export const store = new Store();
