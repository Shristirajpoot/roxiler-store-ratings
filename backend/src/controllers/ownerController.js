const { query } = require('../db');

function resolveSortOrder(order) {
  return String(order || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC';
}

async function getOwnerDashboard(req, res, next) {
  try {
    const { storeId, name, email, address, sortBy = 'updated_at', sortOrder = 'desc' } = req.query;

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
      [req.user.id]
    );

    const stores = storesRes.rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      address: row.address,
      averageRating: row.average_rating !== null ? Number(row.average_rating) : null,
      ratingCount: Number(row.rating_count),
    }));

    const storeIds = stores.map((s) => s.id);
    if (storeIds.length === 0) {
      return res.json({
        stores: [],
        summary: {
          averageRating: null,
          totalRatings: 0,
          distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        },
        raters: [],
      });
    }

    let selectedStoreId = null;
    if (storeId !== undefined && storeId !== '') {
      const parsed = parseInt(storeId, 10);
      if (!storeIds.includes(parsed)) {
        return res.status(403).json({ message: 'You do not own the requested store.' });
      }
      selectedStoreId = parsed;
    }

    const summaryParams = [req.user.id];
    let summaryStoreFilter = '';
    if (selectedStoreId !== null) {
      summaryParams.push(selectedStoreId);
      summaryStoreFilter = `AND s.id = $${summaryParams.length}`;
    }

    const summaryRes = await query(
      `SELECT
         ROUND(AVG(r.rating)::numeric, 2) AS average_rating,
         COUNT(r.id)::int AS total_ratings,
         COUNT(*) FILTER (WHERE r.rating = 1)::int AS r1,
         COUNT(*) FILTER (WHERE r.rating = 2)::int AS r2,
         COUNT(*) FILTER (WHERE r.rating = 3)::int AS r3,
         COUNT(*) FILTER (WHERE r.rating = 4)::int AS r4,
         COUNT(*) FILTER (WHERE r.rating = 5)::int AS r5
       FROM stores s
       JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = $1 ${summaryStoreFilter}`,
      summaryParams
    );

    const sumRow = summaryRes.rows[0];
    const summary = {
      averageRating: sumRow.average_rating !== null ? Number(sumRow.average_rating) : null,
      totalRatings: Number(sumRow.total_ratings),
      distribution: {
        1: Number(sumRow.r1),
        2: Number(sumRow.r2),
        3: Number(sumRow.r3),
        4: Number(sumRow.r4),
        5: Number(sumRow.r5),
      },
    };

    const raterParams = [req.user.id];
    const conditions = ['s.owner_id = $1'];

    if (selectedStoreId !== null) {
      raterParams.push(selectedStoreId);
      conditions.push(`s.id = $${raterParams.length}`);
    }
    if (name && name.trim()) {
      raterParams.push(`%${name.trim()}%`);
      conditions.push(`u.name ILIKE $${raterParams.length}`);
    }
    if (email && email.trim()) {
      raterParams.push(`%${email.trim()}%`);
      conditions.push(`u.email ILIKE $${raterParams.length}`);
    }
    if (address && address.trim()) {
      raterParams.push(`%${address.trim()}%`);
      conditions.push(`u.address ILIKE $${raterParams.length}`);
    }

    const sortColumns = {
      name: 'u.name',
      email: 'u.email',
      address: 'u.address',
      store_name: 's.name',
      rating: 'r.rating',
      updated_at: 'r.updated_at',
    };
    const orderCol = sortColumns[sortBy] || 'r.updated_at';
    const orderDir = resolveSortOrder(sortOrder);

    const ratersRes = await query(
      `SELECT
         r.id AS rating_id,
         u.id AS user_id,
         u.name,
         u.email,
         u.address,
         s.id AS store_id,
         s.name AS store_name,
         r.rating,
         r.created_at,
         r.updated_at
       FROM ratings r
       JOIN stores s ON s.id = r.store_id
       JOIN users u ON u.id = r.user_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY ${orderCol} ${orderDir}, r.id DESC`,
      raterParams
    );

    const raters = ratersRes.rows.map((row) => ({
      ratingId: row.rating_id,
      userId: row.user_id,
      name: row.name,
      email: row.email,
      address: row.address,
      storeId: row.store_id,
      storeName: row.store_name,
      rating: Number(row.rating),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return res.json({
      stores,
      summary,
      raters,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOwnerDashboard,
};
