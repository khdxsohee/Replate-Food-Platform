const express = require('express');
const pool = require('../db');
const { authRequired, requireRole } = require('../auth');

const router = express.Router();
router.use(authRequired);

// List donations (role-aware)
router.get('/', async (req, res, next) => {
  try {
    const { status, city } = req.query;
    const clauses = [];
    const params = { uid: req.user.id };

    if (status) { clauses.push('d.status = :status'); params.status = status; }
    if (city) { clauses.push('d.city = :city'); params.city = city; }

    if (req.user.role === 'ngo') {
      clauses.push("(d.status = 'open' OR d.claimed_by = :uid)");
    }
    if (req.user.role === 'donor') {
      clauses.push('d.donor_id = :uid');
    }

    const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';
    const [rows] = await pool.execute(
      `SELECT d.*, u.name AS donor_name, u.org_name AS donor_org,
              c.name AS claimer_name, c.org_name AS claimer_org
       FROM donations d
       JOIN users u ON u.id = d.donor_id
       LEFT JOIN users c ON c.id = d.claimed_by
       ${where}
       ORDER BY d.created_at DESC
       LIMIT 200`,
      params
    );
    res.json({ donations: rows });
  } catch (err) { next(err); }
});

// Create a donation (donor only)
router.post('/', requireRole('donor'), async (req, res, next) => {
  try {
    const { title, description, category, quantity, unit, serves_approx,
            pickup_address, city, contact_phone, expires_at } = req.body;
    if (!title || !quantity || !pickup_address || !city || !expires_at) {
      return res.status(400).json({ error: 'Please fill all required fields.' });
    }
    if (new Date(expires_at) <= new Date()) {
      return res.status(400).json({ error: 'Pickup deadline must be in the future.' });
    }
    const [result] = await pool.execute(
      `INSERT INTO donations
        (donor_id, title, description, category, quantity, unit, serves_approx,
         pickup_address, city, contact_phone, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, description || null, category || 'other', quantity,
       unit || 'kg', serves_approx || null, pickup_address, city,
       contact_phone || null, expires_at]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) { next(err); }
});

// Claim a donation (approved NGO only)
router.post('/:id/claim', requireRole('ngo'), async (req, res, next) => {
  try {
    if (!req.user.approved) {
      return res.status(403).json({ error: 'Your NGO account is pending approval.' });
    }
    const [result] = await pool.execute(
      `UPDATE donations SET status = 'claimed', claimed_by = ?, claimed_at = NOW()
       WHERE id = ? AND status = 'open'`,
      [req.user.id, req.params.id]
    );
    if (!result.affectedRows) {
      return res.status(409).json({ error: 'This donation is no longer available.' });
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Mark pickup delivered (the claiming NGO)
router.post('/:id/complete', requireRole('ngo'), async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      `UPDATE donations SET status = 'completed', completed_at = NOW()
       WHERE id = ? AND claimed_by = ? AND status = 'claimed'`,
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(409).json({ error: 'Cannot update this donation.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Cancel a listing (owner, while still open)
router.post('/:id/cancel', requireRole('donor'), async (req, res, next) => {
  try {
    const [result] = await pool.execute(
      `UPDATE donations SET status = 'cancelled'
       WHERE id = ? AND donor_id = ? AND status = 'open'`,
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(409).json({ error: 'Cannot cancel this donation.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;