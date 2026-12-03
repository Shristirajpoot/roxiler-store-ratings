const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { query } = require('../db');
const {
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  collectErrors,
} = require('../validators');

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function serializeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
  };
}

async function signup(req, res, next) {
  try {
    const { name, email, address, password } = req.body || {};

    const errors = collectErrors({
      name: validateName(name, 'Name'),
      email: validateEmail(email),
      address: validateAddress(address),
      password: validatePassword(password),
    });

    if (errors) {
      return res.status(400).json({ message: 'Validation failed.', errors });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
        errors: { email: 'Email is already registered.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, 'NORMAL_USER')
       RETURNING id, name, email, address, role, created_at`,
      [name.trim(), normalizedEmail, passwordHash, address.trim()]
    );

    const user = serializeUser(result.rows[0]);
    const token = signToken(user);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    const errors = collectErrors({
      email: validateEmail(email),
      password: typeof password !== 'string' || !password ? 'Password is required.' : null,
    });

    if (errors) {
      return res.status(400).json({ message: 'Please provide valid login credentials.', errors });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const result = await query(
      'SELECT id, name, email, address, role, password_hash, created_at FROM users WHERE email = $1',
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const row = result.rows[0];
    const isMatch = await bcrypt.compare(password, row.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = serializeUser(row);
    const token = signToken(user);

    return res.json({
      message: 'Logged in successfully.',
      token,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res) {
  return res.json({ user: serializeUser(req.user) });
}

async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};

    const errors = collectErrors({
      currentPassword:
        typeof currentPassword !== 'string' || !currentPassword
          ? 'Current password is required.'
          : null,
      newPassword: validatePassword(newPassword),
    });

    if (errors) {
      return res.status(400).json({ message: 'Validation failed.', errors });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: 'New password must be different from your current password.',
        errors: { newPassword: 'New password must be different from your current password.' },
      });
    }

    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const isMatch = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!isMatch) {
      return res.status(400).json({
        message: 'Current password is incorrect.',
        errors: { currentPassword: 'Current password is incorrect.' },
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  login,
  getMe,
  updatePassword,
};
