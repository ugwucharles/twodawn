'use strict';

const { query } = require('../db/client.cjs');
const { ensureUsersSchema } = require('../db/ensureUsersSchema.cjs');

const FLUTTERWAVE_BASE_URL = 'https://api.flutterwave.com/v3';

function getFlutterwaveSecretKey() {
  return String(process.env.FLUTTERWAVE_SECRET_KEY || process.env.FLW_SECRET_KEY || '').trim();
}

function getFlutterwaveWebhookHash() {
  return String(process.env.FLUTTERWAVE_WEBHOOK_HASH || process.env.FLW_SECRET_HASH || '').trim();
}

function isFlutterwaveConfigured() {
  return Boolean(getFlutterwaveSecretKey());
}

function isFlutterwaveTestKey() {
  return getFlutterwaveSecretKey().startsWith('FLWSECK_TEST');
}

function authHeaders() {
  const secret = getFlutterwaveSecretKey();
  if (!secret) {
    throw new Error('Flutterwave secret key is not configured');
  }
  return {
    Authorization: `Bearer ${secret}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Fetches Nigerian banks from Flutterwave v3 API with 24h in-memory cache.
 */
const FALLBACK_BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Ecobank Nigeria', code: '050' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Jaiz Bank', code: '301' },
  { name: 'Keystone Bank', code: '082' },
  { name: 'Kuda Bank', code: '090267' },
  { name: 'Moniepoint MFB', code: '090405' },
  { name: 'OPay Digital Services Limited', code: '100004' },
  { name: 'PalmPay', code: '100033' },
  { name: 'PocketApp', code: '100042' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Providus Bank', code: '101' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Standard Chartered Bank', code: '068' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'Union Bank of Nigeria', code: '032' },
  { name: 'United Bank For Africa (UBA)', code: '033' },
  { name: 'Unity Bank', code: '215' },
  { name: 'VFD Microfinance Bank', code: '090110' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

const LEGACY_PAYSTACK_TO_FLW_BANK_CODE = {
  '999992': '100004', // OPay
  '999991': '100033', // PalmPay
  '50211': '090267',  // Kuda
  '50515': '090405',  // Moniepoint
  '566': '090110',    // VFD MFB
  '063': '044',       // Access Bank (Diamond)
  '51204': '100042',  // PocketApp (Abeg)
  '090531': '100042', // PocketApp legacy code
};

function normalizeFlutterwaveBankCode(bankCode, bankName = '') {
  const code = String(bankCode || '').trim();
  if (LEGACY_PAYSTACK_TO_FLW_BANK_CODE[code]) {
    return LEGACY_PAYSTACK_TO_FLW_BANK_CODE[code];
  }
  const nameLower = String(bankName || '').toLowerCase();
  if (nameLower.includes('opay')) return '100004';
  if (nameLower.includes('palmpay')) return '100033';
  if (nameLower.includes('kuda')) return '090267';
  if (nameLower.includes('moniepoint')) return '090405';
  if (nameLower.includes('vfd')) return '090110';
  if (nameLower.includes('pocket') || nameLower.includes('abeg')) return '100042';
  return code;
}

let bankCache = {
  banks: null,
  cachedAt: 0,
};

async function getFlutterwaveNigerianBanks() {
  const now = Date.now();
  if (bankCache.banks && bankCache.banks.length > 0 && now - bankCache.cachedAt < 24 * 60 * 60 * 1000) {
    return bankCache.banks;
  }

  const secret = getFlutterwaveSecretKey();
  if (!secret) {
    return FALLBACK_BANKS;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${FLUTTERWAVE_BASE_URL}/banks/NG`, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const json = await res.json();
    if (json?.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
      const seen = new Set();
      const mapped = [];
      for (const b of json.data) {
        const name = String(b.name || '').trim();
        const code = String(b.code || '').trim();
        if (!name || !code || seen.has(`${code}:${name}`)) continue;
        seen.add(`${code}:${name}`);
        mapped.push({ name, code });
      }
      mapped.sort((a, b) => a.name.localeCompare(b.name));
      if (mapped.length > 0) {
        bankCache = { banks: mapped, cachedAt: now };
        return mapped;
      }
    }
  } catch (err) {
    console.warn('Flutterwave bank list fetch warning, falling back to static list:', err.message);
  }

  return FALLBACK_BANKS;
}

