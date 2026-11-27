const crypto = require('crypto');
const { query } = require('../db/client.cjs');
const { ensureOrdersSchema } = require('../db/ensureOrdersSchema.cjs');

const ORDER_SELECT = `
  id,
  event_id,
  ticket_type,
  buyer_name,
  buyer_email,
  buyer_phone,
  coupon_code,
  quantity,
  amount,
  paystack_reference,
  ticket_code,
  status,
  created_ip,
  referral_source,
  service_fee,
  organizer_payout,
  used_split,
  subaccount_code,
  is_test,
  payment_provider,
  created_at,
  updated_at,
  last_checkin_at
`;

function mapOrder(row) {
  if (!row) return null;

  return {
    ...row,
    quantity: Number(row.quantity),
    service_fee: Number(row.service_fee || 0),
    organizer_payout: Number(row.organizer_payout || 0),
    used_split: Boolean(row.used_split),
    is_test: Number(row.is_test || 0),
    payment_provider: row.payment_provider || 'paystack',
  };
}

function asPositiveInt(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

function normalizePage({ limit = 20, offset = 0 } = {}) {
  const normalizedLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const normalizedOffset = Math.max(Number(offset) || 0, 0);
  return {
    limit: normalizedLimit,
    offset: normalizedOffset,
  };
}

async function hasPurchasedByIp(eventId, ipAddress) {
  try {
    const result = await query(`
      SELECT COUNT(*) as count
      FROM orders
      WHERE event_id = ? AND created_ip = ? AND status IN ('paid', 'used')
    `, [eventId, ipAddress]);
    
    return result[0] && result[0].count > 0;
  } catch (error) {
    console.error('Error checking IP purchase:', error);
    return false;
  }
}

async function findOrderById(orderId) {
  const id = asPositiveInt(orderId);
  if (!id) return null;

  const rows = await query(`SELECT ${ORDER_SELECT} FROM orders WHERE id = ? LIMIT 1`, [id]);
  return mapOrder(rows[0]);
}

async function findOrderByReference(reference) {
  const normalizedReference = String(reference || '').trim();
  if (!normalizedReference) return null;

  const rows = await query(
    `SELECT ${ORDER_SELECT}
     FROM orders
     WHERE paystack_reference = ?
     LIMIT 1`,
    [normalizedReference]
  );

  return mapOrder(rows[0]);
}

async function listOrdersByEvent(eventId, page = {}) {
  const id = asPositiveInt(eventId);
  if (!id) return [];

  const { limit, offset } = normalizePage(page);
  const rows = await query(
    `SELECT ${ORDER_SELECT}
     FROM orders
     WHERE event_id = ?
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [id, limit, offset]
  );

  return rows.map(mapOrder);
}

async function sumPaidQuantityForEvent(eventId) {
  const id = asPositiveInt(eventId);
  if (!id) return 0;

  const rows = await query(
    `SELECT COALESCE(SUM(quantity), 0) AS paid_quantity
     FROM orders
     WHERE event_id = ? AND status = 'paid'`,
    [id]
  );

  return Number(rows[0]?.paid_quantity || 0);
}

async function createOrder(orderData) {
  await ensureOrdersSchema();

  const {
    event_id,
    ticket_type,
    buyer_name,
    buyer_email,
    buyer_phone,
    coupon_code,
    quantity,
    amount,
    paystack_reference,
    created_ip,
    referral_source,
    service_fee,
    organizer_payout,
    used_split,
    subaccount_code,
    is_test,
    payment_provider,
  } = orderData;

  const ticket_code = orderData.ticket_code || ('TC-' + crypto.randomBytes(3).toString('hex').toUpperCase());

  const rows = await query(
    `INSERT INTO orders (
      event_id, ticket_type, buyer_name, buyer_email, buyer_phone,
      coupon_code, quantity, amount, paystack_reference, ticket_code, status, created_ip, referral_source,
      service_fee, organizer_payout, used_split, subaccount_code, is_test, payment_provider,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
    [
      event_id,
      ticket_type || null,
      buyer_name,
      buyer_email,
      buyer_phone || null,
      coupon_code || null,
      quantity,
      amount,
      paystack_reference,
      ticket_code,
      created_ip || null,
      referral_source || null,
      Number(service_fee || 0),
      Number(organizer_payout || 0),
      used_split ? 1 : 0,
      subaccount_code || null,
      is_test ? 1 : 0,
      payment_provider || 'paystack',
    ]
  );

  return findOrderById(rows.insertId);
}

async function updateOrderStatus(orderId, status) {
  const id = asPositiveInt(orderId);
  if (!id) return null;

  await query(`UPDATE orders SET status = ? WHERE id = ?`, [status, id]);
  return findOrderById(id);
}

async function updateOrderStatusByReference(reference, status) {
  const normalizedReference = String(reference || '').trim();
  if (!normalizedReference) return null;

  await query(`UPDATE orders SET status = ? WHERE paystack_reference = ?`, [status, normalizedReference]);
  return findOrderByReference(normalizedReference);
}

async function decrementEventCapacity(eventId, quantity) {
  const id = asPositiveInt(eventId);
  if (!id) return null;

  await query(
    `UPDATE events SET capacity = CASE WHEN capacity - ? < 0 THEN 0 ELSE capacity - ? END WHERE id = ? AND capacity IS NOT NULL`,
    [quantity, quantity, id]
  );

  const eventRows = await query(`SELECT capacity FROM events WHERE id = ? LIMIT 1`, [id]);
  return eventRows[0] ? Number(eventRows[0].capacity) : null;
}

async function incrementCouponUses(couponCode) {
  const code = String(couponCode || '').trim();
  if (!code) return null;

  await query(`UPDATE coupons SET uses = uses + 1 WHERE code = ?`, [code]);
}

async function countRecentFreeOrders(eventId, ip, hours = 1) {
  const id = asPositiveInt(eventId);
  if (!id) return 0;

  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const rows = await query(
    `SELECT COUNT(*) as count FROM orders 
     WHERE event_id = ? AND created_ip = ? AND amount <= 0 AND status = 'paid' AND created_at >= ?`,
    [id, ip, since]
  );

  return Number(rows[0]?.count || 0);
}

async function findOrdersByIp(ipAddress, days = 7) {
  if (!ipAddress) return [];
  const normalizedIp = String(ipAddress).trim();

  const rows = await query(`
    SELECT 
      o.id,
      o.event_id,
      o.ticket_type,
      o.buyer_name,
      o.buyer_email,
      o.buyer_phone,
      o.quantity,
      o.amount,
      o.paystack_reference,
      o.ticket_code,
      o.status,
      o.created_ip,
      o.created_at,
      e.title as event_title,
      e.venue as event_venue,
      e.state as event_state,
      e.starts_at as event_starts_at,
      e.ends_at as event_ends_at,
      e.image_path as event_image,
      e.slug as event_slug
    FROM orders o
    LEFT JOIN events e ON e.id = o.event_id
    WHERE (o.created_ip = ? OR ? LIKE '%' || o.created_ip || '%')
      AND o.status IN ('paid', 'used')
      AND o.created_at >= datetime('now', '-' || ? || ' days')
    ORDER BY o.created_at DESC
  `, [normalizedIp, normalizedIp, days]);

  return rows.map((row) => ({
    ...row,
    quantity: Number(row.quantity),
  }));
}

async function findOrdersBySearch({ email, reference, phone }, days = 7) {
  const conditions = [];
  const params = [];

  if (email) {
    conditions.push('LOWER(o.buyer_email) = ?');
    params.push(String(email).trim().toLowerCase());
  }
  if (reference) {
    conditions.push('(o.paystack_reference = ? OR o.ticket_code = ?)');
    params.push(String(reference).trim(), String(reference).trim());
  }
  if (phone) {
    conditions.push('o.buyer_phone = ?');
    params.push(String(phone).trim());
  }

  if (conditions.length === 0) return [];

  params.push(days);

  const rows = await query(`
    SELECT 
      o.id,
      o.event_id,
      o.ticket_type,
      o.buyer_name,
      o.buyer_email,
      o.buyer_phone,
      o.quantity,
      o.amount,
      o.paystack_reference,
      o.ticket_code,
      o.status,
      o.created_ip,
      o.created_at,
      e.title as event_title,
      e.venue as event_venue,
      e.state as event_state,
      e.starts_at as event_starts_at,
      e.ends_at as event_ends_at,
      e.image_path as event_image,
      e.slug as event_slug
    FROM orders o
    LEFT JOIN events e ON e.id = o.event_id
    WHERE (${conditions.join(' OR ')})
      AND o.status IN ('paid', 'used')
      AND o.created_at >= datetime('now', '-' || ? || ' days')
    ORDER BY o.created_at DESC
  `, params);

  return rows.map((row) => ({
    ...row,
    quantity: Number(row.quantity),
  }));
}

module.exports = {
  findOrderById,
  findOrderByReference,
  listOrdersByEvent,
  sumPaidQuantityForEvent,
  createOrder,
  updateOrderStatus,
  updateOrderStatusByReference,
  decrementEventCapacity,
  incrementCouponUses,
  countRecentFreeOrders,
  hasPurchasedByIp,
  findOrdersByIp,
  findOrdersBySearch,
};
