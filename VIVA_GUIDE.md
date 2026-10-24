# 🎙️ Lab Task 07 - Viva Preparation & Oral Examination Guide

**Student:** Roman Fatima (Roll No: 241878)  
**Course:** Full Stack Web Development · BSCS 5A · Air University  

This guide prepares you to answer any question your teacher asks during the viva evaluation for Lab 7.

---

## 📌 Section 1: High-Level Architecture & Concept Questions

### Q1: What is the primary difference between Part 1 (In-Memory API) and Part 2 (Persistent API)?
**Answer:**
> *"In Part 1, the data for students, teachers, attendance, and marks is stored inside JavaScript arrays in RAM (`in_memory_api.js`). Because RAM is volatile memory, any new records or modifications are reset whenever the server restarts.*  
> *In Part 2, the e-commerce store uses persistent storage using Node.js filesystem functions (`fs.writeFile` in `database.js`). When a product, cart item, or order is created, it is written directly to `.json` files on the hard drive. Even if the server stops or crashes, the data remains intact across restarts."*

---

### Q2: What architecture did you use to build the APIs?
**Answer:**
> *"I built RESTful APIs using Node.js native `http` module without heavy external dependencies. REST stands for Representational State Transfer. It uses standard HTTP methods:
> - **GET** to retrieve data (Safe and idempotent)
> - **POST** to create new resources (returns status `201 Created`)
> - **PUT** to update existing resources by ID
> - **DELETE** to remove resources by ID
> Responses are returned as standardized JSON objects with `{ success: true, data: ... }`."*

---

### Q3: Why did you use native Node.js instead of third-party packages?
**Answer:**
> *"Using Node's standard `node:http` and `node:fs` modules proves complete understanding of raw HTTP request and response pipelines, headers, status codes, streams (`req.on('data')`), and CORS. Additionally, it guarantees zero dependency issues—anyone can clone the project and run it immediately with `node server.js` without running `npm install`."*

---

## 📌 Section 2: Part 1 - Student Management System (In-Memory)

### Q4: Walk me through how you implemented CRUD for the Student module.
**Answer:**
> *"In `in_memory_api.js`, I created `StudentService`:
> 1. **Create:** Takes name, roll number, department, semester, generates an auto-incrementing `id`, and pushes to the `students` array.
> 2. **Read:** `getAll()` returns all students with optional filtering by department or search query; `getById(id)` uses `students.find(s => s.id === id)`.
> 3. **Update:** Finds the student index with `findIndex()`, merges the updated fields while preserving the original ID, and saves it back.
> 4. **Delete:** Finds the index and uses `students.splice(index, 1)` to remove the element from the array."*

---

### Q5: How do the Teacher, Attendance, and Marks modules link to Students?
**Answer:**
> *"The modules relate to each other logically:
> - **Teacher Module:** Stores faculty information, employee ID, and assigned subject.
> - **Attendance Module:** Records `studentId`, `studentName`, `course`, `date`, and `status` ('Present', 'Absent', 'Late').
> - **Marks Module:** Records `studentId`, `examType`, `totalMarks`, and `obtainedMarks`. It automatically calculates the `percentage = (obtainedMarks / totalMarks) * 100` and assigns the academic grade (A, B, C, F)."*

---

### Q6: How do you parse the request body in Node.js native HTTP?
**Answer:**
> *"In `server.js`, Node.js receives HTTP request bodies in chunks using streams. I implemented `parseBody(req)` with a Promise:
> ```javascript
> function parseBody(req) {
>   return new Promise((resolve, reject) => {
>     let body = "";
>     req.on("data", chunk => { body += chunk.toString(); });
>     req.on("end", () => {
>       resolve(body ? JSON.parse(body) : {});
>     });
>   });
> }
> ```
> This buffers all data chunks and parses them into a JavaScript object."*

---

## 📌 Section 3: Part 2 - NovaStore E-Commerce (Persistent API)

### Q7: What endpoints did you create for the E-Commerce Store?
**Answer:**
> *"I implemented 4 persistent core modules matching the store assigned in Lab 3:
> 1. **Products (`/api/products`):** Full CRUD. Supports filtering by category (`?category=laptops`), search keyword (`?search=`), price bounds, and sorting.
> 2. **Categories (`/api/categories`):** Taxonomy listing and category creation.
> 3. **Shopping Cart (`/api/cart`):** Add items, update quantities, remove items, clear cart, and calculate subtotal, 5% tax, shipping, and grand total.
> 4. **Orders (`/api/orders`):** Checkout placed orders with customer details, order statuses (Processing, Shipped, Delivered), and cancellation."*

---

### Q8: How does the persistence mechanism actually work in Part 2?
**Answer:**
> *"In `part2-ecommerce-persistent/database.js`, I created a `PersistentCollection` class:
> - It reads data asynchronously using `fs.readFile()` and `JSON.parse()`.
> - Whenever a resource is created, updated, or deleted, `writeAll(data)` serializes the updated array with `JSON.stringify(..., null, 2)` and writes it atomically to disk using `fs.writeFile()`.
> - Files are stored under `./data/products.json`, `./data/cart.json`, and `./data/orders.json`."*

---

### Q9: What happens when an order is placed during checkout?
**Answer:**
> *"When a POST request is sent to `/api/orders`:
> 1. The server validates customer name and address.
> 2. It fetches items from the persistent cart, calculates the financial breakdown (subtotal, 5% tax, shipping, grand total).
> 3. A new order object is created with a unique order ID (`ORD-XXXX`), timestamp, and initial status 'Processing'.
> 4. The order is prepended to `orders.json` on disk.
> 5. The persistent shopping cart is automatically emptied by writing `[]` to `cart.json`."*

---

## 📌 Section 4: HTTP Status Codes & Error Handling

### Q10: What HTTP status codes did you use and why?
**Answer:**
> | Code | Name | Where It Is Used in This Lab |
> |---|---|---|
> | **200** | OK | Successful GET, PUT, and DELETE operations |
> | **201** | Created | Successful POST creation (Student, Teacher, Product, Order) |
> | **400** | Bad Request | Missing required input fields (e.g., student name or roll number missing) |
> | **404** | Not Found | Entity ID not found in database or route doesn't exist |
> | **500** | Internal Server Error | Unexpected disk I/O or server exception |

---

## 💡 Quick Tips for Viva Day
1. **To run the code in front of the teacher:**
   Open terminal and type:
   ```bash
   node server.js
   ```
   Then open `http://localhost:3000` in Google Chrome.
2. **To show tests passing:**
   ```bash
   node part1-student-management/test-part1.js
   node part2-ecommerce-persistent/test-part2.js
   ```
   Both test suites will display all green passing checks with zero errors!
