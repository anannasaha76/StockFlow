/**
 * Pure business logic for Product Management:
 * validation, unique ID generation, filtering, and sorting.
 */

/**
 * Generate a unique product ID like PRD-1008.
 * @param {Array} existingProducts
 * @returns {string}
 */
export function generateProductId(existingProducts = []) {
    let maxNum = 1000;
    for (const p of existingProducts) {
        const match = /^PRD-(\d+)$/i.exec(String(p.id || ''));
        if (match) {
            const num = Number(match[1]);
            if (num > maxNum) maxNum = num;
        }
    }
    return `PRD-${maxNum + 1}`;
}

/**
 * Validate product form input.
 * Returns { valid, errors, data } where errors maps field names to messages.
 * @param {Object} input
 * @param {Array} existingProducts
 * @param {string|null} editingId
 */
export function validateProductInput(input, existingProducts = [], editingId = null) {
    const errors = {};

    const name = String(input.name ?? '').trim();
    const sku = String(input.sku ?? '').trim().toUpperCase();
    const category = String(input.category ?? '').trim();
    const priceRaw = input.price;
    const stockRaw = input.stock;
    const thresholdRaw = input.lowStockThreshold;

    if (!name) {
        errors.name = 'Product name is required.';
    } else if (name.length < 2 || name.length > 100) {
        errors.name = 'Name must be between 2 and 100 characters.';
    }

    if (!sku) {
        errors.sku = 'SKU is required.';
    } else if (!/^[A-Z0-9_-]{3,32}$/.test(sku)) {
        errors.sku = 'SKU must be 3–32 chars (letters, numbers, - or _).';
    } else {
        const duplicate = existingProducts.find(
            (p) => p.id !== editingId && String(p.sku || '').trim().toUpperCase() === sku
        );
        if (duplicate) {
            errors.sku = `SKU "${sku}" is already used by ${duplicate.name}.`;
        }
    }

    if (!category) {
        errors.category = 'Category is required.';
    } else if (category.length > 50) {
        errors.category = 'Category must be 50 characters or fewer.';
    }

    const price = Number(priceRaw);
    if (priceRaw === '' || priceRaw === null || priceRaw === undefined || !Number.isFinite(price) || price <= 0) {
        errors.price = 'Price must be a valid number greater than 0.';
    }

    const stock = Number(stockRaw);
    if (
        stockRaw === '' ||
        stockRaw === null ||
        stockRaw === undefined ||
        !Number.isInteger(stock) ||
        stock < 0
    ) {
        errors.stock = 'Stock quantity must be a whole number (0 or greater).';
    }

    const lowStockThreshold = Number(thresholdRaw);
    if (
        thresholdRaw === '' ||
        thresholdRaw === null ||
        thresholdRaw === undefined ||
        !Number.isInteger(lowStockThreshold) ||
        lowStockThreshold < 0
    ) {
        errors.lowStockThreshold = 'Low-stock threshold must be a whole number (0 or greater).';
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        data: {
            name,
            sku,
            category,
            price: Math.round(price * 100) / 100,
            stock,
            lowStockThreshold,
        },
    };
}

/**
 * Extract sorted unique categories from products list.
 * @param {Array} products
 * @returns {string[]}
 */
export function getProductCategories(products = []) {
    const set = new Set();
    for (const p of products) {
        const cat = String(p.category || '').trim();
        if (cat) set.add(cat);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Filter and sort products by search query, category, and sort key.
 * @param {Array} products
 * @param {Object} filters
 */
export function filterAndSortProducts(
    products = [],
    { search = '', category = 'all', sortBy = 'newest' } = {}
) {
    const query = String(search).trim().toLowerCase();

    const filtered = products.filter((p) => {
        if (category !== 'all' && p.category !== category) {
            return false;
        }
        if (query) {
            const haystack = `${p.id} ${p.name} ${p.sku} ${p.category}`.toLowerCase();
            if (!haystack.includes(query)) return false;
        }
        return true;
    });

    return [...filtered].sort((a, b) => {
        switch (sortBy) {
            case 'price-asc':
                return a.price - b.price;
            case 'price-desc':
                return b.price - a.price;
            case 'stock-asc':
                return a.stock - b.stock;
            case 'stock-desc':
                return b.stock - a.stock;
            case 'name-asc':
                return a.name.localeCompare(b.name);
            case 'newest':
            default:
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
    });
}
