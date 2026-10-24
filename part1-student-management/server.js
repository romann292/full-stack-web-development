/**
 * ============================================================================
 * Lab Task 07 (Part 1) - Student Management System REST API Server
 * Student: Roman Fatima (Roll No: 241878) - BSCS 5A - Air University
 * ============================================================================
 * Built using Node.js Native HTTP module (zero third-party dependencies required).
 * 
 * Available Endpoints:
 *   STUDENTS:
 *     - GET    /api/students           (List all students / filter by ?department= or ?search=)
 *     - GET    /api/students/:id       (Get single student)
 *     - POST   /api/students           (Create new student)
 *     - PUT    /api/students/:id       (Update existing student)
 *     - DELETE /api/students/:id       (Delete student)
 * 
 *   TEACHERS:
 *     - GET    /api/teachers           (List all teachers)
 *     - GET    /api/teachers/:id       (Get single teacher)
 *     - POST   /api/teachers           (Create new teacher)
 *     - PUT    /api/teachers/:id       (Update teacher)
 *     - DELETE /api/teachers/:id       (Delete teacher)
 * 
 *   ATTENDANCE:
 *     - GET    /api/attendance         (List all attendance / filter by ?studentId=)
 *     - GET    /api/attendance/:id     (Get single record)
 *     - POST   /api/attendance         (Mark attendance)
 *     - PUT    /api/attendance/:id     (Update attendance)
 *     - DELETE /api/attendance/:id     (Delete attendance record)
 * 
 *   MARKS:
 *     - GET    /api/marks              (List all marks / filter by ?studentId=)
 *     - GET    /api/marks/:id          (Get single mark entry)
 *     - POST   /api/marks              (Add mark entry)
 *     - PUT    /api/marks/:id          (Update marks)
 *     - DELETE /api/marks/:id          (Delete marks entry)
 * ============================================================================
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  StudentService,
  TeacherService,
  AttendanceService,
  MarksService
} from "./in_memory_api.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");

const PORT = process.env.PORT || 3001;

// Helper: send JSON responses with CORS headers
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

// Helper: serve static frontend files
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

// Create the HTTP server
const server = http.createServer(async (req, res) => {
  // Handle CORS preflight options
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
  const searchParams = Object.fromEntries(parsedUrl.searchParams.entries());

  try {
    // ------------------------------------------------------------------------
    // API: STUDENTS MODULE
    // ------------------------------------------------------------------------
    if (pathname === "/api/students" && req.method === "GET") {
      const list = StudentService.getAll(searchParams);
      return sendJson(res, 200, { success: true, count: list.length, data: list });
    }

    const studentMatch = pathname.match(/^\/api\/students\/(\d+)$/);
    if (studentMatch && req.method === "GET") {
      const id = studentMatch[1];
      const student = StudentService.getById(id);
      if (!student) return sendJson(res, 404, { success: false, message: `Student with ID ${id} not found` });
      return sendJson(res, 200, { success: true, data: student });
    }

    if (pathname === "/api/students" && req.method === "POST") {
      const body = await parseBody(req);
      const created = StudentService.create(body);
      return sendJson(res, 201, { success: true, message: "Student created successfully", data: created });
    }

    if (studentMatch && req.method === "PUT") {
      const id = studentMatch[1];
      const body = await parseBody(req);
      const updated = StudentService.update(id, body);
      if (!updated) return sendJson(res, 404, { success: false, message: `Student with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: "Student updated successfully", data: updated });
    }

    if (studentMatch && req.method === "DELETE") {
      const id = studentMatch[1];
      const deleted = StudentService.delete(id);
      if (!deleted) return sendJson(res, 404, { success: false, message: `Student with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: `Student with ID ${id} deleted successfully` });
    }

    // ------------------------------------------------------------------------
    // API: TEACHERS MODULE
    // ------------------------------------------------------------------------
    if (pathname === "/api/teachers" && req.method === "GET") {
      const list = TeacherService.getAll(searchParams);
      return sendJson(res, 200, { success: true, count: list.length, data: list });
    }

    const teacherMatch = pathname.match(/^\/api\/teachers\/(\d+)$/);
    if (teacherMatch && req.method === "GET") {
      const id = teacherMatch[1];
      const teacher = TeacherService.getById(id);
      if (!teacher) return sendJson(res, 404, { success: false, message: `Teacher with ID ${id} not found` });
      return sendJson(res, 200, { success: true, data: teacher });
    }

    if (pathname === "/api/teachers" && req.method === "POST") {
      const body = await parseBody(req);
      const created = TeacherService.create(body);
      return sendJson(res, 201, { success: true, message: "Teacher created successfully", data: created });
    }

    if (teacherMatch && req.method === "PUT") {
      const id = teacherMatch[1];
      const body = await parseBody(req);
      const updated = TeacherService.update(id, body);
      if (!updated) return sendJson(res, 404, { success: false, message: `Teacher with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: "Teacher updated successfully", data: updated });
    }

    if (teacherMatch && req.method === "DELETE") {
      const id = teacherMatch[1];
      const deleted = TeacherService.delete(id);
      if (!deleted) return sendJson(res, 404, { success: false, message: `Teacher with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: `Teacher with ID ${id} deleted successfully` });
    }

    // ------------------------------------------------------------------------
    // API: ATTENDANCE MODULE
    // ------------------------------------------------------------------------
    if (pathname === "/api/attendance" && req.method === "GET") {
      const list = AttendanceService.getAll(searchParams);
      return sendJson(res, 200, { success: true, count: list.length, data: list });
    }

    const attendanceMatch = pathname.match(/^\/api\/attendance\/(\d+)$/);
    if (attendanceMatch && req.method === "GET") {
      const id = attendanceMatch[1];
      const record = AttendanceService.getById(id);
      if (!record) return sendJson(res, 404, { success: false, message: `Attendance record with ID ${id} not found` });
      return sendJson(res, 200, { success: true, data: record });
    }

    if (pathname === "/api/attendance" && req.method === "POST") {
      const body = await parseBody(req);
      const created = AttendanceService.create(body);
      return sendJson(res, 201, { success: true, message: "Attendance marked successfully", data: created });
    }

    if (attendanceMatch && req.method === "PUT") {
      const id = attendanceMatch[1];
      const body = await parseBody(req);
      const updated = AttendanceService.update(id, body);
      if (!updated) return sendJson(res, 404, { success: false, message: `Attendance record with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: "Attendance updated successfully", data: updated });
    }

    if (attendanceMatch && req.method === "DELETE") {
      const id = attendanceMatch[1];
      const deleted = AttendanceService.delete(id);
      if (!deleted) return sendJson(res, 404, { success: false, message: `Attendance record with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: `Attendance record with ID ${id} deleted successfully` });
    }

    // ------------------------------------------------------------------------
    // API: MARKS MODULE
    // ------------------------------------------------------------------------
    if (pathname === "/api/marks" && req.method === "GET") {
      const list = MarksService.getAll(searchParams);
      return sendJson(res, 200, { success: true, count: list.length, data: list });
    }

    const marksMatch = pathname.match(/^\/api\/marks\/(\d+)$/);
    if (marksMatch && req.method === "GET") {
      const id = marksMatch[1];
      const record = MarksService.getById(id);
      if (!record) return sendJson(res, 404, { success: false, message: `Marks record with ID ${id} not found` });
      return sendJson(res, 200, { success: true, data: record });
    }

    if (pathname === "/api/marks" && req.method === "POST") {
      const body = await parseBody(req);
      const created = MarksService.create(body);
      return sendJson(res, 201, { success: true, message: "Marks added successfully", data: created });
    }

    if (marksMatch && req.method === "PUT") {
      const id = marksMatch[1];
      const body = await parseBody(req);
      const updated = MarksService.update(id, body);
      if (!updated) return sendJson(res, 404, { success: false, message: `Marks record with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: "Marks updated successfully", data: updated });
    }

    if (marksMatch && req.method === "DELETE") {
      const id = marksMatch[1];
      const deleted = MarksService.delete(id);
      if (!deleted) return sendJson(res, 404, { success: false, message: `Marks record with ID ${id} not found` });
      return sendJson(res, 200, { success: true, message: `Marks record with ID ${id} deleted successfully` });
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

    // 404 Fallback
    return sendJson(res, 404, { success: false, message: `Route ${req.method} ${pathname} not found` });

  } catch (error) {
    return sendJson(res, 400, { success: false, error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  PART 1: Student Management System (In-Memory API)`);
  console.log(`  Student: Roman Fatima (241878) - Air University`);
  console.log(`  Server running at: http://localhost:${PORT}`);
  console.log(`=======================================================`);
});

export default server;
