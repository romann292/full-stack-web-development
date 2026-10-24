/**
 * ============================================================================
 * Lab Task 07 (Part 1) - Student Management System (In-Memory API)
 * Student: Roman Fatima (Roll No: 241878) - BSCS 5A
 * ============================================================================
 * This module maintains all data in-memory (RAM) inside JavaScript arrays.
 * It provides full CRUD operations for:
 *   1. Student (Create, Read, Update, Delete)
 *   2. Teacher (Create, Read, Update, Delete)
 *   3. Attendance (Create, Read, Update, Delete)
 *   4. Marks (Create, Read, Update, Delete)
 * ============================================================================
 */

// -------------------------------------------------------------
// 1. IN-MEMORY DATA STORAGE (Reset on server restart)
// -------------------------------------------------------------
let students = [
  {
    id: 1,
    name: "Roman Fatima",
    rollNo: "241878",
    department: "Computer Science",
    semester: 5,
    email: "roman.fatima@student.air.edu.pk",
    phone: "0300-1234567"
  },
  {
    id: 2,
    name: "Ali Ahmed",
    rollNo: "241801",
    department: "Computer Science",
    semester: 5,
    email: "ali.ahmed@student.air.edu.pk",
    phone: "0301-7654321"
  },
  {
    id: 3,
    name: "Ayesha Khan",
    rollNo: "241815",
    department: "Software Engineering",
    semester: 5,
    email: "ayesha.khan@student.air.edu.pk",
    phone: "0302-9876543"
  }
];

let teachers = [
  {
    id: 1,
    name: "Dr. Usman Tariq",
    employeeId: "T-101",
    department: "Computer Science",
    subject: "Full Stack Web Development",
    email: "usman.tariq@air.edu.pk"
  },
  {
    id: 2,
    name: "Prof. Sarah Malik",
    employeeId: "T-102",
    department: "Software Engineering",
    subject: "Operating Systems",
    email: "sarah.malik@air.edu.pk"
  }
];

let attendance = [
  {
    id: 1,
    studentId: 1,
    studentName: "Roman Fatima",
    course: "Full Stack Web Development",
    date: "2026-10-20",
    status: "Present" // Present, Absent, Late
  },
  {
    id: 2,
    studentId: 2,
    studentName: "Ali Ahmed",
    course: "Full Stack Web Development",
    date: "2026-10-20",
    status: "Present"
  },
  {
    id: 3,
    studentId: 3,
    studentName: "Ayesha Khan",
    course: "Full Stack Web Development",
    date: "2026-10-20",
    status: "Absent"
  }
];

let marks = [
  {
    id: 1,
    studentId: 1,
    studentName: "Roman Fatima",
    course: "Full Stack Web Development",
    examType: "Midterm", // Midterm, Final, Quiz 1, Assignment 1
    totalMarks: 50,
    obtainedMarks: 47,
    percentage: 94
  },
  {
    id: 2,
    studentId: 2,
    studentName: "Ali Ahmed",
    course: "Full Stack Web Development",
    examType: "Midterm",
    totalMarks: 50,
    obtainedMarks: 41,
    percentage: 82
  },
  {
    id: 3,
    studentId: 3,
    studentName: "Ayesha Khan",
    course: "Full Stack Web Development",
    examType: "Midterm",
    totalMarks: 50,
    obtainedMarks: 38,
    percentage: 76
  }
];

// ID Counters for auto-incrementing primary keys
let nextStudentId = 4;
let nextTeacherId = 3;
let nextAttendanceId = 4;
let nextMarksId = 4;

// -------------------------------------------------------------
// 2. STUDENT MODULE (CRUD)
// -------------------------------------------------------------
export const StudentService = {
  // CREATE
  create(data) {
    if (!data.name || !data.rollNo) {
      throw new Error("Student name and roll number are required.");
    }
    const newStudent = {
      id: nextStudentId++,
      name: data.name.trim(),
      rollNo: data.rollNo.trim(),
      department: data.department || "Computer Science",
      semester: Number(data.semester) || 1,
      email: data.email || "",
      phone: data.phone || ""
    };
    students.push(newStudent);
    return newStudent;
  },

  // READ (All + Optional Filtering)
  getAll(filter = {}) {
    let result = [...students];
    if (filter.department) {
      result = result.filter(s => s.department.toLowerCase() === filter.department.toLowerCase());
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(s => s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q));
    }
    return result;
  },

  // READ (Single by ID)
  getById(id) {
    const student = students.find(s => s.id === Number(id));
    return student || null;
  },

  // UPDATE
  update(id, data) {
    const index = students.findIndex(s => s.id === Number(id));
    if (index === -1) return null;

    students[index] = {
      ...students[index],
      ...data,
      id: Number(id) // Ensure ID never gets overwritten
    };
    return students[index];
  },

  // DELETE
  delete(id) {
    const index = students.findIndex(s => s.id === Number(id));
    if (index === -1) return false;
    students.splice(index, 1);
    return true;
  }
};

