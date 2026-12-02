const { findEventById } = require('../models/eventModel.cjs');
const {
  createOrder,
  findOrderByReference,
  updateOrderStatusByReference,
  decrementEventCapacity,
  incrementCouponUses,
  countRecentFreeOrders,
  sumPaidQuantityForEvent,
} = require('../models/orderModel.cjs');
const { sendTicketEmail } = require('./emailService.cjs');
const { getOrganizerSubaccountForEvent } = require('./paystackSubaccountService.cjs');
const { initializeMonnifyPayment, verifyMonnifyTransaction } = require('./monnifyService.cjs');
const {
  initializeFlutterwavePayment,
  verifyFlutterwaveTransaction,
  getOrganizerFlutterwaveSubaccountForEvent,
} = require('./flutterwaveService.cjs');
const { query } = require('../db/client.cjs');
const crypto = require('crypto');

// Platform fee constants: 5% + NGN 100 (10000 kobo) per ticket
const FEE_PERCENT = 0.05;
const FEE_FIXED_KOBO = 10000;

function generateReference(provider = 'flutterwave') {
  const token = crypto.randomBytes(8).toString('hex');
  if (provider === 'paystack') return 'PA_' + token;
  if (provider === 'monnify') return `MNF_${Date.now()}_${token.slice(0, 6)}`;
  return 'FLW_' + token;
}

/**
 * Calculates pricing and platform service fee breakdown.
 *
 * Like JMB's ServiceFeeCalculator:
 * - Platform service fee is always 5% + NGN 100 per paid ticket.
 * - If pass_fees_to_buyer is true (attendee bears fee):
 *     buyer pays subtotal + service_fee, organizer nets subtotal.
 * - If pass_fees_to_buyer is false (organizer bears fee):
 *     buyer pays subtotal, organizer nets subtotal - service_fee.
 *     (Edge case: if service_fee >= subtotal, falls back to buyer paying fee so
 *      organizer nets > 0 and Paystack accepts transaction_charge < amount.)
 */
function calculateQuote(event, quantity, selectedTicketType = null) {
  const now = new Date();

  // Base/early-bird unit price or Custom Ticket Type
  let unitPrice = event.price ? Number(event.price) : 0;

  if (selectedTicketType && Array.isArray(event.ticket_types)) {
    for (const type of event.ticket_types) {
      if (type.name && String(type.name).toLowerCase() === String(selectedTicketType).toLowerCase()) {
        unitPrice = type.price ? Number(type.price) : 0;
        break;
      }
    }
  } else if (event.early_bird_price && event.early_bird_ends_at) {
    const earlyBirdEnd = new Date(event.early_bird_ends_at);
    if (now <= earlyBirdEnd) {
      unitPrice = Number(event.early_bird_price);
    }
  }

  const subtotalKobo = Math.round(unitPrice * quantity * 100);

  if (subtotalKobo <= 0) {
    return {
      subtotal_kobo: 0,
      fees_kobo: 0,
      service_fee_kobo: 0,
      organizer_payout_kobo: 0,
      discount_kobo: 0,
      total_kobo: 0,
      unit_price_kobo: 0,
    };
  }

  const perTicketFeeKobo = Math.round(unitPrice * FEE_PERCENT * 100) + FEE_FIXED_KOBO;
  const serviceFeeKobo = Math.max(0, perTicketFeeKobo * quantity);

  // If organizer bears fee but fee >= subtotal, fall back to buyer bearing fee
  const passFeesToBuyer = Boolean(event.pass_fees_to_buyer) || serviceFeeKobo >= subtotalKobo;

  const buyerVisibleFeeKobo = passFeesToBuyer ? serviceFeeKobo : 0;
  const totalKobo = Math.max(0, subtotalKobo + buyerVisibleFeeKobo);
  const organizerPayoutKobo = Math.max(0, totalKobo - serviceFeeKobo);

  return {
    subtotal_kobo: subtotalKobo,
    fees_kobo: buyerVisibleFeeKobo,
    service_fee_kobo: serviceFeeKobo,
    organizer_payout_kobo: organizerPayoutKobo,
    discount_kobo: 0,
    total_kobo: totalKobo,
    unit_price_kobo: Math.round(unitPrice * 100),
  };
}

