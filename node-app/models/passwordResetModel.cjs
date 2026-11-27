const { query } = require('../db/client.cjs');

let schemaReady = null;

async function ensurePasswordResetSchema() {
  if (schemaReady) return schemaReady;
  schemaReady = query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      email TEXT PRIMARY KEY,
      token TEXT NOT NULL,
      created_at TEXT
    )
  `).catch((err) => {
    schemaReady = null;
    throw err;
  });
  return schemaReady;
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

async function upsertPasswordResetToken(email, tokenHash) {
  await ensurePasswordResetSchema();
  const normalizedEmail = normalizeEmail(email);
  const normalizedTokenHash = String(tokenHash || '').trim();
  if (!normalizedEmail || !normalizedTokenHash) {
    throw new Error('email and tokenHash are required');
  }

  await query(
    `INSERT INTO password_reset_tokens (email, token, created_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(email) DO UPDATE SET token = excluded.token, created_at = excluded.created_at`,
    [normalizedEmail, normalizedTokenHash]
  );
}

async function findPasswordResetToken(email) {
  await ensurePasswordResetSchema();
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return null;

  const rows = await query(
    `SELECT email, token, created_at
     FROM password_reset_tokens
     WHERE email = ?
     LIMIT 1`,
    [normalizedEmail]
  );

  return rows[0] || null;
}

async function deletePasswordResetToken(email) {
  await ensurePasswordResetSchema();
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return;

  await query(`DELETE FROM password_reset_tokens WHERE email = ?`, [normalizedEmail]);
}

module.exports = {
  upsertPasswordResetToken,
  findPasswordResetToken,
  deletePasswordResetToken,
};
