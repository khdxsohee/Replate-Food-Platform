require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./db');

async function seed() {
  const pass = await bcrypt.hash('password123', 10);

  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  await pool.query('TRUNCATE donations');
  await pool.query('TRUNCATE users');
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');

  await pool.execute(
    'INSERT INTO users (name, email, password_hash, role, approved) VALUES (?, ?, ?, "admin", 1)',
    ['Amina Khan', 'admin@replate.dev', pass]);
  const [d] = await pool.execute(
    'INSERT INTO users (name, email, password_hash, phone, role, approved) VALUES (?, ?, ?, ?, "donor", 1)',
    ['Zafar Iqbal', 'donor@replate.dev', pass, '+92 300 1112223']);
  const [n] = await pool.execute(
    'INSERT INTO users (name, email, password_hash, phone, role, org_name, approved) VALUES (?, ?, ?, ?, "ngo", ?, 1)',
    ['Sara Malik', 'ngo@replate.dev', pass, '+92 301 9998887', 'Hope Foundation']);
  await pool.execute(
    'INSERT INTO users (name, email, password_hash, phone, role, org_name, approved) VALUES (?, ?, ?, ?, "ngo", ?, 0)',
    ['Bilal Ahmed', 'pending@replate.dev', pass, '+92 333 1234567', 'City Food Bank']);

  const at = h => new Date(Date.now() + h * 36e5).toISOString().slice(0, 19).replace('T', ' ');
  const ins = `INSERT INTO donations
    (donor_id, title, description, category, quantity, unit, serves_approx,
     pickup_address, city, contact_phone, expires_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  await pool.execute(ins, [d.insertId, 'Rice and curry from lunch service', 'Freshly cooked, packed in sealed trays.', 'cooked', 18, 'kg', 45, '12 Mall Road', 'Lahore', '+92 300 1112223', at(4), 'open']);
  await pool.execute(ins, [d.insertId, 'Day-old bread and pastries', 'Baked this morning, safe until tonight.', 'bakery', 9, 'kg', 25, '45 Jinnah Avenue', 'Islamabad', '+92 300 1112223', at(7), 'open']);
  await pool.execute(ins, [d.insertId, 'Wedding hall surplus biryani', 'Collected after the event, still warm.', 'cooked', 30, 'kg', 80, 'Street 9, Clifton', 'Karachi', '+92 300 1112223', at(3), 'claimed']);
  await pool.execute(ins, [d.insertId, 'Vegetable crates from weekly stock', 'Tomatoes, onions, potatoes — Grade B.', 'produce', 22, 'kg', null, 'Shop 3, Sabzi Mandi', 'Rawalpindi', '+92 300 1112223', at(-30), 'completed']);

  await pool.execute(`UPDATE donations SET claimed_by = ?, claimed_at = NOW() WHERE status = 'claimed'`, [n.insertId]);
  await pool.execute(`UPDATE donations SET claimed_by = ?, claimed_at = NOW(), completed_at = NOW() WHERE status = 'completed'`, [n.insertId]);

  console.log('Seed complete. Demo logins (password: password123):');
  console.log('  admin@replate.dev   donor@replate.dev   ngo@replate.dev   pending@replate.dev');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });