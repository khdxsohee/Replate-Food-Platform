const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { authRequired } = require('../auth');

const router = express.Router();

function sign(user) {
  return jwt.sign(
    { id: user.id, name: user.name, role: user.role, approved: !!user.approved },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, role, org_name } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (!['donor', 'ngo'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role.' });
    }
    const hash = await bcrypt.hash(password, 10);
    const approved = role === 'donor' ? 1 : 0;
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password_hash, phone, role, org_name, approved)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, String(email).toLowerCase(), hash, phone || null, role, org_name || null, approved]
    );
    const user = { id: result.insertId, name, role, approved: !!approved };
    res.status(201).json({ token: sign(user), user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [String(email || '').toLowerCase()]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password || '', user.password_hash))) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }
    res.json({
      token: sign(user),
      user: { id: user.id, name: user.name, role: user.role, approved: !!user.approved, org_name: user.org_name }
    });
  } catch (err) { next(err); }
});

router.get('/me', authRequired, (req, res) => res.json({ user: req.user }));

module.exports = router;