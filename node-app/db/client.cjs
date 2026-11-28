const { createClient } = require('@libsql/client/web');

let tursoClient = null;

function getDatabase() {
  if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
    throw new Error('❌ Database Error: TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be set in environment variables.');
  }

  if (tursoClient) return tursoClient;

  console.log('🔌 Using Turso database');
  console.log('TURSO_DATABASE_URL:', process.env.TURSO_DATABASE_URL ? 'SET' : 'NOT SET');
  console.log('TURSO_AUTH_TOKEN:', process.env.TURSO_AUTH_TOKEN ? 'SET' : 'NOT SET');

  tursoClient = createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  return tursoClient;
}

async function query(sql, params = []) {
  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const database = getDatabase();
      console.log('🔍 Query type: Turso, SQL:', sql.substring(0, 50));
      const result = await database.execute({ sql, args: params });
      const sqlUpper = sql.trim().toUpperCase();
      if (sqlUpper.startsWith('INSERT') || sqlUpper.startsWith('UPDATE') || sqlUpper.startsWith('DELETE')) {
        return {
          insertId: result.lastInsertRowid !== undefined && result.lastInsertRowid !== null ? Number(result.lastInsertRowid) : null,
          affectedRows: result.rowsAffected,
        };
      }
      return result.rows.map((row) => (typeof row.toJSON === 'function' ? row.toJSON() : { ...row }));
    } catch (error) {
      const isTransient = error.code === 'ECONNRESET' ||
                          error.cause?.code === 'ECONNRESET' ||
                          String(error.message).includes('socket disconnected') ||
                          String(error.message).includes('fetch failed') ||
                          String(error.message).includes('Connect Timeout');
      if (isTransient && attempt < maxRetries) {
        console.warn(`⚠️ Turso transient error on attempt ${attempt + 1}: ${error.message}. Reconnecting...`);
        tursoClient = null;
        await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
        continue;
      }
      console.log('❌ Query error:', error.message);
      throw error;
    }
  }
}

async function pingDatabase() {
  try {
    const database = getDatabase();
    await database.execute('SELECT 1');
    return {
      ok: true,
      status: 'connected',
      configured: true,
      config: {
        type: 'turso',
        path: process.env.TURSO_DATABASE_URL,
      },
    };
  } catch (error) {
    return {
      ok: false,
      status: 'error',
      configured: true,
      config: {
        type: 'turso',
        path: process.env.TURSO_DATABASE_URL,
      },
      error: { code: error.code || null, message: error.message },
    };
  }
}

module.exports = { getDatabase, query, pingDatabase };

