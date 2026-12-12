const express = require('express');
const { findEventById } = require('../models/eventModel.cjs');
const { 
  createOrder, 
  findOrderByReference, 
  hasPurchasedByIp,
  findOrdersByIp,
  findOrdersBySearch,
  countRecentFreeOrders, 
  sumPaidQuantityForEvent 
} = require('../models/orderModel.cjs');
const {
  generateReference,
  calculateQuote,
  initializePaystackPayment,
  initializeFlutterwavePayment,
  verifyFlutterwaveTransaction,
  getOrganizerFlutterwaveSubaccountForEvent,
  finalizePayment,
  finalizeZeroCostOrder,
} = require('../services/checkoutService.cjs');
const { proxyRequest } = require('../services/proxyRequest.cjs');
const { sendTicketEmail } = require('../services/emailService.cjs');
const { isJsonRequest } = require('../lib/authHttp.cjs');
const { ensureOrdersSchema } = require('../db/ensureOrdersSchema.cjs');
const {
  resolvePaystackCallbackUrl: resolvePaystackCallbackUrlFromRequest,
  resolveMonnifyCallbackUrl,
  resolveFlutterwaveCallbackUrl,
} = require('../lib/filtering.cjs');

async function finalizeProductPayment(reference, transactionId = null) {
  const { findProductOrderByReference, markProductOrderPaid } = require('../models/productModel.cjs');
  const { verifyPaystackTransaction } = require('../services/checkoutService.cjs');
  const order = await findProductOrderByReference(reference);
  if (!order) return { success: false, error: 'Product order not found' };
  if (order.status === 'paid') return { success: true, order };

  const isFlutterwave = String(reference).startsWith('PR_FLW_') || Boolean(transactionId);
  if (isFlutterwave) {
    const flwData = await verifyFlutterwaveTransaction(reference, transactionId);
    const flwStatus = String(flwData?.status || '').toLowerCase();
    const paidKobo = Math.round(Number(flwData?.amount || 0) * 100);
    if (flwStatus !== 'successful' || flwData?.currency !== 'NGN' || paidKobo < order.amount * 0.99) {
      return { success: false, error: 'Flutterwave payment verification failed' };
    }
    return { success: true, order: await markProductOrderPaid(reference) };
  }

  const transaction = await verifyPaystackTransaction(reference);
  if (transaction.status !== 'success' || transaction.currency !== 'NGN' || transaction.amount < order.amount * 0.99) return { success: false, error: 'Payment verification failed' };
  return { success: true, order: await markProductOrderPaid(reference) };
}

function resolvePaystackCallbackUrl(req) {
  return resolvePaystackCallbackUrlFromRequest(req);
}

function resolveFrontendUrl(req = null) {
  if (req?.query?.origin) {
    try {
      const parsed = new URL(req.query.origin);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch (_) {}
    return String(req.query.origin).replace(/\/$/, '');
  }
  const referer = req?.headers?.referer;
  if (referer) {
    try {
      const parsed = new URL(referer);
      if (parsed.hostname.includes('vercel.app') || parsed.hostname.includes('staging')) {
        return parsed.origin;
      }
    } catch (_) {}
  }
  const host = req?.get?.('host') || req?.headers?.host || '';
  if (host.includes('vercel.app') || host.includes('staging')) {
    return 'https://twodawn-staging.vercel.app';
  }
  const url = String(process.env.FRONTEND_URL || 'https://twodawn.com.ng').trim();
  if (url.includes('twodawn-frontend-real.vercel.app')) {
    return 'https://twodawn.com.ng';
  }
  return url;
}

function resolveOrderConfirmationUrl(reference, req = null) {
  let frontendBase;
  const refStr = String(reference || '');
  if (refStr.startsWith('MNF_') || refStr.startsWith('FLW_TEST_')) {
    const host = req?.get?.('host') || req?.headers?.host || '';
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      frontendBase = 'http://localhost:5173';
    } else {
      frontendBase = 'https://twodawn-staging.vercel.app';
    }
  } else {
    frontendBase = resolveFrontendUrl(req);
  }
  return `${String(frontendBase).replace(/\/$/, '').trim()}/orders/${encodeURIComponent(reference)}`;
}

