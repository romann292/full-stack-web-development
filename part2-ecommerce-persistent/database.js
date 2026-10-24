/**
 * ============================================================================
 * Lab Task 07 (Part 2) - Persistent File-Based Database Engine
 * Student: Roman Fatima (Roll No: 241878) - BSCS 5A - Air University
 * ============================================================================
 * Implements a persistent storage engine using JSON files on disk.
 * Unlike in-memory storage, all changes are written to files so data
 * persists across server reboots.
 * ============================================================================
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "data");

// Default initial seeds matching Lab 3 / Task 6 NovaStore
const INITIAL_PRODUCTS = [
  {
    id: 1,
    name: "Apple MacBook Pro 16\" M3 Max",
    category: "laptops",
    categoryLabel: "Laptops",
    price: 3499,
    oldPrice: 3999,
    discount: "12% OFF",
    rating: 4.9,
    reviewsCount: 342,
    badge: "Bestseller",
    badgeColor: "bg-warning text-dark",
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80",
    description: "Equipped with the groundbreaking M3 Max chip, 36GB unified memory, and Liquid Retina XDR display.",
    specs: ["Apple M3 Max 16-Core CPU", "40-Core GPU, 36GB RAM", "1TB SSD", "22-hr battery"],
    inStock: true
  },
  {
    id: 2,
    name: "Sony WH-1000XM5 ANC Headphones",
    category: "audio",
    categoryLabel: "Audio",
    price: 399,
    oldPrice: 479,
    discount: "17% OFF",
    rating: 4.8,
    reviewsCount: 512,
    badge: "Top Rated",
    badgeColor: "bg-primary text-white",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80",
    description: "Industry-leading noise canceling with 8 microphones, Auto NC Optimizer, and 30-hour battery.",
    specs: ["Dual processors ANC", "30-hr battery", "Multipoint connection", "Hi-Res LDAC"],
    inStock: true
  },
  {
    id: 3,
    name: "Apple iPhone 16 Pro Max 256GB",
    category: "smartphones",
    categoryLabel: "Smartphones",
    price: 1199,
    oldPrice: 1299,
    discount: "8% OFF",
    rating: 4.9,
    reviewsCount: 684,
    badge: "New Arrival",
    badgeColor: "bg-success text-white",
    image: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=700&q=80",
    description: "Forged in titanium with A18 Pro chip, 48MP Fusion camera system with 5x Telephoto optical zoom.",
    specs: ["A18 Pro Bionic", "6.9-inch Super Retina XDR", "48MP Triple Camera", "Action Button"],
    inStock: true
  },
  {
    id: 4,
    name: "Samsung Galaxy Watch Ultra",
    category: "wearables",
    categoryLabel: "Wearables",
    price: 649,
    oldPrice: 699,
    discount: "7% OFF",
    rating: 4.7,
    reviewsCount: 198,
    badge: "Hot",
    badgeColor: "bg-danger text-white",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80",
    description: "Rugged titanium smartwatch with multi-sport tracking, emergency siren, and 100-hour battery life.",
    specs: ["Grade 4 Titanium body", "100-hr Battery", "Dual-frequency GPS", "10 ATM Water Resistance"],
    inStock: true
  },
  {
    id: 5,
    name: "Dell XPS 15 OLED Touch",
    category: "laptops",
    categoryLabel: "Laptops",
    price: 2199,
    oldPrice: 2499,
    discount: "12% OFF",
    rating: 4.6,
    reviewsCount: 174,
    badge: "Popular",
    badgeColor: "bg-info text-dark",
    image: "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=700&q=80",
    description: "3.5K OLED InfinityEdge touchscreen powered by Intel Core i9 and NVIDIA GeForce RTX 4070 graphics.",
    specs: ["Intel Core i9-13900H", "RTX 4070 8GB", "32GB DDR5 RAM", "1TB PCIe Gen4 SSD"],
    inStock: true
  },
  {
    id: 6,
    name: "Sony PlayStation 5 Pro",
    category: "gaming",
    categoryLabel: "Gaming",
    price: 699,
    oldPrice: 799,
    discount: "13% OFF",
    rating: 4.9,
    reviewsCount: 890,
    badge: "Trending",
    badgeColor: "bg-secondary text-white",
    image: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=700&q=80",
    description: "Next-generation gaming console with PlayStation Spectral Super Resolution and advanced ray tracing.",
    specs: ["Custom AMD Zen 2 CPU", "Upgraded GPU with PSSR", "2TB SSD Storage", "Wi-Fi 7 Support"],
    inStock: true
  }
];

const INITIAL_CATEGORIES = [
  { id: "all", name: "All Products", count: 6 },
  { id: "laptops", name: "Laptops & PCs", count: 2 },
  { id: "smartphones", name: "Smartphones", count: 1 },
  { id: "audio", name: "Audio & Sound", count: 1 },
  { id: "wearables", name: "Wearables", count: 1 },
  { id: "gaming", name: "Gaming Gear", count: 1 }
];

const INITIAL_CART = [];

const INITIAL_ORDERS = [
  {
    id: "ORD-1001",
    customer: {
      name: "Roman Fatima",
      email: "roman.fatima@student.air.edu.pk",
      phone: "0300-1234567",
      address: "Air University Sector E-9, Islamabad",
      city: "Islamabad"
    },
    items: [
      {
        productId: 2,
        name: "Sony WH-1000XM5 ANC Headphones",
        price: 399,
        quantity: 1,
        total: 399
      }
    ],
    summary: {
      subtotal: 399,
      shipping: 15,
      tax: 19.95,
      grandTotal: 433.95
    },
    paymentMethod: "Cash on Delivery",
    status: "Delivered",
    createdAt: "2026-10-21T14:30:00.000Z"
  }
];

// Helper to ensure data directory and seeded JSON files exist
export async function initializeDatabase() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  const filesToInit = [
    { file: "products.json", data: INITIAL_PRODUCTS },
    { file: "categories.json", data: INITIAL_CATEGORIES },
    { file: "cart.json", data: INITIAL_CART },
    { file: "orders.json", data: INITIAL_ORDERS }
  ];

  for (const item of filesToInit) {
    const filePath = path.join(DATA_DIR, item.file);
    try {
      await fs.access(filePath);
    } catch {
      // File does not exist yet; create and seed it
      await fs.writeFile(filePath, JSON.stringify(item.data, null, 2), "utf8");
    }
  }
}

// Generic file-based collection helper
export class PersistentCollection {
  constructor(filename) {
    this.filePath = path.join(DATA_DIR, filename);
  }

  async readAll() {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      return JSON.parse(content);
    } catch (err) {
      if (err.code === "ENOENT") return [];
      throw err;
    }
  }

  async writeAll(data) {
    // Write formatted JSON to file atomically
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), "utf8");
    return data;
  }
}

export const productsDB = new PersistentCollection("products.json");
export const categoriesDB = new PersistentCollection("categories.json");
export const cartDB = new PersistentCollection("cart.json");
export const ordersDB = new PersistentCollection("orders.json");
