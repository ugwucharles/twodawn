const { query } = require('../db/client.cjs');
const { ensureProductsSchema } = require('../db/ensureProductsSchema.cjs');
const { buildOrganizerSocials } = require('../lib/socialLinks.cjs');

function mapProduct(row) {
  if (!row) return null;
  return {
    ...row,
    seller_socials: buildOrganizerSocials(row),
  };
}

async function listPublishedProducts() {
  await ensureProductsSchema();
  const rows = await query(`SELECT p.*, u.name AS seller_name, u.username AS seller_username,
    u.instagram_handle AS seller_instagram, u.whatsapp_number AS seller_whatsapp, u.twitter_handle AS seller_twitter
    FROM products p JOIN users u ON u.id = p.user_id WHERE p.is_published = 1 ORDER BY p.created_at DESC`);
  return rows.map(mapProduct);
}
async function listProductsByUser(userId) {
  await ensureProductsSchema();
  return query('SELECT * FROM products WHERE user_id = ? ORDER BY created_at DESC', [userId]);
}
async function findProduct(identifier, publishedOnly = true) {
  await ensureProductsSchema();
  const where = /^\d+$/.test(String(identifier)) ? 'p.id = ?' : 'p.slug = ?';
  const published = publishedOnly ? ' AND p.is_published = 1' : '';
  const rows = await query(`SELECT p.*, u.name AS seller_name, u.username AS seller_username,
    u.instagram_handle AS seller_instagram, u.whatsapp_number AS seller_whatsapp, u.twitter_handle AS seller_twitter
    FROM products p JOIN users u ON u.id=p.user_id WHERE ${where}${published} LIMIT 1`, [identifier]);
  return mapProduct(rows[0]);
}
async function createProduct(userId, data) {
  await ensureProductsSchema();
  const now = new Date().toISOString();
  const result = await query(`INSERT INTO products (user_id,title,slug,description,product_type,price,stock_quantity,image_url,delivery_type,pickup_instructions,delivery_instructions,is_published,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [
      userId,
      data.title,
      data.slug,
      data.description || null,
      data.product_type,
      data.price,
      data.stock_quantity,
      data.image_url || null,
      data.delivery_type,
      data.pickup_instructions || null,
      data.delivery_instructions || null,
      data.is_published ? 1 : 0,
      now,
      now
    ]);
  return result.insertId;
}
async function findProductForUser(id, userId) {
  await ensureProductsSchema();
  const rows = await query('SELECT * FROM products WHERE id = ? AND user_id = ? LIMIT 1', [id, userId]);
  return rows[0] || null;
}
async function updateProduct(id, userId, data) {
  await ensureProductsSchema();
  const fields = ['title', 'description', 'product_type', 'price', 'stock_quantity', 'delivery_type', 'pickup_instructions', 'delivery_instructions', 'is_published'];
  const assignments = fields.map((field) => `${field} = ?`);
  const values = fields.map((field) => (data[field] !== undefined ? data[field] : null));
  if (data.image_url !== undefined) { assignments.push('image_url = ?'); values.push(data.image_url); }
  assignments.push('updated_at = ?'); values.push(new Date().toISOString(), id, userId);
  await query(`UPDATE products SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`, values);
  return findProductForUser(id, userId);
}
async function deleteProduct(id, userId) {
  await ensureProductsSchema();
  const result = await query('DELETE FROM products WHERE id = ? AND user_id = ?', [id, userId]);
  return result.affectedRows > 0;
}
async function createProductOrder({ product, buyer, quantity, deliveryFee, fulfilmentMethod, reference }) {
  await ensureProductsSchema();
  const now = new Date().toISOString();
  const total = product.price * quantity + deliveryFee;
  const order = await query(`INSERT INTO product_orders (user_id,buyer_name,buyer_email,buyer_phone,delivery_address,delivery_city,delivery_state,delivery_fee,amount,fulfilment_method,paystack_reference,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, [product.user_id,buyer.name,buyer.email,buyer.phone||null,buyer.address||null,buyer.city||null,buyer.state||null,deliveryFee,total,fulfilmentMethod,reference,now,now]);
  await query('INSERT INTO product_order_items (product_order_id,product_id,title,quantity,unit_price) VALUES (?,?,?,?,?)', [order.insertId,product.id,product.title,quantity,product.price]);
  return { id: order.insertId, amount: total, buyer_email: buyer.email, paystack_reference: reference };
}
async function findProductOrderByReference(reference) {
  await ensureProductsSchema();
  const rows = await query(`
    SELECT po.*, poi.product_id, poi.title AS item_title, poi.quantity, poi.unit_price,
           p.slug AS product_slug, p.image_url AS product_image_url,
           p.pickup_instructions, p.delivery_instructions,
           u.name AS seller_name, u.email AS seller_email, u.whatsapp_number AS seller_phone
    FROM product_orders po
    LEFT JOIN product_order_items poi ON poi.product_order_id = po.id
    LEFT JOIN products p ON p.id = poi.product_id
    LEFT JOIN users u ON u.id = po.user_id
    WHERE po.paystack_reference = ?
    LIMIT 1
  `, [reference]);
  return rows[0] || null;
}
async function markProductOrderPaid(reference) {
  await ensureProductsSchema();
  await query("UPDATE product_orders SET status = 'paid', updated_at = ? WHERE paystack_reference = ?", [new Date().toISOString(), reference]);
  return findProductOrderByReference(reference);
}
module.exports = { listPublishedProducts, listProductsByUser, findProduct, findProductForUser, createProduct, updateProduct, deleteProduct, createProductOrder, findProductOrderByReference, markProductOrderPaid };
