const { z } = require('zod');

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(6) });
const employeeCreateSchema = z.object({
  employeeCode: z.string().min(2).max(30),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email(),
  phone: z.string().max(30).optional(),
  department: z.string().min(1).max(100),
  designation: z.string().min(1).max(100),
  employmentType: z.enum(['full_time','part_time','contract','intern']).default('full_time'),
  hireDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});
const employeeUpdateSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(30).nullable().optional(),
  department: z.string().min(1).max(100).optional(),
  designation: z.string().min(1).max(100).optional(),
  employmentType: z.enum(['full_time','part_time','contract','intern']).optional(),
  isActive: z.boolean().optional()
});
const leaveSchema = z.object({
  employeeId: z.string().uuid(),
  leaveType: z.enum(['annual','sick','casual','unpaid']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().min(3).max(1000)
}).refine(v => v.endDate >= v.startDate, { message: 'End date must not precede start date', path: ['endDate'] });
const salarySchema = z.object({
  employeeId: z.string().uuid(),
  basicSalary: z.number().nonnegative(),
  allowances: z.number().nonnegative().default(0),
  deductions: z.number().nonnegative().default(0),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});
const payrollSchema = z.object({
  employeeId: z.string().uuid(),
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12)
});

module.exports = { loginSchema, employeeCreateSchema, employeeUpdateSchema, leaveSchema, salarySchema, payrollSchema };