// -------------------------------------------------------------
// 3. TEACHER MODULE (CRUD)
// -------------------------------------------------------------
export const TeacherService = {
  // CREATE
  create(data) {
    if (!data.name || !data.employeeId) {
      throw new Error("Teacher name and employee ID are required.");
    }
    const newTeacher = {
      id: nextTeacherId++,
      name: data.name.trim(),
      employeeId: data.employeeId.trim(),
      department: data.department || "Computer Science",
      subject: data.subject || "General",
      email: data.email || ""
    };
    teachers.push(newTeacher);
    return newTeacher;
  },

  // READ (All)
  getAll(filter = {}) {
    let result = [...teachers];
    if (filter.department) {
      result = result.filter(t => t.department.toLowerCase() === filter.department.toLowerCase());
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(t => t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q));
    }
    return result;
  },

  // READ (Single by ID)
  getById(id) {
    const teacher = teachers.find(t => t.id === Number(id));
    return teacher || null;
  },

  // UPDATE
  update(id, data) {
    const index = teachers.findIndex(t => t.id === Number(id));
    if (index === -1) return null;

    teachers[index] = {
      ...teachers[index],
      ...data,
      id: Number(id)
    };
    return teachers[index];
  },

  // DELETE
  delete(id) {
    const index = teachers.findIndex(t => t.id === Number(id));
    if (index === -1) return false;
    teachers.splice(index, 1);
    return true;
  }
};

// -------------------------------------------------------------
// 4. ATTENDANCE MODULE (CRUD)
// -------------------------------------------------------------
export const AttendanceService = {
  // CREATE
  create(data) {
    if (!data.studentId || !data.status) {
      throw new Error("Student ID and attendance status are required.");
    }
    const student = StudentService.getById(data.studentId);
    const newRecord = {
      id: nextAttendanceId++,
      studentId: Number(data.studentId),
      studentName: student ? student.name : (data.studentName || "Unknown Student"),
      course: data.course || "Web Development",
      date: data.date || new Date().toISOString().split("T")[0],
      status: data.status // Present, Absent, Late
    };
    attendance.push(newRecord);
    return newRecord;
  },

  // READ (All + Filter by Student)
  getAll(filter = {}) {
    let result = [...attendance];
    if (filter.studentId) {
      result = result.filter(a => a.studentId === Number(filter.studentId));
    }
    if (filter.course) {
      result = result.filter(a => a.course.toLowerCase() === filter.course.toLowerCase());
    }
    if (filter.date) {
      result = result.filter(a => a.date === filter.date);
    }
    return result;
  },

  // READ (Single by ID)
  getById(id) {
    const record = attendance.find(a => a.id === Number(id));
    return record || null;
  },

  // UPDATE
  update(id, data) {
    const index = attendance.findIndex(a => a.id === Number(id));
    if (index === -1) return null;

    attendance[index] = {
      ...attendance[index],
      ...data,
      id: Number(id)
    };
    return attendance[index];
  },

  // DELETE
  delete(id) {
    const index = attendance.findIndex(a => a.id === Number(id));
    if (index === -1) return false;
    attendance.splice(index, 1);
    return true;
  }
};

// -------------------------------------------------------------
// 5. MARKS MODULE (CRUD)
// -------------------------------------------------------------
export const MarksService = {
  // CREATE
  create(data) {
    if (!data.studentId || data.obtainedMarks === undefined || data.totalMarks === undefined) {
      throw new Error("Student ID, total marks, and obtained marks are required.");
    }
    const student = StudentService.getById(data.studentId);
    const total = Number(data.totalMarks);
    const obtained = Number(data.obtainedMarks);
    const percentage = total > 0 ? Number(((obtained / total) * 100).toFixed(1)) : 0;

    const newMark = {
      id: nextMarksId++,
      studentId: Number(data.studentId),
      studentName: student ? student.name : (data.studentName || "Unknown Student"),
      course: data.course || "Web Development",
      examType: data.examType || "Quiz",
      totalMarks: total,
      obtainedMarks: obtained,
      percentage
    };
    marks.push(newMark);
    return newMark;
  },

  // READ (All + Filter by Student)
  getAll(filter = {}) {
    let result = [...marks];
    if (filter.studentId) {
      result = result.filter(m => m.studentId === Number(filter.studentId));
    }
    if (filter.course) {
      result = result.filter(m => m.course.toLowerCase() === filter.course.toLowerCase());
    }
    return result;
  },

  // READ (Single by ID)
  getById(id) {
    const record = marks.find(m => m.id === Number(id));
    return record || null;
  },

  // UPDATE
  update(id, data) {
    const index = marks.findIndex(m => m.id === Number(id));
    if (index === -1) return null;

    const current = marks[index];
    const total = data.totalMarks !== undefined ? Number(data.totalMarks) : current.totalMarks;
    const obtained = data.obtainedMarks !== undefined ? Number(data.obtainedMarks) : current.obtainedMarks;
    const percentage = total > 0 ? Number(((obtained / total) * 100).toFixed(1)) : 0;

    marks[index] = {
      ...current,
      ...data,
      totalMarks: total,
      obtainedMarks: obtained,
      percentage,
      id: Number(id)
    };
    return marks[index];
  },

  // DELETE
  delete(id) {
    const index = marks.findIndex(m => m.id === Number(id));
    if (index === -1) return false;
    marks.splice(index, 1);
    return true;
  }
};