function createCheckoutRouter() {
  const router = express.Router();

  router.use(express.json({ limit: '1mb' }));
  router.use(express.urlencoded({ extended: false }));

  // GET /events/:id/quote - pricing quote
  router.get('/events/:id/quote', async (req, res) => {
    try {
      await ensureOrdersSchema();

      const eventId = parseInt(req.params.id, 10);
      const event = await findEventById(eventId);

      if (!event || !event.is_published) {
        return res.status(404).json({ ok: false, message: 'Event not found' });
      }

      const data = req.query;
      const quantity = parseInt(data.quantity || '1', 10);
      const selectedTicketType = data.ticket_type || null;

      if (quantity < 1) {
        return res.status(400).json({ ok: false, message: 'Invalid quantity' });
      }

      // Limit quantity to 1 for event 11 (After Dark event)
      if (eventId === 11 && quantity > 1) {
        return res.status(400).json({ ok: false, message: 'Only 1 ticket can be purchased for this event' });
      }

      const quote = calculateQuote(event, quantity, selectedTicketType);

      // Resolve ticket type display name + unit price
      let ticketTypeName = null;
      let unitPrice = 0;
      if (selectedTicketType && Array.isArray(event.ticket_types)) {
        const matched = event.ticket_types.find(
          (t) => t.name && String(t.name).toLowerCase() === String(selectedTicketType).toLowerCase()
        );
        if (matched) {
          ticketTypeName = matched.name;
          unitPrice = Number(matched.price) || 0;
        }
      } else {
        unitPrice = event.price ? Number(event.price) : 0;
      }

      return res.json({
        ok: true,
        subtotal: quote.subtotal_kobo / 100,
        fee: quote.fees_kobo / 100,
        discount: quote.discount_kobo / 100,
        total: quote.total_kobo / 100,
        unit_price: unitPrice,
        quantity,
        ticket_type: ticketTypeName,
      });
    } catch (error) {
      console.error('Quote error:', error);
      return res.status(500).json({ ok: false, message: 'Failed to compute quote' });
    }
  });

  // GET /events/:id/buy - buy page (proxied to Laravel for HTML)
  router.get('/events/:id/buy', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id, 10);
      const event = await findEventById(eventId);

      if (!event || !event.is_published) {
        return proxyRequest(req, res);
      }

      // Check if event is past
      const now = new Date();
      const endsAt = event.ends_at ? new Date(event.ends_at) : null;
      const startsAt = event.starts_at ? new Date(event.starts_at) : null;
      const isPast = (endsAt && endsAt < now) || (!endsAt && startsAt && startsAt < now);

      if (isPast) {
        if (isJsonRequest(req)) {
          return res.status(410).json({ ok: false, message: 'Ticket sales closed for this event' });
        }
        return proxyRequest(req, res);
      }

      // Proxy to Laravel for HTML
      return proxyRequest(req, res);
    } catch (error) {
      console.error('Buy page error:', error);
      return proxyRequest(req, res);
    }
  });

  // POST /events/:id/orders - create order
  router.post('/events/:id/orders', async (req, res) => {
    try {
      await ensureOrdersSchema();

      const eventId = parseInt(req.params.id, 10);
      const event = await findEventById(eventId);

      if (!event || !event.is_published) {
        if (isJsonRequest(req)) {
          return res.status(404).json({ ok: false, message: 'Event not found' });
        }
        return proxyRequest(req, res);
      }

      // Check if event is past
      const now = new Date();
      const endsAt = event.ends_at ? new Date(event.ends_at) : null;
      const startsAt = event.starts_at ? new Date(event.starts_at) : null;
      const isPast = (endsAt && endsAt < now) || (!endsAt && startsAt && startsAt < now);

      if (isPast) {
        if (isJsonRequest(req)) {
          return res.status(410).json({ ok: false, message: 'Ticket sales closed for this event' });
        }
        return proxyRequest(req, res);
      }

      // Validate request
      const body = req.body || {};
      const buyer_name = String(body.buyer_name || '').trim();
      const buyer_email = String(body.buyer_email || '').trim();
      const buyer_phone = body.buyer_phone;
      const quantity = body.quantity;
      const ticket_type = body.ticket_type;
      const referral_source = body.referral_source;
      
      if (!buyer_name || !buyer_email || !quantity) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: 'Missing required fields' });
        }
        return proxyRequest(req, res);
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer_email)) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: 'Please enter a valid email address' });
        }
        return proxyRequest(req, res);
      }

      const orderQuantity = parseInt(quantity, 10);
      if (orderQuantity < 1) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: 'Invalid quantity' });
        }
        return proxyRequest(req, res);
      }

      // Limit quantity to 1 for event 11 (After Dark event)
      if (eventId === 11 && orderQuantity > 1) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: 'Only 1 ticket can be purchased for this event' });
        }
        return proxyRequest(req, res);
      }

      // Prevent oversell
      if (event.capacity !== null && orderQuantity > event.capacity) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: `Only ${event.capacity} ticket(s) remaining` });
        }
        return proxyRequest(req, res);
      }

      // Calculate pricing
      const quote = calculateQuote(event, orderQuantity, ticket_type);
      
      // Check free ticket promo
      let isFreeTicketPromo = false;
      if (event.free_tickets_count > 0) {
        const ticketsSold = await sumPaidQuantityForEvent(eventId);
        if ((ticketsSold + orderQuantity) <= event.free_tickets_count) {
          isFreeTicketPromo = true;
        }
      }

      const finalAmount = isFreeTicketPromo ? 0 : quote.total_kobo;
      const serviceFeeKobo = isFreeTicketPromo ? 0 : (quote.service_fee_kobo || 0);
      const organizerPayoutKobo = isFreeTicketPromo ? 0 : (quote.organizer_payout_kobo || 0);

      // Determine active payment provider: 'flutterwave' (default), 'monnify', or 'paystack'
      const requestHost = req.get('host') || '';
      const isStagingEnv = process.env.IS_STAGING === 'true' || 
                           process.env.STAGING === 'true' || 
                           process.env.NODE_ENV === 'staging' || 
                           requestHost.includes('vercel.app') || 
                           requestHost.includes('staging') ||
                           (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') || 
                           (process.env.VERCEL_GIT_COMMIT_REF && process.env.VERCEL_GIT_COMMIT_REF !== 'main');
      const requestedProvider = String(req.query.provider || req.body?.provider || process.env.PAYMENT_PROVIDER || 'flutterwave').toLowerCase();
      const isMonnify = requestedProvider === 'monnify';
      const isPaystack = requestedProvider === 'paystack';
      const isFlutterwave = !isMonnify && !isPaystack;
      const activeProvider = isMonnify ? 'monnify' : (isPaystack ? 'paystack' : 'flutterwave');
      const isTestOrder = isMonnify || isStagingEnv;

      // Look up organizer subaccount for split payment
      let subaccountCode = null;
      if (finalAmount > 0) {
        if (isFlutterwave) {
          subaccountCode = await getOrganizerFlutterwaveSubaccountForEvent(event);
        } else if (isPaystack) {
          const { getOrganizerSubaccountForEvent } = require('../services/paystackSubaccountService.cjs');
          subaccountCode = await getOrganizerSubaccountForEvent(event);
        }
      }
      const usedSplit = Boolean(subaccountCode && finalAmount > serviceFeeKobo && organizerPayoutKobo > 0);

      // For zero-cost orders, check rate limiting
      if (finalAmount <= 0) {
        const ip = req.ip || req.connection.remoteAddress;
        const recentFree = await countRecentFreeOrders(eventId, ip, 1);
        if (recentFree > 0) {
          if (isJsonRequest(req)) {
            return res.status(429).json({ ok: false, message: 'You recently claimed a free ticket. Please try again later.' });
          }
          return proxyRequest(req, res);
        }
      }

      // Check IP-based purchase limit for event 11 (After Dark event)
      if (eventId === 11) {
        const ip = req.ip || req.connection.remoteAddress;
        const hasPurchased = await hasPurchasedByIp(eventId, ip);
        if (hasPurchased) {
          if (isJsonRequest(req)) {
            return res.status(429).json({ ok: false, message: 'You have already purchased a ticket for this event. Only 1 ticket per person allowed.' });
          }
          return proxyRequest(req, res);
        }
      }

      // Create order
      const rawReference = generateReference(activeProvider);
      const reference = isTestOrder && isFlutterwave
        ? rawReference.replace(/^FLW_/, 'FLW_TEST_')
        : rawReference;
      const order = await createOrder({
        event_id: eventId,
        ticket_type: ticket_type || null,
        buyer_name,
        buyer_email,
        buyer_phone: buyer_phone || null,
        coupon_code: null,
        quantity: orderQuantity,
        amount: finalAmount,
        paystack_reference: reference,
        created_ip: req.ip || req.connection.remoteAddress,
        referral_source: referral_source || null,
        service_fee: serviceFeeKobo,
        organizer_payout: organizerPayoutKobo,
        used_split: usedSplit,
        subaccount_code: subaccountCode,
        is_test: isTestOrder ? 1 : 0,
        payment_provider: activeProvider,
      });

      // If zero cost, finalize immediately
      if (finalAmount <= 0) {
        const result = await finalizeZeroCostOrder(order);
        if (!result.success) {
          if (isJsonRequest(req)) {
            return res.status(500).json({ ok: false, message: 'Failed to process free order' });
          }
          return proxyRequest(req, res);
        }
        
        if (isJsonRequest(req)) {
          return res.json({ ok: true, reference, status: 'paid' });
        }
        return res.redirect(`/orders/${reference}`);
      }

      // Initialize payment with active provider
      let authUrl;
      if (isMonnify) {
        const frontendOrigin = req.body?.frontend_origin || req.headers?.origin || (isStagingEnv ? 'https://twodawn-staging.vercel.app' : '');
        const callbackUrl = resolveMonnifyCallbackUrl(req, frontendOrigin);
        const { initializeMonnifyPayment } = require('../services/monnifyService.cjs');
        const monnifyRes = await initializeMonnifyPayment(order, callbackUrl, event);
        authUrl = monnifyRes.checkoutUrl;
      } else if (isPaystack) {
        const callbackUrl = resolvePaystackCallbackUrl(req);
        authUrl = await initializePaystackPayment(order, callbackUrl, event);
      } else {
        const callbackUrl = resolveFlutterwaveCallbackUrl(req);
        const flwRes = await initializeFlutterwavePayment(order, callbackUrl, event);
        authUrl = flwRes.checkoutUrl;
      }

      if (isJsonRequest(req)) {
        return res.json({ ok: true, reference, authorization_url: authUrl });
      }
      
      return res.redirect(authUrl);
    } catch (error) {
      console.error('Order creation error:', error);
      if (isJsonRequest(req)) {
        return res.status(500).json({
          ok: false,
          message: error.message || 'Failed to create order',
        });
      }
      return proxyRequest(req, res);
    }
  });

  // GET /paystack/callback - payment callback
  router.get('/paystack/callback', async (req, res) => {
    try {
      const reference = req.query.reference;
      console.log('🔔 Paystack callback received:', reference);
      
      if (!reference) {
        console.log('❌ No reference in callback');
        return res.redirect(`${resolveFrontendUrl()}/events`);
      }

      const result = String(reference).startsWith('PR_') ? await finalizeProductPayment(reference) : await finalizePayment(reference);
      console.log('💰 Payment finalization result:', result.success ? 'SUCCESS' : 'FAILED', result.error || '');
      
      if (!result.success) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: result.error });
        }
        console.log('🔴 Redirecting to events with payment=failed');
        return res.redirect(`${resolveFrontendUrl()}/events?payment=failed`);
      }

      const redirectUrl = resolveOrderConfirmationUrl(reference);
      console.log('✅ Redirecting to:', redirectUrl);
      return res.redirect(redirectUrl);
    } catch (error) {
      console.error('❌ Callback error:', error);
      return proxyRequest(req, res);
    }
  });

  // POST /paystack/webhook - Paystack webhook (HMAC-SHA512 verified like JMB)
  router.post('/paystack/webhook', async (req, res) => {
    try {
      const signature = req.headers['x-paystack-signature'];
      const secret = process.env.PAYSTACK_SECRET_KEY;

      if (!signature) {
        console.warn('⚠️ Paystack webhook: missing x-paystack-signature header');
        return res.status(401).json({ ok: false, error: 'Missing x-paystack-signature header' });
      }

      if (!secret) {
        console.error('⚠️ Paystack webhook: PAYSTACK_SECRET_KEY is not configured');
        return res.status(500).json({ ok: false, error: 'Server configuration error' });
      }

      const crypto = require('crypto');
      const payloadToVerify = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
      const expected = crypto
        .createHmac('sha512', secret)
        .update(payloadToVerify)
        .digest('hex');
      if (expected !== signature) {
        console.warn('⚠️ Paystack webhook: invalid signature');
        return res.status(400).json({ ok: false, error: 'Invalid signature' });
      }

      const { event, data } = req.body || {};
      
      if (event === 'charge.success' && data?.reference) {
        const reference = data.reference;
        if (String(reference).startsWith('PR_')) await finalizeProductPayment(reference);
        else await finalizePayment(reference);
      }
      
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Webhook error:', error);
      return res.status(500).json({ ok: false });
    }
  });

  // GET /monnify/callback - Monnify payment redirect callback
  router.get('/monnify/callback', async (req, res) => {
    try {
      let reference = req.query.paymentReference || req.query.reference || req.query.trxref;

      // Extract reference if packed into another parameter or url
      if (!reference && req.originalUrl) {
        const match = req.originalUrl.match(/paymentReference=([a-zA-Z0-9_\-]+)/);
        if (match) reference = match[1];
      }

      // If still missing, attempt lookup via transactionReference from Monnify
      if (!reference && req.query.transactionReference) {
        try {
          const { verifyMonnifyTransaction } = require('../services/monnifyService.cjs');
          const monnifyData = await verifyMonnifyTransaction(req.query.transactionReference);
          if (monnifyData?.paymentReference) {
            reference = monnifyData.paymentReference;
          }
        } catch (_) {}
      }

      console.log('🔔 Monnify callback received for reference:', reference);

      const targetFrontend = (reference && String(reference).startsWith('MNF_'))
        ? 'https://twodawn-staging.vercel.app'
        : resolveFrontendUrl(req);

      if (!reference) {
        console.warn('⚠️ Monnify callback: no reference found in request');
        return res.redirect(`${targetFrontend}/events`);
      }

      const result = await finalizePayment(reference);
      console.log('💰 Monnify payment finalization result:', result.success ? 'SUCCESS' : 'FAILED', result.error || '');

      if (!result.success) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: result.error });
        }
        return res.redirect(`${targetFrontend}/events?payment=failed`);
      }

      const redirectUrl = resolveOrderConfirmationUrl(reference, req);
      console.log('✅ Monnify redirecting to confirmation page:', redirectUrl);
      return res.redirect(redirectUrl);
    } catch (error) {
      console.error('❌ Monnify callback error:', error);
      const targetFrontend = resolveFrontendUrl(req);
      return res.redirect(`${targetFrontend}/events?payment=error`);
    }
  });

  // POST /monnify/webhook - Monnify automated transaction status webhook
  router.post('/monnify/webhook', async (req, res) => {
    try {
      const signature = req.headers['monnify-signature'];
      const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));

      if (!signature) {
        console.warn('⚠️ Monnify webhook: missing monnify-signature header');
        return res.status(401).json({ ok: false, error: 'Missing monnify-signature header' });
      }

      const { verifyMonnifyWebhookSignature } = require('../services/monnifyService.cjs');
      if (!verifyMonnifyWebhookSignature(rawBody, signature)) {
        console.warn('⚠️ Monnify webhook: invalid signature');
        return res.status(400).json({ ok: false, error: 'Invalid signature' });
      }

      const eventData = req.body?.eventData || req.body?.data || req.body || {};
      const eventType = req.body?.eventType;
      const reference = eventData.paymentReference;

      if ((eventType === 'SUCCESSFUL_TRANSACTION' || eventData.paymentStatus === 'PAID') && reference) {
        await finalizePayment(reference);
      }

      return res.status(200).json({ requestSuccessful: true, responseMessage: 'success', responseCode: '0' });
    } catch (error) {
      console.error('Monnify webhook error:', error);
      return res.status(500).json({ ok: false });
    }
  });

  // GET /flutterwave/callback - Flutterwave payment redirect callback
  router.get('/flutterwave/callback', async (req, res) => {
    try {
      const reference = String(req.query.tx_ref || req.query.reference || req.query.trxref || '').trim();
      const transactionId = req.query.transaction_id ? String(req.query.transaction_id).trim() : null;
      const status = String(req.query.status || '').toLowerCase();
      console.log('🔔 Flutterwave callback received:', { reference, transactionId, status });

      const targetFrontend = reference.startsWith('FLW_TEST_')
        ? 'https://twodawn-staging.vercel.app'
        : resolveFrontendUrl(req);

      if (!reference) {
        console.warn('⚠️ Flutterwave callback: missing tx_ref');
        return res.redirect(`${targetFrontend}/events`);
      }

      if (status === 'cancelled') {
        console.log('ℹ️ Flutterwave payment cancelled by buyer:', reference);
        return res.redirect(`${targetFrontend}/events?payment=cancelled`);
      }

      const result = reference.startsWith('PR_')
        ? await finalizeProductPayment(reference, transactionId)
        : await finalizePayment(reference, transactionId);

      console.log('💰 Flutterwave payment finalization result:', result.success ? 'SUCCESS' : 'FAILED', result.error || '');

      if (!result.success) {
        if (isJsonRequest(req)) {
          return res.status(400).json({ ok: false, message: result.error });
        }
        return res.redirect(`${targetFrontend}/events?payment=failed`);
      }

      const redirectUrl = resolveOrderConfirmationUrl(reference, req);
      console.log('✅ Flutterwave redirecting to confirmation page:', redirectUrl);
      return res.redirect(redirectUrl);
    } catch (error) {
      console.error('❌ Flutterwave callback error:', error);
      const refFallback = String(req.query?.tx_ref || req.query?.reference || '');
      const targetFrontend = refFallback.startsWith('FLW_TEST_')
        ? 'https://twodawn-staging.vercel.app'
        : resolveFrontendUrl(req);
      return res.redirect(`${targetFrontend}/events?payment=error`);
    }
  });

  // POST /flutterwave/webhook - Flutterwave webhook (verif-hash verified)
  router.post('/flutterwave/webhook', async (req, res) => {
    try {
      const { verifyFlutterwaveWebhookSignature } = require('../services/flutterwaveService.cjs');
      const check = verifyFlutterwaveWebhookSignature(req);
      if (!check.ok) {
        console.warn(`⚠️ Flutterwave webhook rejected: ${check.error}`);
        return res.status(check.status).json({ ok: false, error: check.error });
      }

      const event = req.body?.event;
      const data = req.body?.data || {};
      const txRef = data.tx_ref || data.txRef || '';
      const transactionId = data.id || null;
      const txStatus = String(data.status || '').toLowerCase();

      if (
        (event === 'charge.completed' || txStatus === 'successful') &&
        txStatus === 'successful' &&
        txRef
      ) {
        if (String(txRef).startsWith('PR_')) {
          await finalizeProductPayment(txRef, transactionId);
        } else {
          await finalizePayment(txRef, transactionId);
        }
      }

      return res.status(200).json({ status: 'ok' });
    } catch (error) {
      console.error('Flutterwave webhook error:', error);
      return res.status(500).json({ ok: false });
    }
  });

  function sanitizePublicOrder(order) {
    if (!order) return order;
    const safe = { ...order };
    if (safe.buyer_phone && String(safe.buyer_phone).length > 4) {
      const p = String(safe.buyer_phone);
      safe.buyer_phone = p.slice(0, 4) + '****' + p.slice(-3);
    }
    delete safe.ip_address;
    delete safe.created_ip;
    return safe;
  }

  // GET /orders/:reference - order lookup
  router.get('/orders/:reference', async (req, res) => {
    try {
      const reference = req.params.reference;

      if (String(reference).startsWith('PR_')) {
        const { findProductOrderByReference } = require('../models/productModel.cjs');
        const order = await findProductOrderByReference(reference);
        if (!order) {
          return res.status(404).json({ ok: false, message: 'Product order not found' });
        }
        return res.json({ ok: true, order: sanitizePublicOrder(order) });
      }

      const order = await findOrderByReference(reference);

      if (!order) {
        return res.status(404).json({ ok: false, message: 'Order not found' });
      }

      return res.json({ ok: true, order: sanitizePublicOrder(order) });
    } catch (error) {
      console.error('Order lookup error:', error);
      return res.status(500).json({ ok: false, message: error.message || 'Failed to lookup order' });
    }
  });

  // GET /tickets/my-tickets - IP-based ticket discovery (7-day window)
  router.get('/tickets/my-tickets', async (req, res) => {
    try {
      await ensureOrdersSchema();
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp = (forwarded ? String(forwarded).split(',')[0].trim() : '') 
        || req.headers['x-real-ip'] 
        || req.ip 
        || req.connection?.remoteAddress 
        || req.socket?.remoteAddress 
        || '';

      const orders = await findOrdersByIp(clientIp, 7);

      return res.json({
        ok: true,
        ip: clientIp,
        days_valid: 7,
        tickets: orders || [],
        warning: 'Tickets are only displayed on this device for 7 days from purchase. Please screenshot your ticket QR code to keep it permanently.',
      });
    } catch (error) {
      console.error('My-tickets error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to find tickets' });
    }
  });

  // POST /tickets/search-refs - Primary device ticket lookup by stored localStorage references
  router.post('/tickets/search-refs', async (req, res) => {
    try {
      await ensureOrdersSchema();
      const { references } = req.body || {};

      if (!Array.isArray(references) || references.length === 0) {
        return res.json({ ok: true, tickets: [] });
      }

      // Fetch each reference — only return paid/used orders within 7 days
      const results = await Promise.all(
        references.slice(0, 20).map(ref => findOrdersBySearch({ reference: String(ref).trim() }, 7))
      );

      // Flatten and deduplicate
      const seen = new Set();
      const tickets = results.flat().filter(t => {
        if (seen.has(t.paystack_reference)) return false;
        seen.add(t.paystack_reference);
        return true;
      });

      return res.json({
        ok: true,
        days_valid: 7,
        tickets,
      });
    } catch (error) {
      console.error('Search-refs error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to find tickets by reference' });
    }
  });

  // POST /tickets/search - Manual ticket discovery by email or reference
  router.post('/tickets/search', async (req, res) => {
    try {
      await ensureOrdersSchema();
      const { email, reference, phone } = req.body || {};

      if (!email && !reference && !phone) {
        return res.status(400).json({ ok: false, message: 'Please enter your email, ticket reference, or phone number.' });
      }

      const orders = await findOrdersBySearch({ email, reference, phone }, 7);

      return res.json({
        ok: true,
        days_valid: 7,
        tickets: orders || [],
        warning: 'Tickets are only displayed for 7 days from purchase. Please screenshot your ticket QR code to keep it permanently.',
      });
    } catch (error) {
      console.error('Ticket search error:', error);
      return res.status(500).json({ ok: false, error: 'Failed to search tickets' });
    }
  });

  // GET /orders/:reference/download - PDF ticket download
  router.get('/orders/:reference/download', async (req, res) => {
    try {
      await ensureOrdersSchema();
      const reference = String(req.params.reference || '').trim();
      const order = await findOrderByReference(reference);

      if (!order || (order.status !== 'paid' && order.status !== 'confirmed' && order.status !== 'used')) {
        return res.status(404).json({ ok: false, message: 'Paid ticket not found' });
      }

      const event = await findEventById(order.event_id);
      if (!event) {
        return res.status(404).json({ ok: false, message: 'Event not found' });
      }

      const { generateTicketPdfBuffer } = require('../services/ticketPdfService.cjs');
      const pdfBuffer = await generateTicketPdfBuffer(order, event);
      const filename = `2DAWN-Ticket-${order.ticket_code || order.paystack_reference}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);
      return res.send(pdfBuffer);
    } catch (error) {
      console.error('Ticket PDF download error:', error);
      return res.status(500).json({ ok: false, message: 'Failed to generate ticket PDF' });
    }
  });

  // POST /test-email - Send test email (for testing email configuration)
  router.post('/test-email', async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ ok: false, message: 'Email address is required' });
      }

      const testOrder = {
        buyer_email: email,
        buyer_name: 'Test User',
        paystack_reference: 'TEST_' + Date.now(),
        quantity: 2,
        amount: 5000,
      };

      const testEvent = {
        title: 'Test Event - Email Verification',
        starts_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        venue: 'Test Venue, Lagos',
      };

      const result = await sendTicketEmail(testOrder, testEvent);
      
      if (result.success) {
        return res.json({ ok: true, message: 'Test email sent successfully', messageId: result.messageId });
      } else {
        return res.status(500).json({ ok: false, message: 'Failed to send test email', error: result.error });
      }
    } catch (error) {
      console.error('Test email error:', error);
      return res.status(500).json({ ok: false, message: 'Test email failed', error: error.message });
    }
  });

  return router;
}

module.exports = {
  createCheckoutRouter,
};
