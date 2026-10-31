const { query } = require('../db/client.cjs');

/**
 * Resolves a Nigerian bank account via Paystack and creates or updates
 * the organizer's Paystack subaccount (like JMB's resolveBankChange).
 *
 * @param {object} user - existing user row from users table
 * @param {object} input - { bank_code, account_number, bank_name }
 * @returns {Promise<{ ok: boolean, error?: string, data?: object }>}
 */
async function syncOrganizerSubaccount(user, { bank_code, account_number, bank_name }) {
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
  if (!secretKey) {
    return { ok: false, error: 'Paystack secret key is not configured.' };
  }

  try {
    // 1. Resolve account name directly from Paystack (never trust form input)
    const resolveUrl = `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`;
    const resolveRes = await fetch(resolveUrl, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const resolved = await resolveRes.json();

    if (!resolveRes.ok || !resolved?.status) {
      return { ok: false, error: resolved?.message || 'Unable to verify bank account details with Paystack.' };
    }

    const accountName = resolved.data?.account_name || '';
    const businessName = accountName || user?.name || '2DAWN Organizer';

    // 2. Create or update Paystack subaccount in place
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

    if (!subaccountRes.ok || !subResult?.status) {
      console.error('Paystack subaccount save failed:', { user_id: user?.id, response: subResult });
      return { ok: false, error: subResult?.message || 'Paystack rejected these bank details.' };
    }

    const subaccountCode = subResult.data?.subaccount_code || currentSubaccount;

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

module.exports = {
  syncOrganizerSubaccount,
  getOrganizerSubaccountForEvent,
};