async function validateCoupon(couponCode, eventId) {
  if (!couponCode) return null;
  return null;
}

async function initializePaystackPayment(order, callbackUrl, event = null) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    throw new Error('Paystack secret key not configured');
  }

  const finalCallbackUrl = callbackUrl || 'https://api.twodawn.com.ng/paystack/callback';

  // Resolve organizer subaccount for split payment (like JMB's PaystackController)
  const resolvedEvent = event || (order.event_id ? await findEventById(order.event_id) : null);
  const subaccount = order.subaccount_code || (await getOrganizerSubaccountForEvent(resolvedEvent));

  const payload = {
    email: order.buyer_email,
    amount: order.amount,
    reference: order.paystack_reference,
    callback_url: finalCallbackUrl,
    currency: 'NGN',
    metadata: {
      event_id: order.event_id,
      order_id: order.id,
      service_fee: order.service_fee || 0,
      organizer_payout: order.organizer_payout || 0,
      buyer_name: order.buyer_name,
      buyer_phone: order.buyer_phone,
      quantity: order.quantity,
      ticket_type: order.ticket_type,
    },
  };

  // Paystack split: 2DAWN takes transaction_charge (service_fee in kobo),
  // organizer's subaccount gets the rest, and bearer='account' means 2DAWN
  // absorbs Paystack's own processing fee (same as JMB).
  const serviceFeeKobo = Number(order.service_fee || 0);
  if (subaccount && order.amount > serviceFeeKobo) {
    payload.subaccount = subaccount;
    payload.transaction_charge = serviceFeeKobo;
    payload.bearer = 'account';
  }

  const response = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok || !data.status) {
    const paystackMessage = data?.message || 'Paystack initialization failed';
    throw new Error(paystackMessage);
  }

  return data.data.authorization_url;
}

async function verifyPaystackTransaction(reference) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    throw new Error('Paystack secret key not configured');
  }

  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${secret}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error('Paystack verification failed');
  }

  return data.data;
}

