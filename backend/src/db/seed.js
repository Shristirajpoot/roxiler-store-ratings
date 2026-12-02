const bcrypt = require('bcryptjs');
const { initDb, applySchema, query, closeDb } = require('./index');

const SEED_USERS = [
  {
    name: 'System Administrator Primary',
    email: 'admin@roxiler.com',
    password: 'Admin@123',
    address: '100 Corporate Tower, Baner Road, Pune, Maharashtra 411045',
    role: 'SYSTEM_ADMIN',
  },
  {
    name: 'Aarav Sharma Store Owner One',
    email: 'owner.artisan@roxiler.com',
    password: 'Owner@123',
    address: '42 Koregaon Park Lane 7, Pune, Maharashtra 411001',
    role: 'STORE_OWNER',
  },
  {
    name: 'Meera Nair Store Owner Two',
    email: 'owner.techhub@roxiler.com',
    password: 'Owner@123',
    address: '88 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    role: 'STORE_OWNER',
  },
  {
    name: 'Rohan Verma Store Owner Three',
    email: 'owner.freshmart@roxiler.com',
    password: 'Owner@123',
    address: '15 Linking Road, Bandra West, Mumbai, Maharashtra 400050',
    role: 'STORE_OWNER',
  },
  {
    name: 'Priya Kulkarni Normal Customer',
    email: 'priya.user@roxiler.com',
    password: 'User@1234',
    address: '210 Aundh Residency, Pune, Maharashtra 411007',
    role: 'NORMAL_USER',
  },
  {
    name: 'Siddharth Joshi Normal Customer',
    email: 'siddharth.user@roxiler.com',
    password: 'User@1234',
    address: '54 Koramangala 4th Block, Bengaluru, Karnataka 560034',
    role: 'NORMAL_USER',
  },
  {
    name: 'Ananya Deshmukh Normal Customer',
    email: 'ananya.user@roxiler.com',
    password: 'User@1234',
    address: '19 Powai Lake View Apartments, Mumbai, Maharashtra 400076',
    role: 'NORMAL_USER',
  },
];

const SEED_STORES = [
  {
    name: 'Artisan Coffee Roasters Emporium',
    email: 'contact@artisancoffee.com',
    address: '42 Koregaon Park Lane 7, Pune, Maharashtra 411001',
    ownerEmail: 'owner.artisan@roxiler.com',
  },
  {
    name: 'NextGen Electronics & Tech Hub',
    email: 'support@nextgentechhub.com',
    address: '88 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    ownerEmail: 'owner.techhub@roxiler.com',
  },
  {
    name: 'Green Valley Organic Fresh Mart',
    email: 'hello@greenvalleymart.com',
    address: '15 Linking Road, Bandra West, Mumbai, Maharashtra 400050',
    ownerEmail: 'owner.freshmart@roxiler.com',
  },
  {
    name: 'Horizon Books & Stationery House',
    email: 'info@horizonbooks.com',
    address: '77 FC Road, Deccan Gymkhana, Pune, Maharashtra 411004',
    ownerEmail: 'owner.artisan@roxiler.com',
  },
];

const SEED_RATINGS = [
  { userEmail: 'priya.user@roxiler.com', storeEmail: 'contact@artisancoffee.com', rating: 5 },
  { userEmail: 'siddharth.user@roxiler.com', storeEmail: 'contact@artisancoffee.com', rating: 4 },
  { userEmail: 'ananya.user@roxiler.com', storeEmail: 'contact@artisancoffee.com', rating: 5 },
  { userEmail: 'priya.user@roxiler.com', storeEmail: 'support@nextgentechhub.com', rating: 4 },
  { userEmail: 'siddharth.user@roxiler.com', storeEmail: 'support@nextgentechhub.com', rating: 3 },
  { userEmail: 'ananya.user@roxiler.com', storeEmail: 'hello@greenvalleymart.com', rating: 5 },
  { userEmail: 'priya.user@roxiler.com', storeEmail: 'info@horizonbooks.com', rating: 4 },
];

async function seedData() {
  await initDb();
  await applySchema();

  const userIdsByEmail = {};

  for (const u of SEED_USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    const res = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id, email`,
      [u.name, u.email.toLowerCase(), hash, u.address, u.role]
    );
    userIdsByEmail[res.rows[0].email] = res.rows[0].id;
  }

  const storeIdsByEmail = {};

  for (const s of SEED_STORES) {
    const ownerId = s.ownerEmail ? userIdsByEmail[s.ownerEmail.toLowerCase()] || null : null;
    const res = await query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET owner_id = EXCLUDED.owner_id
       RETURNING id, email`,
      [s.name, s.email.toLowerCase(), s.address, ownerId]
    );
    storeIdsByEmail[res.rows[0].email] = res.rows[0].id;
  }

  for (const r of SEED_RATINGS) {
    const userId = userIdsByEmail[r.userEmail.toLowerCase()];
    const storeId = storeIdsByEmail[r.storeEmail.toLowerCase()];
    if (userId && storeId) {
      await query(
        `INSERT INTO ratings (user_id, store_id, rating)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, store_id) DO UPDATE SET rating = EXCLUDED.rating`,
        [userId, storeId, r.rating]
      );
    }
  }
}

if (require.main === module) {
  seedData()
    .then(() => {
      console.log('Seed data applied successfully.');
    })
    .catch((err) => {
      console.error('Failed to seed database:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await closeDb();
    });
}

module.exports = { seedData };
