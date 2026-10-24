/**
 * Frontend Logic for NovaStore E-Commerce Persistent API (Lab 7 Part 2)
 * Author: Roman Fatima (241878)
 */

const API_BASE = "";

let productsCache = [];
let cartCache = { items: [], itemCount: 0, summary: { subtotal: 0, shipping: 0, tax: 0, grandTotal: 0 } };
let ordersCache = [];

document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  setupApiTesterControls();
  refreshAll();
});

function setupTabs() {
  const tabs = document.querySelectorAll(".tab-btn");
  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      switchTab(btn.getAttribute("data-tab"));
    });
  });
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach(t => {
    t.classList.toggle("active", t.getAttribute("data-tab") === tabId);
  });
  document.querySelectorAll(".tab-content").forEach(c => {
    c.classList.toggle("active", c.id === tabId);
  });
}

async function refreshAll() {
  await Promise.all([
    loadProducts(),
    loadCart(),
    loadOrders(),
    loadStats()
  ]);
}

async function loadStats() {
  try {
    const res = await fetch(`${API_BASE}/api/stats`);
    const json = await res.json();
    if (json.success) {
      document.getElementById("count-products").textContent = json.data.totalProducts;
      document.getElementById("count-orders").textContent = json.data.totalOrders;
      document.getElementById("stat-revenue").textContent = `$${json.data.totalRevenue}`;
    }
  } catch (err) {
    console.error("Error loading stats:", err);
  }
}

// -------------------------------------------------------------
// 1. PRODUCTS CATALOG
// -------------------------------------------------------------
async function loadProducts() {
  try {
    const res = await fetch(`${API_BASE}/api/products`);
    const json = await res.json();
    productsCache = json.data || [];
    renderProducts(productsCache);
  } catch (err) {
    console.error("Error loading products:", err);
  }
}

function renderProducts(list) {
  const grid = document.getElementById("products-grid");
  if (!list.length) {
    grid.innerHTML = `<div style="grid-column: 1/-1; padding: 3rem; text-align: center; color: var(--text-muted);">No products match your filter.</div>`;
    return;
  }

  grid.innerHTML = list.map(p => `
    <div class="product-card">
      <div class="product-thumb-wrapper">
        <img class="product-thumb" src="${p.image}" alt="${escapeHtml(p.name)}" onerror="this.src='https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=700&q=80'">
        ${p.badge ? `<span class="product-badge">${escapeHtml(p.badge)}</span>` : ""}
      </div>
      <div class="product-body">
        <span class="product-category-tag">${escapeHtml(p.categoryLabel || p.category)}</span>
        <h3 class="product-title">${escapeHtml(p.name)}</h3>
        <p class="product-desc">${escapeHtml(p.description)}</p>
        <div class="product-price-row">
          <span class="product-price">$${p.price}</span>
          ${p.oldPrice ? `<span class="product-old-price">$${p.oldPrice}</span>` : ""}
        </div>
        <div class="product-actions">
          <button class="btn btn-primary btn-sm" onclick="addToCart(${p.id})">🛒 Add to Cart</button>
          <button class="btn btn-edit btn-sm" onclick="editProduct(${p.id})">Edit</button>
          <button class="btn btn-delete btn-sm" onclick="deleteProduct(${p.id})">🗑️</button>
        </div>
      </div>
    </div>
  `).join("");
}

function filterCatalog() {
  const category = document.getElementById("catalog-category-filter").value;
  const search = document.getElementById("catalog-search").value.toLowerCase();

  let filtered = [...productsCache];
  if (category !== "all") {
    filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    filtered = filtered.filter(p => p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search));
  }
  renderProducts(filtered);
}

function openProductModal(data = null) {
  document.getElementById("product-form").reset();
  if (data) {
    document.getElementById("product-modal-title").textContent = "Edit Product";
    document.getElementById("product-id").value = data.id;
    document.getElementById("product-name").value = data.name;
    document.getElementById("product-category").value = data.category;
    document.getElementById("product-price").value = data.price;
    document.getElementById("product-oldprice").value = data.oldPrice || "";
    document.getElementById("product-badge").value = data.badge || "";
    document.getElementById("product-image").value = data.image || "";
    document.getElementById("product-desc").value = data.description || "";
  } else {
    document.getElementById("product-modal-title").textContent = "Add New Product";
    document.getElementById("product-id").value = "";
  }
  document.getElementById("product-modal").classList.add("open");
}

function editProduct(id) {
  const item = productsCache.find(p => p.id === id);
  if (item) openProductModal(item);
}

