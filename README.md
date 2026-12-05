# StockFlow — Smart Inventory & Order Management System

StockFlow is a client-side internal admin platform for a fictional e-commerce business, built with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** using **LocalStorage** for data persistence.

## Features

- **Dashboard & Analytics**
  - Dynamically calculates Total Products, Total Orders, Total Revenue (excluding cancelled orders), and Low-Stock Products.
  - Displays Recent Orders, Low-Stock & Out-of-Stock Alerts, and Top-Selling Products ranked by units sold.
- **Product Management**
  - Create, edit, and delete products with confirmation before deletion.
  - Live search (by ID, name, SKU, or category), dynamic category filtering, and sorting by newest, name, price, or stock.
  - Field-level validation (required fields, unique SKU, positive price, non-negative integer stock and low-stock threshold).
- **Inventory Management**
  - View current stock levels and quick-adjust (`-1` / `+1`) or apply custom adjustments with reasons.
  - Configure per-product low-stock thresholds and filter by stock status (`Low Stock`, `Out of Stock`, `In Stock`).
  - Maintains a Stock Adjustment History log and strictly prevents negative stock.
- **Order Management**
  - Create multi-item customer orders, view itemized order details, search/filter orders, update statuses, and cancel orders with confirmation.
  - Enforces business rules:
    - Creating an order automatically deducts product stock.
    - Orders are blocked if any requested item lacks sufficient stock.
    - Cancelling an order restores its stock; repeated cancellations of the same order cannot restore stock multiple times.
    - Completed orders cannot be moved back to `Pending`.
- **Activity Log**
  - Tracks product creation/updates/deletions, inventory adjustments, order creation, status changes, and cancellations with descriptions and timestamps.
  - Supports search, category filtering, and clearing the log with confirmation.
- **UI/UX**
  - Responsive layout for desktop, tablet, and mobile devices.
  - Light & Dark mode toggle persisted in `localStorage`.
  - Loading skeletons, empty states, inline validation, and toast notifications.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+ modules)
- **Persistence:** Browser `localStorage` (`stockflow_state_v1`, `stockflow_theme_v1`)
- **Version Control:** Git & GitHub

## Project Structure

```text
StockFlow/
├── index.html                 # Application shell and navigation layout
├── css/
│   └── styles.css             # Responsive design system, light/dark themes, modals, tables
├── js/
│   ├── app.js                 # App initialization, routing, theme & sidebar controls
│   ├── store.js               # Centralized LocalStorage store, seed data, and mutations
│   ├── analytics.js           # Dynamic dashboard KPI and ranking calculations
│   ├── products.js            # Product validation, ID generation, filtering, sorting
│   ├── inventory.js           # Stock status, non-negative validation, inventory filters
│   ├── orders.js              # Order validation, stock checks, status transition rules
│   ├── utils.js               # Formatting, HTML escaping, and toast notifications
│   └── views/
│       ├── dashboardView.js   # Dashboard UI
│       ├── productsView.js    # Product catalog & CRUD modals
│       ├── inventoryView.js   # Stock levels, adjustments & history UI
│       ├── ordersView.js      # Order creation, details & status management UI
│       └── activityView.js    # Activity log UI
├── README.md
└── AI_USAGE.md
```

## Local Setup Instructions

Because StockFlow uses native ES6 modules (`<script type="module">`), serve the project over HTTP rather than opening `index.html` directly via `file://`.

1. **Clone the repository**
   ```bash
   git clone https://github.com/anannasaha76/StockFlow.git
   cd StockFlow
   ```

2. **Start a local static server** (choose any one option):
   - **VS Code Live Server:** Right-click `index.html` and select **Open with Live Server**.
   - **Node.js (`serve`):**
     ```bash
     npx serve .
     ```
   - **Python 3:**
     ```bash
     python -m http.server 5500
     ```

3. **Open in your browser**
   - Visit the local URL printed by your server (e.g., `http://localhost:5500` or `http://localhost:3000`).

4. **Resetting Demo Data (Optional)**
   - On first load, StockFlow seeds `localStorage` with fictional demo products, orders, and activity entries.
   - To reset back to the initial seed state, open Browser DevTools → **Application** → **Local Storage**, delete the `stockflow_state_v1` key, and reload the page.

## Deployment

StockFlow is a zero-build static site and can be deployed directly to **Vercel**, **Netlify**, or **GitHub Pages** with the repository root (`/`) as the publish directory.
