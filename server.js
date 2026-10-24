/**
 * ============================================================================
 * Lab Task 07 - Unified Server Launcher
 * Student: Roman Fatima (Roll No: 241878) - BSCS 5A - Air University
 * ============================================================================
 * Starts both Part 1 and Part 2, and provides a central portal hub.
 * 
 *   - Central Hub:  http://localhost:3000
 *   - Part 1 API:   http://localhost:3001  (Student Management - In-Memory)
 *   - Part 2 API:   http://localhost:3002  (NovaStore E-Commerce - Persistent)
 * ============================================================================
 */

import http from "node:http";
import "./part1-student-management/server.js";
import "./part2-ecommerce-persistent/server.js";

const PORT = 3000;

const HUB_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lab Task 07 Hub | Roman Fatima (241878)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --primary: #6366f1;
      --cyan: #06b6d4;
      --emerald: #10b981;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem 1.5rem;
    }
    .hub-container {
      max-width: 900px;
      width: 100%;
    }
    .header {
      text-align: center;
      margin-bottom: 2.5rem;
    }
    .badge {
      display: inline-block;
      background: rgba(99, 102, 241, 0.2);
      color: #a5b4fc;
      border: 1px solid rgba(99, 102, 241, 0.4);
      padding: 0.35rem 0.85rem;
      border-radius: 9999px;
      font-size: 0.8rem;
      font-weight: 700;
      margin-bottom: 1rem;
    }
    h1 {
      font-size: 2.25rem;
      font-weight: 800;
      letter-spacing: -0.5px;
      margin-bottom: 0.5rem;
      background: linear-gradient(135deg, #ffffff, #cbd5e1);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .subtitle {
      color: var(--text-muted);
      font-size: 1rem;
    }
    .student-tag {
      margin-top: 0.75rem;
      color: #38bdf8;
      font-size: 0.9rem;
      font-weight: 600;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
      margin-bottom: 2.5rem;
    }
    @media (max-width: 768px) {
      .grid { grid-template-columns: 1fr; }
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 2rem;
      display: flex;
      flex-direction: column;
      transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
    }
    .card:hover {
      transform: translateY(-4px);
      border-color: #64748b;
      box-shadow: 0 12px 24px -10px rgba(0,0,0,0.5);
    }
    .card-icon {
      font-size: 2.5rem;
      margin-bottom: 1.25rem;
    }
    .card h2 {
      font-size: 1.35rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
    }
    .card p {
      color: var(--text-muted);
      font-size: 0.9rem;
      line-height: 1.5;
      margin-bottom: 1.5rem;
      flex: 1;
    }
    .card ul {
      list-style: none;
      margin-bottom: 1.75rem;
      font-size: 0.85rem;
      color: #cbd5e1;
    }
    .card ul li {
      margin-bottom: 0.4rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.75rem 1.25rem;
      border-radius: 10px;
      font-weight: 700;
      font-size: 0.9rem;
      text-decoration: none;
      transition: all 0.2s;
      cursor: pointer;
    }
    .btn-part1 {
      background: #4f46e5;
      color: white;
    }
    .btn-part1:hover { background: #4338ca; }
    .btn-part2 {
      background: #2563eb;
      color: white;
    }
    .btn-part2:hover { background: #1d4ed8; }
    .links-bar {
      text-align: center;
      font-size: 0.85rem;
      color: var(--text-muted);
    }
    .links-bar a {
      color: #38bdf8;
      text-decoration: none;
      margin: 0 0.5rem;
    }
    .links-bar a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="hub-container">
    <div class="header">
      <span class="badge">AIR UNIVERSITY · WEB DEVELOPMENT</span>
      <h1>Lab Task 07 Dashboard</h1>
      <p class="subtitle">Complete implementation of Part 1 (In-Memory API) & Part 2 (Persistent API)</p>
      <div class="student-tag">Student: Roman Fatima (Roll No: 241878) · BSCS 5A</div>
    </div>

    <div class="grid">
      <!-- Part 1 Card -->
      <div class="card">
        <div class="card-icon">🎓</div>
        <h2>Part 1: Student Management System</h2>
        <p>In-memory REST API implementing all 4 required modules with full Create, Read, Update, and Delete support.</p>
        <ul>
          <li>✅ <strong>Student</strong> (CRUD: List, Filter, Add, Edit, Delete)</li>
          <li>✅ <strong>Teacher</strong> (CRUD: Faculty & Subject allocation)</li>
          <li>✅ <strong>Attendance</strong> (CRUD: Status & Date logs)</li>
          <li>✅ <strong>Marks</strong> (CRUD: Scores, Percentage, Grade)</li>
          <li>⚡ <strong>Live REST API Inspector</strong> included</li>
        </ul>
        <a href="http://localhost:3001" target="_blank" class="btn btn-part1">Launch Part 1 (Port 3001) &rarr;</a>
      </div>

      <!-- Part 2 Card -->
      <div class="card">
        <div class="card-icon">🛍️</div>
        <h2>Part 2: NovaStore E-Commerce</h2>
        <p>Persistent REST API store assigned in Lab 3, featuring disk persistence across server restarts using atomic JSON database.</p>
        <ul>
          <li>✅ <strong>Products</strong> (Persistent CRUD, search, filter, sort)</li>
          <li>✅ <strong>Categories</strong> (Persistent catalog taxonomy)</li>
          <li>✅ <strong>Shopping Cart</strong> (Persistent cart state & calculations)</li>
          <li>✅ <strong>Orders & Checkout</strong> (Persistent order records)</li>
          <li>💾 <strong>Data Directory:</strong> <code>data/*.json</code> files on disk</li>
        </ul>
        <a href="http://localhost:3002" target="_blank" class="btn btn-part2">Launch Part 2 (Port 3002) &rarr;</a>
      </div>
    </div>

    <div class="links-bar">
      <span>API Endpoints:</span>
      <a href="http://localhost:3001/api/students" target="_blank">Students API</a> ·
      <a href="http://localhost:3001/api/teachers" target="_blank">Teachers API</a> ·
      <a href="http://localhost:3002/api/products" target="_blank">Products API</a> ·
      <a href="http://localhost:3002/api/cart" target="_blank">Cart API</a> ·
      <a href="http://localhost:3002/api/orders" target="_blank">Orders API</a>
    </div>
  </div>
</body>
</html>`;

const hubServer = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(HUB_HTML);
});

hubServer.listen(PORT, () => {
  console.log(`\n=======================================================`);
  console.log(`  🌟 LAB TASK 07 CENTRAL PORTAL LAUNCHED`);
  console.log(`  Student: Roman Fatima (241878) - Air University`);
  console.log(`  Hub URL:      http://localhost:${PORT}`);
  console.log(`  Part 1 (SMS): http://localhost:3001`);
  console.log(`  Part 2 (Store): http://localhost:3002`);
  console.log(`=======================================================\n`);
});

export default hubServer;
