/**
 * ============================================================================
 * Lab Task 07 (Part 2) - E-Commerce Store Persistent REST API Server
 * Student: Roman Fatima (Roll No: 241878) - BSCS 5A - Air University
 * ============================================================================
 * Built using Node.js Native HTTP module and persistent JSON file database.
 * Store name: NovaStore (assigned in Lab 3 / Lab 2 Task 6)
 * 
 * Available Endpoints:
 *   PRODUCTS (Persistent CRUD):
 *     - GET    /api/products           (List all, filter by category, search, price, sort)
 *     - GET    /api/products/:id       (Get single product)
 *     - POST   /api/products           (Create new product -> persists to products.json)
 *     - PUT    /api/products/:id       (Update product -> persists to products.json)
 *     - DELETE /api/products/:id       (Delete product -> persists to products.json)
 * 
 *   CATEGORIES:
 *     - GET    /api/categories         (List categories)
 *     - POST   /api/categories         (Create category -> persists to categories.json)
 * 
 *   CART (Persistent Shopping Cart):
 *     - GET    /api/cart               (Get cart items and totals -> from cart.json)
 *     - POST   /api/cart               (Add item / increment quantity)
 *     - PUT    /api/cart/:productId    (Update quantity)
 *     - DELETE /api/cart/:productId    (Remove item)
 *     - DELETE /api/cart               (Clear entire cart)
 * 
 *   ORDERS (Persistent Order Management):
 *     - GET    /api/orders             (List placed orders -> from orders.json)
 *     - GET    /api/orders/:id         (Get order details)
 *     - POST   /api/orders             (Place order / checkout -> persists to orders.json)
 *     - PUT    /api/orders/:id         (Update status: Processing, Shipped, Delivered)
 *     - DELETE /api/orders/:id         (Cancel order)
 * 
 *   STATS:
 *     - GET    /api/stats              (Store metrics & overview)
 * ============================================================================
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  initializeDatabase,
  productsDB,
  categoriesDB,
  cartDB,
  ordersDB
} from "./database.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");

const PORT = process.env.PORT || 3002;

// Initialize persistent files on server startup
await initializeDatabase();

// Helper: send JSON response
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data, null, 2));
}

// Helper: parse incoming JSON request body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk.toString();
    });
    req.on("end", () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error("Invalid JSON in request body"));
      }
    });
    req.on("error", reject);
  });
}

// Helper: serve static files
function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml"
  };
  const contentType = mimeTypes[ext] || "application/octet-stream";

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("404 Not Found");
    } else {
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    }
  });
}

// Helper: recalculate cart summary
function computeCartTotals(cartItems, products) {
  let subtotal = 0;
  const detailedItems = cartItems.map(item => {
    const product = products.find(p => p.id === item.productId);
    const price = product ? product.price : (item.price || 0);
    const name = product ? product.name : (item.name || "Unknown");
    const image = product ? product.image : "";
    const itemTotal = price * item.quantity;
    subtotal += itemTotal;

    return {
      productId: item.productId,
      name,
      price,
      quantity: item.quantity,
      image,
      total: itemTotal
    };
  });

  const shipping = subtotal > 0 ? (subtotal > 500 ? 0 : 15) : 0;
  const tax = Number((subtotal * 0.05).toFixed(2)); // 5% tax
  const grandTotal = Number((subtotal + shipping + tax).toFixed(2));

  return {
    items: detailedItems,
    itemCount: detailedItems.reduce((acc, curr) => acc + curr.quantity, 0),
    summary: {
      subtotal,
      shipping,
      tax,
      grandTotal
    }
  };
}

// Server Definition
const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams.entries());

  try {
    // ------------------------------------------------------------------------
    // 1. PRODUCTS MODULE (PERSISTENT CRUD)
    // ------------------------------------------------------------------------
    if (pathname === "/api/products" && req.method === "GET") {
      let products = await productsDB.readAll();

      // Filter by category
      if (query.category && query.category !== "all") {
        products = products.filter(p => p.category.toLowerCase() === query.category.toLowerCase());
      }
      // Search by keyword
      if (query.search) {
        const q = query.search.toLowerCase();
        products = products.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
      }
      // Filter in-stock only
      if (query.inStock === "true") {
        products = products.filter(p => p.inStock);
      }
      // Min & Max Price
      if (query.minPrice) {
        products = products.filter(p => p.price >= Number(query.minPrice));
      }
      if (query.maxPrice) {
        products = products.filter(p => p.price <= Number(query.maxPrice));
      }
      // Sort
      if (query.sort === "price-asc") {
        products.sort((a, b) => a.price - b.price);
      } else if (query.sort === "price-desc") {
        products.sort((a, b) => b.price - a.price);
      } else if (query.sort === "rating") {
        products.sort((a, b) => b.rating - a.rating);
      }

      return sendJson(res, 200, { success: true, count: products.length, data: products });
    }

    const productMatch = pathname.match(/^\/api\/products\/(\d+)$/);
    if (productMatch && req.method === "GET") {
      const id = Number(productMatch[1]);
      const products = await productsDB.readAll();
      const product = products.find(p => p.id === id);
      if (!product) return sendJson(res, 404, { success: false, message: `Product #${id} not found` });
      return sendJson(res, 200, { success: true, data: product });
    }

    if (pathname === "/api/products" && req.method === "POST") {
      const body = await parseBody(req);
      if (!body.name || !body.price) {
        return sendJson(res, 400, { success: false, message: "Product name and price are required." });
      }

      const products = await productsDB.readAll();
      const maxId = products.reduce((max, p) => (p.id > max ? p.id : max), 0);
      const newProduct = {
        id: maxId + 1,
        name: body.name.trim(),
        category: body.category || "accessories",
        categoryLabel: body.categoryLabel || (body.category ? body.category.toUpperCase() : "Accessories"),
        price: Number(body.price),
        oldPrice: body.oldPrice ? Number(body.oldPrice) : Number(body.price),
        discount: body.discount || "0%",
        rating: Number(body.rating) || 5.0,
        reviewsCount: Number(body.reviewsCount) || 1,
        badge: body.badge || "New",
        badgeColor: body.badgeColor || "bg-info text-dark",
        image: body.image || "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=700&q=80",
        description: body.description || "High quality product.",
        specs: Array.isArray(body.specs) ? body.specs : ["Standard Specification"],
        inStock: body.inStock !== undefined ? Boolean(body.inStock) : true
      };

      products.push(newProduct);
      await productsDB.writeAll(products); // Write to persistent disk
      return sendJson(res, 201, { success: true, message: "Product created & saved to disk", data: newProduct });
    }

    if (productMatch && req.method === "PUT") {
      const id = Number(productMatch[1]);
      const body = await parseBody(req);
      const products = await productsDB.readAll();
      const index = products.findIndex(p => p.id === id);
      if (index === -1) return sendJson(res, 404, { success: false, message: `Product #${id} not found` });

      products[index] = {
        ...products[index],
        ...body,
        id, // Preserve immutable ID
        price: body.price !== undefined ? Number(body.price) : products[index].price
      };

      await productsDB.writeAll(products); // Persist update
      return sendJson(res, 200, { success: true, message: "Product updated & saved to disk", data: products[index] });
    }

    if (productMatch && req.method === "DELETE") {
      const id = Number(productMatch[1]);
      let products = await productsDB.readAll();
      const exists = products.some(p => p.id === id);
      if (!exists) return sendJson(res, 404, { success: false, message: `Product #${id} not found` });

      products = products.filter(p => p.id !== id);
      await productsDB.writeAll(products); // Persist delete
      return sendJson(res, 200, { success: true, message: `Product #${id} deleted from disk storage` });
    }

    // ------------------------------------------------------------------------
    // 2. CATEGORIES MODULE
    // ------------------------------------------------------------------------
    if (pathname === "/api/categories" && req.method === "GET") {
      const categories = await categoriesDB.readAll();
      return sendJson(res, 200, { success: true, count: categories.length, data: categories });
    }

    if (pathname === "/api/categories" && req.method === "POST") {
      const body = await parseBody(req);
      if (!body.name) return sendJson(res, 400, { success: false, message: "Category name required" });

      const categories = await categoriesDB.readAll();
      const newCat = {
        id: body.id || body.name.toLowerCase().replace(/\s+/g, "-"),
        name: body.name,
        count: 0
      };
      categories.push(newCat);
      await categoriesDB.writeAll(categories);
      return sendJson(res, 201, { success: true, message: "Category saved", data: newCat });
    }

    // ------------------------------------------------------------------------
    // 3. CART MODULE (PERSISTENT)
    // ------------------------------------------------------------------------
    if (pathname === "/api/cart" && req.method === "GET") {
      const cartItems = await cartDB.readAll();
      const products = await productsDB.readAll();
      const cartResult = computeCartTotals(cartItems, products);
      return sendJson(res, 200, { success: true, ...cartResult });
    }

    if (pathname === "/api/cart" && req.method === "POST") {
      const body = await parseBody(req);
      const productId = Number(body.productId);
      const quantity = Number(body.quantity) || 1;

      if (!productId) return sendJson(res, 400, { success: false, message: "productId is required" });

      const products = await productsDB.readAll();
      const product = products.find(p => p.id === productId);
      if (!product) return sendJson(res, 404, { success: false, message: `Product #${productId} not found` });

      let cart = await cartDB.readAll();
      const existing = cart.find(c => c.productId === productId);

      if (existing) {
        existing.quantity += quantity;
      } else {
        cart.push({ productId, quantity });
      }

      await cartDB.writeAll(cart); // Persist cart to disk
      const cartResult = computeCartTotals(cart, products);
      return sendJson(res, 200, { success: true, message: "Item added to cart", ...cartResult });
    }

    const cartItemMatch = pathname.match(/^\/api\/cart\/(\d+)$/);
    if (cartItemMatch && req.method === "PUT") {
      const productId = Number(cartItemMatch[1]);
      const body = await parseBody(req);
      const quantity = Number(body.quantity);

      let cart = await cartDB.readAll();
      const item = cart.find(c => c.productId === productId);
      if (!item) return sendJson(res, 404, { success: false, message: `Product #${productId} not in cart` });

      if (quantity <= 0) {
        cart = cart.filter(c => c.productId !== productId);
      } else {
        item.quantity = quantity;
      }

      await cartDB.writeAll(cart);
      const products = await productsDB.readAll();
      const cartResult = computeCartTotals(cart, products);
      return sendJson(res, 200, { success: true, message: "Cart updated", ...cartResult });
    }

    if (cartItemMatch && req.method === "DELETE") {
      const productId = Number(cartItemMatch[1]);
      let cart = await cartDB.readAll();
      cart = cart.filter(c => c.productId !== productId);
      await cartDB.writeAll(cart);

      const products = await productsDB.readAll();
      const cartResult = computeCartTotals(cart, products);
      return sendJson(res, 200, { success: true, message: `Product #${productId} removed from cart`, ...cartResult });
    }

    if (pathname === "/api/cart" && req.method === "DELETE") {
      await cartDB.writeAll([]); // Clear persistent cart
      return sendJson(res, 200, { success: true, message: "Cart cleared", items: [], itemCount: 0 });
    }

    // ------------------------------------------------------------------------
    // 4. ORDERS MODULE (PERSISTENT CHECKOUT)
    // ------------------------------------------------------------------------
    if (pathname === "/api/orders" && req.method === "GET") {
      const orders = await ordersDB.readAll();
      return sendJson(res, 200, { success: true, count: orders.length, data: orders });
    }

    const orderMatch = pathname.match(/^\/api\/orders\/([A-Za-z0-9\-]+)$/);
    if (orderMatch && req.method === "GET") {
      const id = orderMatch[1];
      const orders = await ordersDB.readAll();
      const order = orders.find(o => o.id === id);
      if (!order) return sendJson(res, 404, { success: false, message: `Order ${id} not found` });
      return sendJson(res, 200, { success: true, data: order });
    }

    if (pathname === "/api/orders" && req.method === "POST") {
      const body = await parseBody(req);
      if (!body.customer || !body.customer.name || !body.customer.address) {
        return sendJson(res, 400, { success: false, message: "Customer name and address are required to place an order." });
      }

      const cartItems = await cartDB.readAll();
      const products = await productsDB.readAll();
      let orderItems = body.items;

      // If items not provided explicitly, checkout current cart
      if (!orderItems || !orderItems.length) {
        if (!cartItems.length) {
          return sendJson(res, 400, { success: false, message: "Your cart is empty. Add items before checking out." });
        }
        const cartCalc = computeCartTotals(cartItems, products);
        orderItems = cartCalc.items;
      }

      const subtotal = orderItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
      const shipping = subtotal > 500 ? 0 : 15;
      const tax = Number((subtotal * 0.05).toFixed(2));
      const grandTotal = Number((subtotal + shipping + tax).toFixed(2));

      const orders = await ordersDB.readAll();
      const newOrder = {
        id: `ORD-${Date.now().toString().slice(-4)}`,
        customer: {
          name: body.customer.name,
          email: body.customer.email || "customer@example.com",
          phone: body.customer.phone || "",
          address: body.customer.address,
          city: body.customer.city || "Islamabad"
        },
        items: orderItems,
        summary: {
          subtotal,
          shipping,
          tax,
          grandTotal
        },
        paymentMethod: body.paymentMethod || "Cash on Delivery",
        status: "Processing",
        createdAt: new Date().toISOString()
      };

      orders.unshift(newOrder);
      await ordersDB.writeAll(orders); // Persist order to disk
      await cartDB.writeAll([]); // Empty cart upon successful checkout

      return sendJson(res, 201, { success: true, message: "Order placed & persisted successfully", data: newOrder });
    }

    if (orderMatch && req.method === "PUT") {
      const id = orderMatch[1];
      const body = await parseBody(req);
      const orders = await ordersDB.readAll();
      const index = orders.findIndex(o => o.id === id);
      if (index === -1) return sendJson(res, 404, { success: false, message: `Order ${id} not found` });

      orders[index] = {
        ...orders[index],
        status: body.status || orders[index].status,
        customer: body.customer ? { ...orders[index].customer, ...body.customer } : orders[index].customer
      };

      await ordersDB.writeAll(orders);
      return sendJson(res, 200, { success: true, message: "Order updated & saved to disk", data: orders[index] });
    }

    if (orderMatch && req.method === "DELETE") {
      const id = orderMatch[1];
      let orders = await ordersDB.readAll();
      const exists = orders.some(o => o.id === id);
      if (!exists) return sendJson(res, 404, { success: false, message: `Order ${id} not found` });

      orders = orders.filter(o => o.id !== id);
      await ordersDB.writeAll(orders);
      return sendJson(res, 200, { success: true, message: `Order ${id} deleted & persisted` });
    }

    // ------------------------------------------------------------------------
    // 5. STATS OVERVIEW
    // ------------------------------------------------------------------------
    if (pathname === "/api/stats" && req.method === "GET") {
      const products = await productsDB.readAll();
      const orders = await ordersDB.readAll();
      const cart = await cartDB.readAll();
      const revenue = orders.reduce((acc, o) => acc + (o.summary?.grandTotal || 0), 0);

      return sendJson(res, 200, {
        success: true,
        data: {
          totalProducts: products.length,
          totalOrders: orders.length,
          cartItems: cart.length,
          totalRevenue: Number(revenue.toFixed(2)),
          storageType: "Persistent JSON Filesystem (data/*.json)"
        }
      });
    }

    // ------------------------------------------------------------------------
    // STATIC FRONTEND DASHBOARD
    // ------------------------------------------------------------------------
    if (pathname === "/" || pathname === "/index.html") {
      return serveStaticFile(res, path.join(PUBLIC_DIR, "index.html"));
    }
    const potentialStatic = path.join(PUBLIC_DIR, pathname);
    if (fs.existsSync(potentialStatic) && fs.statSync(potentialStatic).isFile()) {
      return serveStaticFile(res, potentialStatic);
    }

    return sendJson(res, 404, { success: false, message: `Route ${req.method} ${pathname} not found` });

  } catch (error) {
    return sendJson(res, 500, { success: false, error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  PART 2: NovaStore E-Commerce (Persistent API)`);
  console.log(`  Student: Roman Fatima (241878) - Air University`);
  console.log(`  Server running at: http://localhost:${PORT}`);
  console.log(`  Data storage: persistent JSON files in ./data/`);
  console.log(`=======================================================`);
});

export default server;