async function finalizePayment(reference, transactionId = null) {
  const order = await findOrderByReference(reference);
  if (!order) {
    return { success: false, error: 'Order not found' };
  }

  // Idempotency: if already paid, still try to send email in case it failed before
  if (order.status === 'paid' || order.status === 'confirmed') {
    try {
      const event = await findEventById(order.event_id);
      if (event && order.buyer_email) {
        await sendTicketEmail(order, event);
      }
    } catch (_) { /* non-fatal */ }
    return { success: true, order };
  }

  try {
    let transaction;
    const refStr = String(reference || '');
    const provider = String(order.payment_provider || '').toLowerCase();
    const isMonnify = provider === 'monnify' || refStr.startsWith('MNF_') || refStr.startsWith('MNFY');
    const isFlutterwave =
      !isMonnify &&
      (provider === 'flutterwave' || refStr.startsWith('FLW_') || Boolean(transactionId));

    if (isMonnify) {
      const monnifyData = await verifyMonnifyTransaction(reference);
      const isPaid = monnifyData.paymentStatus === 'PAID' || monnifyData.paymentStatus === 'SUCCESS';
      if (!isPaid) {
        await updateOrderStatusByReference(reference, 'failed');
        return { success: false, error: `Monnify verification failed: status=${monnifyData.paymentStatus}` };
      }
      transaction = {
        status: 'success',
        amount: Math.round(Number(monnifyData.amount || 0) * 100),
        currency: monnifyData.currencyCode || 'NGN',
        subaccount: null,
      };
    } else if (isFlutterwave) {
      const flwData = await verifyFlutterwaveTransaction(reference, transactionId);
      const flwStatus = String(flwData.status || '').toLowerCase();
      if (flwStatus !== 'successful') {
        await updateOrderStatusByReference(reference, 'failed');
        return { success: false, error: `Flutterwave verification failed: status=${flwData.status}` };
      }
      if (flwData.tx_ref && String(flwData.tx_ref) !== refStr) {
        await updateOrderStatusByReference(reference, 'failed');
        return { success: false, error: 'Flutterwave transaction reference mismatch' };
      }
      transaction = {
        status: 'success',
        amount: Math.round(Number(flwData.amount || 0) * 100), // Convert Naira to kobo
        currency: flwData.currency || 'NGN',
        subaccount: order.subaccount_code ? { subaccount_code: order.subaccount_code } : null,
      };
    } else {
      transaction = await verifyPaystackTransaction(reference);
    }

    const status = transaction.status;
    const paidAmount = transaction.amount; // in kobo
    const currency = transaction.currency;

    if (status !== 'success' || currency !== 'NGN') {
      await updateOrderStatusByReference(reference, 'failed');
      return { success: false, error: `Payment verification failed: status=${status}, currency=${currency}` };
    }

    if (order.amount > 0 && paidAmount < order.amount * 0.99) {
      console.error(`⚠️ Amount mismatch: expected ${order.amount} kobo, got ${paidAmount} kobo for ${reference}`);
      await updateOrderStatusByReference(reference, 'failed');
      return { success: false, error: 'Payment amount mismatch' };
    }

    const isTestOrder = Boolean(order.is_test || isMonnify || refStr.startsWith('MNF_') || refStr.startsWith('FLW_TEST_'));

    // Only decrement capacity and increment coupon uses for real production orders so staging never impacts live inventory
    if (!isTestOrder) {
      await decrementEventCapacity(order.event_id, order.quantity);

      if (order.coupon_code) {
        await incrementCouponUses(order.coupon_code);
      }
    }

    // Record whether split settlement was used for this transaction
    const hasSplit = Boolean(
      (transaction.subaccount && transaction.subaccount.subaccount_code) ||
      order.used_split
    );
    const subaccountCode =
      (transaction.subaccount && transaction.subaccount.subaccount_code) ||
      order.subaccount_code ||
      null;

    await query(
      `UPDATE orders SET status = 'paid', used_split = ?, subaccount_code = COALESCE(?, subaccount_code), updated_at = datetime('now') WHERE paystack_reference = ?`,
      [hasSplit ? 1 : 0, subaccountCode, reference]
    );

    const updatedOrder = await findOrderByReference(reference);

    // Send ticket email with PDF attachment — wrap in try/catch so a mail failure never blocks payment confirmation
    try {
      const event = await findEventById(order.event_id);
      if (event && updatedOrder.buyer_email) {
        await sendTicketEmail(updatedOrder, event);
        console.log(`✉️ Ticket email with PDF sent for ${updatedOrder.buyer_email} (${reference})`);
      }
    } catch (mailError) {
      console.error(`⚠️ Failed to send ticket email for ${reference}:`, mailError.message);
    }

    return { success: true, order: updatedOrder };
  } catch (error) {
    console.error(`❌ finalizePayment error for ${reference}:`, error.message);
    await updateOrderStatusByReference(reference, 'failed');
    return { success: false, error: error.message };
  }
}

async function finalizeZeroCostOrder(order) {
  try {
    const isTestOrder = Boolean(order.is_test || String(order.paystack_reference).startsWith('MNF_'));

    // Only decrement capacity and increment coupon uses for real production orders so staging never impacts live inventory
    if (!isTestOrder) {
      await decrementEventCapacity(order.event_id, order.quantity);

      if (order.coupon_code) {
        await incrementCouponUses(order.coupon_code);
      }
    }

    const updatedOrder = await updateOrderStatusByReference(order.paystack_reference, 'paid');

    const event = await findEventById(order.event_id);
    if (event) {
      try {
        await sendTicketEmail(updatedOrder, event);
        console.log(`✉️ Ticket email with PDF sent for free order ${updatedOrder.buyer_email} (${order.paystack_reference})`);
      } catch (mailError) {
        console.error(`⚠️ Failed to send ticket email for free order ${order.paystack_reference}:`, mailError.message);
      }
    }

    return { success: true, order: updatedOrder };
  } catch (error) {
    await updateOrderStatusByReference(order.paystack_reference, 'failed');
    return { success: false, error: error.message };
  }
}

module.exports = {
  FEE_PERCENT,
  FEE_FIXED_KOBO,
  generateReference,
  calculateQuote,
  validateCoupon,
  initializePaystackPayment,
  verifyPaystackTransaction,
  initializeMonnifyPayment,
  verifyMonnifyTransaction,
  initializeFlutterwavePayment,
  verifyFlutterwaveTransaction,
  getOrganizerFlutterwaveSubaccountForEvent,
  finalizePayment,
  finalizeZeroCostOrder,
};
