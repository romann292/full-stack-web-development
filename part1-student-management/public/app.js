/**
 * Frontend Logic for Student Management System (Lab 7 Part 1)
 * Author: Roman Fatima (241878)
 */

const API_BASE = ""; // Relative to server root

// Global cached lists
let studentsCache = [];
let teachersCache = [];
let attendanceCache = [];
let marksCache = [];

// DOM Ready
document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  setupApiTesterControls();
  refreshAllData();

  // Search listeners
  document.getElementById("student-search").addEventListener("input", filterStudents);
  document.getElementById("teacher-search").addEventListener("input", filterTeachers);
});

// Tab navigation
function setupTabs() {
  const tabs = document.querySelectorAll(".tab-btn");
  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
      
      btn.classList.add("active");
      const targetId = btn.getAttribute("data-tab");
      document.getElementById(targetId).classList.add("active");
    });
  });
}

// Refresh all modules from server
async function refreshAllData() {
  await Promise.all([
    loadStudents(),
    loadTeachers(),
    loadAttendance(),
    loadMarks()
  ]);
  updateStats();
}

function updateStats() {
  document.getElementById("count-students").textContent = studentsCache.length;
  document.getElementById("count-teachers").textContent = teachersCache.length;
  document.getElementById("count-attendance").textContent = attendanceCache.length;
  document.getElementById("count-marks").textContent = marksCache.length;
  populateStudentDropdowns();
}

// -------------------------------------------------------------
// 1. STUDENTS MODULE
// -------------------------------------------------------------
async function loadStudents() {
  try {
    const res = await fetch(`${API_BASE}/api/students`);
    const json = await res.json();
    studentsCache = json.data || [];
    renderStudents(studentsCache);
  } catch (err) {
    console.error("Error loading students:", err);
  }
}

