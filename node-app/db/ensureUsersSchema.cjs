const { query } = require('./client.cjs');

const USERS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    username TEXT UNIQUE,
    email_verified_at TEXT,
    password TEXT,
    remember_token TEXT,
    is_admin INTEGER DEFAULT 0,
    is_organizer INTEGER DEFAULT 0,
    seller_capabilities TEXT DEFAULT 'tickets',
    instagram_handle TEXT,
    whatsapp_number TEXT,
    twitter_handle TEXT,
    avatar_url TEXT,
    profile_picture TEXT,
    bank_name TEXT,
    bank_code TEXT,
    account_number TEXT,
    account_name TEXT,
    paystack_subaccount_code TEXT,
    flutterwave_subaccount_id TEXT,
    created_at TEXT,
    updated_at TEXT
  )
`;

const COLUMN_MIGRATIONS = [
  { column: 'username', sql: 'ALTER TABLE users ADD COLUMN username TEXT UNIQUE' },
  { column: 'email_verified_at', sql: 'ALTER TABLE users ADD COLUMN email_verified_at TEXT' },
  { column: 'remember_token', sql: 'ALTER TABLE users ADD COLUMN remember_token TEXT' },
  { column: 'is_admin', sql: 'ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0' },
  { column: 'is_organizer', sql: 'ALTER TABLE users ADD COLUMN is_organizer INTEGER DEFAULT 1' },
  { column: 'seller_capabilities', sql: "ALTER TABLE users ADD COLUMN seller_capabilities TEXT DEFAULT 'tickets'" },
  { column: 'instagram_handle', sql: 'ALTER TABLE users ADD COLUMN instagram_handle TEXT' },
  { column: 'whatsapp_number', sql: 'ALTER TABLE users ADD COLUMN whatsapp_number TEXT' },
  { column: 'twitter_handle', sql: 'ALTER TABLE users ADD COLUMN twitter_handle TEXT' },
  { column: 'avatar_url', sql: 'ALTER TABLE users ADD COLUMN avatar_url TEXT' },
  { column: 'profile_picture', sql: 'ALTER TABLE users ADD COLUMN profile_picture TEXT' },
  { column: 'bank_name', sql: 'ALTER TABLE users ADD COLUMN bank_name TEXT' },
  { column: 'bank_code', sql: 'ALTER TABLE users ADD COLUMN bank_code TEXT' },
  { column: 'account_number', sql: 'ALTER TABLE users ADD COLUMN account_number TEXT' },
  { column: 'account_name', sql: 'ALTER TABLE users ADD COLUMN account_name TEXT' },
  { column: 'paystack_subaccount_code', sql: 'ALTER TABLE users ADD COLUMN paystack_subaccount_code TEXT' },
  { column: 'flutterwave_subaccount_id', sql: 'ALTER TABLE users ADD COLUMN flutterwave_subaccount_id TEXT' },
  { column: 'created_at', sql: 'ALTER TABLE users ADD COLUMN created_at TEXT' },
  { column: 'updated_at', sql: 'ALTER TABLE users ADD COLUMN updated_at TEXT' },
];

let schemaReady = false;
let schemaPromise = null;

async function ensureUsersSchema() {
  if (schemaReady) return true;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    try {
      await query(USERS_TABLE_SQL);

      const rows = await query('PRAGMA table_info(users)');
      const existingColumns = new Set((rows || []).map((row) => String(row.name || '').toLowerCase()));

      for (const migration of COLUMN_MIGRATIONS) {
        if (existingColumns.has(migration.column.toLowerCase())) continue;

        try {
          await query(migration.sql);
          console.log(`✅ Added users.${migration.column} column`);
        } catch (error) {
          if (!String(error.message).includes('duplicate column')) {
            console.error(`❌ Failed to add users.${migration.column}:`, error.message);
          }
        }
      }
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

module.exports = { ensureUsersSchema };
