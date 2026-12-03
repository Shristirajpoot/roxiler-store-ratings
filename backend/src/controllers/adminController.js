const bcrypt = require('bcryptjs');
const { query } = require('../db');
const {
  ALLOWED_ROLES,
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  validateRole,
  collectErrors,
} = require('../validators');

function resolveSortOrder(order) {
  return String(order || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
}

async function getDashboard(req, res, next) {
  try {
    const [usersRes, storesRes, ratingsRes] = await Promise.all([
      query('SELECT COUNT(*)::int AS count FROM users'),
      query('SELECT COUNT(*)::int AS count FROM stores'),
      query('SELECT COUNT(*)::int AS count FROM ratings'),
    ]);

    return res.json({
      totalUsers: Number(usersRes.rows[0].count),
      totalStores: Number(storesRes.rows[0].count),
      totalRatings: Number(ratingsRes.rows[0].count),
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { name, email, address, role, sortBy = 'name', sortOrder = 'asc' } = req.query;

    const conditions = [];
    const params = [];

    if (name && name.trim()) {
      params.push(`%${name.trim()}%`);
      conditions.push(`u.name ILIKE $${params.length}`);
    }
    if (email && email.trim()) {
      params.push(`%${email.trim()}%`);
      conditions.push(`u.email ILIKE $${params.length}`);
    }
    if (address && address.trim()) {
      params.push(`%${address.trim()}%`);
      conditions.push(`u.address ILIKE $${params.length}`);
    }
    if (role && ALLOWED_ROLES.includes(role)) {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumns = {
      name: 'u.name',
      email: 'u.email',
      address: 'u.address',
      role: 'u.role',
      created_at: 'u.created_at',
    };
    const orderCol = sortColumns[sortBy] || 'u.name';
    const orderDir = resolveSortOrder(sortOrder);

    const sql = `
      SELECT
        u.id,
        u.name,
        u.email,
        u.address,
        u.role,
        u.created_at,
        ROUND(AVG(r.rating)::numeric, 2) AS owner_rating,
        COUNT(r.id)::int AS owner_rating_count
      FROM users u
      LEFT JOIN stores s ON s.owner_id = u.id
      LEFT JOIN ratings r ON r.store_id = s.id
      ${whereClause}
      GROUP BY u.id
      ORDER BY ${orderCol} ${orderDir}, u.id ASC
    `;

    const result = await query(sql, params);
    const users = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      role: row.role,
      createdAt: row.created_at,
      ...(row.role === 'STORE_OWNER'
        ? {
            rating: row.owner_rating !== null ? Number(row.owner_rating) : null,
            ratingCount: Number(row.owner_rating_count),
          }
        : {}),
    }));

    return res.json({ users });
  } catch (err) {
    return next(err);
  }
}

async function getUserDetails(req, res, next) {
  try {
    const userId = parseInt(req.params.id, 10);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    const userRes = await query(
      'SELECT id, name, email, address, role, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const row = userRes.rows[0];
    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      role: row.role,
      createdAt: row.created_at,
    };

    if (row.role === 'STORE_OWNER') {
      const storesRes = await query(
        `SELECT
           s.id,
           s.name,
           s.email,
           s.address,
           ROUND(AVG(r.rating)::numeric, 2) AS average_rating,
           COUNT(r.id)::int AS rating_count
         FROM stores s
         LEFT JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = $1
         GROUP BY s.id
         ORDER BY s.name ASC`,
        [userId]
      );

      const overallRes = await query(
        `SELECT
           ROUND(AVG(r.rating)::numeric, 2) AS average_rating,
           COUNT(r.id)::int AS rating_count
         FROM stores s
         JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = $1`,
        [userId]
      );

      user.rating =
        overallRes.rows[0].average_rating !== null
          ? Number(overallRes.rows[0].average_rating)
          : null;
      user.ratingCount = Number(overallRes.rows[0].rating_count);
      user.stores = storesRes.rows.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        address: s.address,
        averageRating: s.average_rating !== null ? Number(s.average_rating) : null,
        ratingCount: Number(s.rating_count),
      }));
    }

    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { name, email, address, password, role = 'NORMAL_USER' } = req.body || {};

    const errors = collectErrors({
      name: validateName(name, 'Name'),
      email: validateEmail(email),
      address: validateAddress(address),
      password: validatePassword(password),
      role: validateRole(role),
    });

    if (errors) {
      return res.status(400).json({ message: 'Validation failed.', errors });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'A user with this email already exists.',
        errors: { email: 'Email is already registered.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, address, role, created_at`,
      [name.trim(), normalizedEmail, passwordHash, address.trim(), role]
    );

    const row = result.rows[0];
    return res.status(201).json({
      message: 'User created successfully.',
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        address: row.address,
        role: row.role,
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listStores(req, res, next) {
  try {
    const { name, email, address, sortBy = 'name', sortOrder = 'asc' } = req.query;

    const conditions = [];
    const params = [];

    if (name && name.trim()) {
      params.push(`%${name.trim()}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
    }
    if (email && email.trim()) {
      params.push(`%${email.trim()}%`);
      conditions.push(`s.email ILIKE $${params.length}`);
    }
    if (address && address.trim()) {
      params.push(`%${address.trim()}%`);
      conditions.push(`s.address ILIKE $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumns = {
      name: 's.name',
      email: 's.email',
      address: 's.address',
      rating: 'average_rating',
      created_at: 's.created_at',
    };
    const orderCol = sortColumns[sortBy] || 's.name';
    const orderDir = resolveSortOrder(sortOrder);
    const nullsHandling = orderCol === 'average_rating' ? ' NULLS LAST' : '';

    const sql = `
      SELECT
        s.id,
        s.name,
        s.email,
        s.address,
        s.owner_id,
        s.created_at,
        u.name AS owner_name,
        u.email AS owner_email,
        ROUND(AVG(r.rating)::numeric, 2) AS average_rating,
        COUNT(r.id)::int AS rating_count
      FROM stores s
      LEFT JOIN users u ON u.id = s.owner_id
      LEFT JOIN ratings r ON r.store_id = s.id
      ${whereClause}
      GROUP BY s.id, u.name, u.email
      ORDER BY ${orderCol} ${orderDir}${nullsHandling}, s.id ASC
    `;

    const result = await query(sql, params);
    const stores = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      ownerId: row.owner_id,
      ownerName: row.owner_name,
      ownerEmail: row.owner_email,
      rating: row.average_rating !== null ? Number(row.average_rating) : null,
      ratingCount: Number(row.rating_count),
      createdAt: row.created_at,
    }));

    return res.json({ stores });
  } catch (err) {
    return next(err);
  }
}

async function createStore(req, res, next) {
  try {
    const { name, email, address, ownerId } = req.body || {};

    const errors = collectErrors({
      name: validateName(name, 'Store name'),
      email: validateEmail(email),
      address: validateAddress(address),
    });

    if (errors) {
      return res.status(400).json({ message: 'Validation failed.', errors });
    }

    let resolvedOwnerId = null;
    if (ownerId !== undefined && ownerId !== null && ownerId !== '') {
      const parsedOwnerId = parseInt(ownerId, 10);
      if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
        return res.status(400).json({
          message: 'Invalid store owner selected.',
          errors: { ownerId: 'Invalid store owner ID.' },
        });
      }
      const ownerCheck = await query('SELECT id, role FROM users WHERE id = $1', [parsedOwnerId]);
      if (ownerCheck.rows.length === 0) {
        return res.status(404).json({
          message: 'Selected store owner does not exist.',
          errors: { ownerId: 'Selected store owner does not exist.' },
        });
      }
      if (ownerCheck.rows[0].role !== 'STORE_OWNER') {
        return res.status(400).json({
          message: 'Assigned owner must have the STORE_OWNER role.',
          errors: { ownerId: 'Assigned user must have the Store Owner role.' },
        });
      }
      resolvedOwnerId = parsedOwnerId;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await query('SELECT id FROM stores WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'A store with this email already exists.',
        errors: { email: 'Store email is already registered.' },
      });
    }

    const result = await query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id, created_at`,
      [name.trim(), normalizedEmail, address.trim(), resolvedOwnerId]
    );

    const row = result.rows[0];
    return res.status(201).json({
      message: 'Store created successfully.',
      store: {
        id: row.id,
        name: row.name,
        email: row.email,
        address: row.address,
        ownerId: row.owner_id,
        rating: null,
        ratingCount: 0,
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  listUsers,
  getUserDetails,
  createUser,
  listStores,
  createStore,
};
