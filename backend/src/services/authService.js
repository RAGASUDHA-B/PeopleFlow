const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const repo = require('../repositories/peopleRepository');
const { AppError } = require('../utils/errors');

async function login(email, password) {
  const { rows } = await repo.findUserByEmail(email);
  if (!rows[0] || !rows[0].is_active) throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  if (!await bcrypt.compare(password, rows[0].password_hash)) throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  await repo.updateLastLogin(rows[0].id);
  const token = jwt.sign(
    { sub: rows[0].id, role: rows[0].role, employeeId: rows[0].employee_id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
  return { token, user: { id: rows[0].id, email: rows[0].email, role: rows[0].role, employeeId: rows[0].employee_id } };
}

module.exports = { login };

