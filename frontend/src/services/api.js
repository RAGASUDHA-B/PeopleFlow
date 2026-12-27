let memoryToken = null;

export function getToken() {
  try {
    return localStorage.getItem('peopleflow_token') || memoryToken;
  } catch {
    return memoryToken;
  }
}

export function getSavedUser() {
  try {
    const user = JSON.parse(localStorage.getItem('peopleflow_user'));
    return user && typeof user.email === 'string' && typeof user.role === 'string' ? user : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  memoryToken = token;
  try {
    localStorage.setItem('peopleflow_token', token);
    localStorage.setItem('peopleflow_user', JSON.stringify(user));
  } catch {
    // Keep the session in memory if browser storage is unavailable.
  }
}

export function clearSession() {
  memoryToken = null;
  try {
    localStorage.removeItem('peopleflow_token');
    localStorage.removeItem('peopleflow_user');
  } catch {
    // Storage may be disabled by the browser.
  }
}

async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...options.headers
    }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error?.message || `Request failed (${response.status})`);
  }
  return response.json();
}

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  employees: search => request(`/employees${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createEmployee: data => request('/employees', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployee: (id, data) => request(`/employees/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deactivateEmployee: id => request(`/employees/${id}`, { method: 'DELETE' }),
  checkIn: () => request('/attendance/check-in', { method: 'POST' }),
  checkOut: () => request('/attendance/check-out', { method: 'POST' }),
  attendance: () => request('/attendance/history'),
  leaves: () => request('/leaves'),
  createLeave: data => request('/leaves', { method: 'POST', body: JSON.stringify(data) }),
  reviewLeave: (id, status) => request(`/leaves/${id}/review`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  salary: employeeId => request(`/salary-structures/${employeeId}`),
  setSalary: data => request('/salary-structures', { method: 'POST', body: JSON.stringify(data) }),
  payroll: () => request('/payroll'),
  generatePayroll: data => request('/payroll/generate', { method: 'POST', body: JSON.stringify(data) }),
  reports: () => request('/reports/summary')
  ,downloadEmployeesCsv: async () => {
    const response = await fetch('/api/reports/employees/csv', {
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    if (!response.ok) throw new Error('Could not download employee CSV');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'employees.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }
};

