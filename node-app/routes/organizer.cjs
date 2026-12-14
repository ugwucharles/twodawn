const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { query } = require('../db/client.cjs');
const {
  getDashboardData,
  getEvents,
  getOrders,
} = require('../services/organizerService.cjs');
const { createEvent, findEventById } = require('../models/eventModel.cjs');
const { wantsJson } = require('../lib/authHttp.cjs');
const { attachSessionUser } = require('../services/sessionAuth.cjs');
const { sendOwnerAlert } = require('../services/emailService.cjs');
const { getCoarseRequestLocation } = require('../lib/requestLocation.cjs');

// Configure upload storage for event flyers using Cloudinary
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'events',
    resource_type: 'image',
    transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

// Configure upload storage for gallery images using Cloudinary
const galleryStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'events/gallery',
    resource_type: 'image',
    transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
  },
});

const galleryUpload = multer({
  storage: galleryStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

function safeFlyerUpload(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (err) {
      console.error('Event flyer upload error:', err);
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'Image file too large (max 10MB). Please select a smaller photo.'
        : (err.message || 'Failed to upload event flyer. Please try another image.');
      return res.status(400).json({ ok: false, error: 'upload_error', message });
    }
    next();
  });
}

const eventUpdateUpload = multer({
  storage: uploadStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]);

function safeEventUpdateUpload(req, res, next) {
  eventUpdateUpload(req, res, (err) => {
    if (err) {
      console.error('Event update upload error:', err);
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'Image file too large (max 10MB). Please select a smaller photo.'
        : (err.message || 'Failed to upload event images.');
      return res.status(400).json({ ok: false, error: 'upload_error', message });
    }
    next();
  });
}

// Configure upload storage for profile pictures using Cloudinary
const profilePicStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'profile-pictures',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 200, height: 200, crop: 'fill' }
    ]
  },
});

const profilePicUpload = multer({ storage: profilePicStorage });

// Product images share the managed Cloudinary pipeline used by event flyers.
const productImageStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'products',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
  },
});
const productImageUpload = multer({ storage: productImageStorage, limits: { fileSize: 8 * 1024 * 1024 } });

