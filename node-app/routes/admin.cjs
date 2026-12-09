const express = require('express');
const {
  getDashboardData,
  toggleEvent,
  getOrders,
  getOrderDetails,
  getEventHostTokens,
  generateHostToken,
  getEvents,
  getEventDetails,
  updateEventDetails,
  removeEvent,
  getOrganizers,
  getOrganizerDetails,
  updateOrganizerStatus,
  getUsers,
  getUserDetails,
  getTransactions,
  getActivityFeed,
  getHealthStatus,
} = require('../services/adminService.cjs');
const { proxyRequest } = require('../services/proxyRequest.cjs');
const { isJsonRequest } = require('../lib/authHttp.cjs');
const { attachSessionUser, requireAdmin } = require('../services/sessionAuth.cjs');
const { sendTicketEmail, sendBroadcastEmail } = require('../services/emailService.cjs');
const { findOrderByReference } = require('../models/orderModel.cjs');
const { findEventById } = require('../models/eventModel.cjs');
const { query } = require('../db/client.cjs');
const { ensureCategoriesSchema } = require('../db/ensureCategoriesSchema.cjs');

function createAdminRouter() {
  const router = express.Router();

  router.use(attachSessionUser);
  router.use(requireAdmin);

  // GET /admin/dashboard - admin dashboard
  router.get('/dashboard', async (req, res) => {
    try {
      const data = await getDashboardData();
      return res.json({ ok: true, ...data });
    } catch (error) {
      console.error('Admin dashboard error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch dashboard data' });
    }
  });

  // PATCH /admin/events/:id/toggle - toggle event publish status
  router.patch('/events/:id/toggle', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const event = await toggleEvent(eventId);
      
      if (!event) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }
      
      return res.json({ ok: true, id: event.id, is_published: Boolean(event.is_published) });
    } catch (error) {
      console.error('Toggle event error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to toggle event' });
    }
  });

  // PATCH /admin/events/:id/toggle-json - JSON toggle endpoint
  router.patch('/events/:id/toggle-json', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const event = await toggleEvent(eventId);
      
      if (!event) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }
      
      return res.json({ id: event.id, is_published: Boolean(event.is_published) });
    } catch (error) {
      console.error('Toggle event JSON error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to toggle event' });
    }
  });

  // GET /admin/orders - orders list
  router.get('/orders', async (req, res) => {
    try {
      if (isJsonRequest(req)) {
        const page = {
          limit: req.query.limit ? parseInt(req.query.limit, 10) : 20,
          offset: req.query.page ? (parseInt(req.query.page, 10) - 1) * 20 : 0,
        };
        const orders = await getOrders(page);
        return res.json({ ok: true, orders });
      }
      // Proxy to Laravel for HTML
      return proxyRequest(req, res);
    } catch (error) {
      console.error('Admin orders error:', error);
      if (isJsonRequest(req)) {
        return res.status(500).json({ ok: false, error: 'Failed to fetch orders' });
      }
      return proxyRequest(req, res);
    }
  });

  // GET /admin/orders/:id - order details (supports integer ID or Paystack reference)
  router.get('/orders/:id', async (req, res) => {
    try {
      const orderId = req.params.id;
      const order = await getOrderDetails(orderId);
      
      if (!order) {
        if (isJsonRequest(req)) {
          return res.status(404).json({ ok: false, error: 'Order not found' });
        }
        return proxyRequest(req, res);
      }
      
      if (isJsonRequest(req)) {
        return res.json({ ok: true, order });
      }
      // Proxy to Laravel for HTML
      return proxyRequest(req, res);
    } catch (error) {
      console.error('Admin order details error:', error);
      if (isJsonRequest(req)) {
        return res.status(500).json({ ok: false, error: 'Failed to fetch order' });
      }
      return proxyRequest(req, res);
    }
  });

  // POST /admin/events/:id/host-tokens - create host token
  router.post('/events/:id/host-tokens', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const label = req.body.label || null;
      const token = await generateHostToken(eventId, label);

      if (!token) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }

      return res.json({ ok: true, token });
    } catch (error) {
      console.error('Create host token error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to create host token' });
    }
  });

  // GET /admin/events/list - list all events
  router.get('/events/list', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit || '50', 10);
      const offset = parseInt(req.query.offset || '0', 10);
      const status = req.query.status || null;
      const events = await getEvents({ limit, offset, status });
      return res.json({ ok: true, events });
    } catch (error) {
      console.error('Get events error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch events' });
    }
  });

  // GET /admin/events/:id/details - event details
  router.get('/events/:id/details', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const event = await getEventDetails(eventId);
      if (!event) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }
      return res.json({ ok: true, event });
    } catch (error) {
      console.error('Get event details error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch event details' });
    }
  });

  // PATCH /admin/events/:id - update event
  router.patch('/events/:id', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const event = await updateEventDetails(eventId, req.body);
      if (!event) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }
      return res.json({ ok: true, event });
    } catch (error) {
      console.error('Update event error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to update event' });
    }
  });

  // DELETE /admin/events/:id - delete event
  router.delete('/events/:id', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const success = await removeEvent(eventId);
      if (!success) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }
      return res.json({ ok: true, message: 'Event deleted' });
    } catch (error) {
      console.error('Delete event error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to delete event' });
    }
  });

  // GET /admin/bank/list - fetch NGN banks for admin payout management
  router.get('/bank/list', async (req, res) => {
    try {
      const { getNigerianBankList } = require('../services/paystackSubaccountService.cjs');
      const banks = await getNigerianBankList();
      return res.json({ ok: true, banks });
    } catch (error) {
      console.error('Fetch banks error:', error);
      return res.status(500).json({ ok: false, message: 'Failed to retrieve banks' });
    }
  });

  // GET /admin/bank/resolve - resolve bank account name for admin via Flutterwave
  router.get('/bank/resolve', async (req, res) => {
    try {
      const { account_number, bank_code } = req.query;
      if (!account_number || !bank_code) {
        return res.status(400).json({ ok: false, message: 'Account number and bank code are required' });
      }
      const { resolveFlutterwaveBankAccount } = require('../services/flutterwaveService.cjs');
      const resolved = await resolveFlutterwaveBankAccount(account_number, bank_code);
      if (!resolved.ok) {
        return res.status(400).json({ ok: false, message: resolved.message || 'Could not resolve account name' });
      }
      return res.json({
        ok: true,
        account_name: resolved.account_name,
        account_number: resolved.account_number
      });
    } catch (error) {
      console.error('Admin resolve bank error:', error);
      return res.status(500).json({ ok: false, message: 'Failed to resolve account' });
    }
  });

  // GET /admin/organizers - list organizers
  router.get('/organizers', async (req, res) => {
    try {
      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();
      const limit = parseInt(req.query.limit || '50', 10);
      const offset = parseInt(req.query.offset || '0', 10);
      const organizers = await getOrganizers({ limit, offset });
      return res.json({ ok: true, organizers });
    } catch (error) {
      console.error('Get organizers error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch organizers' });
    }
  });

  // GET /admin/organizers/:id - organizer details
  router.get('/organizers/:id', async (req, res) => {
    try {
      const organizerId = parseInt(req.params.id, 10);
      const organizer = await getOrganizerDetails(organizerId);
      if (!organizer) {
        return res.status(404).json({ ok: false, error: 'Organizer not found' });
      }
      return res.json({ ok: true, organizer });
    } catch (error) {
      console.error('Get organizer details error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch organizer details' });
    }
  });

  // POST /admin/organizers/sync-subaccounts - sync all organizers with bank details into Flutterwave split subaccounts
  router.post('/organizers/sync-subaccounts', async (req, res) => {
    try {
      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();
      const { query } = require('../db/client.cjs');
      const {
        isFlutterwaveConfigured,
        syncOrganizerFlutterwaveSubaccount,
      } = require('../services/flutterwaveService.cjs');

      if (!isFlutterwaveConfigured()) {
        return res.status(500).json({ ok: false, error: 'Flutterwave secret key is not configured' });
      }

      const organizers = await query(`
        SELECT id, name, email, whatsapp_number, bank_name, bank_code, account_number, account_name, flutterwave_subaccount_id
        FROM users
        WHERE is_organizer = 1
      `);

      let synced = 0;
      let already_linked = 0;
      let no_bank = 0;
      let failed = 0;
      const results = [];

      for (const org of organizers || []) {
        const existingId = String(org.flutterwave_subaccount_id || '').trim();
        if (existingId.startsWith('RS_')) {
          already_linked++;
          results.push({ id: org.id, name: org.name, status: 'already_linked', subaccount_id: existingId });
          continue;
        }
        if (!org.bank_code || !org.account_number) {
          no_bank++;
          results.push({ id: org.id, name: org.name, status: 'no_bank' });
          continue;
        }

        const resSync = await syncOrganizerFlutterwaveSubaccount(org, {
          bank_code: org.bank_code,
          account_number: org.account_number,
          bank_name: org.bank_name,
        });

        if (resSync.ok && resSync.data?.flutterwave_subaccount_id?.startsWith('RS_')) {
          synced++;
          results.push({
            id: org.id,
            name: org.name,
            status: 'synced',
            subaccount_id: resSync.data.flutterwave_subaccount_id,
          });
        } else {
          failed++;
          results.push({
            id: org.id,
            name: org.name,
            bank_name: org.bank_name || '',
            bank_code: org.bank_code || '',
            account_number: org.account_number || '',
            status: 'failed',
            error: resSync.error || 'Sync failed',
          });
        }
      }

      return res.json({ ok: true, synced, already_linked, no_bank, failed, results });
    } catch (error) {
      console.error('Sync subaccounts error:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Failed to sync subaccounts' });
    }
  });

  // PATCH /admin/organizers/:id - update organizer (including Flutterwave subaccount payout details)
  router.patch('/organizers/:id', async (req, res) => {
    try {
      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();

      const organizerId = parseInt(req.params.id, 10);
      const existing = await getOrganizerDetails(organizerId);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Organizer not found' });
      }

      const { bank_code, account_number, bank_name } = req.body || {};
      const hasBankInput = (bank_code && String(bank_code).trim() !== '') || (account_number && String(account_number).trim() !== '');

      if (hasBankInput) {
        const { syncOrganizerSubaccount } = require('../services/paystackSubaccountService.cjs');
        const syncResult = await syncOrganizerSubaccount(existing, { bank_code, account_number, bank_name });
        if (!syncResult.ok) {
          return res.status(400).json({ ok: false, error: syncResult.error });
        }
      }

      const organizer = await updateOrganizerStatus(organizerId, req.body);
      return res.json({ ok: true, organizer });
    } catch (error) {
      console.error('Update organizer error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to update organizer' });
    }
  });

  // POST /admin/organizers - create organizer
  router.post('/organizers', async (req, res) => {
    try {
      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();

      const { name, email, username, password, bank_code, account_number, bank_name } = req.body;
      if (!name || !email || !username || !password) {
        return res.status(400).json({ ok: false, error: 'All fields are required' });
      }

      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 10);

      const { query } = require('../db/client.cjs');
      const result = await query(`
        INSERT INTO users (name, email, username, password, is_organizer, created_at, updated_at)
        VALUES (?, ?, ?, ?, 1, datetime('now'), datetime('now'))
      `, [name, email, username, hashedPassword]);

      const newId = Number(result.lastInsertRowid || result.insertId);
      const { logActivity } = require('../models/adminModel.cjs');
      await logActivity('create_organizer', 'user', newId);

      const hasBankInput = (bank_code && String(bank_code).trim() !== '') || (account_number && String(account_number).trim() !== '');
      if (hasBankInput) {
        const { syncOrganizerSubaccount } = require('../services/paystackSubaccountService.cjs');
        await syncOrganizerSubaccount({ id: newId, name }, { bank_code, account_number, bank_name });
      }

      const createdOrganizer = await getOrganizerDetails(newId);

      return res.json({
        ok: true,
        organizer: createdOrganizer || {
          id: newId,
          name,
          email,
          username,
          is_organizer: 1,
          events_count: 0,
          total_revenue: 0
        }
      });
    } catch (error) {
      console.error('Create organizer error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to create organizer' });
    }
  });

  // DELETE /admin/organizers/:id - delete organizer
  router.delete('/organizers/:id', async (req, res) => {
    try {
      const organizerId = parseInt(req.params.id, 10);
      const { deleteAuthUserById } = require('../models/authUserModel.cjs');
      const success = await deleteAuthUserById(organizerId);
      if (!success) {
        return res.status(404).json({ ok: false, error: 'Organizer not found' });
      }
      await logActivity('delete_organizer', 'user', organizerId);
      return res.json({ ok: true, message: 'Organizer deleted successfully' });
    } catch (error) {
      console.error('Delete organizer error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to delete organizer' });
    }
  });

  // POST /admin/events - create event (as admin)
  router.post('/events', async (req, res) => {
    try {
      const { title, slug, venue, starts_at, price, capacity, is_published } = req.body;
      if (!title || !starts_at || !venue) {
        return res.status(400).json({ ok: false, error: 'Title, date and venue are required' });
      }
      const { query } = require('../db/client.cjs');

      // Default user_id to 1 (Charles/Admin)
      const user_id = req.body.user_id || 1;

      const eventSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      const result = await query(`
        INSERT INTO events (user_id, title, slug, venue, starts_at, price, capacity, is_published, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `, [user_id, title, eventSlug, venue, starts_at, price || 0, capacity || 100, is_published ? 1 : 0]);

      const newId = Number(result.lastInsertRowid);
      await logActivity('create_event', 'event', newId);

      return res.json({
        ok: true,
        event: {
          id: newId,
          user_id,
          title,
          slug: eventSlug,
          venue,
          starts_at,
          price: price || 0,
          capacity: capacity || 100,
          is_published: is_published ? 1 : 0
        }
      });
    } catch (error) {
      console.error('Create event error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to create event' });
    }
  });

  // GET /admin/users - list users
  router.get('/users', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit || '50', 10);
      const offset = parseInt(req.query.offset || '0', 10);
      const search = req.query.search || null;
      const users = await getUsers({ limit, offset, search });
      return res.json({ ok: true, users });
    } catch (error) {
      console.error('Get users error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch users' });
    }
  });

  // GET /admin/users/:id - user details
  router.get('/users/:id', async (req, res) => {
    try {
      const userId = parseInt(req.params.id, 10);
      const user = await getUserDetails(userId);
      if (!user) {
        return res.status(404).json({ ok: false, error: 'User not found' });
      }
      return res.json({ ok: true, user });
    } catch (error) {
      console.error('Get user details error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch user details' });
    }
  });

  // GET /admin/transactions - list transactions
  router.get('/transactions', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit || '50', 10);
      const offset = parseInt(req.query.offset || '0', 10);
      const status = req.query.status || null;
      const transactions = await getTransactions({ limit, offset, status });
      return res.json({ ok: true, transactions });
    } catch (error) {
      console.error('Get transactions error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch transactions' });
    }
  });

  // GET /admin/activity - activity feed
  router.get('/activity', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit || '50', 10);
      const offset = parseInt(req.query.offset || '0', 10);
      const activity = await getActivityFeed({ limit, offset });
      return res.json({ ok: true, activity });
    } catch (error) {
      console.error('Get activity error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch activity' });
    }
  });

  // GET /admin/health - system health
  router.get('/health', async (req, res) => {
    try {
      const health = await getHealthStatus();
      return res.json({ ok: true, health });
    } catch (error) {
      console.error('Get health error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch health status' });
    }
  });

  // GET /admin/flutterwave-status - check live Flutterwave NGN balance
  router.get('/flutterwave-status', async (req, res) => {
    try {
      const { getFlutterwaveBalance, isFlutterwaveConfigured } = require('../services/flutterwaveService.cjs');
      if (!isFlutterwaveConfigured()) {
        return res.status(500).json({ ok: false, error: 'Flutterwave secret key is not configured' });
      }
      const balanceRes = await getFlutterwaveBalance();
      return res.json({ ok: true, provider: 'flutterwave', balance: balanceRes });
    } catch (error) {
      console.error('Flutterwave status error:', error);
      return res.status(500).json({ ok: false, error: error.message });
    }
  });

  // GET /admin/paystack-status - alias returning active gateway balance
  router.get('/paystack-status', async (req, res) => {
    try {
      const { getFlutterwaveBalance, isFlutterwaveConfigured } = require('../services/flutterwaveService.cjs');
      if (isFlutterwaveConfigured()) {
        const balanceRes = await getFlutterwaveBalance();
        return res.json({ ok: true, provider: 'flutterwave', balance: balanceRes });
      }
      return res.status(500).json({ ok: false, error: 'Flutterwave secret key is not configured' });
    } catch (error) {
      console.error('Gateway status error:', error);
      return res.status(500).json({ ok: false, error: error.message });
    }
  });

  // GET /admin/payouts/overview - live Flutterwave balance, transfer history, active split subaccounts, and legacy withdrawal requests
  router.get('/payouts/overview', async (req, res) => {
    try {
      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();
      const { query } = require('../db/client.cjs');
      const {
        isFlutterwaveConfigured,
        getFlutterwaveBalance,
        getFlutterwaveTransfers,
      } = require('../services/flutterwaveService.cjs');

      const [organizers, legacyWithdrawals, balRes, trRes] = await Promise.all([
        query(`
          SELECT id, name, email, bank_name, bank_code, account_number, account_name, flutterwave_subaccount_id
          FROM users
          WHERE is_organizer = 1
          ORDER BY name ASC
        `),
        query(`
          SELECT w.*, u.name as organizer_name, u.email as organizer_email
          FROM withdrawals w
          LEFT JOIN users u ON w.user_id = u.id
          ORDER BY w.created_at DESC
        `).catch(() => []),
        isFlutterwaveConfigured() ? getFlutterwaveBalance().catch(() => null) : Promise.resolve(null),
        isFlutterwaveConfigured() ? getFlutterwaveTransfers(1).catch(() => null) : Promise.resolve(null),
      ]);

      const orgList = Array.isArray(organizers) ? organizers : [];
      const activeSplits = orgList.filter((o) => String(o.flutterwave_subaccount_id || '').trim().startsWith('RS_'));
      const pendingSync = orgList.filter(
        (o) => !String(o.flutterwave_subaccount_id || '').trim().startsWith('RS_') && o.bank_code && o.account_number
      );
      const missingBank = orgList.filter((o) => !o.bank_code || !o.account_number);

      const balanceData = balRes?.status === 'success' && balRes?.data ? balRes.data : null;
      const transfersData = trRes?.status === 'success' && Array.isArray(trRes?.data)
        ? trRes.data.map((t) => ({
            id: t.id,
            amount: Number(t.amount || 0),
            fee: Number(t.fee || 0),
            currency: t.currency || 'NGN',
            status: t.status || 'UNKNOWN',
            reference: t.reference || '',
            narration: t.narration || '',
            full_name: t.full_name || '',
            account_number: t.account_number || '',
            bank_name: t.bank_name || '',
            bank_code: t.bank_code || '',
            complete_message: t.complete_message || '',
            created_at: t.created_at || null,
          }))
        : [];

      return res.json({
        ok: true,
        balance: balanceData
          ? {
              currency: balanceData.currency || 'NGN',
              available_balance: Number(balanceData.available_balance || 0),
              ledger_balance: Number(balanceData.ledger_balance || 0),
            }
          : null,
        transfers: transfersData,
        splits: {
          total_organizers: orgList.length,
          active_count: activeSplits.length,
          pending_sync_count: pendingSync.length,
          missing_bank_count: missingBank.length,
          active_organizers: activeSplits.map((o) => ({
            id: o.id,
            name: o.name,
            email: o.email,
            bank_name: o.bank_name,
            account_number: o.account_number,
            account_name: o.account_name,
            subaccount_id: o.flutterwave_subaccount_id,
          })),
        },
        legacy_withdrawals: Array.isArray(legacyWithdrawals) ? legacyWithdrawals : [],
      });
    } catch (error) {
      console.error('Get payouts overview error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to load Flutterwave payouts overview' });
    }
  });

  // POST /admin/bank/resolve - verify a Nigerian bank account via Flutterwave before direct payout
  router.post('/bank/resolve', async (req, res) => {
    try {
      const { account_number, bank_code, bank_name } = req.body || {};
      const { resolveFlutterwaveBankAccount } = require('../services/flutterwaveService.cjs');
      const result = await resolveFlutterwaveBankAccount(account_number, bank_code, bank_name || '');
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.message || 'Could not resolve bank account' });
      }
      return res.json({
        ok: true,
        account_name: result.account_name,
        account_number: result.account_number,
        bank_code: result.bank_code,
      });
    } catch (error) {
      console.error('Admin bank resolve error:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Bank verification failed' });
    }
  });

  // POST /admin/payouts/send - initiate a direct Flutterwave catch-up payout to a verified bank account
  router.post('/payouts/send', async (req, res) => {
    try {
      const { account_bank, bank_name, account_number, amount, narration } = req.body || {};
      const cleanAccount = String(account_number || '').trim();
      const amountNaira = Number(amount);

      if (!/^\d{10}$/.test(cleanAccount)) {
        return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit account number' });
      }
      if (!Number.isFinite(amountNaira) || amountNaira < 100) {
        return res.status(400).json({ ok: false, error: 'Enter a valid amount of at least ₦100' });
      }

      const {
        normalizeFlutterwaveBankCode,
        resolveFlutterwaveBankAccount,
        initiateFlutterwaveTransfer,
      } = require('../services/flutterwaveService.cjs');

      const bankCode = normalizeFlutterwaveBankCode(account_bank, bank_name || '');
      if (!bankCode) {
        return res.status(400).json({ ok: false, error: 'Select a valid bank' });
      }

      const resolved = await resolveFlutterwaveBankAccount(cleanAccount, bankCode, bank_name || '');
      if (!resolved.ok) {
        return res.status(400).json({ ok: false, error: resolved.message || 'Could not verify recipient account' });
      }

      const transferData = await initiateFlutterwaveTransfer({
        account_bank: bankCode,
        account_number: cleanAccount,
        amountNaira,
        narration: String(narration || '').trim() || '2DAWN Direct Organizer Payout',
        reference: `2DAWN_DIRECT_${Date.now()}`,
      });

      return res.json({
        ok: true,
        message: `Payout of ₦${amountNaira.toLocaleString('en-NG')} queued to ${resolved.account_name}`,
        transfer: transferData,
      });
    } catch (error) {
      console.error('Direct payout error:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Failed to initiate Flutterwave payout' });
    }
  });

  // GET /admin/withdrawals - list all legacy withdrawal requests
  router.get('/withdrawals', async (req, res) => {
    try {
      const { query } = require('../db/client.cjs');
      const withdrawals = await query(`
        SELECT w.*, u.name as organizer_name, u.email as organizer_email
        FROM withdrawals w
        LEFT JOIN users u ON w.user_id = u.id
        ORDER BY w.created_at DESC
      `);
      return res.json({ ok: true, withdrawals });
    } catch (error) {
      console.error('Get withdrawals error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch withdrawals' });
    }
  });

