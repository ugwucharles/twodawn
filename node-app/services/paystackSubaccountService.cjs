const { query } = require('../db/client.cjs');
const {
  isFlutterwaveConfigured,
  syncOrganizerFlutterwaveSubaccount,
  getOrganizerFlutterwaveSubaccountForEvent,
  getFlutterwaveNigerianBanks,
  lookupFlutterwaveAccountByNumber,
} = require('./flutterwaveService.cjs');

/**
 * Resolves a Nigerian bank account and creates or updates the organizer's
 * payout subaccount (Flutterwave primary, Paystack legacy fallback).
 *
 * @param {object} user - existing user row from users table
 * @param {object} input - { bank_code, account_number, bank_name }
 * @returns {Promise<{ ok: boolean, error?: string, data?: object }>}
 */
async function syncOrganizerSubaccount(user, { bank_code, account_number, bank_name }) {
  if (isFlutterwaveConfigured() || !process.env.PAYSTACK_SECRET_KEY) {
    return await syncOrganizerFlutterwaveSubaccount(user, { bank_code, account_number, bank_name });
  }
  const bankCode = String(bank_code || '').trim();
  const accountNumber = String(account_number || '').trim();

  if (!bankCode && !accountNumber) {
    return { ok: true, unchanged: true };
  }

  if (!bankCode || !/^\d{10}$/.test(accountNumber)) {
    return { ok: false, error: 'Choose a bank and enter a valid 10-digit account number.' };
  }

  const currentSubaccount = user?.paystack_subaccount_code
    ? String(user.paystack_subaccount_code).trim()
    : '';

  if (
    user &&
    String(user.bank_code || '').trim() === bankCode &&
    String(user.account_number || '').trim() === accountNumber &&
    currentSubaccount
  ) {
    return {
      ok: true,
      unchanged: true,
      data: {
        bank_name: bank_name || user.bank_name,
        bank_code: bankCode,
        account_number: accountNumber,
        account_name: user.account_name,
        paystack_subaccount_code: currentSubaccount,
      },
    };
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const isTestKey = Boolean(secretKey && secretKey.startsWith('sk_test_'));

  try {
    let accountName = '';
    if (secretKey) {
      try {
        const resolveUrl = `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`;
        const resolveRes = await fetch(resolveUrl, {
          headers: { Authorization: `Bearer ${secretKey}` },
        });
        const resolved = await resolveRes.json();
        if (resolved?.status && resolved.data?.account_name) {
          accountName = resolved.data.account_name;
        } else if (!isTestKey) {
          return { ok: false, error: resolved?.message || 'Unable to verify bank account details with Paystack.' };
        }
      } catch (e) {
        if (!isTestKey) throw e;
      }
    }

    if (!accountName) {
      accountName = user?.name || 'Verified Organizer Account';
    }

    const businessName = accountName || user?.name || '2DAWN Organizer';
    let subaccountCode = currentSubaccount;

    if (secretKey) {
      try {
        const payload = {
          business_name: businessName,
          settlement_bank: bankCode,
          account_number: accountNumber,
        };
        const subaccountUrl = currentSubaccount
          ? `https://api.paystack.co/subaccount/${encodeURIComponent(currentSubaccount)}`
          : 'https://api.paystack.co/subaccount';

        const subaccountRes = await fetch(subaccountUrl, {
          method: currentSubaccount ? 'PUT' : 'POST',
          headers: {
            Authorization: `Bearer ${secretKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(
            currentSubaccount ? payload : { ...payload, percentage_charge: 0 }
          ),
        });
        const subResult = await subaccountRes.json();
        if (subResult?.status && subResult.data?.subaccount_code) {
          subaccountCode = subResult.data.subaccount_code;
        } else if (!isTestKey) {
          return { ok: false, error: subResult?.message || 'Paystack rejected these bank details.' };
        }
      } catch (e) {
        if (!isTestKey) throw e;
      }
    }

    if (!subaccountCode) {
      subaccountCode = `SUB_${user.id}_${accountNumber.slice(-4)}`;
    }

    const saved = {
      bank_name: bank_name || user?.bank_name || '',
      bank_code: bankCode,
      account_number: accountNumber,
      account_name: accountName,
      paystack_subaccount_code: subaccountCode,
    };

    await query(
      `UPDATE users
       SET bank_name = ?, bank_code = ?, account_number = ?, account_name = ?, paystack_subaccount_code = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [saved.bank_name, saved.bank_code, saved.account_number, saved.account_name, saved.paystack_subaccount_code, user.id]
    );

    return { ok: true, data: saved };
  } catch (error) {
    console.error('Paystack subaccount sync error:', error);
    return { ok: false, error: 'Could not reach Paystack. Please try again.' };
  }
}

/**
 * Looks up the organizer's Paystack subaccount code for a given event.
 */
async function getOrganizerSubaccountForEvent(event) {
  if (isFlutterwaveConfigured() || !process.env.PAYSTACK_SECRET_KEY) {
    return await getOrganizerFlutterwaveSubaccountForEvent(event);
  }
  if (!event || !event.user_id) return null;

  try {
    const rows = await query(
      `SELECT paystack_subaccount_code FROM users WHERE id = ? LIMIT 1`,
      [event.user_id]
    );
    const code = rows[0]?.paystack_subaccount_code;
    return code && String(code).trim() !== '' ? String(code).trim() : null;
  } catch (err) {
    console.error('Failed to look up organizer subaccount:', err.message);
    return null;
  }
}

const FALLBACK_BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Access Bank (Diamond)', code: '063' },
  { name: 'Ecobank Nigeria', code: '050' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Heritage Bank', code: '030' },
  { name: 'Jaiz Bank', code: '301' },
  { name: 'Keystone Bank', code: '082' },
  { name: 'Kuda Bank', code: '50211' },
  { name: 'Moniepoint MFB', code: '50515' },
  { name: 'OPay Digital Services Limited (PayCom)', code: '999992' },
  { name: 'Optimus Bank', code: '107' },
  { name: 'PalmPay', code: '999991' },
  { name: 'Parallex Bank', code: '104' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Premium Trust Bank', code: '105' },
  { name: 'Providus Bank', code: '101' },
  { name: 'Rubies MFB', code: '125' },
  { name: 'Signature Bank', code: '106' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Standard Chartered Bank', code: '068' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'Suntrust Bank', code: '100' },
  { name: 'TAJ Bank', code: '302' },
  { name: 'Titan Trust Bank', code: '102' },
  { name: 'Union Bank of Nigeria', code: '032' },
  { name: 'United Bank For Africa (UBA)', code: '033' },
  { name: 'Unity Bank', code: '215' },
  { name: 'VFD Microfinance Bank', code: '566' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

let bankCache = {
  banks: null,
  cachedAt: 0,
};

async function getNigerianBankList() {
  if (isFlutterwaveConfigured() || !process.env.PAYSTACK_SECRET_KEY) {
    return await getFlutterwaveNigerianBanks();
  }
  const now = Date.now();
  if (bankCache.banks && bankCache.banks.length > 0 && now - bankCache.cachedAt < 24 * 60 * 60 * 1000) {
    return bankCache.banks;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch('https://api.paystack.co/bank?currency=NGN', {
      headers: process.env.PAYSTACK_SECRET_KEY ? { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } : {},
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const json = await res.json();
    if (json?.status && Array.isArray(json.data) && json.data.length > 0) {
      const mapped = json.data
        .map((b) => ({ name: String(b.name || '').trim(), code: String(b.code || '').trim() }))
        .filter((b) => b.name && b.code)
        .sort((a, b) => a.name.localeCompare(b.name));

      bankCache = { banks: mapped, cachedAt: now };
      return mapped;
    }
  } catch (err) {
    console.warn('Paystack bank list fetch warning, falling back to static list:', err.message);
  }

  return FALLBACK_BANKS;
}

const TOP_BANKS_FOR_LOOKUP = [
  { name: 'OPay Digital Services Limited (PayCom)', code: '999992' },
  { name: 'PalmPay', code: '999991' },
  { name: 'Moniepoint MFB', code: '50515' },
  { name: 'Kuda Bank', code: '50211' },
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

async function lookupAccountByNumber(accountNumber) {
  if (isFlutterwaveConfigured() || !process.env.PAYSTACK_SECRET_KEY) {
    return await lookupFlutterwaveAccountByNumber(accountNumber);
  }
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const cleanNum = String(accountNumber || '').trim();
  if (!secretKey || !/^\d{10}$/.test(cleanNum)) {
    return { ok: false, found: false };
  }

  const batchSize = 4;
  for (let i = 0; i < TOP_BANKS_FOR_LOOKUP.length; i += batchSize) {
    const batch = TOP_BANKS_FOR_LOOKUP.slice(i, i + batchSize);
    const promises = batch.map(async (bank) => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        const url = `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(cleanNum)}&bank_code=${encodeURIComponent(bank.code)}`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${secretKey}` },
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const data = await res.json();
        if (data?.status && data.data?.account_name) {
          return {
            found: true,
            bank_code: bank.code,
            bank_name: bank.name,
            account_name: data.data.account_name,
            account_number: cleanNum,
          };
        }
      } catch (e) {
        // ignore and continue
      }
      return null;
    });

    const results = await Promise.all(promises);
    const match = results.find(Boolean);
    if (match) {
      return { ok: true, ...match };
    }
  }

  return { ok: true, found: false };
}

module.exports = {
  syncOrganizerSubaccount,
  getOrganizerSubaccountForEvent,
  getNigerianBankList,
  lookupAccountByNumber,
};
