const repo = require('../repositories/peopleRepository');
const { AppError } = require('../utils/errors');

async function listEmployees(req, res) { res.json({ success: true, data: (await repo.listEmployees(req.query)).rows }); }
async function getEmployee(req, res) {
  if (req.user.role === 'employee' && req.user.employeeId !== req.params.id) {
    throw new AppError('You can only view your own employee profile', 403, 'FORBIDDEN');
  }
  const { rows } = await repo.getEmployee(req.params.id);
  if (!rows[0]) throw new AppError('Employee not found', 404, 'NOT_FOUND');
  res.json({ success: true, data: rows[0] });
}
async function createEmployee(req, res) { res.status(201).json({ success: true, data: (await repo.createEmployee(req.body)).rows[0] }); }
async function updateEmployee(req, res) {
  const { rows } = await repo.updateEmployee(req.params.id, req.body);
  if (!rows[0]) throw new AppError('Employee not found', 404, 'NOT_FOUND');
  res.json({ success: true, data: rows[0] });
}
async function deactivateEmployee(req, res) {
  const { rows } = await repo.deactivateEmployee(req.params.id);
  if (!rows[0]) throw new AppError('Employee not found', 404, 'NOT_FOUND');
  res.json({ success: true, data: rows[0] });
}
async function checkIn(req, res) {
  const employeeId = req.user.role === 'employee' ? req.user.employeeId : req.params.employeeId;
  if (!employeeId) throw new AppError('Employee profile is not linked', 400, 'NO_EMPLOYEE_PROFILE');
  res.status(201).json({ success: true, data: (await repo.checkIn(employeeId)).rows[0] });
}
async function checkOut(req, res) {
  const employeeId = req.user.role === 'employee' ? req.user.employeeId : req.params.employeeId;
  if (!employeeId) throw new AppError('Employee profile is not linked', 400, 'NO_EMPLOYEE_PROFILE');
  const { rows } = await repo.checkOut(employeeId);
  if (!rows[0]) throw new AppError('No open attendance record for today', 409, 'ATTENDANCE_CLOSED');
  res.json({ success: true, data: rows[0] });
}
async function attendanceHistory(req, res) {
  const employeeId = req.user.role === 'employee' ? req.user.employeeId : req.params.employeeId;
  res.json({ success: true, data: (await repo.attendanceHistory(employeeId)).rows });
}
async function createLeave(req, res) {
  const data = req.user.role === 'employee'
    ? { ...req.body, employeeId: req.user.employeeId }
    : req.body;
  if (!data.employeeId) throw new AppError('Employee profile is not linked', 400, 'NO_EMPLOYEE_PROFILE');
  res.status(201).json({ success: true, data: (await repo.createLeave(data)).rows[0] });
}
async function listLeaves(req, res) {
  const employeeId = req.user.role === 'employee' ? req.user.employeeId : null;
  res.json({ success: true, data: (await repo.listLeaves(employeeId)).rows });
}
async function reviewLeave(req, res) {
  const { status, comment } = req.body;
  if (!['approved','rejected'].includes(status)) throw new AppError('Status must be approved or rejected', 400, 'INVALID_STATUS');
  const { rows } = await repo.reviewLeave(req.params.id, status, req.user.sub, comment);
  if (!rows[0]) throw new AppError('Leave request not found or already reviewed', 404, 'NOT_FOUND');
  res.json({ success: true, data: rows[0] });
}
async function upsertSalary(req, res) { res.status(201).json({ success: true, data: (await repo.upsertSalary(req.body)).rows[0] }); }
async function getSalary(req, res) {
  if (req.user.role === 'employee' && req.user.employeeId !== req.params.employeeId) {
    throw new AppError('You can only view your own salary', 403, 'FORBIDDEN');
  }
  const { rows } = await repo.getSalary(req.params.employeeId);
  res.json({ success: true, data: rows[0] || null });
}
async function generatePayroll(req, res) {
  const { rows } = await repo.generatePayroll(req.body, req.user.sub);
  if (!rows[0]) throw new AppError('No salary structure exists for this employee before the pay period', 400, 'NO_SALARY_STRUCTURE');
  res.status(201).json({ success: true, data: rows[0] });
}
async function listPayroll(req, res) {
  const employeeId = req.user.role === 'employee' ? req.user.employeeId : null;
  res.json({ success: true, data: (await repo.listPayroll(req.query.year, req.query.month, employeeId)).rows });
}
async function reports(req, res) {
  const [employees, attendance, leave, payroll] = await repo.reports();
  res.json({ success: true, data: { employees: employees.rows, attendance: attendance.rows, leave: leave.rows, payroll: payroll.rows } });
}
async function exportEmployees(req, res) {
  const { rows } = await repo.listEmployees(req.query);
  const fields = ['employee_code','first_name','last_name','email','phone','department','designation','is_active'];
  const escape = v => `"${String(v ?? '').replace(/"/g,'""')}"`;
  res.setHeader('Content-Type','text/csv');
  res.setHeader('Content-Disposition','attachment; filename="employees.csv"');
  res.send([fields.join(','), ...rows.map(row => fields.map(f => escape(row[f])).join(','))].join('\n'));
}

module.exports = { listEmployees, getEmployee, createEmployee, updateEmployee, deactivateEmployee, checkIn, checkOut, attendanceHistory, createLeave, listLeaves, reviewLeave, upsertSalary, getSalary, generatePayroll, listPayroll, reports, exportEmployees };

