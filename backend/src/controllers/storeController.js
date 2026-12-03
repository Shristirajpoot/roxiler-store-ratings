const { query } = require('../db');
const { validateRating } = require('../validators');

function resolveSortOrder(order) {
  return String(order || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
}

async function listStoresForUser(req, res, next) {
  try {
    const { name, address, search, sortBy = 'name', sortOrder = 'asc' } = req.query;

    const params = [req.user.id];
    const conditions = [];

    if (name && name.trim()) {
      params.push(`%${name.trim()}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
    }
    if (address && address.trim()) {
      params.push(`%${address.trim()}%`);
      conditions.push(`s.address ILIKE $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(s.name ILIKE $${params.length} OR s.address ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumns = {
      name: 's.name',
      address: 's.address',
      overall_rating: 'overall_rating',
      user_rating: 'user_rating',
    };
    const orderCol = sortColumns[sortBy] || 's.name';
    const orderDir = resolveSortOrder(sortOrder);
    const nullsHandling =
      orderCol === 'overall_rating' || orderCol === 'user_rating' ? ' NULLS LAST' : '';

    const sql = `
      SELECT
        s.id,
        s.name,
        s.email,
        s.address,
        ROUND(AVG(r_all.rating)::numeric, 2) AS overall_rating,
        COUNT(r_all.id)::int AS rating_count,
        MAX(r_user.rating) AS user_rating
      FROM stores s
      LEFT JOIN ratings r_all ON r_all.store_id = s.id
      LEFT JOIN ratings r_user ON r_user.store_id = s.id AND r_user.user_id = $1
      ${whereClause}
      GROUP BY s.id
      ORDER BY ${orderCol} ${orderDir}${nullsHandling}, s.id ASC
    `;

    const result = await query(sql, params);
    const stores = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      overallRating: row.overall_rating !== null ? Number(row.overall_rating) : null,
      ratingCount: Number(row.rating_count),
      userRating: row.user_rating !== null ? Number(row.user_rating) : null,
    }));

    return res.json({ stores });
  } catch (err) {
    return next(err);
  }
}

async function upsertRating(req, res, next) {
  try {
    const storeId = parseInt(req.params.storeId, 10);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      return res.status(400).json({ message: 'Invalid store ID.' });
    }

    const { rating } = req.body || {};
    const ratingError = validateRating(rating);
    if (ratingError) {
      return res.status(400).json({
        message: ratingError,
        errors: { rating: ratingError },
      });
    }

    const storeCheck = await query('SELECT id FROM stores WHERE id = $1', [storeId]);
    if (storeCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    const existing = await query(
      'SELECT id FROM ratings WHERE user_id = $1 AND store_id = $2',
      [req.user.id, storeId]
    );

    const numericRating = Number(rating);

    const saved = await query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, store_id)
       DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()
       RETURNING id, user_id, store_id, rating, created_at, updated_at`,
      [req.user.id, storeId, numericRating]
    );

    const aggregate = await query(
      `SELECT ROUND(AVG(rating)::numeric, 2) AS overall_rating, COUNT(*)::int AS rating_count
       FROM ratings
       WHERE store_id = $1`,
      [storeId]
    );

    const isUpdate = existing.rows.length > 0;
    return res.status(isUpdate ? 200 : 201).json({
      message: isUpdate ? 'Rating updated successfully.' : 'Rating submitted successfully.',
      rating: {
        id: saved.rows[0].id,
        storeId: saved.rows[0].store_id,
        userId: saved.rows[0].user_id,
        rating: Number(saved.rows[0].rating),
        updatedAt: saved.rows[0].updated_at,
      },
      overallRating:
        aggregate.rows[0].overall_rating !== null
          ? Number(aggregate.rows[0].overall_rating)
          : null,
      ratingCount: Number(aggregate.rows[0].rating_count),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listStoresForUser,
  upsertRating,
};
