const { query } = require('./client.cjs');

let initialized = false;

async function ensureCategoriesSchema() {
  if (initialized) return;

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        slug TEXT,
        is_standard INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        badge TEXT,
        badge_variant TEXT DEFAULT 'neutral',
        pack_label TEXT DEFAULT 'Pack of 100 bands',
        price_ngn REAL DEFAULT 0,
        image_url TEXT,
        description TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `);

    // Seed standard categories if table is empty
    const existing = await query('SELECT COUNT(*) as count FROM categories');
    const count = Number(existing[0]?.count || 0);

    if (count === 0) {
      const standardCategories = [
        'Music & Concerts',
        'Parties & Nightlife',
        'Festivals & Culture',
        'Arts & Theatre',
        'Business & Networking',
        'Food & Drink',
        'Sports & Fitness',
        'Tech & Gaming',
        'Comedy & Entertainment',
        'Workshops & Classes'
      ];

      for (const name of standardCategories) {
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        try {
          await query('INSERT OR IGNORE INTO categories (name, slug, is_standard) VALUES (?, ?, 1)', [name, slug]);
        } catch (_) {}
      }
    }

    initialized = true;
  } catch (err) {
    console.error('Error ensuring categories schema:', err);
  }
}

module.exports = { ensureCategoriesSchema };
