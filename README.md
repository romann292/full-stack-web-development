# 🎓 Web Development - Lab Task 07

**Course:** Full Stack Web Development (CS)  
**Student Name:** Roman Fatima  
**Roll Number:** 241878  
**Class:** BSCS 5A  
**Institution:** Air University, Islamabad  

---

## 📌 Lab Overview

This repository contains the complete implementation for **Lab Task #07**, consisting of two comprehensive parts as assigned:

| Part | Task Title | Storage Mechanism | Status | Ports |
|------|------------|-------------------|--------|-------|
| **Part 1** | **Student Management System** | In-Memory (RAM / Array data structures) | ✅ Complete (All 4 Modules CRUD) | `3001` |
| **Part 2** | **NovaStore E-Commerce Store** | Persistent API (`data/*.json` filesystem database) | ✅ Complete (Products, Cart, Orders) | `3002` |
| **Hub** | **Unified Central Portal** | Interactive Dashboard Hub | ✅ Complete | `3000` |

---

## 🚀 How to Run

Zero external installation is required (built using native Node.js standard modules).

### Option 1: Run Everything Together (Recommended)
```bash
node server.js
```
- Open **Central Hub:** [http://localhost:3000](http://localhost:3000)
- Open **Part 1 UI:** [http://localhost:3001](http://localhost:3001)
- Open **Part 2 UI:** [http://localhost:3002](http://localhost:3002)

### Option 2: Run Individually
- **Run Part 1 Only:**
  ```bash
  node part1-student-management/server.js
  ```
- **Run Part 2 Only:**
  ```bash
  node part2-ecommerce-persistent/server.js
  ```

### Option 3: Run Automated Test Suites
- Test Part 1:
  ```bash
  node part1-student-management/test-part1.js
  ```
- Test Part 2:
  ```bash
  node part2-ecommerce-persistent/test-part2.js
  ```

---

## 📋 Part 1: Student Management System (In-Memory API)

Implements 4 independent modules with full **CRUD** (Create, Read, Update, Delete) stored in memory.

### 1. Student Module
- `GET /api/students` — Retrieve all students (Supports `?department=` and `?search=`)
- `GET /api/students/:id` — Retrieve student details by ID
- `POST /api/students` — Add a new student
- `PUT /api/students/:id` — Update student information
- `DELETE /api/students/:id` — Remove student record

### 2. Teacher Module
- `GET /api/teachers` — List all faculty members
- `GET /api/teachers/:id` — Fetch faculty member by ID
- `POST /api/teachers` — Add a new faculty member (name, employeeId, subject, department)
- `PUT /api/teachers/:id` — Update teacher details
- `DELETE /api/teachers/:id` — Remove teacher record

### 3. Attendance Module
- `GET /api/attendance` — View all attendance logs (Supports `?studentId=`, `?course=`, `?date=`)
- `GET /api/attendance/:id` — View specific attendance log
- `POST /api/attendance` — Mark attendance (studentId, course, date, status: Present/Absent/Late)
- `PUT /api/attendance/:id` — Edit attendance status
- `DELETE /api/attendance/:id` — Remove attendance log

### 4. Marks Module
- `GET /api/marks` — View all exam marks records (Supports `?studentId=`)
- `GET /api/marks/:id` — View single marks entry
- `POST /api/marks` — Enter exam score (computes percentage automatically)
- `PUT /api/marks/:id` — Update marks (recomputes percentage)
- `DELETE /api/marks/:id` — Remove marks record

---

## 🛍️ Part 2: NovaStore E-Commerce Store (Persistent API)

Based on the store assigned in Lab 3 (NovaStore / ElectroVault), using a persistent JSON file storage engine (`data/*.json`). Data persists permanently across server restarts.

### 1. Products Module (CRUD)
- `GET /api/products` — List products (Supports `?category=`, `?search=`, `?minPrice=`, `?maxPrice=`, `?sort=`)
- `GET /api/products/:id` — Get product specifications
- `POST /api/products` — Add new product (persisted to `data/products.json`)
- `PUT /api/products/:id` — Update product price, stock, or description
- `DELETE /api/products/:id` — Remove product permanently

### 2. Categories Module
- `GET /api/categories` — List available catalog categories
- `POST /api/categories` — Add new category

### 3. Persistent Shopping Cart Module
- `GET /api/cart` — View cart contents with calculated subtotal, shipping, 5% tax, and grand total
- `POST /api/cart` — Add item to cart or increment quantity
- `PUT /api/cart/:productId` — Update item quantity
- `DELETE /api/cart/:productId` — Remove specific item
- `DELETE /api/cart` — Clear entire shopping cart

### 4. Orders & Checkout Module
- `GET /api/orders` — List all placed orders from `data/orders.json`
- `GET /api/orders/:id` — View full invoice and status
- `POST /api/orders` — Place order from cart / checkout (clears cart and persists order)
- `PUT /api/orders/:id` — Update order status (Processing, Shipped, Delivered, Cancelled)
- `DELETE /api/orders/:id` — Delete/cancel order

### 5. Stats Overview
- `GET /api/stats` — Live store metrics (total products, orders, cart items, revenue)

---

## 🧠 In-Memory vs. Persistent Storage Comparison

| Feature | In-Memory API (Part 1) | Persistent API (Part 2) |
|---|---|---|
| **Storage Medium** | System RAM (JavaScript arrays) | Secondary Storage (Disk `.json` files) |
| **Speed** | Extremely fast (microseconds) | Fast (asynchronous non-blocking file I/O) |
| **Data Lifecycle** | Reset to defaults on server reboot | Retained indefinitely across reboots |
| **Use Cases** | Caching, session stores, fast prototyping | Product catalogs, user accounts, orders |
| **Implementation** | `let students = [...]` | `fs.readFile()` / `fs.writeFile()` |

---

## 📁 Repository Directory Structure

```text
lab 7/
├── server.js                      # Unified server launcher (Hub on :3000)
├── package.json                   # Root package metadata & scripts
├── README.md                      # Complete Lab documentation
├── VIVA_GUIDE.md                  # Viva preparation questions & answers
├── part1-student-management/      # PART 1 MODULE
│   ├── server.js                  # Native HTTP REST API Server (:3001)
│   ├── in_memory_api.js           # In-memory arrays & CRUD services
│   ├── test-part1.js              # Automated test runner (15 tests)
│   ├── package.json
│   └── public/
│       ├── index.html             # Student Management UI Dashboard
│       ├── style.css              # Custom styling
│       └── app.js                 # Interactive frontend client
└── part2-ecommerce-persistent/    # PART 2 MODULE
    ├── server.js                  # Persistent REST API Server (:3002)
    ├── database.js                # Disk JSON file persistence engine
    ├── test-part2.js              # Automated test runner (11 tests)
    ├── package.json
    ├── data/                      # Persistent storage directory
    │   ├── products.json          # Persistent products database
    │   ├── categories.json        # Persistent categories
    │   ├── cart.json              # Persistent cart
    │   └── orders.json            # Persistent orders
    └── public/
        ├── index.html             # NovaStore E-Commerce UI Dashboard
        ├── style.css              # Store styling
        └── app.js                 # Store frontend client
```