/**
 * Resolves a Nigerian bank account name via Flutterwave v3 POST /accounts/resolve.
 */
async function resolveFlutterwaveBankAccount(accountNumber, bankCode, bankName = '') {
  const cleanNum = String(accountNumber || '').trim();
  const cleanCode = normalizeFlutterwaveBankCode(bankCode, bankName);
  if (!/^\d{10}$/.test(cleanNum) || !cleanCode) {
    return { ok: false, message: 'A valid 10-digit account number and bank code are required.' };
  }

  const response = await fetch(`${FLUTTERWAVE_BASE_URL}/accounts/resolve`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      account_number: cleanNum,
      account_bank: cleanCode,
    }),
  });

  const data = await response.json();
  if (!response.ok || data?.status !== 'success' || !data?.data?.account_name) {
    return {
      ok: false,
      message: data?.message || 'Unable to verify bank account details with Flutterwave.',
    };
  }

  return {
    ok: true,
    account_name: data.data.account_name,
    account_number: data.data.account_number || cleanNum,
    bank_code: cleanCode,
  };
}

/**
 * Auto-detects bank from a 10-digit account number across popular Nigerian banks via Flutterwave.
 */
const TOP_BANKS_FOR_LOOKUP = [
  { name: 'OPay Digital Services Limited', code: '100004' },
  { name: 'PalmPay', code: '100033' },
  { name: 'Moniepoint MFB', code: '090405' },
  { name: 'Kuda Bank', code: '090267' },
  { name: 'PocketApp', code: '100042' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Access Bank', code: '044' },
  { name: 'Zenith Bank', code: '057' },
  { name: 'United Bank For Africa (UBA)', code: '033' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'Wema Bank', code: '035' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'Fidelity Bank', code: '070' },
];

async function lookupFlutterwaveAccountByNumber(accountNumber) {
  const secret = getFlutterwaveSecretKey();
  const cleanNum = String(accountNumber || '').trim();
  if (!secret || !/^\d{10}$/.test(cleanNum)) {
    return { ok: false, found: false };
  }

  const batchSize = 4;
  for (let i = 0; i < TOP_BANKS_FOR_LOOKUP.length; i += batchSize) {
    const batch = TOP_BANKS_FOR_LOOKUP.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (bank) => {
        try {
          const resolved = await resolveFlutterwaveBankAccount(cleanNum, bank.code);
          if (resolved.ok && resolved.account_name) {
            return {
              found: true,
              bank_code: bank.code,
              bank_name: bank.name,
              account_name: resolved.account_name,
              account_number: cleanNum,
            };
          }
        } catch (_) {}
        return null;
      })
    );

    const match = results.find(Boolean);
    if (match) {
      return { ok: true, ...match };
    }
  }

  return { ok: true, found: false };
}

async function findExistingFlutterwaveSubaccount(accountNumber, bankCode) {
  try {
    const res = await fetch(`${FLUTTERWAVE_BASE_URL}/subaccounts`, {
      method: 'GET',
      headers: authHeaders(),
    });
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    const match = list.find(
      (s) =>
        String(s.account_number || '').trim() === String(accountNumber).trim() &&
        String(s.account_bank || '').trim() === String(bankCode).trim()
    );
    return match?.subaccount_id ? String(match.subaccount_id).trim() : null;
  } catch (_) {
    return null;
  }
}

/**
 * Resolves an organizer's bank account via Flutterwave and creates a Flutterwave subaccount.
 */
