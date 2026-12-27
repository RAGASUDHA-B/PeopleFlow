const { login } = require('../services/authService');

async function loginHandler(req, res) {
  res.json({ success: true, data: await login(req.body.email, req.body.password) });
}

module.exports = { loginHandler };

