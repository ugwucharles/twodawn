import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Landmark, Loader2, ShieldCheck, Lock, CheckCircle, AlertCircle } from 'lucide-react';

const DEFAULT_BANKS = [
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

function OrganizerWallet() {
  const [wallet, setWallet] = useState({
    balance: 0,
    split_settled: 0,
    net_earnings: 0,
    total_revenue: 0,
    total_service_fees: 0,
  });
  const [payoutAccount, setPayoutAccount] = useState({
    bank_name: '',
    bank_code: '',
    account_number: '',
    account_name: '',
    paystack_subaccount_code: '',
    payout_locked: false,
  });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banks, setBanks] = useState(DEFAULT_BANKS);
  const [bankForm, setBankForm] = useState({
    bank_name: '',
    bank_code: '',
    account_number: '',
    account_name: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [resolvingAccount, setResolvingAccount] = useState(false);
  const [resolveError, setResolveError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    fetchWalletData();
    fetchBankList();
  }, []);

  const fetchWalletData = async () => {
    try {
      const response = await api.get('/organizer/wallet');
      setWallet(response.data.wallet || {});
      const pa = response.data.payout_account || {};
      setPayoutAccount(pa);
      setBankForm({
        bank_name: pa.bank_name || '',
        bank_code: pa.bank_code || '',
        account_number: pa.account_number || '',
        account_name: pa.account_name || '',
      });
      setTransactions(response.data.transactions || []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load wallet data', err);
      setLoading(false);
    }
  };

  const fetchBankList = async () => {
    try {
      const response = await api.get('/organizer/bank/list');
      if (response.data?.banks && response.data.banks.length > 0) {
        setBanks(response.data.banks);
      }
    } catch (err) {
      console.error('Failed to load bank list, using default banks', err);
    }
  };

  const resolveAccount = async (accountNum, bankCode) => {
    if (!accountNum || accountNum.length !== 10 || !bankCode) return;
    setResolvingAccount(true);
    setResolveError('');
    try {
      const response = await api.get(`/organizer/bank/resolve?account_number=${accountNum}&bank_code=${bankCode}`);
      if (response.data.ok) {
        setBankForm(prev => ({
          ...prev,
          account_name: response.data.account_name,
        }));
      } else {
        setResolveError('Could not verify account name');
        setBankForm(prev => ({ ...prev, account_name: '' }));
      }
    } catch (err) {
      console.error('Failed to resolve bank account', err);
      setResolveError(err.response?.data?.message || 'Could not verify account name');
      setBankForm(prev => ({ ...prev, account_name: '' }));
    } finally {
      setResolvingAccount(false);
    }
  };

  const handleBankChange = (e) => {
    if (payoutAccount.payout_locked) return;
    const code = e.target.value;
    const selectedBank = banks.find(b => b.code === code);
    const bankName = selectedBank ? selectedBank.name : '';
    setBankForm(prev => {
      const updated = { ...prev, bank_code: code, bank_name: bankName, account_name: '' };
      if (prev.account_number.length === 10 && code) {
        resolveAccount(prev.account_number, code);
      }
      return updated;
    });
  };

  const handleAccountNumberChange = (e) => {
    if (payoutAccount.payout_locked) return;
    const val = e.target.value.replace(/\D/g, '').substring(0, 10);
    setBankForm(prev => {
      const updated = { ...prev, account_number: val, account_name: '' };
      if (val.length === 10 && prev.bank_code) {
        resolveAccount(val, prev.bank_code);
      }
      return updated;
    });
  };

  const handleSaveSplitAccount = async (e) => {
    e.preventDefault();
    if (payoutAccount.payout_locked) return;
    if (!bankForm.account_name) {
      setErrorMessage('Please enter a valid 10-digit account number so Paystack can verify your account name.');
      return;
    }
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await api.patch('/organizer/settings', {
        bank_code: bankForm.bank_code,
        bank_name: bankForm.bank_name,
        account_number: bankForm.account_number,
      });
      setSuccessMessage('Paystack Split payout account linked! All future ticket purchases will settle directly to your bank account.');
      await fetchWalletData();
      setTimeout(() => setSuccessMessage(''), 6000);
    } catch (err) {
      console.error('Failed to link payout account', err);
      setErrorMessage(err.response?.data?.message || 'Failed to link payout account with Paystack.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading payouts &amp; transactions...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Payouts &amp; Split Settlement</h1>
        <p className="text-gray-500 mt-1 font-medium">
          Ticket sales are split automatically at checkout via Paystack and sent directly to your bank account — no manual withdrawal requests needed.
        </p>
      </div>

      {successMessage && (
        <div className="mb-8 flex items-center gap-3 p-5 bg-green-50 text-green-700 rounded-2xl text-sm border border-green-200 font-medium">
          <CheckCircle className="w-5 h-5 shrink-0" />
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="mb-8 flex items-center gap-3 p-5 bg-red-50 text-red-700 rounded-2xl text-sm border border-red-200 font-medium">
          <AlertCircle className="w-5 h-5 shrink-0" />
          {errorMessage}
        </div>
      )}

      {/* Current Balance Card Only */}
      <div className="mb-10">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-purple-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-2">Current Balance</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-gray-900">₦</span>
              <p className="text-4xl font-black text-gray-900">
                {(wallet.balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <p className="text-xs text-gray-400 mt-3 font-medium">
              After 2DAWN fees (7% + ₦150/ticket) — ticket sales settle directly to your bank account via Paystack Split; this balance only holds funds on days Paystack does not credit immediately (such as weekends).
            </p>
          </div>
          <div className="shrink-0">
            {payoutAccount.paystack_subaccount_code ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                <ShieldCheck className="w-4 h-4" />
                Active Direct Split ({payoutAccount.paystack_subaccount_code})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                Split Account Setup Required Below
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Paystack Split Bank Account Card */}
      {(() => {
        const isAccountSet = Boolean(
          payoutAccount.payout_locked ||
          payoutAccount.paystack_subaccount_code ||
          (payoutAccount.account_number && (payoutAccount.bank_name || payoutAccount.bank_code))
        );

        return (
          <div className="bg-white rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-purple-200 mb-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-purple-600" />
                  Paystack Split Settlement Account
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {isAccountSet
                    ? 'Your payout bank account is linked and verified. All ticket earnings settle directly to this account via Paystack Split.'
                    : 'Enter your bank account once to create your Paystack Split subaccount. Once saved, only a 2DAWN administrator can modify it.'}
                </p>
              </div>
              {isAccountSet && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 shrink-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Active &amp; Verified
                </span>
              )}
            </div>

            {isAccountSet ? (
              /* Clean Read-Only Display - No Select Box, No Input Boxes */
              <div className="bg-gray-50/80 rounded-2xl p-6 border border-gray-100">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Bank Name</p>
                    <p className="text-base font-black text-gray-900">
                      {payoutAccount.bank_name || bankForm.bank_name || 'Bank'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Account Number</p>
                    <p className="text-base font-black font-mono text-gray-900 tracking-wider">
                      {payoutAccount.account_number || bankForm.account_number}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Account Name</p>
                    <p className="text-base font-black text-gray-900 flex items-center gap-1.5">
                      <span>{payoutAccount.account_name || bankForm.account_name || 'Verified Account'}</span>
                      <CheckCircle className="w-4 h-4 text-emerald-600 inline shrink-0" />
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-500 font-medium">
                  <div className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>Account locked for security. To update your payout bank, please contact a 2DAWN administrator.</span>
                  </div>
                  {payoutAccount.paystack_subaccount_code && (
                    <span className="font-mono text-gray-600 bg-white px-2.5 py-1 rounded-md border border-gray-200 shrink-0">
                      Subaccount: {payoutAccount.paystack_subaccount_code}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* Initial Setup Form */
              <form onSubmit={handleSaveSplitAccount}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Bank Name</label>
                    <select
                      value={bankForm.bank_code}
                      onChange={handleBankChange}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all text-sm bg-white"
                      required
                    >
                      <option value="">-- Choose Bank --</option>
                      {banks.map((b, i) => (
                        <option key={`${b.code}-${i}`} value={b.code}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Account Number (10 Digits)</label>
                    <input
                      type="text"
                      pattern="[0-9]{10}"
                      value={bankForm.account_number}
                      onChange={handleAccountNumberChange}
                      disabled={!bankForm.bank_code}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all"
                      placeholder="e.g. 0123456789"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-sm font-bold text-gray-700">Verified Account Name</label>
                      {resolvingAccount && (
                        <span className="flex items-center text-xs text-purple-600 font-medium">
                          <Loader2 className="w-3 h-3 animate-spin mr-1" />
                          Verifying...
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={bankForm.account_name}
                      className={`w-full px-4 py-3 rounded-xl border transition-all text-sm font-semibold bg-gray-50 text-gray-700 cursor-not-allowed ${
                        resolveError ? 'border-red-200' : 'border-gray-200'
                      }`}
                      placeholder={resolvingAccount ? 'Verifying...' : 'Auto-verified by Paystack'}
                      disabled
                      required
                    />
                    {resolveError && (
                      <p className="text-xs text-red-500 mt-1 font-semibold">{resolveError}</p>
                    )}
                    {bankForm.account_name && !resolvingAccount && (
                      <p className="text-xs text-emerald-600 mt-1 font-semibold">✓ Verified by Paystack</p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || resolvingAccount || !bankForm.account_name}
                  className="mt-6 px-8 py-3 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-2xl shadow-lg shadow-purple-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Linking Paystack Subaccount...' : 'Save & Activate Split Account'}
                </button>
              </form>
            )}
          </div>
        );
      })()}

      {/* Ticket Sales & Split Transactions Table */}
      <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-purple-200 overflow-hidden">
        <div className="p-8 border-b border-gray-50">
          <h2 className="text-xl font-black text-gray-900">Ticket Transactions &amp; Split Payouts</h2>
          <p className="text-xs text-gray-500 mt-1">Every paid ticket order and the net amount settled to your account</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[11px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">
                <th className="px-6 py-5">Date</th>
                <th className="px-6 py-5">Reference</th>
                <th className="px-6 py-5">Event &amp; Buyer</th>
                <th className="px-6 py-5">Gross Paid</th>
                <th className="px-6 py-5">2DAWN Fee</th>
                <th className="px-6 py-5">Your Net Payout</th>
                <th className="px-6 py-5">Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {transactions.length > 0 ? (
                transactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-5 text-xs font-semibold text-gray-500 whitespace-nowrap">
                      {txn.created_at ? new Date(txn.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}
                    </td>
                    <td className="px-6 py-5 text-xs font-mono font-bold text-gray-700">
                      {txn.paystack_reference}
                    </td>
                    <td className="px-6 py-5">
                      <div className="text-sm font-black text-gray-900">{txn.event_title || 'Event'}</div>
                      <div className="text-xs text-gray-400 font-medium">{txn.buyer_name} ({txn.quantity}x)</div>
                    </td>
                    <td className="px-6 py-5 text-sm font-bold text-gray-900">
                      ₦{((txn.amount || 0) / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-5 text-xs font-semibold text-gray-500">
                      ₦{((txn.service_fee || 0) / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-5 text-sm font-black text-emerald-600">
                      ₦{((txn.organizer_payout || 0) / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-5">
                      {txn.used_split ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          Direct Split
                        </span>
                      ) : Number(txn.amount || 0) <= 0 ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600">
                          Free Ticket
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                          Paid
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-8 py-20 text-center text-gray-400 font-medium italic">
                    No ticket transactions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .animate-fade-in { animation: fadeIn 0.8s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}

export default OrganizerWallet;
