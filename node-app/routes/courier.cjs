/**
 * courier.cjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Courier / Shipment management routes.
 *
 * Current state: SCAFFOLDED – ready for real courier API integration.
 *
 * When you're ready to connect a live courier (e.g. Sendbox, Kwik, GIG,
 * Fez Delivery, DHL Nigeria), replace the TODO sections below with real
 * API calls. The route signatures and DB contract will NOT need to change.
 *
 * Endpoints:
 *   GET  /courier/orders/:orderId/shipment        – get shipment info for a product order
 *   POST /courier/orders/:orderId/shipment        – organiser marks order as shipped (manual)
 *   POST /courier/webhook                         – receive live status updates from courier
 *   PATCH /courier/orders/:orderId/shipment-status – update shipment status (manual override)
 * ─────────────────────────────────────────────────────────────────────────────
 */

const express = require('express');
const { query } = require('../db/client.cjs');
const { ensureProductsSchema } = require('../db/ensureProductsSchema.cjs');

/* ─── Auth middleware (reuse existing session check) ──────────────────────── */
function requireOrg(req, res, next) {
  if (!req.session?.user?.id) return res.status(401).json({ error: 'Unauthorised' });
  next();
}

/* ─── Allowed shipment statuses ───────────────────────────────────────────── */
const SHIPMENT_STATUSES = [
  'unfulfilled',   // default – not yet shipped
  'processing',    // order being prepared
  'shipped',       // handed to courier / in transit
  'out_for_delivery',
  'delivered',     // confirmed received by buyer
  'failed',        // delivery failed / returned
];

/* ─── Helper: fetch a product order and verify it belongs to this organiser ─ */
async function getOwnOrder(orderId, userId) {
  // product_order_items → products.user_id to confirm ownership
  const rows = await query(
    `SELECT po.*, p.user_id AS product_owner_id
       FROM product_orders po
       JOIN product_order_items poi ON poi.product_order_id = po.id
       JOIN products p              ON p.id = poi.product_id
      WHERE po.id = ?
      LIMIT 1`,
    [orderId],
  );
  if (!rows.length) return null;
  if (String(rows[0].product_owner_id) !== String(userId)) return null;
  return rows[0];
}

/* ─── Router factory ──────────────────────────────────────────────────────── */
function createCourierRouter() {
  const router = express.Router();

  /* ── GET /courier/orders/:orderId/shipment ──────────────────────────────── */
  router.get('/orders/:orderId/shipment', requireOrg, async (req, res) => {
    try {
      await ensureProductsSchema();
      const order = await getOwnOrder(req.params.orderId, req.session.user.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      return res.json({
        order_id: order.id,
        reference: order.paystack_reference,
        shipment_status: order.shipment_status,
        courier_provider: order.courier_provider,
        tracking_number: order.tracking_number,
        fulfilment_method: order.fulfilment_method,
        buyer_name: order.buyer_name,
        buyer_email: order.buyer_email,
        delivery_address: order.delivery_address,
        delivery_city: order.delivery_city,
        delivery_state: order.delivery_state,
      });
    } catch (err) {
      console.error('[courier] GET shipment error', err);
      return res.status(500).json({ error: 'Server error' });
    }
  });

  /* ── POST /courier/orders/:orderId/shipment ─────────────────────────────── */
  // Organiser manually enters courier name + tracking number → marks as shipped
  router.post('/orders/:orderId/shipment', requireOrg, async (req, res) => {
    try {
      await ensureProductsSchema();
      const order = await getOwnOrder(req.params.orderId, req.session.user.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      const { courier_provider, tracking_number } = req.body;
      if (!courier_provider || !tracking_number) {
        return res.status(400).json({ error: 'courier_provider and tracking_number are required' });
      }

      // ─── TODO: Call courier API here to book the shipment ─────────────────
      // Example (Sendbox):
      //   const result = await sendboxClient.createShipment({ ... });
      //   tracking_number = result.tracking_id;
      // ──────────────────────────────────────────────────────────────────────

      const now = new Date().toISOString();
      await query(
        `UPDATE product_orders
            SET shipment_status  = 'shipped',
                courier_provider = ?,
                tracking_number  = ?,
                updated_at       = ?
          WHERE id = ?`,
        [courier_provider, tracking_number, now, order.id],
      );

      // TODO: send buyer a "your order has shipped" email with tracking info
      // await sendShippingEmail(order.buyer_email, { courier_provider, tracking_number });

      return res.json({ success: true, shipment_status: 'shipped', courier_provider, tracking_number });
    } catch (err) {
      console.error('[courier] POST shipment error', err);
      return res.status(500).json({ error: 'Server error' });
    }
  });

  /* ── PATCH /courier/orders/:orderId/shipment-status ─────────────────────── */
  // Manual status override (e.g. mark as delivered after confirming with buyer)
  router.patch('/orders/:orderId/shipment-status', requireOrg, async (req, res) => {
    try {
      await ensureProductsSchema();
      const order = await getOwnOrder(req.params.orderId, req.session.user.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      const { status } = req.body;
      if (!SHIPMENT_STATUSES.includes(status)) {
        return res.status(400).json({ error: `status must be one of: ${SHIPMENT_STATUSES.join(', ')}` });
      }

      const now = new Date().toISOString();
      await query(
        `UPDATE product_orders SET shipment_status = ?, updated_at = ? WHERE id = ?`,
        [status, now, order.id],
      );

      return res.json({ success: true, shipment_status: status });
    } catch (err) {
      console.error('[courier] PATCH status error', err);
      return res.status(500).json({ error: 'Server error' });
    }
  });

  /* ── POST /courier/webhook ──────────────────────────────────────────────── */
  // Courier pushes live status updates here.
  // Register this URL in your courier dashboard:
  //   https://api.twodawn.com.ng/courier/webhook
  //
  // TODO: Validate the webhook signature (each courier has its own method).
  router.post('/webhook', async (req, res) => {
    try {
      const payload = req.body;
      console.log('[courier] Webhook received:', JSON.stringify(payload));

      // ─── TODO: Validate signature ─────────────────────────────────────────
      // e.g. for Sendbox: verify HMAC-SHA256 of raw body against X-Sendbox-Signature header
      // const sig = req.headers['x-sendbox-signature'];
      // if (!verifySignature(sig, rawBody, process.env.COURIER_WEBHOOK_SECRET)) {
      //   return res.status(401).json({ error: 'Invalid signature' });
      // }

      // ─── TODO: Parse payload and update order status ───────────────────────
      // Each courier sends a different payload shape.
      // Example (generic):
      //
      // const { tracking_number, status } = payload;
      // if (tracking_number && SHIPMENT_STATUSES.includes(status)) {
      //   const now = new Date().toISOString();
      //   await query(
      //     `UPDATE product_orders SET shipment_status = ?, updated_at = ? WHERE tracking_number = ?`,
      //     [status, now, tracking_number],
      //   );
      // }

      // Always acknowledge immediately so the courier doesn't retry
      return res.status(200).json({ received: true });
    } catch (err) {
      console.error('[courier] Webhook error', err);
      return res.status(200).json({ received: true }); // still 200 to prevent retries
    }
  });

  return router;
}

module.exports = { createCourierRouter };
