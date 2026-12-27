CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE roles (
  id SMALLSERIAL PRIMARY KEY,
  name VARCHAR(20) NOT NULL UNIQUE,
  description VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id SMALLINT NOT NULL REFERENCES roles(id),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  employee_code VARCHAR(30) NOT NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(30),
  department VARCHAR(100) NOT NULL,
  designation VARCHAR(100) NOT NULL,
  employment_type VARCHAR(30) NOT NULL DEFAULT 'full_time',
  hire_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'present',
  notes VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT attendance_unique_employee_day UNIQUE (employee_id, work_date),
  CONSTRAINT attendance_checkout_after_checkin CHECK (check_out_at IS NULL OR check_in_at IS NULL OR check_out_at >= check_in_at)
);

CREATE TABLE leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type VARCHAR(30) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason VARCHAR(1000) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES users(id),
  review_comment VARCHAR(1000),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT leave_valid_dates CHECK (end_date >= start_date),
  CONSTRAINT leave_valid_status CHECK (status IN ('pending','approved','rejected','cancelled'))
);

CREATE TABLE salary_structures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  basic_salary NUMERIC(12,2) NOT NULL,
  allowances NUMERIC(12,2) NOT NULL DEFAULT 0,
  deductions NUMERIC(12,2) NOT NULL DEFAULT 0,
  effective_from DATE NOT NULL,
  effective_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT salary_positive_amounts CHECK (basic_salary >= 0 AND allowances >= 0 AND deductions >= 0),
  CONSTRAINT salary_valid_dates CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE TABLE payroll (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  salary_structure_id UUID NOT NULL REFERENCES salary_structures(id),
  pay_year SMALLINT NOT NULL,
  pay_month SMALLINT NOT NULL,
  gross_salary NUMERIC(12,2) NOT NULL,
  deductions NUMERIC(12,2) NOT NULL,
  net_salary NUMERIC(12,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  processed_by UUID REFERENCES users(id),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT payroll_unique_employee_month UNIQUE (employee_id, pay_year, pay_month),
  CONSTRAINT payroll_valid_month CHECK (pay_month BETWEEN 1 AND 12),
  CONSTRAINT payroll_valid_amounts CHECK (gross_salary >= 0 AND deductions >= 0 AND net_salary >= 0),
  CONSTRAINT payroll_valid_status CHECK (status IN ('draft','processed','paid'))
);

CREATE TABLE payslips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_id UUID NOT NULL UNIQUE REFERENCES payroll(id) ON DELETE CASCADE,
  payslip_number VARCHAR(50) NOT NULL UNIQUE,
  generated_by UUID REFERENCES users(id),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes VARCHAR(1000)
);

CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_employees_department ON employees(department);
CREATE INDEX idx_employees_active ON employees(is_active);
CREATE INDEX idx_attendance_employee_date ON attendance(employee_id, work_date);
CREATE INDEX idx_leave_employee_status ON leave_requests(employee_id, status);
CREATE INDEX idx_leave_dates ON leave_requests(start_date, end_date);
CREATE INDEX idx_salary_employee_effective ON salary_structures(employee_id, effective_from);
CREATE INDEX idx_payroll_period ON payroll(pay_year, pay_month);

INSERT INTO roles (name, description) VALUES
  ('admin', 'System administrator'),
  ('hr', 'Human resources manager'),
  ('employee', 'Employee self-service user');

INSERT INTO users (role_id, email, password_hash)
SELECT r.id, 'admin@peopleflow.test', crypt('Admin@123', gen_salt('bf'))
FROM roles r WHERE r.name = 'admin';

INSERT INTO users (role_id, email, password_hash)
SELECT r.id, 'hr@peopleflow.test', crypt('Hr@12345', gen_salt('bf'))
FROM roles r WHERE r.name = 'hr';

INSERT INTO employees (employee_code, first_name, last_name, email, phone, department, designation, hire_date)
VALUES
  ('PF-ADM-001', 'Asha', 'Admin', 'admin@peopleflow.test', '555-0101', 'Administration', 'System Administrator', DATE '2023-01-10'),
  ('PF-HR-001', 'Hannah', 'Reed', 'hr@peopleflow.test', '555-0102', 'Human Resources', 'HR Manager', DATE '2023-02-15'),
  ('PF-EMP-001', 'Ethan', 'Clark', 'ethan.clark@peopleflow.test', '555-0103', 'Engineering', 'Software Engineer', DATE '2024-03-01'),
  ('PF-EMP-002', 'Maya', 'Singh', 'maya.singh@peopleflow.test', '555-0104', 'Finance', 'Payroll Analyst', DATE '2024-04-15');

INSERT INTO users (role_id, email, password_hash)
SELECT r.id, 'ethan.clark@peopleflow.test', crypt('Employee@123', gen_salt('bf'))
FROM roles r WHERE r.name = 'employee';

UPDATE employees e
SET user_id = u.id
FROM users u
WHERE u.email = e.email
  AND u.email IN ('admin@peopleflow.test','hr@peopleflow.test','ethan.clark@peopleflow.test');

INSERT INTO salary_structures (employee_id, basic_salary, allowances, deductions, effective_from)
SELECT id, 72000, 12000, 4800, DATE '2024-01-01'
FROM employees WHERE employee_code='PF-EMP-001';

INSERT INTO salary_structures (employee_id, basic_salary, allowances, deductions, effective_from)
SELECT id, 68000, 9500, 4200, DATE '2024-01-01'
FROM employees WHERE employee_code='PF-EMP-002';

INSERT INTO attendance (employee_id, work_date, check_in_at, check_out_at)
SELECT id, CURRENT_DATE - 1, (CURRENT_DATE - 1) + TIME '09:02',
       (CURRENT_DATE - 1) + TIME '17:31'
FROM employees WHERE employee_code='PF-EMP-001';

INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, reason, status)
SELECT id, 'casual', CURRENT_DATE + 7, CURRENT_DATE + 8,
       'Fictional family event', 'pending'
FROM employees WHERE employee_code='PF-EMP-001';

