const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const generateToken = require('../utils/generateToken');
const { validateRegister, validateLogin } = require('../validators/authValidator');

async function register(req, res, next) {
  try {
    const errors = validateRegister(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    const name = String(req.body.name).trim();
    const email = String(req.body.email).trim().toLowerCase();
    const passwordHash = await bcrypt.hash(req.body.password, 10);

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const inserted = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name, email, passwordHash]
    );

    const user = inserted.rows[0];
    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      token,
      user
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const errors = validateLogin(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(' ') });
    }

    const email = String(req.body.email).trim().toLowerCase();
    const result = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const userRow = result.rows[0];
    const isMatch = await bcrypt.compare(req.body.password, userRow.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const user = { id: userRow.id, name: userRow.name, email: userRow.email };
    const token = generateToken(user);

    return res.json({
      success: true,
      token,
      user
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.json({ success: true, user: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, getMe };