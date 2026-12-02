const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const config = require('../config/env');

let pgPool = null;
let pgliteInstance = null;
let initialized = false;

async function initDb() {
  if (initialized) return;

  if (config.dbDriver === 'pglite') {
    const { PGlite } = require('@electric-sql/pglite');
    const dataDir = config.pgliteDataDir;
    if (dataDir !== 'memory://') {
      fs.mkdirSync(path.dirname(dataDir), { recursive: true });
      pgliteInstance = new PGlite(dataDir);
    } else {
      pgliteInstance = new PGlite();
    }
    await pgliteInstance.waitReady;
  } else {
    pgPool = config.databaseUrl
      ? new Pool({ connectionString: config.databaseUrl })
      : new Pool(config.pg);
    await pgPool.query('SELECT 1');
  }

  initialized = true;
}

async function query(text, params = []) {
  if (!initialized) {
    await initDb();
  }
  if (config.dbDriver === 'pglite') {
    return pgliteInstance.query(text, params);
  }
  return pgPool.query(text, params);
}

async function execSql(sql) {
  if (!initialized) {
    await initDb();
  }
  if (config.dbDriver === 'pglite') {
    return pgliteInstance.exec(sql);
  }
  return pgPool.query(sql);
}

async function applySchema() {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await execSql(sql);
}

async function closeDb() {
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  initialized = false;
}

module.exports = {
  initDb,
  query,
  execSql,
  applySchema,
  closeDb,
};
