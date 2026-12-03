const config = require('./config/env');
const { initDb, applySchema } = require('./db');
const { seedData } = require('./db/seed');
const app = require('./app');

async function startServer() {
  try {
    await initDb();
    await applySchema();

    if (process.env.AUTO_SEED === 'true') {
      await seedData();
      console.log('Auto-seed completed.');
    }

    app.listen(config.port, () => {
      console.log(
        `Store Ratings API running on http://localhost:${config.port} (DB driver: ${config.dbDriver})`
      );
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
