const { query } = require('../db/client.cjs');

function asPositiveInt(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

async function getOrganizerStats(userId) {
  const id = asPositiveInt(userId);
  if (!id) return null;

  const rows = await query(`
    SELECT 
      (SELECT COUNT(*) FROM events WHERE user_id = ? AND (deleted_at IS NULL OR deleted_at = '')) as total_events,
      (SELECT COUNT(*) FROM events WHERE user_id = ? 
        AND (
          (ends_at IS NOT NULL AND ends_at != '' AND datetime(ends_at) > datetime('now', '+1 hours'))
          OR ((ends_at IS NULL OR ends_at = '') AND starts_at IS NOT NULL AND datetime(starts_at) > datetime('now', '+1 hours'))
        )
        AND (deleted_at IS NULL OR deleted_at = '')) as upcoming_events
  `, [id, id]);

  const totalEvents = Number(rows[0]?.total_events || 0);
  const upcomingEvents = Number(rows[0]?.upcoming_events || 0);

  let totalTicketsSold = 0;
  let totalRevenue = 0;

  if (totalEvents > 0) {
    const orderRows = await query(`
      SELECT 
        COALESCE(SUM(quantity), 0) as tickets_sold,
        COALESCE(SUM(amount), 0) as revenue
      FROM orders 
      WHERE event_id IN (SELECT id FROM events WHERE user_id = ? AND (deleted_at IS NULL OR deleted_at = '')) AND status IN ('paid', 'used')
    `, [id]);

    totalTicketsSold = Number(orderRows[0]?.tickets_sold || 0);
    totalRevenue = Number(orderRows[0]?.revenue || 0);
  }

  // Calculate wallet balance (only money 2DAWN actually holds for the organizer;
  // orders settled via Paystack subaccount split have already paid the organizer directly,
  // matching JMB's PaystackController::settle logic).
  // Platform fee is 7% + NGN 150 (15000 kobo) per ticket.
  let heldNetKobo = 0;
  let splitSettledKobo = 0;
  let totalServiceFeeKobo = 0;
  if (totalEvents > 0) {
    const orderRows = await query(`
      SELECT amount, quantity, service_fee, organizer_payout, used_split FROM orders 
      WHERE event_id IN (SELECT id FROM events WHERE user_id = ? AND (deleted_at IS NULL OR deleted_at = '')) AND status IN ('paid', 'used')
    `, [id]);

    for (const row of orderRows) {
      const amt = Number(row.amount) || 0;
      const qty = Number(row.quantity) || 1;
      if (amt <= 0) continue;

      const recordedFee = Number(row.service_fee || 0);
      const fee = recordedFee > 0 ? recordedFee : Math.round(amt * 0.07) + (15000 * qty);
      const recordedPayout = Number(row.organizer_payout || 0);
      const netKobo = recordedPayout > 0 ? recordedPayout : Math.max(0, amt - fee);

      totalServiceFeeKobo += fee;
      if (row.used_split) {
        splitSettledKobo += netKobo;
      } else {
        heldNetKobo += netKobo;
      }
    }
  }

  // Get withdrawals sum
  let approvedWithdrawals = 0;
  let pendingWithdrawals = 0;
  try {
    const wRows = await query(`
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) as approved,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending
      FROM withdrawals
      WHERE user_id = ?
    `, [id]);
    approvedWithdrawals = Number(wRows[0]?.approved || 0);
    pendingWithdrawals = Number(wRows[0]?.pending || 0);
  } catch (err) {
    console.error('Failed to fetch withdrawals sum:', err);
  }

  const walletBalance = Math.max(0, (heldNetKobo / 100) - approvedWithdrawals - pendingWithdrawals);
  const availableForWithdrawal = walletBalance;

  // Revenue Statistics (Monthly for the current year)
  const revenueStats = [];
  for (let i = 1; i <= 12; i++) {
    let val = 0;
    if (totalEvents > 0) {
      const monthStr = i.toString().padStart(2, '0');
      const monthRows = await query(`
        SELECT COALESCE(SUM(amount), 0) as revenue
        FROM orders 
        WHERE event_id IN (SELECT id FROM events WHERE user_id = ? AND (deleted_at IS NULL OR deleted_at = '')) 
          AND status IN ('paid', 'used')
          AND strftime('%Y', created_at) = strftime('%Y', 'now')
          AND strftime('%m', created_at) = ?
      `, [id, monthStr]);
      val = Number(monthRows[0]?.revenue || 0);
    }
    revenueStats.push(val / 100);
  }

  // Sales Statistics
  const capacityRows = await query(`
    SELECT COALESCE(SUM(capacity), 0) as total_capacity
    FROM events 
    WHERE user_id = ? AND (deleted_at IS NULL OR deleted_at = '')
  `, [id]);

  const totalCapacity = Number(capacityRows[0]?.total_capacity || 0);
  const leftTickets = Math.max(0, totalCapacity - totalTicketsSold);

  return {
    total_events: totalEvents,
    upcoming_events: upcomingEvents,
    total_tickets_sold: totalTicketsSold,
    total_revenue: totalRevenue,
    wallet_balance: walletBalance,
    available_for_withdrawal: availableForWithdrawal,
    pending_withdrawals: pendingWithdrawals,
    split_settled: splitSettledKobo / 100,
    net_earnings: (heldNetKobo + splitSettledKobo) / 100,
    total_service_fees: totalServiceFeeKobo / 100,
    revenue_stats: revenueStats,
    total_capacity: totalCapacity,
    left_tickets: leftTickets,
  };
}

async function getOrganizerEvents(userId) {
  const id = asPositiveInt(userId);
  if (!id) return [];

  try {
    const rows = await query(`
      SELECT e.*,
             COALESCE(o.orders_count, 0) as orders_count
      FROM events e
      LEFT JOIN (
        SELECT event_id, COALESCE(SUM(quantity), 0) as orders_count
        FROM orders
        WHERE status IN ('paid', 'used')
        GROUP BY event_id
      ) o ON o.event_id = e.id
      WHERE e.user_id = ? AND (e.deleted_at IS NULL OR e.deleted_at = '')
      ORDER BY e.starts_at DESC
    `, [id]);

    return rows;
  } catch (error) {
    console.error('Error in getOrganizerEvents:', error);
    // Fallback query without deleted_at column
    try {
      const rows = await query(`
        SELECT e.*,
               COALESCE(o.orders_count, 0) as orders_count
        FROM events e
        LEFT JOIN (
          SELECT event_id, COALESCE(SUM(quantity), 0) as orders_count
          FROM orders
          WHERE status IN ('paid', 'used')
          GROUP BY event_id
        ) o ON o.event_id = e.id
        WHERE e.user_id = ?
        ORDER BY e.starts_at DESC
      `, [id]);
      return rows;
    } catch (fallbackError) {
      console.error('Fallback query also failed:', fallbackError);
      return [];
    }
  }
}

async function getOrganizerOrders(userId, page = {}) {
  const id = asPositiveInt(userId);
  if (!id) return [];

  const limit = Math.min(Math.max(Number(page.limit || 20), 1), 100);
  const offset = Math.max(Number(page.offset || 0), 0);

  const rows = await query(`
    SELECT o.*, e.title as event_title
    FROM orders o
    LEFT JOIN events e ON o.event_id = e.id
    WHERE e.user_id = ?
    ORDER BY o.created_at DESC
    LIMIT ? OFFSET ?
  `, [id, limit, offset]);

  return rows.map(row => {
    const amt = Number(row.amount || 0);
    const qty = Number(row.quantity || 1);
    const fee = amt > 0 ? (Number(row.service_fee) > 0 ? Number(row.service_fee) : Math.round(amt * 0.07) + (15000 * qty)) : 0;
    const payout = amt > 0 ? (Number(row.organizer_payout) > 0 ? Number(row.organizer_payout) : Math.max(0, amt - fee)) : 0;
    return {
      ...row,
      service_fee: fee,
      organizer_payout: payout,
      used_split: Boolean(row.used_split),
      referral_source: row.referral_source || null
    };
  });
}

module.exports = {
  getOrganizerStats,
  getOrganizerEvents,
  getOrganizerOrders,
};
