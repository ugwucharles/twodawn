const express = require('express');
const crypto = require('crypto');
const { query } = require('../db/client.cjs');
const { sendTicketEmail } = require('../services/emailService.cjs');
const { generateTicketPdfBuffer } = require('../services/ticketPdfService.cjs');

function createCypherRouter() {
  const router = express.Router();
  router.use(express.json());

  // Helper to fetch the Eko Cypher event
  async function getCypherEvent() {
    const rows = await query("SELECT * FROM events WHERE slug = 'bars-and-bruises' OR slug = 'eko-cypher' LIMIT 1");
    return rows[0] || null;
  }

  // GET /api/v1/eko-cypher/event - Retrieve event details & registration status
  router.get('/api/v1/eko-cypher/event', async (req, res) => {
    try {
      const event = await getCypherEvent();
      if (!event) {
        return res.status(404).json({ ok: false, message: 'Event not found' });
      }

      // Count registered contestants
      const countRes = await query('SELECT COUNT(*) as count FROM contestant_registrations WHERE event_id = ?', [
        event.id,
      ]);
      const registeredCount = Number(countRes[0]?.count || 0);

      return res.json({
        ok: true,
        event,
        registered_count: registeredCount,
        max_capacity: event.capacity || 150,
      });
    } catch (err) {
      console.error('Failed to get cypher event:', err);
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  // POST /api/v1/eko-cypher/register - Register a rapper and issue QR contestant pass
  router.post(['/api/v1/eko-cypher/register', '/api/events/bars-and-bruises/register'], async (req, res) => {
    try {
      const body = req.body || {};
      const fullName = String(body.full_name || '').trim();
      const stageName = String(body.stage_name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const age = body.age ? parseInt(body.age, 10) : null;
      const instagram = String(body.instagram || '').trim();
      const repSide = String(body.rep_side || 'Local').trim();
      const rappingDuration = String(body.rapping_duration || '1–3 years').trim();
      const inspiration = String(body.inspiration || '').trim();
      const filmConsent = body.film_consent === true || body.film_consent === 'true' || body.film_consent === 1 || body.film_consent === 'Yes';
      const confirmedAccurate = body.confirmed_accurate === true || body.confirmed_accurate === 'true' || body.confirmed_accurate === 1 || body.confirmed_accurate === 'Yes';

      // Required field validation
      if (!fullName) {
        return res.status(400).json({ ok: false, message: 'Full Name is required.' });
      }
      if (!stageName) {
        return res.status(400).json({ ok: false, message: 'Stage Name is required.' });
      }
      if (!email || !email.includes('@')) {
        return res.status(400).json({ ok: false, message: 'A valid email address is required.' });
      }
      if (!phone) {
        return res.status(400).json({ ok: false, message: 'Phone number is required.' });
      }
      if (!filmConsent) {
        return res.status(400).json({
          ok: false,
          message: 'You must agree to be filmed and have your performance shared on our platforms.',
        });
      }

      const event = await getCypherEvent();
      if (!event) {
        return res.status(404).json({ ok: false, message: 'EKO CYPHER event record not found.' });
      }

      // Check for existing registration with same email
      const existing = await query(
        'SELECT * FROM contestant_registrations WHERE event_id = ? AND LOWER(email) = ? LIMIT 1',
        [event.id, email]
      );

      if (existing.length > 0) {
        const contestant = existing[0];
        return res.json({
          ok: true,
          already_registered: true,
          message: `Welcome back, ${contestant.stage_name}! You are already registered for Bars & Bruises.`,
          ticket_code: contestant.ticket_code,
          reference: contestant.reference,
          download_url: `https://api.twodawn.com.ng/orders/${encodeURIComponent(contestant.reference)}/download`,
          contestant,
        });
      }

      // Generate unique pass codes
      const ticketCode = `2D-RAP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const reference = `CYPHER_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;

      const regDataObj = {
        full_name: fullName,
        stage_name: stageName,
        age,
        phone,
        email,
        instagram,
        rep_side: repSide,
        rapping_duration: rappingDuration,
        inspiration,
        film_consent: filmConsent,
        confirmed_accurate: confirmedAccurate,
      };

      const regDataJson = JSON.stringify(regDataObj);

      // Create order entry in orders table
      const orderRes = await query(
        `
        INSERT INTO orders (
          event_id,
          ticket_type,
          buyer_name,
          buyer_email,
          buyer_phone,
          quantity,
          amount,
          status,
          paystack_reference,
          ticket_code,
          created_ip,
          registration_data,
          service_fee,
          organizer_payout,
          used_split,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `,
        [
          event.id,
          'Rapper Contestant Pass',
          fullName,
          email,
          phone,
          1,
          0,
          'paid',
          reference,
          ticketCode,
          req.ip || '0.0.0.0',
          regDataJson,
          0,
          0,
          0,
        ]
      );

      const orderId = orderRes.insertId;

      // Create contestant entry in contestant_registrations table
      await query(
        `
        INSERT INTO contestant_registrations (
          order_id,
          event_id,
          full_name,
          stage_name,
          age,
          phone,
          email,
          instagram,
          rep_side,
          rapping_duration,
          inspiration,
          film_consent,
          confirmed_accurate,
          ticket_code,
          reference,
          status,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', datetime('now'))
      `,
        [
          orderId,
          event.id,
          fullName,
          stageName,
          age,
          phone,
          email,
          instagram,
          repSide,
          rappingDuration,
          inspiration,
          filmConsent ? 1 : 0,
          confirmedAccurate ? 1 : 0,
          ticketCode,
          reference,
        ]
      );

      // Construct order object for email & PDF pass
      const orderForMail = {
        id: orderId,
        buyer_name: fullName,
        buyer_email: email,
        buyer_phone: phone,
        ticket_code: ticketCode,
        paystack_reference: reference,
        reference,
        quantity: 1,
        ticket_type: 'Rapper Contestant Pass',
        amount: 0,
        registration_data: regDataJson,
      };

      // Send confirmation email with PDF pass attached
      try {
        await sendTicketEmail(orderForMail, event);
        console.log(`✉️ Contestant pass emailed to ${email} (${stageName})`);
      } catch (mailErr) {
        console.error('⚠️ Could not send contestant email:', mailErr.message);
      }

      return res.json({
        ok: true,
        message: `Boom! You're locked in, ${stageName}. Your verified Contestant Pass has been generated.`,
        ticket_code: ticketCode,
        reference,
        stage_name: stageName,
        rep_side: repSide,
        download_url: `https://api.twodawn.com.ng/orders/${encodeURIComponent(reference)}/download`,
      });
    } catch (err) {
      console.error('Cypher registration error:', err);
      return res.status(500).json({ ok: false, error: 'Registration failed: ' + err.message });
    }
  });

  // GET /api/v1/eko-cypher/contestants - View all registered contestants (for admin / organizers)
  router.get('/api/v1/eko-cypher/contestants', async (req, res) => {
    try {
      const event = await getCypherEvent();
      if (!event) {
        return res.status(404).json({ ok: false, message: 'Event not found' });
      }

      const rows = await query(
        `SELECT * FROM contestant_registrations WHERE event_id = ? ORDER BY id DESC`,
        [event.id]
      );

      return res.json({
        ok: true,
        total: rows.length,
        contestants: rows,
      });
    } catch (err) {
      console.error('Failed to list contestants:', err);
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  // GET /api/v1/eko-cypher/export-csv - Download contestants list as CSV
  router.get('/api/v1/eko-cypher/export-csv', async (req, res) => {
    try {
      const event = await getCypherEvent();
      if (!event) {
        return res.status(404).send('Event not found');
      }

      const rows = await query(
        `SELECT id, stage_name, full_name, rep_side, age, phone, email, instagram, rapping_duration, inspiration, ticket_code, status, created_at FROM contestant_registrations WHERE event_id = ? ORDER BY id ASC`,
        [event.id]
      );

      const headers = [
        'ID',
        'Stage Name',
        'Full Name',
        'Side Repping',
        'Age',
        'Phone',
        'Email',
        'Instagram',
        'Years Rapping',
        'Inspirations',
        'Ticket Pass Code',
        'Status',
        'Registered At',
      ];

      const csvRows = [headers.join(',')];

      rows.forEach((r) => {
        const values = [
          r.id,
          `"${(r.stage_name || '').replace(/"/g, '""')}"`,
          `"${(r.full_name || '').replace(/"/g, '""')}"`,
          `"${(r.rep_side || '').replace(/"/g, '""')}"`,
          r.age || '',
          `"${(r.phone || '').replace(/"/g, '""')}"`,
          `"${(r.email || '').replace(/"/g, '""')}"`,
          `"${(r.instagram || '').replace(/"/g, '""')}"`,
          `"${(r.rapping_duration || '').replace(/"/g, '""')}"`,
          `"${(r.inspiration || '').replace(/"/g, '""')}"`,
          `"${(r.ticket_code || '').replace(/"/g, '""')}"`,
          `"${(r.status || '').replace(/"/g, '""')}"`,
          `"${r.created_at || ''}"`,
        ];
        csvRows.push(values.join(','));
      });

      const csvContent = csvRows.join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="Eko-Cypher-Contestants.csv"');
      return res.send(csvContent);
    } catch (err) {
      console.error('CSV export error:', err);
      return res.status(500).send('Failed to export CSV: ' + err.message);
    }
  });

  return router;
}

module.exports = {
  createCypherRouter,
};
