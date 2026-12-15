const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./db');
const authRoutes = require('./routes/auth');
const donationRoutes = require('./routes/donations');
const adminRoutes = require('./routes/admin');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Public stats for the landing page
app.get('/api/stats/public', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN status = 'completed' THEN quantity ELSE 0 END), 0) AS kg,
        COALESCE(SUM(status = 'open'), 0) AS open_listings,
        (SELECT COUNT(*) FROM users WHERE role = 'ngo' AND approved = 1) AS partners
      FROM donations`);
    res.json(rows[0]);
  } catch (err) { next(err); }
});

app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Replate running on http://localhost:${PORT}`));