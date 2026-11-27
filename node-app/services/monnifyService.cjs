'use strict';

const crypto = require('crypto');

const MONNIFY_API_KEY = process.env.MONNIFY_API_KEY || 'MK_TEST_L69EJ3L90Q';
const MONNIFY_SECRET_KEY = process.env.MONNIFY_SECRET_KEY || 'Y9Z2RT063XF04M784QVLUR0XMPCNFJQY';
const MONNIFY_CONTRACT_CODE = process.env.MONNIFY_CONTRACT_CODE || '3901649031';
const MONNIFY_BASE_URL = (process.env.MONNIFY_BASE_URL || 'https://sandbox.monnify.com').replace(/\/$/, '');

let cachedToken = null;
let tokenExpiresAt = 0;

/**
 * Retrieves a valid Monnify Bearer access token, caching it until expiration.
 */
async function getMonnifyAccessToken() {
  const now = Date.now();
  if (cachedToken && tokenExpiresAt > now + 60000) {
    return cachedToken;
  }

  const authString = Buffer.from(`${MONNIFY_API_KEY}:${MONNIFY_SECRET_KEY}`).toString('base64');
  const response = await fetch(`${MONNIFY_BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authString}`,
      'Content-Type': 'application/json',
    },
  });

  const data = await response.json();
  if (!response.ok || !data.requestSuccessful) {
    throw new Error(data.responseMessage || 'Failed to authenticate with Monnify');
  }

  cachedToken = data.responseBody.accessToken;
  // expiresIn is in seconds
  const expiresInMs = (data.responseBody.expiresIn || 3600) * 1000;
  tokenExpiresAt = now + expiresInMs;
  return cachedToken;
}

/**
 * Initializes a payment transaction on Monnify and returns the checkoutUrl.
 *
 * @param {object} order - 2DAWN order record
 * @param {string} redirectUrl - Callback / redirect URL after payment
 * @param {object} event - Event record
 * @returns {Promise<{ checkoutUrl: string, transactionReference: string, paymentReference: string }>}
 */
async function initializeMonnifyPayment(order, redirectUrl, event) {
  const token = await getMonnifyAccessToken();

  // Convert kobo to Naira for Monnify (Monnify expects amount in Naira, e.g. 5000.00)
  const amountNaira = Number(order.amount || 0) / 100;
  const paymentReference = String(order.paystack_reference || order.reference || `MNF_${Date.now()}`).trim();
  const description = `2DAWN: ${String(event?.title || 'Event Tickets').substring(0, 50)}`;

  const payload = {
    amount: amountNaira,
    customerName: String(order.buyer_name || 'Guest Customer').trim(),
    customerEmail: String(order.buyer_email || 'customer@twodawn.com.ng').trim(),
    paymentReference,
    paymentDescription: description,
    currencyCode: 'NGN',
    contractCode: MONNIFY_CONTRACT_CODE,
    redirectUrl,
    paymentMethods: ['CARD', 'ACCOUNT_TRANSFER'],
  };

  // Optional: add incomeSplitConfig if organizer split is configured with a valid Monnify subaccount
  // (Paystack subaccount codes start with ACCT_ or SUB_ and must not be sent to Monnify)
  const isPaystackSubaccount = String(order.subaccount_code || '').startsWith('ACCT_') || String(order.subaccount_code || '').startsWith('SUB_');
  if (order.subaccount_code && order.used_split && !isPaystackSubaccount) {
    payload.incomeSplitConfig = [
      {
        subAccountCode: order.subaccount_code,
        feePercentage: 0,
        splitPercentage: Math.max(1, Math.min(99, Math.round((order.organizer_payout / order.amount) * 100))),
        feeBearer: false,
      },
    ];
  }

  const response = await fetch(`${MONNIFY_BASE_URL}/api/v1/merchant/transactions/init-transaction`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data.requestSuccessful) {
    throw new Error(data.responseMessage || 'Failed to initialize Monnify transaction');
  }

  return {
    checkoutUrl: data.responseBody.checkoutUrl,
    transactionReference: data.responseBody.transactionReference,
    paymentReference: data.responseBody.paymentReference,
  };
}

/**
 * Queries Monnify for transaction status by payment reference.
 *
 * @param {string} paymentReference - The 2DAWN order payment reference
 * @returns {Promise<object>} Monnify transaction details
 */
async function verifyMonnifyTransaction(paymentReference) {
  const token = await getMonnifyAccessToken();
  const url = `${MONNIFY_BASE_URL}/api/v1/merchant/transactions/query?paymentReference=${encodeURIComponent(paymentReference)}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  const data = await response.json();
  if (!response.ok || !data.requestSuccessful) {
    throw new Error(data.responseMessage || 'Monnify transaction verification failed');
  }

  return data.responseBody;
}

/**
 * Verifies Monnify webhook signature (computed with HMAC-SHA512 of raw body with secret key).
 *
 * @param {Buffer|string} rawBody
 * @param {string} signature - monnify-signature header
 * @returns {boolean}
 */
function verifyMonnifyWebhookSignature(rawBody, signature) {
  if (!signature || !MONNIFY_SECRET_KEY) return false;
  try {
    const computed = crypto
      .createHmac('sha512', MONNIFY_SECRET_KEY)
      .update(rawBody)
      .digest('hex');
    return computed.toLowerCase() === String(signature).toLowerCase();
  } catch (_) {
    return false;
  }
}

/**
 * Creates or updates an organizer subaccount on Monnify for automated revenue splitting.
 *
 * @param {object} params - { bankCode, accountNumber, email, name, splitPercentage }
 * @returns {Promise<string>} subAccountCode
 */
async function createMonnifySubaccount({ bankCode, accountNumber, email, defaultSplitPercentage = 95 }) {
  const token = await getMonnifyAccessToken();

  const payload = {
    currencyCode: 'NGN',
    bankCode: String(bankCode).trim(),
    accountNumber: String(accountNumber).trim(),
    email: String(email).trim(),
    defaultSplitPercentage: Number(defaultSplitPercentage) || 95,
  };

  const response = await fetch(`${MONNIFY_BASE_URL}/api/v1/subaccounts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data.requestSuccessful) {
    throw new Error(data.responseMessage || 'Failed to create Monnify subaccount');
  }

  return data.responseBody.subAccountCode;
}

module.exports = {
  getMonnifyAccessToken,
  initializeMonnifyPayment,
  verifyMonnifyTransaction,
  verifyMonnifyWebhookSignature,
  createMonnifySubaccount,
};