function renderStudents(list) {
  const tbody = document.getElementById("students-tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding:2rem;">No student records found. Click "+ Add Student" above.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(s => `
    <tr>
      <td><strong>#${s.id}</strong></td>
      <td><code>${s.rollNo}</code></td>
      <td><strong>${escapeHtml(s.name)}</strong></td>
      <td>${escapeHtml(s.department)}</td>
      <td>Semester ${s.semester}</td>
      <td>${s.email ? `<a href="mailto:${s.email}">${escapeHtml(s.email)}</a>` : "-"}</td>
      <td>${escapeHtml(s.phone || "-")}</td>
      <td class="text-right">
        <button class="btn btn-sm btn-edit" onclick="editStudent(${s.id})">Edit</button>
        <button class="btn btn-sm btn-delete" onclick="deleteStudent(${s.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

function filterStudents() {
  const query = document.getElementById("student-search").value.toLowerCase();
  const filtered = studentsCache.filter(s => 
    s.name.toLowerCase().includes(query) || s.rollNo.toLowerCase().includes(query)
  );
  renderStudents(filtered);
}

function openStudentModal(data = null) {
  document.getElementById("student-form").reset();
  if (data) {
    document.getElementById("student-modal-title").textContent = "Edit Student";
    document.getElementById("student-id").value = data.id;
    document.getElementById("student-name").value = data.name;
    document.getElementById("student-roll").value = data.rollNo;
    document.getElementById("student-dept").value = data.department;
    document.getElementById("student-semester").value = data.semester;
    document.getElementById("student-email").value = data.email || "";
    document.getElementById("student-phone").value = data.phone || "";
  } else {
    document.getElementById("student-modal-title").textContent = "Add Student";
    document.getElementById("student-id").value = "";
  }
  document.getElementById("student-modal").classList.add("open");
}

function editStudent(id) {
  const item = studentsCache.find(s => s.id === id);
  if (item) openStudentModal(item);
}

async function saveStudent(e) {
  e.preventDefault();
  const id = document.getElementById("student-id").value;
  const payload = {
    name: document.getElementById("student-name").value,
    rollNo: document.getElementById("student-roll").value,
    department: document.getElementById("student-dept").value,
    semester: Number(document.getElementById("student-semester").value),
    email: document.getElementById("student-email").value,
    phone: document.getElementById("student-phone").value
  };

  const method = id ? "PUT" : "POST";
  const url = id ? `${API_BASE}/api/students/${id}` : `${API_BASE}/api/students`;

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || result.message || "Failed");
    closeModals();
    await refreshAllData();
  } catch (err) {
    alert("Error saving student: " + err.message);
  }
}

async function deleteStudent(id) {
  if (!confirm(`Are you sure you want to delete student #${id}?`)) return;
  try {
    const res = await fetch(`${API_BASE}/api/students/${id}`, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    await refreshAllData();
  } catch (err) {
    alert("Error deleting student: " + err.message);
  }
}

// -------------------------------------------------------------
// 2. TEACHERS MODULE
// -------------------------------------------------------------
async function loadTeachers() {
  try {
    const res = await fetch(`${API_BASE}/api/teachers`);
    const json = await res.json();
    teachersCache = json.data || [];
    renderTeachers(teachersCache);
  } catch (err) {
    console.error("Error loading teachers:", err);
  }
}

function renderTeachers(list) {
  const tbody = document.getElementById("teachers-tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">No faculty records found.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(t => `
    <tr>
      <td><strong>#${t.id}</strong></td>
      <td><code>${t.employeeId}</code></td>
      <td><strong>${escapeHtml(t.name)}</strong></td>
      <td>${escapeHtml(t.department)}</td>
      <td><span class="badge" style="background:#ede9fe; color:#6d28d9;">${escapeHtml(t.subject)}</span></td>
      <td>${t.email ? `<a href="mailto:${t.email}">${escapeHtml(t.email)}</a>` : "-"}</td>
      <td class="text-right">
        <button class="btn btn-sm btn-edit" onclick="editTeacher(${t.id})">Edit</button>
        <button class="btn btn-sm btn-delete" onclick="deleteTeacher(${t.id})">Delete</button>
      </td>
    </tr>
  `).join("");
}

function filterTeachers() {
  const query = document.getElementById("teacher-search").value.toLowerCase();
  const filtered = teachersCache.filter(t => 
    t.name.toLowerCase().includes(query) || t.subject.toLowerCase().includes(query)
  );
  renderTeachers(filtered);
}

function openTeacherModal(data = null) {
  document.getElementById("teacher-form").reset();
  if (data) {
    document.getElementById("teacher-modal-title").textContent = "Edit Teacher";
    document.getElementById("teacher-id").value = data.id;
    document.getElementById("teacher-name").value = data.name;
    document.getElementById("teacher-empid").value = data.employeeId;
    document.getElementById("teacher-dept").value = data.department;
    document.getElementById("teacher-subject").value = data.subject;
    document.getElementById("teacher-email").value = data.email || "";
  } else {
    document.getElementById("teacher-modal-title").textContent = "Add Teacher";
    document.getElementById("teacher-id").value = "";
  }
  document.getElementById("teacher-modal").classList.add("open");
}

function editTeacher(id) {
  const item = teachersCache.find(t => t.id === id);
  if (item) openTeacherModal(item);
}

async function saveTeacher(e) {
  e.preventDefault();
  const id = document.getElementById("teacher-id").value;
  const payload = {
    name: document.getElementById("teacher-name").value,
    employeeId: document.getElementById("teacher-empid").value,
    department: document.getElementById("teacher-dept").value,
    subject: document.getElementById("teacher-subject").value,
    email: document.getElementById("teacher-email").value
  };

  const method = id ? "PUT" : "POST";
  const url = id ? `${API_BASE}/api/teachers/${id}` : `${API_BASE}/api/teachers`;

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || result.message || "Failed");
    closeModals();
    await refreshAllData();
  } catch (err) {
    alert("Error saving teacher: " + err.message);
  }
}

async function deleteTeacher(id) {
  if (!confirm(`Are you sure you want to delete teacher #${id}?`)) return;
  try {
    const res = await fetch(`${API_BASE}/api/teachers/${id}`, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    await refreshAllData();
  } catch (err) {
    alert("Error deleting teacher: " + err.message);
  }
}

// -------------------------------------------------------------
// 3. ATTENDANCE MODULE
// -------------------------------------------------------------
async function loadAttendance() {
  try {
    const res = await fetch(`${API_BASE}/api/attendance`);
    const json = await res.json();
    attendanceCache = json.data || [];
    renderAttendance(attendanceCache);
  } catch (err) {
    console.error("Error loading attendance:", err);
  }
}

function renderAttendance(list) {
  const tbody = document.getElementById("attendance-tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding:2rem;">No attendance records found.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(a => {
    let badgeClass = "badge-present";
    if (a.status === "Absent") badgeClass = "badge-absent";
    if (a.status === "Late") badgeClass = "badge-late";

    return `
      <tr>
        <td><strong>#${a.id}</strong></td>
        <td><strong>${escapeHtml(a.studentName)}</strong></td>
        <td>${escapeHtml(a.course)}</td>
        <td><code>${a.date}</code></td>
        <td><span class="badge ${badgeClass}">${a.status}</span></td>
        <td class="text-right">
          <button class="btn btn-sm btn-edit" onclick="editAttendance(${a.id})">Edit</button>
          <button class="btn btn-sm btn-delete" onclick="deleteAttendance(${a.id})">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

function openAttendanceModal(data = null) {
  document.getElementById("attendance-form").reset();
  document.getElementById("attendance-date").value = new Date().toISOString().split("T")[0];
  if (data) {
    document.getElementById("attendance-modal-title").textContent = "Edit Attendance";
    document.getElementById("attendance-id").value = data.id;
    document.getElementById("attendance-student").value = data.studentId;
    document.getElementById("attendance-course").value = data.course;
    document.getElementById("attendance-date").value = data.date;
    document.getElementById("attendance-status").value = data.status;
  } else {
    document.getElementById("attendance-modal-title").textContent = "Mark Attendance";
    document.getElementById("attendance-id").value = "";
  }
  document.getElementById("attendance-modal").classList.add("open");
}

function editAttendance(id) {
  const item = attendanceCache.find(a => a.id === id);
  if (item) openAttendanceModal(item);
}

async function saveAttendance(e) {
  e.preventDefault();
  const id = document.getElementById("attendance-id").value;
  const payload = {
    studentId: Number(document.getElementById("attendance-student").value),
    course: document.getElementById("attendance-course").value,
    date: document.getElementById("attendance-date").value,
    status: document.getElementById("attendance-status").value
  };

  const method = id ? "PUT" : "POST";
  const url = id ? `${API_BASE}/api/attendance/${id}` : `${API_BASE}/api/attendance`;

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || result.message || "Failed");
    closeModals();
    await refreshAllData();
  } catch (err) {
    alert("Error saving attendance: " + err.message);
  }
}

async function deleteAttendance(id) {
  if (!confirm(`Delete attendance log #${id}?`)) return;
  try {
    const res = await fetch(`${API_BASE}/api/attendance/${id}`, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    await refreshAllData();
  } catch (err) {
    alert("Error deleting attendance: " + err.message);
  }
}

// -------------------------------------------------------------
// 4. MARKS MODULE
// -------------------------------------------------------------
async function loadMarks() {
  try {
    const res = await fetch(`${API_BASE}/api/marks`);
    const json = await res.json();
    marksCache = json.data || [];
    renderMarks(marksCache);
  } catch (err) {
    console.error("Error loading marks:", err);
  }
}

function calculateGrade(percentage) {
  if (percentage >= 85) return { grade: "A", badge: "badge-grade-a" };
  if (percentage >= 75) return { grade: "B", badge: "badge-grade-b" };
  if (percentage >= 60) return { grade: "C", badge: "badge-grade-c" };
  return { grade: "F", badge: "badge-grade-f" };
}

function renderMarks(list) {
  const tbody = document.getElementById("marks-tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding:2rem;">No marks records found.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(m => {
    const gradeInfo = calculateGrade(m.percentage);
    return `
      <tr>
        <td><strong>#${m.id}</strong></td>
        <td><strong>${escapeHtml(m.studentName)}</strong></td>
        <td>${escapeHtml(m.course)}</td>
        <td><span class="badge" style="background:#e0f2fe; color:#0369a1;">${escapeHtml(m.examType)}</span></td>
        <td><strong>${m.obtainedMarks}</strong> / ${m.totalMarks}</td>
        <td>${m.percentage}%</td>
        <td><span class="badge ${gradeInfo.badge}">${gradeInfo.grade}</span></td>
        <td class="text-right">
          <button class="btn btn-sm btn-edit" onclick="editMarks(${m.id})">Edit</button>
          <button class="btn btn-sm btn-delete" onclick="deleteMarks(${m.id})">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

function openMarksModal(data = null) {
  document.getElementById("marks-form").reset();
  if (data) {
    document.getElementById("marks-modal-title").textContent = "Edit Marks";
    document.getElementById("marks-id").value = data.id;
    document.getElementById("marks-student").value = data.studentId;
    document.getElementById("marks-course").value = data.course;
    document.getElementById("marks-examtype").value = data.examType;
    document.getElementById("marks-total").value = data.totalMarks;
    document.getElementById("marks-obtained").value = data.obtainedMarks;
  } else {
    document.getElementById("marks-modal-title").textContent = "Enter Marks";
    document.getElementById("marks-id").value = "";
  }
  document.getElementById("marks-modal").classList.add("open");
}

function editMarks(id) {
  const item = marksCache.find(m => m.id === id);
  if (item) openMarksModal(item);
}

async function saveMarks(e) {
  e.preventDefault();
  const id = document.getElementById("marks-id").value;
  const payload = {
    studentId: Number(document.getElementById("marks-student").value),
    course: document.getElementById("marks-course").value,
    examType: document.getElementById("marks-examtype").value,
    totalMarks: Number(document.getElementById("marks-total").value),
    obtainedMarks: Number(document.getElementById("marks-obtained").value)
  };

  const method = id ? "PUT" : "POST";
  const url = id ? `${API_BASE}/api/marks/${id}` : `${API_BASE}/api/marks`;

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || result.message || "Failed");
    closeModals();
    await refreshAllData();
  } catch (err) {
    alert("Error saving marks: " + err.message);
  }
}

async function deleteMarks(id) {
  if (!confirm(`Delete marks record #${id}?`)) return;
  try {
    const res = await fetch(`${API_BASE}/api/marks/${id}`, { method: "DELETE" });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Failed");
    await refreshAllData();
  } catch (err) {
    alert("Error deleting marks: " + err.message);
  }
}

// -------------------------------------------------------------
// HELPER FUNCTIONS & DROPDOWNS
// -------------------------------------------------------------
function populateStudentDropdowns() {
  const options = studentsCache.map(s => 
    `<option value="${s.id}">${escapeHtml(s.name)} (${s.rollNo})</option>`
  ).join("");

  const attSelect = document.getElementById("attendance-student");
  const marksSelect = document.getElementById("marks-student");
  if (attSelect) attSelect.innerHTML = options;
  if (marksSelect) marksSelect.innerHTML = options;
}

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
// LIVE REST API TESTER
// -------------------------------------------------------------
function setupApiTesterControls() {
  const methodSelect = document.getElementById("api-method");
  const bodyWrapper = document.getElementById("api-body-wrapper");
  methodSelect.addEventListener("change", () => {
    const m = methodSelect.value;
    if (m === "POST" || m === "PUT") {
      bodyWrapper.style.display = "block";
    } else {
      bodyWrapper.style.display = "none";
    }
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
    
    // Refresh caches if state changed
    if (method !== "GET") refreshAllData();
  } catch (err) {
    statusSpan.textContent = "Error";
    statusSpan.style.color = "#f87171";
    codePre.textContent = `// Request failed:\n${err.message}`;
  }
}
