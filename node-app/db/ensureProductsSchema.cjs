const { query } = require('./client.cjs');

const statements = [
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE, description TEXT, product_type TEXT NOT NULL DEFAULT 'merch',
    price INTEGER NOT NULL, stock_quantity INTEGER, image_url TEXT, delivery_type TEXT NOT NULL DEFAULT 'shipping',
    pickup_instructions TEXT, delivery_instructions TEXT,
    is_published INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS product_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, buyer_name TEXT NOT NULL,
    buyer_email TEXT NOT NULL, buyer_phone TEXT, delivery_address TEXT, delivery_city TEXT,
    delivery_state TEXT, delivery_fee INTEGER NOT NULL DEFAULT 0, amount INTEGER NOT NULL,
    fulfilment_method TEXT,
    paystack_reference TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'pending',
    shipment_status TEXT NOT NULL DEFAULT 'unfulfilled', courier_provider TEXT, tracking_number TEXT,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS product_order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, product_order_id INTEGER NOT NULL, product_id INTEGER NOT NULL,
    title TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price INTEGER NOT NULL
  )`,
];

const productMigrations = [
  { column: 'pickup_instructions', sql: 'ALTER TABLE products ADD COLUMN pickup_instructions TEXT' },
  { column: 'delivery_instructions', sql: 'ALTER TABLE products ADD COLUMN delivery_instructions TEXT' },
];

const orderMigrations = [
  { column: 'fulfilment_method', sql: 'ALTER TABLE product_orders ADD COLUMN fulfilment_method TEXT' },
];

let schemaReady = false;
let schemaPromise = null;
async function ensureProductsSchema() {
  if (schemaReady) return true;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    try {
      for (const sql of statements) await query(sql);

      const productCols = await query('PRAGMA table_info(products)');
      for (const migration of productMigrations) {
        if (!productCols.some((c) => String(c.name).toLowerCase() === migration.column)) {
          await query(migration.sql);
        }
      }

      const orderCols = await query('PRAGMA table_info(product_orders)');
      for (const migration of orderMigrations) {
        if (!orderCols.some((c) => String(c.name).toLowerCase() === migration.column)) {
          await query(migration.sql);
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
module.exports = { ensureProductsSchema };
