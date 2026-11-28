const { query } = require('./client.cjs');

const WITHDRAWALS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    account_name TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`;

let schemaReady = false;
let schemaPromise = null;

async function ensureWithdrawalsSchema() {
  if (schemaReady) return true;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    try {
      await query(WITHDRAWALS_TABLE_SQL);
      schemaReady = true;
      return true;
    } catch (err) {
      schemaReady = false;
      throw err;
    } finally {
      schemaPromise = null;
    }
  })();

  return schemaPromise;
}

module.exports = { ensureWithdrawalsSchema };
