// Falls back to "/api" for local dev (Vite's proxy forwards that to
// localhost:4000). For a deployed build, set VITE_API_URL to your real
// backend URL, e.g. https://your-backend.onrender.com/api
const BASE_URL = import.meta.env.VITE_API_URL || "/api";

function getToken() {
  return localStorage.getItem("token");
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

/** For multipart/form-data requests (file upload) — no JSON content-type, browser sets it with boundary. */
async function requestForm(path, formData) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload, auth: false }),
  verify: (payload) => request("/auth/verify", { method: "POST", body: payload, auth: false }),
  resendCode: (payload) => request("/auth/resend-code", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload, auth: false }),

  ask: (question, department) => request("/query", { method: "POST", body: { question, department } }),

  myResults: () => request("/results/me"),

  // Curriculum / academic results management (admin)
  createCourse: (payload) => request("/results/courses", { method: "POST", body: payload }),
  listCourses: (department) => request(`/results/courses${department ? `?department=${encodeURIComponent(department)}` : ""}`),
  createOffering: (payload) => request("/results/offerings", { method: "POST", body: payload }),
  listOfferings: ({ department, session, termCode, examinationYear }) =>
    request(
      `/results/offerings?department=${encodeURIComponent(department)}&session=${encodeURIComponent(session)}&termCode=${encodeURIComponent(termCode)}&examinationYear=${encodeURIComponent(examinationYear)}`
    ),
  createBatch: (payload) => request("/results/batches", { method: "POST", body: payload }),
  listBatches: () => request("/results/batches"),
  uploadBatchGrades: (batchId, csv) => request(`/results/batches/${batchId}/grades`, { method: "POST", body: { csv } }),
  lockBatch: (batchId) => request(`/results/batches/${batchId}/lock`, { method: "PATCH" }),
  publishBatch: (batchId) => request(`/results/batches/${batchId}/publish`, { method: "PATCH" }),

  notifications: () => request("/notifications"),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: "PATCH" }),

  searchEquipment: (q) => request(`/equipment/search?q=${encodeURIComponent(q)}`),
  requestBorrow: (equipmentId) => request(`/equipment/${equipmentId}/borrow-request`, { method: "POST" }),
  bulkUploadEquipment: ({ file, text, labRoom, department, borrowProcedure, contactPerson }) => {
    const formData = new FormData();
    if (file) formData.append("file", file);
    if (text) formData.append("text", text);
    formData.append("labRoom", labRoom);
    if (department) formData.append("department", department);
    if (borrowProcedure) formData.append("borrowProcedure", borrowProcedure);
    if (contactPerson) formData.append("contactPerson", contactPerson);
    return requestForm("/equipment/bulk-upload", formData);
  },

  addPreVerification: (payload) => request("/admin/pre-verifications", { method: "POST", body: payload }),
  listPreVerifications: () => request("/admin/pre-verifications"),
  listEquipmentDemand: () => request("/admin/equipment-demand"),

  uploadDocument: (payload) => request("/documents", { method: "POST", body: payload }),
  uploadDocumentFile: (file, meta) => {
    const formData = new FormData();
    formData.append("file", file);
    Object.entries(meta).forEach(([key, value]) => {
      if (value) formData.append(key, value);
    });
    return requestForm("/documents/upload", formData);
  },

  analyticsOverview: () => request("/analytics/overview"),

  // Attendance
  myOfferings: () => request("/attendance/my-offerings"),
  attendanceRoster: (offeringTeacherId, section) =>
    request(`/attendance/roster?offeringTeacherId=${offeringTeacherId}${section ? `&section=${encodeURIComponent(section)}` : ""}`),
  submitAttendanceClass: (payload) => request("/attendance/classes", { method: "POST", body: payload }),
  listAttendanceClasses: (offeringTeacherId) => request(`/attendance/classes?offeringTeacherId=${offeringTeacherId}`),
  attendanceSummary: (offeringTeacherId) => request(`/attendance/summary?offeringTeacherId=${offeringTeacherId}`),
  myAttendance: () => request("/attendance/me"),
  setStudentStatus: (roll, department, status) =>
    request(`/admin/students/${encodeURIComponent(roll)}/status`, { method: "PATCH", body: { department, status } }),
  lookupStudent: (roll, department) =>
    request(`/admin/students/${encodeURIComponent(roll)}?department=${encodeURIComponent(department)}`),
  setStudentSection: (roll, department, section) =>
    request(`/admin/students/${encodeURIComponent(roll)}/section`, { method: "PATCH", body: { department, section } }),
  searchStudentByRoll: (roll) => request(`/admin/students-search?roll=${encodeURIComponent(roll)}`),
  setStudentDepartment: (roll, currentDepartment, newDepartment) =>
    request(`/admin/students/${encodeURIComponent(roll)}/department`, {
      method: "PATCH",
      body: { currentDepartment, newDepartment },
    }),
  setStudentAcademicInfo: (roll, department, { session, yearSemester }) =>
    request(`/admin/students/${encodeURIComponent(roll)}/academic-info`, {
      method: "PATCH",
      body: { department, session, yearSemester },
    }),
  promoteStudents: (payload) => request("/admin/promote-students", { method: "POST", body: payload }),

  // Public reference data (no auth) — needed on the Register page,
  // before the person has an account.
  referenceDepartments: () => request("/reference/departments", { auth: false }),
  referenceHalls: () => request("/reference/halls", { auth: false }),
  referencePositions: (category) =>
    request(`/reference/positions${category ? `?category=${category}` : ""}`, { auth: false }),
};

export { getToken };