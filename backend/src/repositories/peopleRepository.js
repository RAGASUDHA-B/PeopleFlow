const db = require('../config/database');

module.exports = {
  findUserByEmail(email) {
    return db.query(`
      SELECT u.id, u.email, u.password_hash, u.is_active, r.name AS role,
             e.id AS employee_id
      FROM users u JOIN roles r ON r.id=u.role_id
      LEFT JOIN employees e ON e.user_id=u.id
      WHERE u.email=$1`, [email]);
  },
  updateLastLogin(userId) {
    return db.query('UPDATE users SET last_login_at=CURRENT_TIMESTAMP, updated_at=CURRENT_TIMESTAMP WHERE id=$1', [userId]);
  },
  listEmployees({ search = '', department = '', active = '' }) {
    const where = [];
    const values = [];
    if (search) { values.push(`%${search}%`); where.push(`(e.employee_code ILIKE $${values.length} OR e.first_name ILIKE $${values.length} OR e.last_name ILIKE $${values.length} OR e.email ILIKE $${values.length})`); }
    if (department) { values.push(department); where.push(`e.department=$${values.length}`); }
    if (active !== '') { values.push(active === 'true'); where.push(`e.is_active=$${values.length}`); }
    return db.query(`SELECT e.* FROM employees e ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY e.created_at DESC`, values);
  },
  getEmployee(id) { return db.query('SELECT * FROM employees WHERE id=$1', [id]); },
  createEmployee(data) {
    return db.query(`INSERT INTO employees (employee_code, first_name, last_name, email, phone, department, designation, employment_type, hire_date)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [data.employeeCode, data.firstName, data.lastName, data.email, data.phone || null, data.department, data.designation, data.employmentType, data.hireDate]);
  },
  updateEmployee(id, data) {
    return db.query(`UPDATE employees SET first_name=COALESCE($2,first_name), last_name=COALESCE($3,last_name),
      email=COALESCE($4,email), phone=COALESCE($5,phone), department=COALESCE($6,department),
      designation=COALESCE($7,designation), employment_type=COALESCE($8,employment_type),
      is_active=COALESCE($9,is_active), updated_at=CURRENT_TIMESTAMP
      WHERE id=$1 RETURNING *`,
      [id, data.firstName, data.lastName, data.email, data.phone, data.department, data.designation, data.employmentType, data.isActive]);
  },
  deactivateEmployee(id) { return db.query('UPDATE employees SET is_active=FALSE, updated_at=CURRENT_TIMESTAMP WHERE id=$1 RETURNING *', [id]); },
  checkIn(employeeId) {
    return db.query(`INSERT INTO attendance (employee_id, work_date, check_in_at)
      VALUES ($1,CURRENT_DATE,CURRENT_TIMESTAMP)
      ON CONFLICT (employee_id, work_date) DO UPDATE SET check_in_at=COALESCE(attendance.check_in_at,CURRENT_TIMESTAMP), updated_at=CURRENT_TIMESTAMP
      RETURNING *`, [employeeId]);
  },
  checkOut(employeeId) {
    return db.query(`UPDATE attendance SET check_out_at=CURRENT_TIMESTAMP, updated_at=CURRENT_TIMESTAMP
      WHERE employee_id=$1 AND work_date=CURRENT_DATE AND check_out_at IS NULL RETURNING *`, [employeeId]);
  },
  attendanceHistory(employeeId) {
    const text = employeeId
      ? 'SELECT * FROM attendance WHERE employee_id=$1 ORDER BY work_date DESC'
      : 'SELECT a.*, e.employee_code, e.first_name, e.last_name FROM attendance a JOIN employees e ON e.id=a.employee_id ORDER BY a.work_date DESC';
    return db.query(text, employeeId ? [employeeId] : []);
  },
  createLeave(data) {
    return db.query(`INSERT INTO leave_requests (employee_id,leave_type,start_date,end_date,reason)
      VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [data.employeeId, data.leaveType, data.startDate, data.endDate, data.reason]);
  },
  listLeaves(employeeId) {
    return db.query(`SELECT l.*, e.employee_code,e.first_name,e.last_name FROM leave_requests l JOIN employees e ON e.id=l.employee_id
      ${employeeId ? 'WHERE l.employee_id=$1' : ''} ORDER BY l.created_at DESC`, employeeId ? [employeeId] : []);
  },
  reviewLeave(id, status, reviewerId, comment) {
    return db.query(`UPDATE leave_requests SET status=$2,reviewed_by=$3,review_comment=$4,reviewed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP
      WHERE id=$1 AND status='pending' RETURNING *`, [id, status, reviewerId, comment]);
  },
  getSalary(employeeId) {
    return db.query(`SELECT * FROM salary_structures WHERE employee_id=$1 AND effective_from<=CURRENT_DATE
      AND (effective_to IS NULL OR effective_to>=CURRENT_DATE) ORDER BY effective_from DESC LIMIT 1`, [employeeId]);
  },
  upsertSalary(data) {
    return db.query(`INSERT INTO salary_structures (employee_id,basic_salary,allowances,deductions,effective_from)
      VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [data.employeeId, data.basicSalary, data.allowances || 0, data.deductions || 0, data.effectiveFrom]);
  },
  generatePayroll(data, processedBy) {
    return db.query(`WITH salary AS (
        SELECT * FROM salary_structures WHERE employee_id=$1 AND effective_from<=make_date($2,$3,1)
        ORDER BY effective_from DESC LIMIT 1
      ), inserted AS (
        INSERT INTO payroll (employee_id,salary_structure_id,pay_year,pay_month,gross_salary,deductions,net_salary,status,processed_by,processed_at)
        SELECT $1, salary.id, $2, $3, salary.basic_salary+salary.allowances, salary.deductions,
               GREATEST(salary.basic_salary+salary.allowances-salary.deductions,0),'processed',$4,CURRENT_TIMESTAMP
        FROM salary
        ON CONFLICT (employee_id,pay_year,pay_month) DO UPDATE SET gross_salary=EXCLUDED.gross_salary,
          deductions=EXCLUDED.deductions,net_salary=EXCLUDED.net_salary,status='processed',
          processed_by=EXCLUDED.processed_by,processed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP
        RETURNING *
      )
      INSERT INTO payslips (payroll_id,payslip_number,generated_by)
      SELECT inserted.id, 'PS-'||$2||lpad($3::text,2,'0')||'-'||substr(replace($1::text,'-',''),1,8),$4
      FROM inserted
      ON CONFLICT (payroll_id) DO UPDATE SET generated_at=CURRENT_TIMESTAMP,generated_by=EXCLUDED.generated_by
      RETURNING payroll_id,payslip_number,generated_at`, [data.employeeId, data.year, data.month, processedBy]);
  },
  listPayroll(year, month, employeeId) {
    const values = [], filters = [];
    if (year) { values.push(Number(year)); filters.push(`p.pay_year=$${values.length}`); }
    if (month) { values.push(Number(month)); filters.push(`p.pay_month=$${values.length}`); }
    if (employeeId) { values.push(employeeId); filters.push(`p.employee_id=$${values.length}`); }
    return db.query(`SELECT p.*,e.employee_code,e.first_name,e.last_name,ps.payslip_number
      FROM payroll p JOIN employees e ON e.id=p.employee_id
      LEFT JOIN payslips ps ON ps.payroll_id=p.id
      ${filters.length ? `WHERE ${filters.join(' AND ')}` : ''}
      ORDER BY p.pay_year DESC,p.pay_month DESC,e.employee_code`, values);
  },
  reports() {
    return Promise.all([
      db.query(`SELECT department,COUNT(*)::int AS employees,COUNT(*) FILTER (WHERE is_active)::int AS active FROM employees GROUP BY department ORDER BY department`),
      db.query(`SELECT status,COUNT(*)::int AS total FROM attendance GROUP BY status`),
      db.query(`SELECT status,COUNT(*)::int AS total FROM leave_requests GROUP BY status`),
      db.query(`SELECT pay_year,pay_month,SUM(gross_salary) AS gross,SUM(deductions) AS deductions,SUM(net_salary) AS net
        FROM payroll GROUP BY pay_year,pay_month ORDER BY pay_year DESC,pay_month DESC`)
    ]);
  }
};

