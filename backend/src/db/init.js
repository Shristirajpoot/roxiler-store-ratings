const { initDb, applySchema, closeDb } = require('./index');

async function main() {
  try {
    await initDb();
    await applySchema();
    console.log('Database schema initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize database schema:', err);
    process.exitCode = 1;
  } finally {
    await closeDb();
  }
}

main();