function createOrganizerRouter() {
  const router = express.Router();

  router.use(attachSessionUser);

  // Product commerce: creators can manage physical and digital goods independently of events.
  router.get('/products', async (req, res) => {
    if (!req.auth?.isAuthenticated) return res.status(401).json({ ok: false, message: 'Authentication required.' });
    try {
      const { listProductsByUser } = require('../models/productModel.cjs');
      return res.json({ ok: true, products: await listProductsByUser(req.auth.user.id) });
    } catch (error) { return res.status(500).json({ ok: false, message: error.message }); }
  });

  router.post('/products', productImageUpload.single('image'), async (req, res) => {
    if (!req.auth?.isAuthenticated) return res.status(401).json({ ok: false, message: 'Authentication required.' });
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const price = Number(body.price);
    const productType = ['book', 'merch', 'art', 'audio', 'digital'].includes(body.product_type) ? body.product_type : 'merch';
    const deliveryType = ['shipping', 'pickup', 'shipping_or_pickup', 'digital'].includes(body.delivery_type) ? body.delivery_type : 'shipping';
    if (!title || !Number.isFinite(price) || price < 0) return res.status(400).json({ ok: false, message: 'A title and valid price are required.' });
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;
    const pickupInstructions = body.pickup_instructions ? String(body.pickup_instructions).trim() : null;
    const deliveryInstructions = body.delivery_instructions ? String(body.delivery_instructions).trim() : null;
    try {
      const { createProduct } = require('../models/productModel.cjs');
      const id = await createProduct(req.auth.user.id, {
        title,
        slug,
        description: String(body.description || '').trim(),
        product_type: productType,
        price: Math.round(price * 100),
        stock_quantity: body.stock_quantity === '' || body.stock_quantity == null ? null : Math.max(0, Number.parseInt(body.stock_quantity, 10) || 0),
        image_url: req.file?.path || null,
        delivery_type: deliveryType,
        pickup_instructions: pickupInstructions,
        delivery_instructions: deliveryInstructions,
        is_published: body.is_published === true || body.is_published === 'true' || body.is_published === '1'
      });
      return res.status(201).json({ ok: true, id, slug });
    } catch (error) { return res.status(500).json({ ok: false, message: error.message }); }
  });

  router.get('/products/:id', async (req, res) => {
    if (!req.auth?.isAuthenticated) return res.status(401).json({ ok: false, message: 'Authentication required.' });
    const { findProductForUser } = require('../models/productModel.cjs');
    const product = await findProductForUser(req.params.id, req.auth.user.id);
    return product ? res.json({ ok: true, product }) : res.status(404).json({ ok: false, message: 'Product not found.' });
  });

  router.patch('/products/:id', productImageUpload.single('image'), async (req, res) => {
    if (!req.auth?.isAuthenticated) return res.status(401).json({ ok: false, message: 'Authentication required.' });
    const body = req.body || {};
    const price = Number(body.price);
    const productType = ['book', 'merch', 'art', 'audio', 'digital'].includes(body.product_type) ? body.product_type : 'merch';
    const deliveryType = ['shipping', 'pickup', 'shipping_or_pickup', 'digital'].includes(body.delivery_type) ? body.delivery_type : 'shipping';
    if (!String(body.title || '').trim() || !Number.isFinite(price) || price < 0) return res.status(400).json({ ok: false, message: 'A title and valid price are required.' });
    const pickupInstructions = body.pickup_instructions ? String(body.pickup_instructions).trim() : null;
    const deliveryInstructions = body.delivery_instructions ? String(body.delivery_instructions).trim() : null;
    try {
      const { updateProduct } = require('../models/productModel.cjs');
      const product = await updateProduct(req.params.id, req.auth.user.id, {
        title: String(body.title).trim(),
        description: String(body.description || '').trim(),
        product_type: productType,
        price: Math.round(price * 100),
        stock_quantity: body.stock_quantity === '' ? null : Math.max(0, Number.parseInt(body.stock_quantity, 10) || 0),
        delivery_type: deliveryType,
        pickup_instructions: pickupInstructions,
        delivery_instructions: deliveryInstructions,
        is_published: body.is_published === true || body.is_published === 'true' || body.is_published === '1',
        image_url: req.file?.path
      });
      return product ? res.json({ ok: true, product }) : res.status(404).json({ ok: false, message: 'Product not found.' });
    } catch (error) { return res.status(500).json({ ok: false, message: error.message }); }
  });

  router.delete('/products/:id', async (req, res) => {
    if (!req.auth?.isAuthenticated) return res.status(401).json({ ok: false, message: 'Authentication required.' });
    try {
      const { deleteProduct } = require('../models/productModel.cjs');
      const deleted = await deleteProduct(req.params.id, req.auth.user.id);
      return deleted ? res.json({ ok: true, message: 'Product deleted.' }) : res.status(404).json({ ok: false, message: 'Product not found.' });
    } catch (error) { return res.status(500).json({ ok: false, message: error.message }); }
  });

  router.get('/product-orders', async (req, res) => {
    if (!req.auth?.isAuthenticated) return res.status(401).json({ ok: false, message: 'Authentication required.' });
    try {
      const rows = await query(`SELECT po.*, poi.title, poi.quantity FROM product_orders po JOIN product_order_items poi ON poi.product_order_id = po.id WHERE po.user_id = ? ORDER BY po.created_at DESC`, [req.auth.user.id]);
      return res.json({ ok: true, orders: rows });
    } catch (error) { return res.status(500).json({ ok: false, message: error.message }); }
  });

  // GET /organizer/dashboard - organizer dashboard
  router.get('/dashboard', async (req, res) => {
    try {
      if (wantsJson(req)) {
        if (!req.auth || !req.auth.isAuthenticated) {
          console.log('Dashboard: Unauthenticated request');
          return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
        }
        console.log('Dashboard: Fetching data for user ID:', req.auth.user.id);
        const data = await getDashboardData(req.auth.user.id);
        console.log('Dashboard: Data returned:', JSON.stringify(data, null, 2));
        return res.json({ ok: true, ...data });
      }
      // Proxy to Laravel for HTML
      return res.status(406).json({ ok: false, error: 'Not Acceptable', message: 'API only accepts JSON' });
    } catch (error) {
      console.error('Organizer dashboard error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch dashboard data' });
    }
  });

  // GET /organizer/events - organizer events
  router.get('/events', async (req, res) => {
    try {
      if (wantsJson(req)) {
        if (!req.auth || !req.auth.isAuthenticated) {
          return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
        }
        const events = await getEvents(req.auth.user.id);
        return res.json({ ok: true, events });
      }
      // Proxy to Laravel for HTML
      return res.status(406).json({ ok: false, error: 'Not Acceptable', message: 'API only accepts JSON' });
    } catch (error) {
      console.error('Organizer events error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch events' });
    }
  });

  // GET /organizer/orders - organizer orders
  router.get('/orders', async (req, res) => {
    try {
      if (wantsJson(req)) {
        if (!req.auth || !req.auth.isAuthenticated) {
          return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
        }
        const orders = await getOrders(req.auth.user.id, req.query);
        return res.json({ ok: true, orders });
      }
      // Proxy to Laravel for HTML
      return res.status(406).json({ ok: false, error: 'Not Acceptable', message: 'API only accepts JSON' });
    } catch (error) {
      console.error('Organizer orders error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch orders' });
    }
  });

  // POST /organizer/events - create event
  router.post('/events', safeFlyerUpload, async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const body = req.body;

      if (!body.title || !body.starts_at || !body.state || !body.venue) {
        return res.status(400).json({ ok: false, error: 'validation', message: 'Missing required fields (title, starts_at, state, venue).' });
      }

      // Parse ticket types if present
      let ticketTypes = null;
      if (body.ticket_types) {
        try {
          ticketTypes = typeof body.ticket_types === 'string'
            ? JSON.parse(body.ticket_types)
            : body.ticket_types;
        } catch (e) {
          // ignore or format if it's already an array
        }
      }

      if (Array.isArray(ticketTypes)) {
        ticketTypes = ticketTypes
          .filter(t => t && t.name)
          .map(t => ({
            name: String(t.name).trim(),
            price: t.price ? parseFloat(t.price) : 0
          }));
        if (ticketTypes.length === 0) {
          ticketTypes = null;
        }
      } else {
        ticketTypes = null;
      }

      let image_path = null;
      if (req.file) {
        // Cloudinary returns the full URL in req.file.path
        image_path = req.file.path;
      }

      const eventData = {
        title: body.title,
        description: body.description || null,
        must_know: body.must_know || null,
        venue: body.venue,
        state: body.state,
        starts_at: body.starts_at,
        ends_at: body.ends_at || null,
        price: body.price ? parseFloat(body.price) : 0,
        capacity: body.capacity ? parseInt(body.capacity, 10) : null,
        pass_fees_to_buyer: body.pass_fees_to_buyer === 'true' || body.pass_fees_to_buyer === true || body.pass_fees_to_buyer === '1',
        ticket_types: ticketTypes,
        image_path,
        custom_slug: body.custom_slug ? String(body.custom_slug).trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/(^-|-$)/g, '') : null,
      };

      const eventId = await createEvent(req.auth.user.id, eventData);

      await sendOwnerAlert({
        subject: 'New event created',
        heading: 'A new event is ready for review',
        details: [
          { label: 'Event', value: body.title },
          { label: 'Organizer', value: req.auth.user.name || req.auth.user.email || `User #${req.auth.user.id}` },
          { label: 'Starts', value: body.starts_at },
          { label: 'Venue', value: body.venue },
          { label: 'State', value: body.state },
          { label: 'Approximate area', value: getCoarseRequestLocation(req) },
        ],
      });

      return res.status(201).json({
        ok: true,
        message: 'Event created successfully',
        eventId
      });
    } catch (error) {
      console.error('Create event error:', error);
      return res.status(500).json({ ok: false, error: 'server_error', message: error.message || 'Failed to create event' });
    }
  });

  // GET /organizer/wallet - wallet & split payout data
  router.get('/wallet', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();

      const userId = req.auth.user.id;
      const { getOrganizerStats, getOrganizerOrders } = require('../models/organizerModel.cjs');
      const { findAuthUserById } = require('../models/authUserModel.cjs');
      const [stats, user, recentOrders] = await Promise.all([
        getOrganizerStats(userId),
        findAuthUserById(userId),
        getOrganizerOrders(userId, { limit: 50, offset: 0 }),
      ]);
      const withdrawals = await query(`
        SELECT * FROM withdrawals
        WHERE user_id = ?
        ORDER BY created_at DESC
      `, [userId]);
      
      return res.json({
        ok: true,
        wallet: {
          balance: stats.wallet_balance || 0,
          split_settled: stats.split_settled || 0,
          net_earnings: stats.net_earnings || 0,
          total_revenue: (stats.total_revenue || 0) / 100,
          total_service_fees: stats.total_service_fees || 0,
        },
        payout_account: {
          bank_name: user?.bank_name || '',
          bank_code: user?.bank_code || '',
          account_number: user?.account_number || '',
          account_name: user?.account_name || '',
          paystack_subaccount_code: user?.flutterwave_subaccount_id || user?.paystack_subaccount_code || '',
          flutterwave_subaccount_id: user?.flutterwave_subaccount_id || '',
          payout_locked: Boolean(((user?.flutterwave_subaccount_id || user?.paystack_subaccount_code) && user?.account_number) || (user?.bank_name && user?.account_number)),
        },
        transactions: recentOrders.filter(o => o.status === 'paid' || o.status === 'used' || o.status === 'confirmed'),
        withdrawals: withdrawals || []
      });
    } catch (error) {
      console.error('Wallet error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch wallet data' });
    }
  });

  // POST /organizer/wallet/withdraw - manual withdrawals disabled; payouts settle automatically via Flutterwave Split
  router.post('/wallet/withdraw', async (req, res) => {
    return res.status(400).json({
      ok: false,
      error: 'split_enabled',
      message: 'Manual withdrawal requests are disabled. All ticket sales are settled directly to your bank account via Flutterwave Split.',
    });
  });

  // GET /organizer/bank/list - fetch NGN banks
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

  // GET /organizer/bank/resolve - resolve bank account name via Flutterwave
  router.get('/bank/resolve', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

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
      console.error('Resolve bank error:', error);
      return res.status(500).json({ ok: false, message: 'Failed to resolve account' });
    }
  });

  // GET /organizer/bank/lookup - auto-detect bank from account number across top banks
  router.get('/bank/lookup', async (req, res) => {
    try {
      const { account_number } = req.query;
      if (!account_number || String(account_number).trim().length !== 10) {
        return res.status(400).json({ ok: false, message: 'A 10-digit account number is required' });
      }
      const { lookupAccountByNumber } = require('../services/paystackSubaccountService.cjs');
      const result = await lookupAccountByNumber(account_number);
      return res.json(result);
    } catch (error) {
      console.error('Bank lookup error:', error);
      return res.json({ ok: true, found: false });
    }
  });

  // POST /organizer/payout-account - save payout bank account (dedicated endpoint for Wallet)
  router.post('/payout-account', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();

      const { bank_code, account_number, bank_name } = req.body;
      const userId = req.auth.user.id;
      const { findAuthUserById } = require('../models/authUserModel.cjs');
      const currentUser = await findAuthUserById(userId);

      const alreadyHasSubaccount = Boolean((currentUser.flutterwave_subaccount_id || currentUser.paystack_subaccount_code) && currentUser.account_number);
      if (alreadyHasSubaccount) {
        return res.status(403).json({
          ok: false,
          error: 'payout_locked',
          message: 'Your payout bank account is already locked. Only an administrator can change it.',
        });
      }

      const { syncOrganizerSubaccount } = require('../services/paystackSubaccountService.cjs');
      const syncResult = await syncOrganizerSubaccount(currentUser, { bank_code, account_number, bank_name });
      if (!syncResult.ok) {
        return res.status(400).json({
          ok: false,
          error: 'subaccount_error',
          message: syncResult.error,
        });
      }

      const updated = await findAuthUserById(userId);
      return res.json({
        ok: true,
        message: 'Payout account linked successfully',
        payout_account: {
          bank_name: updated.bank_name || '',
          bank_code: updated.bank_code || '',
          account_number: updated.account_number || '',
          account_name: updated.account_name || '',
          paystack_subaccount_code: updated.flutterwave_subaccount_id || updated.paystack_subaccount_code || '',
          flutterwave_subaccount_id: updated.flutterwave_subaccount_id || '',
          payout_locked: true,
        }
      });
    } catch (error) {
      console.error('Save payout account error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to save payout account' });
    }
  });

  // GET /organizer/settings - settings data
  router.get('/settings', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();

      const { findAuthUserById } = require('../models/authUserModel.cjs');
      const { parseSocialList } = require('../lib/socialLinks.cjs');
      const user = await findAuthUserById(req.auth.user.id);

      return res.json({
        ok: true,
        settings: {
          username: user.username || '',
          email: user.email || '',
          name: user.name || '',
          instagram_handle: user.instagram_handle || '',
          instagram_handles: parseSocialList(user.instagram_handle, 'instagram'),
          whatsapp_number: user.whatsapp_number || '',
          whatsapp_numbers: parseSocialList(user.whatsapp_number, 'whatsapp'),
          twitter_handle: user.twitter_handle || '',
          twitter_handles: parseSocialList(user.twitter_handle, 'twitter'),
          profile_picture: user.profile_picture || '',
          bank_name: user.bank_name || '',
          bank_code: user.bank_code || '',
          account_number: user.account_number || '',
          account_name: user.account_name || '',
          paystack_subaccount_code: user.paystack_subaccount_code || '',
          payout_locked: Boolean((user.paystack_subaccount_code && user.account_number) || (user.bank_name && user.account_number)),
        }
      });
    } catch (error) {
      console.error('Settings error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch settings' });
    }
  });

  // PATCH /organizer/settings - update settings
  router.patch('/settings', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');
      await ensureUsersSchema();

      const {
        instagram_handle,
        instagram_handles,
        whatsapp_number,
        whatsapp_numbers,
        twitter_handle,
        twitter_handles,
        name,
        bank_code,
        account_number,
        bank_name
      } = req.body;
      const { serializeSocialList, parseSocialList } = require('../lib/socialLinks.cjs');
      const userId = req.auth.user.id;

      const { findAuthUserById } = require('../models/authUserModel.cjs');
      const currentUser = await findAuthUserById(userId);

      // Organizer can set their payout bank account ONCE; after a subaccount is created,
      // only an admin can change it.
      const hasBankInput = (bank_code && String(bank_code).trim() !== '') || (account_number && String(account_number).trim() !== '');
      const alreadyHasSubaccount = Boolean((currentUser.flutterwave_subaccount_id || currentUser.paystack_subaccount_code) && currentUser.account_number);

      if (hasBankInput) {
        const tryingToChangeLockedAccount =
          alreadyHasSubaccount &&
          (String(bank_code || '').trim() !== String(currentUser.bank_code || '').trim() ||
           String(account_number || '').trim() !== String(currentUser.account_number || '').trim());

        if (tryingToChangeLockedAccount) {
          return res.status(403).json({
            ok: false,
            error: 'payout_locked',
            message: 'Your payout bank account is already linked to Flutterwave. Only an administrator can change it.',
          });
        }

        if (!alreadyHasSubaccount) {
          const { syncOrganizerSubaccount } = require('../services/paystackSubaccountService.cjs');
          const syncResult = await syncOrganizerSubaccount(currentUser, { bank_code, account_number, bank_name });
          if (!syncResult.ok) {
            return res.status(400).json({
              ok: false,
              error: 'subaccount_error',
              message: syncResult.error,
            });
          }
        }
      }

      const serializedIg = serializeSocialList(instagram_handles !== undefined ? instagram_handles : instagram_handle, 'instagram');
      const serializedWa = serializeSocialList(whatsapp_numbers !== undefined ? whatsapp_numbers : whatsapp_number, 'whatsapp');
      const serializedTw = serializeSocialList(twitter_handles !== undefined ? twitter_handles : twitter_handle, 'twitter');

      await query(`
        UPDATE users 
        SET name = COALESCE(?, name),
            instagram_handle = ?, whatsapp_number = ?, twitter_handle = ?,
            updated_at = datetime('now')
        WHERE id = ?
      `, [name || null, serializedIg, serializedWa, serializedTw, userId]);

      const updated = await findAuthUserById(userId);

      return res.json({
        ok: true,
        message: 'Settings updated successfully',
        settings: {
          username: updated.username || '',
          email: updated.email || '',
          name: updated.name || '',
          instagram_handle: updated.instagram_handle || '',
          instagram_handles: parseSocialList(updated.instagram_handle, 'instagram'),
          whatsapp_number: updated.whatsapp_number || '',
          whatsapp_numbers: parseSocialList(updated.whatsapp_number, 'whatsapp'),
          twitter_handle: updated.twitter_handle || '',
          twitter_handles: parseSocialList(updated.twitter_handle, 'twitter'),
          profile_picture: updated.profile_picture || '',
          bank_name: updated.bank_name || '',
          bank_code: updated.bank_code || '',
          account_number: updated.account_number || '',
          account_name: updated.account_name || '',
          paystack_subaccount_code: updated.paystack_subaccount_code || '',
          payout_locked: Boolean((updated.paystack_subaccount_code && updated.account_number) || (updated.bank_name && updated.account_number)),
        }
      });
    } catch (error) {
      console.error('Update settings error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to update settings' });
    }
  });

  // POST /organizer/settings/profile-picture - upload profile picture
  router.post('/settings/profile-picture', profilePicUpload.single('profile_picture'), async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      if (!req.file) {
        return res.status(400).json({ ok: false, error: 'No file uploaded' });
      }

      const userId = req.auth.user.id;
      const profilePictureUrl = req.file.path;

      await query(`
        UPDATE users 
        SET profile_picture = ?, updated_at = datetime('now')
        WHERE id = ?
      `, [profilePictureUrl, userId]);

      return res.json({
        ok: true,
        profile_picture: profilePictureUrl,
        message: 'Profile picture updated successfully'
      });
    } catch (error) {
      console.error('Profile picture upload error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to upload profile picture' });
    }
  });

  // GET /organizer/scanner/events - list organizer's events with ticket & check-in counts
  router.get('/scanner/events', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }
      const { ensureOrdersSchema } = require('../db/ensureOrdersSchema.cjs');
      await ensureOrdersSchema();

      const rows = await query(`
        SELECT
          e.id, e.title, e.starts_at, e.ends_at, e.venue, e.status,
          COALESCE((SELECT SUM(o.quantity) FROM orders o WHERE o.event_id = e.id AND o.status IN ('paid', 'confirmed', 'used') AND COALESCE(o.is_test, 0) = 0), 0) as total_tickets,
          COALESCE((
            SELECT SUM(CASE
              WHEN (SELECT COALESCE(SUM(oc.count), 0) FROM order_checkins oc WHERE oc.order_id = o.id) > 0
                THEN (SELECT COALESCE(SUM(oc.count), 0) FROM order_checkins oc WHERE oc.order_id = o.id)
              WHEN o.status = 'used' THEN o.quantity
              ELSE 0
            END)
            FROM orders o
            WHERE o.event_id = e.id AND o.status IN ('paid', 'confirmed', 'used') AND COALESCE(o.is_test, 0) = 0
          ), 0) as checked_in_count
        FROM events e
        WHERE e.user_id = ? AND e.deleted_at IS NULL
        ORDER BY COALESCE(e.starts_at, e.created_at) DESC
      `, [req.auth.user.id]);

      return res.json({ ok: true, events: rows || [] });
    } catch (error) {
      console.error('Scanner events error:', error);
      return res.status(500).json({ ok: false, message: 'Failed to load scanner events' });
    }
  });

  // GET /organizer/scanner/scans - recent check-in activity for organizer's events (optionally filtered by event_id)
  router.get('/scanner/scans', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }
      const { ensureOrdersSchema } = require('../db/ensureOrdersSchema.cjs');
      await ensureOrdersSchema();

      const eventId = req.query.event_id ? parseInt(String(req.query.event_id), 10) : null;
      const params = [req.auth.user.id];
      let eventFilter = '';
      if (eventId && Number.isInteger(eventId)) {
        eventFilter = 'AND e.id = ?';
        params.push(eventId);
      }

      const rows = await query(`
        SELECT
          oc.id,
          oc.order_id,
          oc.count,
          oc.source,
          oc.created_at as scanned_at,
          o.buyer_name,
          o.buyer_email,
          o.ticket_type,
          o.ticket_code,
          o.paystack_reference as reference,
          o.quantity,
          e.id as event_id,
          e.title as event_title
        FROM order_checkins oc
        JOIN orders o ON o.id = oc.order_id
        JOIN events e ON e.id = o.event_id
        WHERE e.user_id = ? ${eventFilter}
        ORDER BY oc.created_at DESC
        LIMIT 40
      `, params);

      return res.json({ ok: true, scans: rows || [] });
    } catch (error) {
      console.error('Scanner scans error:', error);
      return res.status(500).json({ ok: false, message: 'Failed to load recent scans' });
    }
  });

  // POST /organizer/scanner/verify - verify ticket (supports multi-ticket check-ins & optional event lock)
  router.post('/scanner/verify', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, valid: false, error: 'unauthenticated', message: 'Authentication required.' });
      }
      const { ensureOrdersSchema } = require('../db/ensureOrdersSchema.cjs');
      await ensureOrdersSchema();

      const { code, event_id: lockedEventId, source } = req.body || {};
      const trimmedCode = (code || '').trim();

      if (!trimmedCode) {
        return res.status(400).json({ ok: false, valid: false, message: 'Ticket code is required' });
      }

      // Find order by ticket code or reference (case-insensitive)
      const orderRows = await query(`
        SELECT o.*, e.title as event_title, e.user_id as organizer_id
        FROM orders o
        LEFT JOIN events e ON o.event_id = e.id
        WHERE lower(o.paystack_reference) = lower(?) OR lower(o.ticket_code) = lower(?)
        LIMIT 1
      `, [trimmedCode, trimmedCode]);

      if (!orderRows[0]) {
        return res.json({
          ok: false,
          valid: false,
          code: 'TICKET_NOT_FOUND',
          message: 'Ticket not found. Please check the code and try again.'
        });
      }

      const order = orderRows[0];

      // Check if user owns the event
      if (order.organizer_id !== req.auth.user.id) {
        return res.status(403).json({
          ok: false,
          valid: false,
          code: 'UNAUTHORIZED_SCANNER',
          message: 'You do not have permission to verify this ticket'
        });
      }

      // Check if order is confirmed/paid (not pending/failed)
      if (order.status !== 'confirmed' && order.status !== 'used' && order.status !== 'paid') {
        return res.json({
          ok: false,
          valid: false,
          code: 'PAYMENT_INCOMPLETE',
          message: `Ticket payment not confirmed (status: ${order.status}). Cannot check in.`
        });
      }

      const buyer = {
        name: order.buyer_name,
        email: order.buyer_email,
        phone: order.buyer_phone || null,
      };
      const event = {
        title: order.event_title,
        id: order.event_id,
      };

      // Optional event lock check
      if (lockedEventId && Number(lockedEventId) !== Number(order.event_id)) {
        return res.json({
          ok: false,
          valid: false,
          wrong_event: true,
          code: 'WRONG_EVENT',
          message: `Ticket belongs to "${order.event_title || 'another event'}", not the selected event.`,
          buyer,
          event,
          ticket_type: order.ticket_type || null,
          ticket_code: order.ticket_code || null,
          reference: order.paystack_reference || null,
        });
      }

      // Multi-ticket check-in support via order_checkins
      const checkinRows = await query(
        `SELECT COALESCE(SUM(count), 0) as used FROM order_checkins WHERE order_id = ?`,
        [order.id]
      );
      let used = Number(checkinRows[0]?.used || 0);
      const quantity = Math.max(1, Number(order.quantity || 1));

      // Backwards-compatibility: if an older scan marked status='used' before order_checkins existed
      if (used === 0 && order.status === 'used') {
        used = quantity;
      }

      const remaining = Math.max(0, quantity - used);

      if (remaining <= 0) {
        const lastRows = await query(
          `SELECT created_at FROM order_checkins WHERE order_id = ? ORDER BY created_at DESC LIMIT 1`,
          [order.id]
        );
        const lastAt = lastRows[0]?.created_at || order.last_checkin_at || order.updated_at;
        return res.json({
          ok: false,
          valid: false,
          already: true,
          code: 'ALREADY_USED',
          message: quantity > 1
            ? `All ${quantity} tickets in this order have already been checked in.`
            : 'Ticket already used',
          buyer,
          event,
          quantity,
          used,
          remaining: 0,
          ticket_type: order.ticket_type || null,
          ticket_code: order.ticket_code || null,
          reference: order.paystack_reference || null,
          last_checkin_at: lastAt,
        });
      }

      const now = new Date().toISOString();
      const scanSource = ['camera', 'manual', 'upload'].includes(String(source || '').toLowerCase())
        ? String(source).toLowerCase()
        : 'camera';

      await query(
        `INSERT INTO order_checkins (order_id, host_token_id, count, source, created_at) VALUES (?, NULL, 1, ?, ?)`,
        [order.id, scanSource, now]
      );

      const newUsed = used + 1;
      const newRemaining = Math.max(0, quantity - newUsed);
      const nextStatus = newRemaining === 0 ? 'used' : order.status;

      await query(
        `UPDATE orders SET status = ?, updated_at = ?, last_checkin_at = ? WHERE id = ?`,
        [nextStatus, now, now, order.id]
      );

      return res.json({
        ok: true,
        valid: true,
        already: false,
        code: 'VALID',
        message: newRemaining > 0
          ? `Guest ${newUsed} of ${quantity} checked in (${newRemaining} remaining)`
          : 'Ticket verified successfully',
        buyer,
        event,
        quantity,
        used: newUsed,
        remaining: newRemaining,
        ticket_type: order.ticket_type || null,
        ticket_code: order.ticket_code || null,
        reference: order.paystack_reference || null,
        amount: order.amount,
        last_checkin_at: now,
      });
    } catch (error) {
      console.error('Scanner verify error:', error);
      return res.status(500).json({ ok: false, valid: false, message: 'Server error while verifying ticket' });
    }
  });

  // DELETE /organizer/events/:id - soft delete event
  router.delete('/events/:id', async (req, res) => {
    try {
      console.log('Delete event: Request received');
      if (!req.auth || !req.auth.isAuthenticated) {
        console.log('Delete event: Unauthenticated request');
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const eventId = parseInt(req.params.id);
      console.log('Delete event: Event ID:', eventId, 'User ID:', req.auth.user.id);
      if (!eventId) {
        return res.status(400).json({ ok: false, error: 'Invalid event ID' });
      }

      // Check if event belongs to user
      const event = await query('SELECT * FROM events WHERE id = ? AND user_id = ?', [eventId, req.auth.user.id]);
      console.log('Delete event: Event query result:', event);
      if (!event[0]) {
        console.log('Delete event: Event not found for user');
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }

      // Try soft delete by setting deleted_at
      try {
        await query('UPDATE events SET deleted_at = datetime("now") WHERE id = ?', [eventId]);
        console.log('Delete event: Event soft deleted successfully');
      } catch (softDeleteError) {
        console.log('Delete event: Soft delete failed, trying hard delete:', softDeleteError.message);
        // Fallback to hard delete if deleted_at column doesn't exist
        await query('DELETE FROM events WHERE id = ?', [eventId]);
        console.log('Delete event: Event hard deleted successfully');
      }

      return res.json({ ok: true, message: 'Event deleted successfully' });
    } catch (error) {
      console.error('Delete event error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to delete event' });
    }
  });

  // GET /organizer/events/:id - get event details
  router.get('/events/:id', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        console.log('Event details: Unauthenticated request');
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const eventId = parseInt(req.params.id, 10);
      console.log('Event details: Fetching event ID:', eventId, 'for user ID:', req.auth.user.id);
      const event = await findEventById(eventId);
      console.log('Event details: Event found:', event ? 'yes' : 'no');

      if (!event) {
        console.log('Event details: Event not found in database');
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }

      console.log('Event details: Event owner ID:', event.user_id, 'Request user ID:', req.auth.user.id);
      // Check if user owns this event
      if (event.user_id !== req.auth.user.id) {
        console.log('Event details: Permission denied - user does not own this event');
        return res.status(403).json({ ok: false, error: 'You do not have permission to view this event' });
      }

      // Get orders for this event (both paid and used)
      const orderRows = await query(`
        SELECT o.*
        FROM orders o
        WHERE o.event_id = ? AND (o.status = 'paid' OR o.status = 'used') AND COALESCE(o.is_test, 0) = 0
        ORDER BY o.created_at DESC
      `, [eventId]);

      const orders = orderRows.map(order => ({
        ...order,
        buyer_name: order.buyer_name || 'Unknown',
        buyer_email: order.buyer_email || 'Unknown'
      }));

      // Calculate stats
      const totalSold = orders.reduce((sum, order) => sum + (order.quantity || 0), 0);
      const totalRevenue = orders.reduce((sum, order) => sum + (order.amount || 0), 0);
      const scannedCount = orders.filter(order => order.status === 'used').reduce((sum, order) => sum + (order.quantity || 0), 0);

      const responseData = {
        ok: true,
        event: {
          ...event,
          orders_count: totalSold,
          scanned_count: scannedCount,
          total_tickets: totalSold,
          image_url: event.image_path ? `/storage/${event.image_path}` : null
        },
        stats: {
          totalSold,
          totalRevenue
        },
        orders
      };
      console.log('Event details: Returning data:', JSON.stringify(responseData, null, 2));
      return res.json(responseData);
    } catch (error) {
      console.error('Event details error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to fetch event details' });
    }
  });

  // PATCH /organizer/events/:id - update event
  router.patch('/events/:id', safeEventUpdateUpload, async (req, res) => {
    try {
      console.log('PATCH event: Request received for ID:', req.params.id);
      console.log('PATCH event: Auth status:', req.auth ? 'present' : 'missing', 'isAuthenticated:', req.auth?.isAuthenticated);
      console.log('PATCH event: Files received:', req.files);
      console.log('PATCH event: Body received:', req.body);
      
      if (!req.auth || !req.auth.isAuthenticated) {
        console.log('PATCH event: Unauthenticated request');
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const eventId = parseInt(req.params.id, 10);
      const event = await findEventById(eventId);

      if (!event) {
        return res.status(404).json({ ok: false, error: 'Event not found' });
      }

      // Check if user owns this event
      if (event.user_id !== req.auth.user.id) {
        return res.status(403).json({ ok: false, error: 'You do not have permission to update this event' });
      }

      // Handle uploaded files - only update if files were actually uploaded
      let imagePath = event.image_path;
      if (req.files && req.files.image && req.files.image[0]) {
        imagePath = req.files.image[0].path;
      }

      // Handle gallery uploads - only update if files were actually uploaded
      let galleryImages = [];
      if (event.gallery) {
        try {
          galleryImages = typeof event.gallery === 'string' ? JSON.parse(event.gallery) : event.gallery;
          if (!Array.isArray(galleryImages)) {
            galleryImages = [];
          }
        } catch (e) {
          console.error('Error parsing existing gallery:', e);
          galleryImages = [];
        }
      }
      
      if (req.files && req.files.gallery && req.files.gallery.length > 0) {
        const newGalleryImages = req.files.gallery.map(file => file.path);
        galleryImages = [...galleryImages, ...newGalleryImages];
      }

      // Parse body fields - handle both string and direct values
      const { title, description, must_know, venue, state, starts_at, ends_at, price, capacity, pass_fees_to_buyer, custom_slug, use_custom_slug, ticket_types } = req.body;
      
      console.log('PATCH event: Update data received:', { 
        title, 
        custom_slug, 
        use_custom_slug, 
        must_know, 
        gallery: galleryImages,
        imagePath 
      });

      const parseBool = (val, fallback) => {
        if (val === undefined || val === null || val === '') return fallback ? 1 : 0;
        if (typeof val === 'boolean') return val ? 1 : 0;
        const str = String(val).trim().toLowerCase();
        if (['1', 'true', 'yes', 'on'].includes(str)) return 1;
        if (['0', 'false', 'no', 'off'].includes(str)) return 0;
        return fallback ? 1 : 0;
      };

      // Parse ticket_types if provided (JSON string from FormData or array)
      let ticketTypesJson = event.ticket_types ? JSON.stringify(event.ticket_types) : null;
      let hasCustomTicketTypes = Array.isArray(event.ticket_types) && event.ticket_types.length > 0;
      if (ticket_types !== undefined) {
        let parsed = [];
        if (Array.isArray(ticket_types)) {
          parsed = ticket_types;
        } else if (typeof ticket_types === 'string' && ticket_types.trim()) {
          try {
            const tmp = JSON.parse(ticket_types);
            if (Array.isArray(tmp)) parsed = tmp;
          } catch (_) {
            parsed = [];
          }
        }
        const cleaned = parsed
          .map((t) => ({
            name: String(t?.name || '').trim(),
            price: Number(t?.price) || 0,
            ...(t?.description ? { description: String(t.description).trim() } : {}),
          }))
          .filter((t) => t.name.length > 0);
        hasCustomTicketTypes = cleaned.length > 0;
        ticketTypesJson = hasCustomTicketTypes ? JSON.stringify(cleaned) : null;
      }

      // If multiple ticket types are active, set base price to 0 so ticket_types always overrides old single price
      const resolvedPrice = hasCustomTicketTypes
        ? 0
        : (price !== undefined && price !== '' ? price : event.price);

      // Handle slug update - if custom_slug is provided, use it; otherwise keep existing slug
      let newSlug = event.slug;
      if (custom_slug && custom_slug.trim()) {
        newSlug = custom_slug.trim();
      }

      await query(`
        UPDATE events 
        SET title = ?, description = ?, must_know = ?, venue = ?, state = ?,
            starts_at = ?, ends_at = ?, price = ?, capacity = ?, pass_fees_to_buyer = ?,
            ticket_types = ?, slug = ?, use_custom_slug = ?, image_path = ?, gallery = ?, updated_at = datetime('now')
        WHERE id = ?
      `, [
        title && title.trim() ? title : event.title,
        description && description.trim() ? description : event.description,
        must_know && must_know.trim() ? must_know : event.must_know,
        venue && venue.trim() ? venue : event.venue,
        state && state.trim() ? state : event.state,
        starts_at && starts_at.trim() ? starts_at : event.starts_at,
        ends_at && ends_at.trim() ? ends_at : event.ends_at,
        resolvedPrice,
        capacity !== undefined && capacity !== '' ? capacity : event.capacity,
        parseBool(pass_fees_to_buyer, event.pass_fees_to_buyer),
        ticketTypesJson,
        newSlug,
        parseBool(use_custom_slug, event.use_custom_slug),
        imagePath,
        JSON.stringify(galleryImages),
        eventId
      ]);

      return res.json({
        ok: true,
        message: 'Event updated successfully'
      });
    } catch (error) {
      console.error('Update event error:', error);
      console.error('Error details:', error.message);
      console.error('Error stack:', error.stack);
      return res.status(500).json({ ok: false, error: 'Failed to update event', details: error.message });
    }
  });

  // PATCH /organizer/events/:id/toggle-publish — organizer can publish or unpublish their own event
  router.patch('/events/:id/toggle-publish', async (req, res) => {
    try {
      if (!req.auth || !req.auth.isAuthenticated) {
        return res.status(401).json({ ok: false, error: 'unauthenticated', message: 'Authentication required.' });
      }

      const eventId = parseInt(req.params.id, 10);
      const event = await findEventById(eventId);

      if (!event) return res.status(404).json({ ok: false, error: 'Event not found' });
      if (event.user_id !== req.auth.user.id) {
        return res.status(403).json({ ok: false, error: 'You do not have permission to modify this event' });
      }

      const newStatus = event.is_published ? 0 : 1;
      await query(
        `UPDATE events SET is_published = ?, updated_at = datetime('now') WHERE id = ?`,
        [newStatus, eventId]
      );

      return res.json({
        ok: true,
        is_published: Boolean(newStatus),
        message: newStatus ? 'Event published.' : 'Event unpublished.'
      });
    } catch (error) {
      console.error('Toggle publish error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to toggle publish status' });
    }
  });

  return router;
}

module.exports = {
  createOrganizerRouter,
};