async function syncOrganizerFlutterwaveSubaccount(user, { bank_code, account_number, bank_name }) {
  await ensureUsersSchema();

  const rawBankCode = String(bank_code || '').trim();
  const bankCode = normalizeFlutterwaveBankCode(rawBankCode, bank_name || user?.bank_name || '');
  const accountNumber = String(account_number || '').trim();

  if (!bankCode && !accountNumber) {
    return { ok: true, unchanged: true };
  }

  if (!bankCode || !/^\d{10}$/.test(accountNumber)) {
    return { ok: false, error: 'Choose a bank and enter a valid 10-digit account number.' };
  }

  const currentSubaccount = user?.flutterwave_subaccount_id
    ? String(user.flutterwave_subaccount_id).trim()
    : '';

  if (
    user &&
    normalizeFlutterwaveBankCode(user.bank_code, user.bank_name) === bankCode &&
    String(user.account_number || '').trim() === accountNumber &&
    currentSubaccount.startsWith('RS_')
  ) {
    return {
      ok: true,
      unchanged: true,
      data: {
        bank_name: bank_name || user.bank_name,
        bank_code: bankCode,
        account_number: accountNumber,
        account_name: user.account_name,
        flutterwave_subaccount_id: currentSubaccount,
        paystack_subaccount_code: currentSubaccount,
      },
    };
  }

  const secretKey = getFlutterwaveSecretKey();
  const isTest = isFlutterwaveTestKey();

  try {
    let accountName = user?.account_name || '';
    if (secretKey) {
      try {
        const resolved = await resolveFlutterwaveBankAccount(accountNumber, bankCode, bank_name || user?.bank_name || '');
        if (resolved.ok && resolved.account_name) {
          accountName = resolved.account_name;
        } else if (!isTest) {
          return { ok: false, error: resolved.message || 'Unable to verify bank account details with Flutterwave.' };
        }
      } catch (e) {
        if (!isTest) throw e;
      }
    }

    if (!accountName) {
      accountName = user?.name || 'Verified Organizer Account';
    }

    const businessName = accountName || user?.name || '2DAWN Organizer';
    const businessEmail = String(user?.email || `organizer${user?.id || ''}@twodawn.com.ng`).trim();
    const businessMobile = String(user?.whatsapp_number || '08000000000').replace(/[^\d+]/g, '').slice(0, 15) || '08000000000';

    let subaccountId = currentSubaccount.startsWith('RS_') ? currentSubaccount : '';

    if (secretKey && !subaccountId) {
      subaccountId = (await findExistingFlutterwaveSubaccount(accountNumber, bankCode)) || '';
    }

    if (secretKey && !subaccountId) {
      try {
        const payload = {
          account_bank: bankCode,
          account_number: accountNumber,
          business_name: businessName,
          business_email: businessEmail,
          business_contact: businessName,
          business_contact_mobile: businessMobile,
          business_mobile: businessMobile,
          country: 'NG',
          split_type: 'percentage',
          split_value: 0.05,
        };

        const subRes = await fetch(`${FLUTTERWAVE_BASE_URL}/subaccounts`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        const subJson = await subRes.json();

        if (subRes.ok && subJson?.status === 'success' && subJson?.data?.subaccount_id) {
          subaccountId = subJson.data.subaccount_id;
        } else {
          // Check if Flutterwave rejected due to an existing subaccount
          const existingId = await findExistingFlutterwaveSubaccount(accountNumber, bankCode);
          if (existingId) {
            subaccountId = existingId;
          } else if (!isTest) {
            return {
              ok: false,
              error: subJson?.message || 'Flutterwave rejected these bank details.',
            };
          }
        }
      } catch (e) {
        if (!isTest) throw e;
      }
    }

    const saved = {
      bank_name: bank_name || user?.bank_name || '',
      bank_code: bankCode,
      account_number: accountNumber,
      account_name: accountName,
      flutterwave_subaccount_id: subaccountId || null,
      paystack_subaccount_code: subaccountId || user?.paystack_subaccount_code || null,
    };

    await query(
      `UPDATE users
       SET bank_name = ?,
           bank_code = ?,
           account_number = ?,
           account_name = ?,
           flutterwave_subaccount_id = ?,
           paystack_subaccount_code = COALESCE(?, paystack_subaccount_code),
           updated_at = datetime('now')
       WHERE id = ?`,
      [
        saved.bank_name,
        saved.bank_code,
        saved.account_number,
        saved.account_name,
        saved.flutterwave_subaccount_id,
        saved.flutterwave_subaccount_id,
        user.id,
      ]
    );

    return { ok: true, data: saved };
  } catch (error) {
    console.error('Flutterwave subaccount sync error:', error);
    return { ok: false, error: 'Could not reach Flutterwave. Please try again.' };
  }
}

/**
 * Looks up (or lazily creates from saved bank details) the organizer's Flutterwave subaccount ID (RS_...)
 * for split settlement on checkout.
 */
/**
 * Split kill switch (env-driven, no DB changes needed):
 * - FLW_SPLIT_DISABLED=1                 -> disable split for ALL events
 * - FLW_SPLIT_DISABLED_EVENT_IDS=22,23   -> disable split for specific events
 * - FLW_SPLIT_DISABLED_USER_IDS=5,9      -> disable split for specific organizers
 * When disabled, the full payment settles into 2DAWN's main wallet for manual payout.
 */
function parseIdList(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function isSplitDisabledForEvent(event) {
  const globalFlag = String(process.env.FLW_SPLIT_DISABLED || '').trim().toLowerCase();
  if (globalFlag === '1' || globalFlag === 'true') return true;
  const eventId = event?.id != null ? String(event.id) : '';
  const userId = event?.user_id != null ? String(event.user_id) : '';
  if (eventId && parseIdList(process.env.FLW_SPLIT_DISABLED_EVENT_IDS).includes(eventId)) return true;
  if (userId && parseIdList(process.env.FLW_SPLIT_DISABLED_USER_IDS).includes(userId)) return true;
  return false;
}

async function getOrganizerFlutterwaveSubaccountForEvent(event) {
  if (!event || !event.user_id) return null;

  if (isSplitDisabledForEvent(event)) {
    console.log(`⏸️ Flutterwave split disabled for event #${event.id} (organizer #${event.user_id}) — settling to 2DAWN wallet`);
    return null;
  }

  // Never mix Live subaccounts into Sandbox/Test mode or write Sandbox subaccounts into shared DB
  if (isFlutterwaveTestKey()) {
    return null;
  }

  try {
    await ensureUsersSchema();
    const rows = await query(
      `SELECT id, name, email, whatsapp_number, bank_name, bank_code, account_number, account_name, flutterwave_subaccount_id
       FROM users WHERE id = ? LIMIT 1`,
      [event.user_id]
    );
    const user = rows[0];
    if (!user) return null;

    const existing = String(user.flutterwave_subaccount_id || '').trim();
    if (existing.startsWith('RS_')) {
      return existing;
    }

    // Lazy migration: if organizer already saved bank details previously (e.g. under Paystack),
    // automatically create their Flutterwave subaccount now so split payouts continue seamlessly.
    if (user.bank_code && user.account_number && isFlutterwaveConfigured()) {
      try {
        const synced = await syncOrganizerFlutterwaveSubaccount(user, {
          bank_code: user.bank_code,
          account_number: user.account_number,
          bank_name: user.bank_name,
        });
        if (synced.ok && synced.data?.flutterwave_subaccount_id?.startsWith('RS_')) {
          return synced.data.flutterwave_subaccount_id;
        }
      } catch (lazyErr) {
        console.warn(`⚠️ Lazy Flutterwave subaccount creation skipped for user #${user.id}:`, lazyErr.message);
      }
    }

    return null;
  } catch (err) {
    console.error('Failed to look up organizer Flutterwave subaccount:', err.message);
    return null;
  }
}

/**
 * Initializes a Flutterwave v3 Standard hosted payment for an event ticket order.
 * Returns the hosted checkout URL (data.link).
 */
async function initializeFlutterwavePayment(order, redirectUrl, event = null) {
  const finalRedirectUrl = redirectUrl || 'https://api.twodawn.com.ng/flutterwave/callback';
  const amountNaira = Number((Number(order.amount || 0) / 100).toFixed(2));
  const serviceFeeNaira = Number((Number(order.service_fee || 0) / 100).toFixed(2));
  const organizerPayoutNaira = Number((Number(order.organizer_payout || 0) / 100).toFixed(2));

  const txRef = String(order.paystack_reference || order.reference || `FLW_${Date.now()}`).trim();
  const description = event?.title
    ? `Tickets for ${String(event.title).substring(0, 80)}`
    : '2DAWN Event Tickets';

  const payload = {
    tx_ref: txRef,
    amount: amountNaira,
    currency: 'NGN',
    redirect_url: finalRedirectUrl,
    payment_options: 'banktransfer,card,ussd',
    customer: {
      email: String(order.buyer_email || 'customer@twodawn.com.ng').trim(),
      phonenumber: String(order.buyer_phone || '').trim() || undefined,
      name: String(order.buyer_name || 'Guest Customer').trim(),
    },
    customizations: {
      title: '2DAWN',
      description,
      logo: 'https://twodawn.com.ng/logo-light-bg.jpg',
    },
    meta: {
      event_id: order.event_id,
      order_id: order.id,
      service_fee: order.service_fee || 0,
      organizer_payout: order.organizer_payout || 0,
      quantity: order.quantity || 1,
      ticket_type: order.ticket_type || 'Standard',
    },
  };

  // Attach organizer subaccount split in Live mode only:
  // Using flat_subaccount gives the organizer their exact net payout (organizerPayoutNaira),
  // while 2DAWN receives the remaining platform service fee and absorbs Flutterwave's fee.
  const splitDisabled = isSplitDisabledForEvent(event);
  let subaccountId = isFlutterwaveTestKey() || splitDisabled ? '' : String(order.subaccount_code || '').trim();
  if (!isFlutterwaveTestKey() && !splitDisabled && !subaccountId.startsWith('RS_')) {
    subaccountId = (await getOrganizerFlutterwaveSubaccountForEvent(event)) || '';
  }

  const canSplit =
    !isFlutterwaveTestKey() &&
    subaccountId.startsWith('RS_') &&
    organizerPayoutNaira > 0 &&
    organizerPayoutNaira < amountNaira &&
    serviceFeeNaira > 0;

  if (canSplit) {
    payload.subaccounts = [
      {
        id: subaccountId,
        transaction_charge_type: 'flat_subaccount',
        transaction_charge: organizerPayoutNaira,
      },
    ];
  }

  const response = await fetch(`${FLUTTERWAVE_BASE_URL}/payments`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || data?.status !== 'success' || !data?.data?.link) {
    const fieldError = Array.isArray(data?.errors) && data.errors.length > 0
      ? data.errors.map((e) => e?.message).filter(Boolean).join('; ')
      : '';
    throw new Error(fieldError || data?.message || 'Flutterwave payment initialization failed');
  }

  return {
    checkoutUrl: data.data.link,
    txRef,
    usedSplit: canSplit,
    subaccountId: canSplit ? subaccountId : null,
  };
}

/**
 * Initializes a Flutterwave v3 Standard hosted payment for a 2DAWN Shop product order.
 */
async function initializeFlutterwaveProductPayment(order, redirectUrl, product = null) {
  const finalRedirectUrl = redirectUrl || 'https://api.twodawn.com.ng/flutterwave/callback';
  const amountNaira = Number((Number(order.amount || 0) / 100).toFixed(2));
  const txRef = String(order.paystack_reference || order.reference).trim();

  const payload = {
    tx_ref: txRef,
    amount: amountNaira,
    currency: 'NGN',
    redirect_url: finalRedirectUrl,
    payment_options: 'banktransfer,card,ussd',
    customer: {
      email: String(order.buyer_email || 'customer@twodawn.com.ng').trim(),
      phonenumber: String(order.buyer_phone || '').trim() || undefined,
      name: String(order.buyer_name || 'Guest Customer').trim(),
    },
    customizations: {
      title: '2DAWN Shop',
      description: product?.title ? `Order: ${String(product.title).substring(0, 80)}` : '2DAWN Shop Order',
      logo: 'https://twodawn.com.ng/logo-light-bg.jpg',
    },
    meta: {
      product_order_id: order.id,
      product_id: product?.id || null,
      order_type: 'product',
    },
  };

  const response = await fetch(`${FLUTTERWAVE_BASE_URL}/payments`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || data?.status !== 'success' || !data?.data?.link) {
    const fieldError = Array.isArray(data?.errors) && data.errors.length > 0
      ? data.errors.map((e) => e?.message).filter(Boolean).join('; ')
      : '';
    throw new Error(fieldError || data?.message || 'Unable to start Flutterwave payment');
  }

  return {
    checkoutUrl: data.data.link,
    txRef,
  };
}

/**
 * Verifies a Flutterwave transaction by transaction_id (preferred when available) or tx_ref.
 */
async function verifyFlutterwaveTransaction(reference, transactionId = null) {
  const url = transactionId
    ? `${FLUTTERWAVE_BASE_URL}/transactions/${encodeURIComponent(String(transactionId))}/verify`
    : `${FLUTTERWAVE_BASE_URL}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(String(reference))}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: authHeaders(),
  });

  const data = await response.json();
  if (!response.ok || data?.status !== 'success' || !data?.data) {
    throw new Error(data?.message || 'Flutterwave verification failed');
  }

  return data.data;
}

/**
 * Verifies Flutterwave webhook authenticity via the verif-hash header.
 */
function verifyFlutterwaveWebhookSignature(req) {
  const secretHash = getFlutterwaveWebhookHash();
  const signature = req.headers['verif-hash'];

  if (!secretHash) {
    console.error('⚠️ Flutterwave webhook: FLUTTERWAVE_WEBHOOK_HASH / FLW_SECRET_HASH is not configured');
    return { ok: false, status: 500, error: 'Webhook hash not configured' };
  }

  if (!signature) {
    return { ok: false, status: 401, error: 'Missing verif-hash header' };
  }

  if (String(signature) !== secretHash) {
    return { ok: false, status: 401, error: 'Invalid verif-hash signature' };
  }

  return { ok: true };
}

/**
 * Initiates a Nigerian bank payout transfer via Flutterwave v3 POST /transfers.
 */
async function initiateFlutterwaveTransfer({ account_bank, account_number, amountNaira, narration, reference }) {
  const response = await fetch(`${FLUTTERWAVE_BASE_URL}/transfers`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      account_bank: String(account_bank).trim(),
      account_number: String(account_number).trim(),
      amount: Number(amountNaira),
      currency: 'NGN',
      narration: narration || '2DAWN Organizer Payout',
      reference: reference || `2DAWN_PAYOUT_${Date.now()}`,
      debit_currency: 'NGN',
    }),
  });

  const data = await response.json();
  if (!response.ok || data?.status !== 'success') {
    throw new Error(data?.message || 'Flutterwave transfer failed');
  }

  return data.data;
}

/**
 * Checks NGN wallet balance on Flutterwave.
 */
async function getFlutterwaveBalance() {
  const response = await fetch(`${FLUTTERWAVE_BASE_URL}/balances/NGN`, {
    method: 'GET',
    headers: authHeaders(),
  });
  return await response.json();
}

/**
 * Fetches recent payout transfers from Flutterwave.
 */
async function getFlutterwaveTransfers(page = 1) {
  const response = await fetch(`${FLUTTERWAVE_BASE_URL}/transfers?page=${encodeURIComponent(String(page))}`, {
    method: 'GET',
    headers: authHeaders(),
  });
  return await response.json();
}

module.exports = {
  getFlutterwaveSecretKey,
  getFlutterwaveWebhookHash,
  isFlutterwaveConfigured,
  isFlutterwaveTestKey,
  normalizeFlutterwaveBankCode,
  getFlutterwaveNigerianBanks,
  resolveFlutterwaveBankAccount,
  lookupFlutterwaveAccountByNumber,
  syncOrganizerFlutterwaveSubaccount,
  getOrganizerFlutterwaveSubaccountForEvent,
  isSplitDisabledForEvent,
  initializeFlutterwavePayment,
  initializeFlutterwaveProductPayment,
  verifyFlutterwaveTransaction,
  verifyFlutterwaveWebhookSignature,
  initiateFlutterwaveTransfer,
  getFlutterwaveBalance,
  getFlutterwaveTransfers,
};