function getBankCodeFromName(bankName) {
  const name = String(bankName || '').toLowerCase();
  if (name.includes('opay') || name.includes('paycom')) return '100004';
  if (name.includes('pocket') || name.includes('abeg')) return '100042';
  if (name.includes('guaranty') || name.includes('gtb') || name.includes('gtbank')) return '058';
  if (name.includes('access')) return '044';
  if (name.includes('zenith')) return '057';
  if (name.includes('united bank') || name.includes('uba')) return '033';
  if (name.includes('sterling')) return '232';
  if (name.includes('first bank') || name.includes('firstbank')) return '011';
  if (name.includes('wema')) return '035';
  if (name.includes('kuda')) return '090267';
  if (name.includes('moniepoint')) return '090405';
  if (name.includes('vfd')) return '090110';
  if (name.includes('palmpay')) return '100033';
  return null;
}

  // PATCH /admin/withdrawals/:id/approve - approve withdrawal via Flutterwave Transfers API
  router.patch('/withdrawals/:id/approve', async (req, res) => {
    try {
      const withdrawalId = parseInt(req.params.id, 10);
      const { query } = require('../db/client.cjs');
      
      const withdrawals = await query(`SELECT * FROM withdrawals WHERE id = ? LIMIT 1`, [withdrawalId]);
      const w = withdrawals[0];
      if (!w) {
        return res.status(404).json({ ok: false, error: 'Withdrawal request not found' });
      }

      if (w.status === 'approved') {
        return res.status(400).json({ ok: false, error: 'Withdrawal already approved' });
      }

      let bankCode = w.bank_code;
      if (!bankCode) {
        bankCode = getBankCodeFromName(w.bank_name);
      }
      if (!bankCode) {
        return res.status(400).json({ ok: false, error: 'Could not resolve bank code for bank: ' + w.bank_name });
      }

      const { initiateFlutterwaveTransfer, isFlutterwaveConfigured } = require('../services/flutterwaveService.cjs');
      if (!isFlutterwaveConfigured()) {
        return res.status(500).json({ ok: false, error: 'Flutterwave secret key is not configured' });
      }

      const transferData = await initiateFlutterwaveTransfer({
        account_bank: bankCode,
        account_number: w.account_number,
        amountNaira: Number(w.amount),
        narration: `2DAWN Organizer Payout (#${w.id})`,
        reference: `2DAWN_WD_${w.id}_${Date.now()}`,
      });

      const now = new Date().toISOString();
      await query(`
        UPDATE withdrawals
        SET status = 'approved', updated_at = ?
        WHERE id = ?
      `, [now, withdrawalId]);

      return res.json({ ok: true, message: 'Withdrawal approved and paid out via Flutterwave successfully!', data: transferData });
    } catch (error) {
      console.error('Approve withdrawal error:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Failed to approve withdrawal' });
    }
  });

  // PATCH /admin/withdrawals/:id/reject - reject withdrawal
  router.patch('/withdrawals/:id/reject', async (req, res) => {
    try {
      const withdrawalId = parseInt(req.params.id, 10);
      const { query } = require('../db/client.cjs');
      const now = new Date().toISOString();
      await query(`
        UPDATE withdrawals
        SET status = 'rejected', updated_at = ?
        WHERE id = ?
      `, [now, withdrawalId]);
      return res.json({ ok: true, message: 'Withdrawal rejected successfully' });
    } catch (error) {
      console.error('Reject withdrawal error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to reject withdrawal' });
    }
  });

  // POST /admin/orders/:identifier/resend-email - resend ticket email for a specific order (by reference or ID, optionally to a preview email)
  router.post('/orders/:identifier/resend-email', async (req, res) => {
    try {
      const identifier = String(req.params.identifier || '').trim();
      const previewEmail = req.query.preview_email || req.body?.preview_email || null;

      let order = await findOrderByReference(identifier);
      if (!order) {
        const orderId = parseInt(identifier, 10);
        if (!isNaN(orderId)) {
          const rows = await query(`SELECT * FROM orders WHERE id = ? LIMIT 1`, [orderId]);
          if (rows && rows.length > 0) {
            order = rows[0];
          }
        }
      }

      if (!order) return res.status(404).json({ ok: false, error: 'Order not found' });
      if (!order.buyer_email && !previewEmail) return res.status(400).json({ ok: false, error: 'Order has no buyer email' });
      if (order.status !== 'paid' && order.status !== 'confirmed' && order.status !== 'used') {
        return res.status(400).json({ ok: false, error: `Cannot resend for order with status: ${order.status}` });
      }

      const event = await findEventById(order.event_id);
      if (!event) return res.status(404).json({ ok: false, error: 'Event not found' });

      // If preview_email is set, override buyer_email for this send only
      const sendOrder = previewEmail ? { ...order, buyer_email: previewEmail } : order;

      const result = await sendTicketEmail(sendOrder, event);
      if (result.success) {
        console.log(`✉️ Admin resent ticket email to ${sendOrder.buyer_email} for order ${order.paystack_reference || order.id}${previewEmail ? ' [PREVIEW]' : ''}`);
        return res.json({ ok: true, message: `Ticket email sent to ${sendOrder.buyer_email}`, preview: !!previewEmail, messageId: result.messageId });
      } else {
        return res.status(500).json({ ok: false, error: result.error || 'Failed to send email' });
      }
    } catch (error) {
      console.error('Resend email error:', error);
      return res.status(500).json({ ok: false, error: error.message });
    }
  });

  // POST /admin/events/:id/resend-all-emails - resend ticket emails for ALL paid orders for an event
  router.post('/events/:id/resend-all-emails', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const event = await findEventById(eventId);
      if (!event) return res.status(404).json({ ok: false, error: 'Event not found' });

      const orders = await query(
        `SELECT * FROM orders WHERE event_id = ? AND status IN ('paid','confirmed','used') AND buyer_email IS NOT NULL`,
        [eventId]
      );

      if (!orders || orders.length === 0) {
        return res.json({ ok: true, message: 'No paid orders found for this event', sent: 0, failed: 0 });
      }

      let sent = 0;
      let failed = 0;
      const errors = [];

      for (const order of orders) {
        try {
          const result = await sendTicketEmail(order, event);
          if (result.success) {
            sent++;
            console.log(`✉️ Resent to ${order.buyer_email}`);
          } else {
            failed++;
            errors.push({ email: order.buyer_email, error: result.error });
          }
        } catch (e) {
          failed++;
          errors.push({ email: order.buyer_email, error: e.message });
        }
      }

      return res.json({ ok: true, message: `Sent ${sent} emails, ${failed} failed`, sent, failed, errors });
    } catch (error) {
      console.error('Resend all emails error:', error);
      return res.status(500).json({ ok: false, error: error.message });
    }
  });

  // ==========================================
  // CUSTOMER / ATTENDEE DIRECTORY
  // ==========================================

  // GET /ucc/customers - list customers / attendees
  router.get('/customers', async (req, res) => {
    try {
      const { role = 'all', search = '', page = 1, pageSize = 20 } = req.query;
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.max(1, parseInt(pageSize, 10) || 20);
      const offset = (pageNum - 1) * limitNum;
      const searchTrimmed = String(search || '').trim().toLowerCase();

      // Fetch all registered users with their order aggregates
      const userRows = await query(`
        SELECT 
          u.id,
          u.name,
          u.email,
          u.username,
          u.phone,
          u.is_organizer,
          COALESCE(u.role, CASE WHEN u.is_organizer = 1 THEN 'ORGANIZER' ELSE 'CUSTOMER' END) as role,
          u.created_at,
          COUNT(DISTINCT o.id) as orders_count,
          COALESCE(SUM(CASE WHEN o.status IN ('paid', 'used') THEN o.quantity ELSE 0 END), 0) as tickets_count,
          COALESCE(SUM(CASE WHEN o.status IN ('paid', 'used') THEN o.amount ELSE 0 END), 0) as total_spent,
          MAX(o.created_at) as last_order_date
        FROM users u
        LEFT JOIN orders o ON LOWER(o.buyer_email) = LOWER(u.email)
        GROUP BY u.id
        ORDER BY u.created_at DESC
      `);

      // Also fetch guest attendees who bought tickets but don't have a registered account in users
      const guestRows = await query(`
        SELECT 
          NULL as id,
          MAX(buyer_name) as name,
          LOWER(buyer_email) as email,
          NULL as username,
          MAX(buyer_phone) as phone,
          0 as is_organizer,
          'CUSTOMER' as role,
          MIN(created_at) as created_at,
          COUNT(id) as orders_count,
          COALESCE(SUM(CASE WHEN status IN ('paid', 'used') THEN quantity ELSE 0 END), 0) as tickets_count,
          COALESCE(SUM(CASE WHEN status IN ('paid', 'used') THEN amount ELSE 0 END), 0) as total_spent,
          MAX(created_at) as last_order_date
        FROM orders
        WHERE buyer_email IS NOT NULL 
          AND buyer_email != ''
          AND LOWER(buyer_email) NOT IN (SELECT LOWER(email) FROM users WHERE email IS NOT NULL)
        GROUP BY LOWER(buyer_email)
      `);

      const allList = [...userRows, ...guestRows];

      // Calculate role counts
      let countAll = allList.length;
      let countCustomers = 0;
      let countOrganizers = 0;
      let countAdmins = 0;

      for (const item of allList) {
        const r = (item.role || '').toUpperCase();
        if (r === 'ADMIN' || r === 'SUPER_ADMIN') {
          countAdmins++;
        } else if (item.is_organizer || r === 'ORGANIZER') {
          countOrganizers++;
        } else {
          countCustomers++;
        }
      }

      // Filter by role
      let filtered = allList;
      const roleFilter = role.toUpperCase();
      if (roleFilter === 'CUSTOMER') {
        filtered = filtered.filter(u => !u.is_organizer && (u.role || '').toUpperCase() !== 'ADMIN' && (u.role || '').toUpperCase() !== 'SUPER_ADMIN');
      } else if (roleFilter === 'ORGANIZER') {
        filtered = filtered.filter(u => u.is_organizer || (u.role || '').toUpperCase() === 'ORGANIZER');
      } else if (roleFilter === 'ADMIN') {
        filtered = filtered.filter(u => (u.role || '').toUpperCase() === 'ADMIN' || (u.role || '').toUpperCase() === 'SUPER_ADMIN');
      }

      // Filter by search
      if (searchTrimmed) {
        filtered = filtered.filter(u => 
          (u.name && u.name.toLowerCase().includes(searchTrimmed)) ||
          (u.email && u.email.toLowerCase().includes(searchTrimmed)) ||
          (u.phone && u.phone.toLowerCase().includes(searchTrimmed)) ||
          (u.username && u.username.toLowerCase().includes(searchTrimmed))
        );
      }

      // Paginate
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limitNum));
      const paginated = filtered.slice(offset, offset + limitNum);

      return res.json({
        ok: true,
        customers: paginated,
        counts: {
          all: countAll,
          customers: countCustomers,
          organizers: countOrganizers,
          admins: countAdmins,
        },
        meta: {
          page: pageNum,
          pageSize: limitNum,
          total,
          totalPages,
        }
      });
    } catch (error) {
      console.error('Get customers error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch customers' });
    }
  });

  // GET /ucc/customers/:email - customer profile and booking history
  router.get('/customers/:email', async (req, res) => {
    try {
      const email = decodeURIComponent(req.params.email || '').trim().toLowerCase();
      if (!email) {
        return res.status(400).json({ ok: false, error: 'Email parameter required' });
      }

      // Find user if registered
      const users = await query(`SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1`, [email]);
      const user = users[0] || null;

      // Find all orders by this email
      const orders = await query(`
        SELECT 
          o.id,
          o.paystack_reference,
          o.ticket_code,
          o.ticket_type,
          o.quantity,
          o.amount,
          o.status,
          o.created_at,
          e.id as event_id,
          e.title as event_title,
          e.starts_at as event_starts_at,
          e.venue as event_venue
        FROM orders o
        LEFT JOIN events e ON o.event_id = e.id
        WHERE LOWER(o.buyer_email) = ?
        ORDER BY o.created_at DESC
      `, [email]);

      const totalSpent = orders
        .filter(o => o.status === 'paid' || o.status === 'used')
        .reduce((sum, o) => sum + (o.amount || 0), 0);

      const totalTickets = orders
        .filter(o => o.status === 'paid' || o.status === 'used')
        .reduce((sum, o) => sum + (o.quantity || 0), 0);

      const customerProfile = {
        email,
        name: user?.name || orders[0]?.buyer_name || 'Anonymous Customer',
        phone: user?.phone || orders[0]?.buyer_phone || null,
        username: user?.username || null,
        role: user ? (user.is_organizer ? 'ORGANIZER' : 'CUSTOMER') : 'GUEST_BUYER',
        is_registered: !!user,
        registered_at: user?.created_at || null,
        orders_count: orders.length,
        tickets_count: totalTickets,
        total_spent: totalSpent,
        orders,
      };

      return res.json({ ok: true, customer: customerProfile });
    } catch (error) {
      console.error('Get customer details error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch customer profile' });
    }
  });

  // ==========================================
  // MAIL BROADCAST SYSTEM
  // ==========================================

  // GET /ucc/mail/overview - recipient stats, event targets, and history
  router.get('/mail/overview', async (req, res) => {
    try {
      // 1. Calculate recipient counts
      const allEmails = await query(`
        SELECT DISTINCT LOWER(email) as email FROM (
          SELECT email FROM users WHERE email IS NOT NULL AND email != ''
          UNION
          SELECT buyer_email as email FROM orders WHERE buyer_email IS NOT NULL AND buyer_email != '' AND status IN ('paid', 'used')
        )
      `);

      const organizerEmails = await query(`
        SELECT DISTINCT LOWER(email) as email FROM users WHERE is_organizer = 1 AND email IS NOT NULL AND email != ''
      `);

      const customerEmails = await query(`
        SELECT DISTINCT LOWER(buyer_email) as email FROM orders WHERE buyer_email IS NOT NULL AND buyer_email != '' AND status IN ('paid', 'used')
      `);

      // 2. Fetch active events for targeted event broadcast
      const events = await query(`
        SELECT 
          e.id, 
          e.title, 
          e.starts_at, 
          COUNT(DISTINCT o.id) as booking_count
        FROM events e
        LEFT JOIN orders o ON o.event_id = e.id AND o.status IN ('paid', 'used')
        WHERE (e.deleted_at IS NULL OR e.deleted_at = '')
        GROUP BY e.id
        ORDER BY e.created_at DESC
        LIMIT 40
      `);

      // 3. Fetch broadcast history from activity_logs
      const historyRows = await query(`
        SELECT * FROM activity_logs 
        WHERE action = 'broadcast_email'
        ORDER BY created_at DESC 
        LIMIT 20
      `);

      const history = historyRows.map(row => {
        let details = {};
        try {
          details = typeof row.details === 'string' ? JSON.parse(row.details) : (row.details || {});
        } catch (_) {}
        return {
          id: row.id,
          subject: details.subject || 'Announcement',
          audienceType: details.audienceType || 'ALL',
          audienceLabel: details.audienceLabel || 'All Users',
          totalRecipients: details.totalRecipients || 0,
          sentCount: details.sentCount || 0,
          failedCount: details.failedCount || 0,
          sentByEmail: details.sentByEmail || 'Super Admin',
          createdAt: row.created_at,
        };
      });

      return res.json({
        ok: true,
        counts: {
          all: allEmails.length,
          organizers: organizerEmails.length,
          customers: customerEmails.length,
        },
        events: events.map(e => ({
          id: String(e.id),
          title: e.title,
          startsAt: e.starts_at,
          bookingCount: Number(e.booking_count || 0),
        })),
        history,
      });
    } catch (error) {
      console.error('Mail overview error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch mail overview' });
    }
  });

  // POST /ucc/mail/broadcast - send email broadcast
  router.post('/mail/broadcast', async (req, res) => {
    try {
      const {
        audienceType = 'ALL',
        eventId = null,
        customEmails = '',
        subject,
        heading,
        body,
        ctaLabel,
        ctaUrl,
        includeGreeting = true,
        isTest = false,
        testEmail = null,
      } = req.body;

      if (!subject || !subject.trim()) {
        return res.status(400).json({ ok: false, error: 'Subject is required' });
      }
      if (!body || !body.trim()) {
        return res.status(400).json({ ok: false, error: 'Message body is required' });
      }

      // Handle test send
      if (isTest) {
        const targetTestEmail = (testEmail || req.user?.email || 'admin@twodawn.com.ng').trim();
        const testRes = await sendBroadcastEmail({
          to: targetTestEmail,
          subject: `[TEST] ${subject.trim()}`,
          heading: heading ? `[TEST] ${heading.trim()}` : `[TEST] ${subject.trim()}`,
          body: body.trim(),
          ctaLabel: ctaLabel ? ctaLabel.trim() : '',
          ctaUrl: ctaUrl ? ctaUrl.trim() : '',
          includeGreeting,
          recipientName: 'Admin Tester',
        });

        return res.json({
          ok: true,
          message: `Test email dispatched to ${targetTestEmail}`,
          result: testRes,
        });
      }

      // Gather recipient list based on audienceType
      let recipients = [];
      let audienceLabel = 'All Users & Customers';

      if (audienceType === 'CUSTOM') {
        const tokens = String(customEmails || '')
          .split(/[\r\n,;]+/)
          .map(s => s.trim().toLowerCase())
          .filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
        recipients = Array.from(new Set(tokens)).map(email => ({ email, name: '' }));
        audienceLabel = `Custom List (${recipients.length} recipients)`;
      } else if (audienceType === 'EVENT') {
        if (!eventId) {
          return res.status(400).json({ ok: false, error: 'Event ID is required for event audience' });
        }
        const eventRows = await query(`SELECT title FROM events WHERE id = ? LIMIT 1`, [eventId]);
        const eventTitle = eventRows[0]?.title || `Event #${eventId}`;
        audienceLabel = `Attendees: ${eventTitle}`;

        const rows = await query(`
          SELECT DISTINCT LOWER(buyer_email) as email, buyer_name as name 
          FROM orders 
          WHERE event_id = ? AND buyer_email IS NOT NULL AND buyer_email != '' AND status IN ('paid', 'used')
        `, [eventId]);
        recipients = rows;
      } else if (audienceType === 'ORGANIZERS') {
        audienceLabel = 'All Organizers';
        const rows = await query(`
          SELECT DISTINCT LOWER(email) as email, name 
          FROM users 
          WHERE is_organizer = 1 AND email IS NOT NULL AND email != ''
        `);
        recipients = rows;
      } else if (audienceType === 'CUSTOMERS') {
        audienceLabel = 'All Ticket Buyers';
        const rows = await query(`
          SELECT DISTINCT LOWER(buyer_email) as email, buyer_name as name 
          FROM orders 
          WHERE buyer_email IS NOT NULL AND buyer_email != '' AND status IN ('paid', 'used')
        `);
        recipients = rows;
      } else {
        // ALL
        audienceLabel = 'All Registered Users & Buyers';
        const rows = await query(`
          SELECT LOWER(email) as email, MAX(name) as name FROM (
            SELECT email, name FROM users WHERE email IS NOT NULL AND email != ''
            UNION
            SELECT buyer_email as email, buyer_name as name FROM orders WHERE buyer_email IS NOT NULL AND buyer_email != '' AND status IN ('paid', 'used')
          ) GROUP BY LOWER(email)
        `);
        recipients = rows;
      }

      if (!recipients.length) {
        return res.status(400).json({ ok: false, error: 'No recipients found for this audience' });
      }

      let sentCount = 0;
      let failedCount = 0;
      const failedEmails = [];

      for (const r of recipients) {
        try {
          const resMail = await sendBroadcastEmail({
            to: r.email,
            subject: subject.trim(),
            heading: heading ? heading.trim() : subject.trim(),
            body: body.trim(),
            ctaLabel: ctaLabel ? ctaLabel.trim() : '',
            ctaUrl: ctaUrl ? ctaUrl.trim() : '',
            includeGreeting,
            recipientName: r.name || '',
          });

          if (resMail && resMail.success !== false) {
            sentCount++;
          } else {
            failedCount++;
            failedEmails.push(r.email);
          }
        } catch (e) {
          failedCount++;
          failedEmails.push(r.email);
        }
      }

      // Log broadcast to activity_logs
      try {
        const { logActivity } = require('../models/adminModel.cjs');
        await logActivity(
          'broadcast_email',
          'mail',
          Date.now(),
          {
            subject: subject.trim(),
            audienceType,
            audienceLabel,
            totalRecipients: recipients.length,
            sentCount,
            failedCount,
            sentByEmail: req.user?.email || 'Super Admin',
          },
          req.user?.id || null
        );
      } catch (logErr) {
        console.error('Failed to log broadcast activity:', logErr);
      }

      return res.json({
        ok: true,
        message: `Broadcast complete: ${sentCount} sent, ${failedCount} failed`,
        totalRecipients: recipients.length,
        sentCount,
        failedCount,
        failedEmails: failedEmails.slice(0, 10),
      });
    } catch (error) {
      console.error('Broadcast send error:', error);
      return res.status(500).json({ ok: false, error: error.message || 'Failed to dispatch broadcast' });
    }
  });

  // ==========================================
  // EVENT CATEGORIES & TAG MANAGEMENT
  // ==========================================

  // GET /ucc/categories - breakdown of categories with live stats
  router.get('/categories', async (req, res) => {
    try {
      await ensureCategoriesSchema();

      // Fetch saved categories
      const savedCategories = await query(`
        SELECT * FROM categories ORDER BY is_standard DESC, name ASC
      `);

      // Compute live stats from events table
      const eventStats = await query(`
        SELECT 
          category,
          COUNT(id) as total_events,
          SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) as published_events
        FROM events
        WHERE (deleted_at IS NULL OR deleted_at = '')
        GROUP BY category
      `);

      const statsMap = new Map();
      for (const s of eventStats) {
        if (s.category) {
          statsMap.set(String(s.category).toLowerCase().trim(), s);
        }
      }

      const categories = savedCategories.map(cat => {
        const match = statsMap.get(cat.name.toLowerCase().trim());
        return {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          isStandard: Boolean(cat.is_standard),
          totalEvents: Number(match?.total_events || 0),
          publishedEvents: Number(match?.published_events || 0),
          createdAt: cat.created_at,
        };
      });

      return res.json({ ok: true, categories });
    } catch (error) {
      console.error('Get categories error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch categories' });
    }
  });

  // POST /ucc/categories - add category
  router.post('/categories', async (req, res) => {
    try {
      await ensureCategoriesSchema();
      const { name } = req.body;
      const trimmed = String(name || '').trim();
      if (trimmed.length < 2) {
        return res.status(400).json({ ok: false, error: 'Category name must be at least 2 characters' });
      }

      const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const result = await query(
        `INSERT INTO categories (name, slug, is_standard) VALUES (?, ?, 0)`,
        [trimmed, slug]
      );

      return res.json({
        ok: true,
        category: {
          id: result.insertId,
          name: trimmed,
          slug,
          isStandard: false,
          totalEvents: 0,
          publishedEvents: 0,
        }
      });
    } catch (error) {
      if (String(error.message || '').includes('UNIQUE')) {
        return res.status(400).json({ ok: false, error: 'A category with this name already exists' });
      }
      console.error('Add category error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to add category' });
    }
  });

  // DELETE /ucc/categories/:id - delete custom category
  router.delete('/categories/:id', async (req, res) => {
    try {
      await ensureCategoriesSchema();
      const catId = parseInt(req.params.id, 10);
      if (!catId) {
        return res.status(400).json({ ok: false, error: 'Invalid category ID' });
      }

      const rows = await query(`SELECT is_standard FROM categories WHERE id = ?`, [catId]);
      if (!rows.length) {
        return res.status(404).json({ ok: false, error: 'Category not found' });
      }
      if (rows[0].is_standard) {
        return res.status(400).json({ ok: false, error: 'Standard system categories cannot be deleted' });
      }

      await query(`DELETE FROM categories WHERE id = ?`, [catId]);
      return res.json({ ok: true, message: 'Category removed successfully' });
    } catch (error) {
      console.error('Delete category error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to delete category' });
    }
  });

  // GET /ucc/tags - list tags / wristbands products
  router.get('/tags', async (req, res) => {
    try {
      await ensureCategoriesSchema();
      const tags = await query(`
        SELECT * FROM tags ORDER BY id DESC
      `);
      return res.json({ ok: true, tags });
    } catch (error) {
      console.error('Get tags error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch tags' });
    }
  });

  // POST /ucc/tags - create tag product
  router.post('/tags', async (req, res) => {
    try {
      await ensureCategoriesSchema();
      const {
        name,
        badge = '',
        badge_variant = 'neutral',
        pack_label = 'Pack of 100 bands',
        price_ngn = 0,
        image_url = '',
        description = '',
      } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({ ok: false, error: 'Tag/Wristband name is required' });
      }

      const result = await query(`
        INSERT INTO tags (name, badge, badge_variant, pack_label, price_ngn, image_url, description, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `, [name.trim(), badge.trim(), badge_variant, pack_label.trim(), Number(price_ngn) || 0, image_url, description.trim()]);

      return res.json({
        ok: true,
        tag: {
          id: result.insertId,
          name: name.trim(),
          badge: badge.trim(),
          badge_variant,
          pack_label: pack_label.trim(),
          price_ngn: Number(price_ngn) || 0,
          image_url,
          description: description.trim(),
        }
      });
    } catch (error) {
      console.error('Create tag error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to create tag product' });
    }
  });

  // DELETE /ucc/tags/:id - delete tag product
  router.delete('/tags/:id', async (req, res) => {
    try {
      await ensureCategoriesSchema();
      const tagId = parseInt(req.params.id, 10);
      if (!tagId) {
        return res.status(400).json({ ok: false, error: 'Invalid tag ID' });
      }

      await query(`DELETE FROM tags WHERE id = ?`, [tagId]);
      return res.json({ ok: true, message: 'Tag product deleted' });
    } catch (error) {
      console.error('Delete tag error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to delete tag product' });
    }
  });

  return router;
}

module.exports = {
  createAdminRouter,
};
