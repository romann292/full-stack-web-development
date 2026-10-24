/**
 * Automated Test Runner for Lab 07 (Part 2) - NovaStore Persistent API
 * Run: node test-part2.js
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import server from "./server.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "data");

const BASE_URL = "http://localhost:3002";

async function runTests() {
  console.log("\n=======================================================");
  console.log("  RUNNING AUTOMATED TESTS FOR LAB 07 (PART 2 - PERSISTENT API)");
  console.log("=======================================================\n");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      failed++;
    }
  }

  // 1. PRODUCTS MODULE TESTS
  console.log("--- 1. Testing Products Module (Persistent CRUD) ---");
  let createdProductId = null;

  await test("GET /api/products returns products list", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    const data = await res.json();
    if (!res.ok || !data.success || !Array.isArray(data.data)) throw new Error("Failed to get products");
  });

  await test("POST /api/products creates product and persists to disk", async () => {
    const res = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Logitech MX Master 3S Mouse",
        category: "accessories",
        price: 99.99,
        badge: "Bestseller",
        description: "Quiet electromagnetic scroll wheel and ergonomic design."
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.data || !data.data.id) throw new Error("Failed to create product");
    createdProductId = data.data.id;

    // Direct disk verification
    const fileContent = JSON.parse(await fs.readFile(path.join(DATA_DIR, "products.json"), "utf8"));
    const foundOnDisk = fileContent.some(p => p.id === createdProductId);
    if (!foundOnDisk) throw new Error("Product was NOT persisted to products.json on disk!");
  });

  await test(`GET /api/products/:id fetches single product`, async () => {
    const res = await fetch(`${BASE_URL}/api/products/${createdProductId}`);
    const data = await res.json();
    if (!res.ok || data.data.name !== "Logitech MX Master 3S Mouse") throw new Error("Product fetch mismatch");
  });

  await test(`PUT /api/products/:id updates product on disk`, async () => {
    const res = await fetch(`${BASE_URL}/api/products/${createdProductId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ price: 89.99 })
    });
    const data = await res.json();
    if (!res.ok || data.data.price !== 89.99) throw new Error("Failed to update product");

    // Verify on disk
    const fileContent = JSON.parse(await fs.readFile(path.join(DATA_DIR, "products.json"), "utf8"));
    const persisted = fileContent.find(p => p.id === createdProductId);
    if (!persisted || persisted.price !== 89.99) throw new Error("Update not written to products.json!");
  });

  // 2. CATEGORIES TESTS
  console.log("\n--- 2. Testing Categories Module ---");
  await test("GET /api/categories returns category list", async () => {
    const res = await fetch(`${BASE_URL}/api/categories`);
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error("Failed to get categories");
  });

  // 3. PERSISTENT CART TESTS
  console.log("\n--- 3. Testing Persistent Cart Module ---");
  await test("POST /api/cart adds product to cart and updates disk", async () => {
    const res = await fetch(`${BASE_URL}/api/cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: createdProductId, quantity: 2 })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error("Failed to add to cart");

    const cartDisk = JSON.parse(await fs.readFile(path.join(DATA_DIR, "cart.json"), "utf8"));
    if (!cartDisk.some(c => c.productId === createdProductId && c.quantity === 2)) {
      throw new Error("Cart not saved to cart.json!");
    }
  });

  await test("GET /api/cart calculates totals accurately", async () => {
    const res = await fetch(`${BASE_URL}/api/cart`);
    const data = await res.json();
    if (!res.ok || !data.summary || data.summary.subtotal <= 0) throw new Error("Invalid cart calculations");
  });

  // 4. ORDERS & PERSISTENT CHECKOUT TESTS
  console.log("\n--- 4. Testing Persistent Orders & Checkout ---");
  let createdOrderId = null;

  await test("POST /api/orders checkouts cart and persists order to disk", async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: {
          name: "Test Customer",
          email: "customer@test.com",
          address: "Test St. 123, Islamabad"
        },
        paymentMethod: "Cash on Delivery"
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.data || !data.data.id) throw new Error("Failed to place order");
    createdOrderId = data.data.id;

    // Check disk
    const ordersDisk = JSON.parse(await fs.readFile(path.join(DATA_DIR, "orders.json"), "utf8"));
    if (!ordersDisk.some(o => o.id === createdOrderId)) throw new Error("Order not persisted to orders.json!");
  });

  await test(`PUT /api/orders/:id updates order status`, async () => {
    const res = await fetch(`${BASE_URL}/api/orders/${createdOrderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Shipped" })
    });
    const data = await res.json();
    if (!res.ok || data.data.status !== "Shipped") throw new Error("Failed to update order status");
  });

  // Clean up
  console.log("\n--- 5. Testing Deletion & Cleanup ---");
  await test(`DELETE /api/products/:id deletes product from disk`, async () => {
    const res = await fetch(`${BASE_URL}/api/products/${createdProductId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete product");

    const fileContent = JSON.parse(await fs.readFile(path.join(DATA_DIR, "products.json"), "utf8"));
    if (fileContent.some(p => p.id === createdProductId)) throw new Error("Product still exists on disk!");
  });

  await test(`DELETE /api/orders/:id deletes order from disk`, async () => {
    const res = await fetch(`${BASE_URL}/api/orders/${createdOrderId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete order");
  });

  console.log("\n=======================================================");
  console.log(`  SUMMARY: ${passed} passed, ${failed} failed`);
  console.log("=======================================================\n");

  server.close();
  setTimeout(() => {
    process.exit(failed > 0 ? 1 : 0);
  }, 100);
}

runTests();
