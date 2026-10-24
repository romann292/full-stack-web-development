/**
 * Automated Test Runner for Lab 07 (Part 1) - Student Management System
 * Run: node test-part1.js
 */

import server from "./server.js";

const BASE_URL = "http://localhost:3001";

async function runTests() {
  console.log("\n=======================================================");
  console.log("  RUNNING AUTOMATED TESTS FOR LAB 07 (PART 1)");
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

  // 1. STUDENTS MODULE TESTS
  console.log("--- 1. Testing Student Module (CRUD) ---");
  let createdStudentId = null;

  await test("GET /api/students should return list of students", async () => {
    const res = await fetch(`${BASE_URL}/api/students`);
    const data = await res.json();
    if (!res.ok || !data.success || !Array.isArray(data.data)) {
      throw new Error("Failed to get students");
    }
  });

  await test("POST /api/students should create a new student", async () => {
    const res = await fetch(`${BASE_URL}/api/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Hamza Tariq",
        rollNo: "241899",
        department: "Computer Science",
        semester: 5,
        email: "hamza@student.air.edu.pk",
        phone: "0321-9988776"
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.data || !data.data.id) {
      throw new Error("Failed to create student");
    }
    createdStudentId = data.data.id;
  });

  await test(`GET /api/students/:id should fetch single student`, async () => {
    const res = await fetch(`${BASE_URL}/api/students/${createdStudentId}`);
    const data = await res.json();
    if (!res.ok || data.data.name !== "Hamza Tariq") {
      throw new Error("Fetched student mismatch");
    }
  });

  await test(`PUT /api/students/:id should update student record`, async () => {
    const res = await fetch(`${BASE_URL}/api/students/${createdStudentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ semester: 6 })
    });
    const data = await res.json();
    if (!res.ok || data.data.semester !== 6) {
      throw new Error("Failed to update student");
    }
  });

  // 2. TEACHERS MODULE TESTS
  console.log("\n--- 2. Testing Teacher Module (CRUD) ---");
  let createdTeacherId = null;

  await test("GET /api/teachers should return list of teachers", async () => {
    const res = await fetch(`${BASE_URL}/api/teachers`);
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error("Failed to get teachers");
  });

  await test("POST /api/teachers should create new teacher", async () => {
    const res = await fetch(`${BASE_URL}/api/teachers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Engr. Bilal Hashmi",
        employeeId: "T-204",
        department: "Computer Science",
        subject: "Database Systems",
        email: "bilal.hashmi@air.edu.pk"
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.data.id) throw new Error("Failed to create teacher");
    createdTeacherId = data.data.id;
  });

  await test(`PUT /api/teachers/:id should update teacher info`, async () => {
    const res = await fetch(`${BASE_URL}/api/teachers/${createdTeacherId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject: "Advanced Database Systems" })
    });
    const data = await res.json();
    if (!res.ok || data.data.subject !== "Advanced Database Systems") {
      throw new Error("Failed to update teacher");
    }
  });

  // 3. ATTENDANCE MODULE TESTS
  console.log("\n--- 3. Testing Attendance Module (CRUD) ---");
  let createdAttendanceId = null;

  await test("POST /api/attendance should mark attendance", async () => {
    const res = await fetch(`${BASE_URL}/api/attendance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: createdStudentId,
        course: "Full Stack Web Development",
        date: "2026-10-24",
        status: "Present"
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.data.id) throw new Error("Failed to mark attendance");
    createdAttendanceId = data.data.id;
  });

  await test(`PUT /api/attendance/:id should update attendance status`, async () => {
    const res = await fetch(`${BASE_URL}/api/attendance/${createdAttendanceId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Late" })
    });
    const data = await res.json();
    if (!res.ok || data.data.status !== "Late") throw new Error("Failed to update attendance");
  });

  // 4. MARKS MODULE TESTS
  console.log("\n--- 4. Testing Marks Module (CRUD) ---");
  let createdMarksId = null;

  await test("POST /api/marks should enter exam score", async () => {
    const res = await fetch(`${BASE_URL}/api/marks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: createdStudentId,
        course: "Full Stack Web Development",
        examType: "Lab Task 07",
        totalMarks: 20,
        obtainedMarks: 19
      })
    });
    const data = await res.json();
    if (res.status !== 201 || !data.data.id || data.data.percentage !== 95) {
      throw new Error("Failed to enter marks or calculate percentage");
    }
    createdMarksId = data.data.id;
  });

  await test(`PUT /api/marks/:id should update marks and recompute percentage`, async () => {
    const res = await fetch(`${BASE_URL}/api/marks/${createdMarksId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ obtainedMarks: 20 })
    });
    const data = await res.json();
    if (!res.ok || data.data.percentage !== 100) throw new Error("Failed to recalculate marks");
  });

  // Clean up created entities (DELETE)
  console.log("\n--- 5. Testing DELETE Operations ---");
  await test(`DELETE /api/students/:id should delete student`, async () => {
    const res = await fetch(`${BASE_URL}/api/students/${createdStudentId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete student");
  });

  await test(`DELETE /api/teachers/:id should delete teacher`, async () => {
    const res = await fetch(`${BASE_URL}/api/teachers/${createdTeacherId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete teacher");
  });

  await test(`DELETE /api/attendance/:id should delete attendance`, async () => {
    const res = await fetch(`${BASE_URL}/api/attendance/${createdAttendanceId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete attendance");
  });

  await test(`DELETE /api/marks/:id should delete marks entry`, async () => {
    const res = await fetch(`${BASE_URL}/api/marks/${createdMarksId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete marks");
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
