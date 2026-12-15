const express = require('express');
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');

const router = express.Router();
router.use(authRequired, requireRole('admin'));

router.get('/stats', async (req, res, next) => {
  try {
    const [[donations]] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(status = 'completed'), 0) AS completed,
        COALESCE(SUM(status = 'open'), 0) AS open,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN quantity ELSE 0 END), 0) AS food_rescued_kg,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN serves_approx ELSE 0 END), 0) AS meals_approx
      FROM donations`);
    const [[users]] = await pool.query(`
      SELECT
        COALESCE(SUM(role = 'donor'), 0) AS donors,
        COALESCE(SUM(role = 'ngo' AND approved = 1), 0) AS ngos,
        COALESCE(SUM(role = 'ngo' AND approved = 0), 0) AS pending_ngos
      FROM users`);
    res.json({ donations, users });
  } catch (err) { next(err); }
});

router.get('/users', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, name, email, role, org_name, approved, created_at
       FROM users ORDER BY created_at DESC`
    );
    res.json({ users: rows });
  } catch (err) { next(err); }
});

router.put('/users/:id/approve', async (req, res, next) => {
  try {
    const approved = req.body.approved ? 1 : 0;
    const [result] = await pool.execute(
      'UPDATE users SET approved = ? WHERE id = ? AND role = "ngo"',
      [approved, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'User not found.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;