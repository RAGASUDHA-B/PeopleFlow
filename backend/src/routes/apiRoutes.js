const express = require('express');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../utils/errors');
const { notFound } = require('../middleware/error');
const { loginHandler } = require('../controllers/authController');
const c = require('../controllers/apiController');
const s = require('../validators/schemas');

const router = express.Router();
const validate = schema => (req, res, next) => { req.body = schema.parse(req.body); next(); };

router.get('/health', asyncHandler(async (req, res) => {
  await db.query('SELECT 1');
  res.json({ success: true, data: { status: 'healthy', database: 'connected' } });
}));
router.post('/auth/login', validate(s.loginSchema), asyncHandler(loginHandler));

router.get('/employees', authenticate, authorize('admin','hr'), asyncHandler(c.listEmployees));
router.get('/employees/export/csv', authenticate, authorize('admin','hr'), asyncHandler(c.exportEmployees));
router.get('/employees/:id', authenticate, authorize('admin','hr','employee'), asyncHandler(c.getEmployee));
router.post('/employees', authenticate, authorize('admin','hr'), validate(s.employeeCreateSchema), asyncHandler(c.createEmployee));
router.patch('/employees/:id', authenticate, authorize('admin','hr'), validate(s.employeeUpdateSchema), asyncHandler(c.updateEmployee));
router.delete('/employees/:id', authenticate, authorize('admin','hr'), asyncHandler(c.deactivateEmployee));

router.post('/attendance/check-in', authenticate, authorize('employee','admin','hr'), asyncHandler(c.checkIn));
router.post('/attendance/check-out', authenticate, authorize('employee','admin','hr'), asyncHandler(c.checkOut));
router.post('/attendance/employees/:employeeId/check-in', authenticate, authorize('admin','hr'), asyncHandler(c.checkIn));
router.post('/attendance/employees/:employeeId/check-out', authenticate, authorize('admin','hr'), asyncHandler(c.checkOut));
router.get('/attendance/history', authenticate, authorize('employee','admin','hr'), asyncHandler(c.attendanceHistory));
router.get('/attendance/employees/:employeeId/history', authenticate, authorize('admin','hr'), asyncHandler(c.attendanceHistory));

router.post('/leaves', authenticate, authorize('employee','admin','hr'), validate(s.leaveSchema), asyncHandler(c.createLeave));
router.get('/leaves', authenticate, authorize('employee','admin','hr'), asyncHandler(c.listLeaves));
router.patch('/leaves/:id/review', authenticate, authorize('admin','hr'), asyncHandler(c.reviewLeave));

router.post('/salary-structures', authenticate, authorize('admin','hr'), validate(s.salarySchema), asyncHandler(c.upsertSalary));
router.get('/salary-structures/:employeeId', authenticate, authorize('admin','hr','employee'), asyncHandler(c.getSalary));
router.post('/payroll/generate', authenticate, authorize('admin','hr'), validate(s.payrollSchema), asyncHandler(c.generatePayroll));
router.get('/payroll', authenticate, authorize('admin','hr','employee'), asyncHandler(c.listPayroll));
router.get('/reports/summary', authenticate, authorize('admin','hr'), asyncHandler(c.reports));
router.get('/reports/employees/csv', authenticate, authorize('admin','hr'), asyncHandler(c.exportEmployees));
router.use(notFound);

module.exports = router;