async function saveProduct(e) {
  e.preventDefault();
  const id = document.getElementById("product-id").value;
  const payload = {
    name: document.getElementById("product-name").value,
    category: document.getElementById("product-category").value,
    price: Number(document.getElementById("product-price").value),
    oldPrice: document.getElementById("product-oldprice").value ? Number(document.getElementById("product-oldprice").value) : null,
    badge: document.getElementById("product-badge").value,
    image: document.getElementById("product-image").value,
    description: document.getElementById("product-desc").value
  };

  const method = id ? "PUT" : "POST";
  const url = id ? `${API_BASE}/api/products/${id}` : `${API_BASE}/api/products`;

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed to save product");
    closeModals();
    await refreshAll();
  } catch (err) {
    alert("Error saving product: " + err.message);
  }
}

async function deleteProduct(id) {
  if (!confirm(`Delete product #${id} permanently from disk?`)) return;
  try {
    const res = await fetch(`${API_BASE}/api/products/${id}`, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    await refreshAll();
  } catch (err) {
    alert("Error: " + err.message);
  }
}

// -------------------------------------------------------------
// 2. PERSISTENT CART & CHECKOUT
// -------------------------------------------------------------
async function loadCart() {
  try {
    const res = await fetch(`${API_BASE}/api/cart`);
    const json = await res.json();
    cartCache = json;
    renderCart();
  } catch (err) {
    console.error("Error loading cart:", err);
  }
}

function renderCart() {
  document.getElementById("header-cart-count").textContent = cartCache.itemCount || 0;
  document.getElementById("summary-subtotal").textContent = `$${cartCache.summary.subtotal.toFixed(2)}`;
  document.getElementById("summary-shipping").textContent = `$${cartCache.summary.shipping.toFixed(2)}`;
  document.getElementById("summary-tax").textContent = `$${cartCache.summary.tax.toFixed(2)}`;
  document.getElementById("summary-total").textContent = `$${cartCache.summary.grandTotal.toFixed(2)}`;

  const container = document.getElementById("cart-items-list");
  if (!cartCache.items || !cartCache.items.length) {
    container.innerHTML = `<div style="padding: 2.5rem; text-align: center; color: var(--text-muted); background: white; border: 1px dashed var(--border); border-radius: var(--radius);">
      🛒 Your shopping cart is empty.<br><br>
      <button class="btn btn-primary btn-sm" onclick="switchTab('tab-catalog')">Browse Products</button>
    </div>`;
    return;
  }

  container.innerHTML = cartCache.items.map(item => `
    <div class="cart-item-row" style="background:white; border-radius: 8px; margin-bottom: 0.5rem; border: 1px solid var(--border);">
      <img class="cart-item-thumb" src="${item.image}" onerror="this.src='https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=150&q=80'">
      <div class="cart-item-info">
        <div class="cart-item-name">${escapeHtml(item.name)}</div>
        <div class="cart-item-price">$${item.price} each · <strong>Total: $${item.total.toFixed(2)}</strong></div>
      </div>
      <div class="cart-qty-ctrl">
        <button class="qty-btn" onclick="updateCartQty(${item.productId}, ${item.quantity - 1})">-</button>
        <span style="font-weight: 700; width: 24px; text-align: center;">${item.quantity}</span>
        <button class="qty-btn" onclick="updateCartQty(${item.productId}, ${item.quantity + 1})">+</button>
      </div>
      <button class="btn btn-delete btn-sm" onclick="removeCartItem(${item.productId})">✕</button>
    </div>
  `).join("");
}

async function addToCart(productId) {
  try {
    const res = await fetch(`${API_BASE}/api/cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity: 1 })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    cartCache = result;
    renderCart();
    alert("Item added to cart (persisted to disk)!");
  } catch (err) {
    alert("Error: " + err.message);
  }
}

async function updateCartQty(productId, quantity) {
  try {
    const res = await fetch(`${API_BASE}/api/cart/${productId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    cartCache = result;
    renderCart();
  } catch (err) {
    alert("Error: " + err.message);
  }
}

async function removeCartItem(productId) {
  try {
    const res = await fetch(`${API_BASE}/api/cart/${productId}`, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    cartCache = result;
    renderCart();
  } catch (err) {
    alert("Error: " + err.message);
  }
}

async function clearCart() {
  if (!confirm("Clear your entire cart?")) return;
  try {
    const res = await fetch(`${API_BASE}/api/cart`, { method: "DELETE" });
    const result = await res.json();
    cartCache = { items: [], itemCount: 0, summary: { subtotal: 0, shipping: 0, tax: 0, grandTotal: 0 } };
    renderCart();
  } catch (err) {
    alert("Error: " + err.message);
  }
}

// -------------------------------------------------------------
// 3. PERSISTENT ORDERS
// -------------------------------------------------------------
async function loadOrders() {
  try {
    const res = await fetch(`${API_BASE}/api/orders`);
    const json = await res.json();
    ordersCache = json.data || [];
    renderOrders(ordersCache);
  } catch (err) {
    console.error("Error loading orders:", err);
  }
}

function renderOrders(list) {
  const tbody = document.getElementById("orders-tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding: 2.5rem;">No orders placed yet. Add products to cart and checkout!</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(o => {
    let badgeClass = "badge-processing";
    if (o.status === "Delivered") badgeClass = "badge-delivered";
    if (o.status === "Cancelled") badgeClass = "badge-cancelled";
    if (o.status === "Shipped") badgeClass = "badge-shipped";

    const dateStr = o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "-";
    const itemsCount = (o.items || []).reduce((acc, i) => acc + i.quantity, 0);

    return `
      <tr>
        <td><code>${o.id}</code></td>
        <td>
          <strong>${escapeHtml(o.customer.name)}</strong><br>
          <small class="text-muted">${escapeHtml(o.customer.address)}</small>
        </td>
        <td>${dateStr}</td>
        <td>${itemsCount} items</td>
        <td><strong>$${(o.summary?.grandTotal || 0).toFixed(2)}</strong></td>
        <td><small>${escapeHtml(o.paymentMethod)}</small></td>
        <td>
          <select class="badge ${badgeClass}" onchange="changeOrderStatus('${o.id}', this.value)" style="border:none; cursor:pointer;">
            <option value="Processing" ${o.status === 'Processing' ? 'selected' : ''}>Processing</option>
            <option value="Shipped" ${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
            <option value="Cancelled" ${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td class="text-right">
          <button class="btn btn-delete btn-sm" onclick="cancelOrder('${o.id}')">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

async function submitOrder(e) {
  e.preventDefault();
  if (!cartCache.items || !cartCache.items.length) {
    alert("Please add items to your cart first!");
    return;
  }

  const payload = {
    customer: {
      name: document.getElementById("order-name").value,
      email: document.getElementById("order-email").value,
      address: document.getElementById("order-address").value
    },
    paymentMethod: document.getElementById("order-payment").value
  };

  try {
    const res = await fetch(`${API_BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed to place order");

    alert(`Order ${result.data.id} placed successfully and written to disk (orders.json)!`);
    await refreshAll();
    switchTab("tab-orders");
  } catch (err) {
    alert("Error placing order: " + err.message);
  }
}

async function changeOrderStatus(orderId, newStatus) {
  try {
    const res = await fetch(`${API_BASE}/api/orders/${orderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    await refreshAll();
  } catch (err) {
    alert("Error updating order: " + err.message);
  }
}

async function cancelOrder(orderId) {
  if (!confirm(`Delete order ${orderId} permanently from disk?`)) return;
  try {
    const res = await fetch(`${API_BASE}/api/orders/${orderId}`, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    await refreshAll();
  } catch (err) {
    alert("Error: " + err.message);
  }
}

// -------------------------------------------------------------
// HELPERS & MODALS
// -------------------------------------------------------------
function closeModals() {
  document.querySelectorAll(".modal-overlay").forEach(m => m.classList.remove("open"));
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// -------------------------------------------------------------
// REST API INSPECTOR
// -------------------------------------------------------------
function setupApiTesterControls() {
  const methodSelect = document.getElementById("api-method");
  const bodyWrapper = document.getElementById("api-body-wrapper");
  methodSelect.addEventListener("change", () => {
    const m = methodSelect.value;
    bodyWrapper.style.display = (m === "POST" || m === "PUT") ? "block" : "none";
  });
}

async function executeApiTest() {
  const method = document.getElementById("api-method").value;
  const path = document.getElementById("api-path").value;
  const statusSpan = document.getElementById("api-res-status");
  const timeSpan = document.getElementById("api-res-time");
  const codePre = document.getElementById("api-response-code");

  statusSpan.textContent = "Loading...";
  const startTime = performance.now();

  try {
    const options = { method, headers: {} };
    if (method === "POST" || method === "PUT") {
      options.headers["Content-Type"] = "application/json";
      options.body = document.getElementById("api-req-body").value;
    }

    const res = await fetch(path, options);
    const duration = Math.round(performance.now() - startTime);
    const data = await res.json();

    statusSpan.textContent = `${res.status} ${res.statusText || ""}`;
    statusSpan.style.color = res.ok ? "#4ade80" : "#f87171";
    timeSpan.textContent = `${duration} ms`;
    codePre.textContent = JSON.stringify(data, null, 2);
    
    if (method !== "GET") refreshAll();
  } catch (err) {
    statusSpan.textContent = "Error";
    statusSpan.style.color = "#f87171";
    codePre.textContent = `// Request failed:\n${err.message}`;
  }
}
