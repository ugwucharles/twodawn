import { useState, useEffect } from 'react';
import api from '../../services/api';
import { 
  X, 
  Copy, 
  Check, 
  Mail, 
  Send, 
  Loader2, 
  AlertCircle, 
  Calendar, 
  MapPin, 
  User, 
  Phone, 
  Ticket, 
  DollarSign, 
  CreditCard 
} from 'lucide-react';

function BookingDetailModal({ orderId, onClose, onUpdated }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [customEmail, setCustomEmail] = useState('');
  const [showCustomEmailInput, setShowCustomEmailInput] = useState(false);

  useEffect(() => {
    if (!orderId) return;

    let cancelled = false;
    setLoading(true);
    setError('');
    setResendMsg(null);

    api.get(`/ucc/orders/${encodeURIComponent(orderId)}`)
      .then((res) => {
        if (cancelled) return;
        if (res.data?.ok && res.data?.order) {
          setOrder(res.data.order);
        } else {
          setError(res.data?.error || 'Order details not found');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Failed to load order');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  // Lock background scroll and listen to Escape key
  useEffect(() => {
    if (!orderId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [orderId, onClose]);

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleResendEmail = async () => {
    if (!order) return;
    setResending(true);
    setResendMsg(null);

    const identifier = order.paystack_reference || order.id;
    const payload = customEmail.trim() ? { preview_email: customEmail.trim() } : {};

    try {
      const res = await api.post(`/ucc/orders/${encodeURIComponent(identifier)}/resend-email`, payload);
      if (res.data?.ok) {
        setResendMsg({
          type: 'success',
          text: res.data.message || 'Ticket email resent successfully!',
        });
        if (onUpdated) onUpdated();
      } else {
        setResendMsg({
          type: 'error',
          text: res.data?.error || 'Failed to send ticket email',
        });
      }
    } catch (err) {
      setResendMsg({
        type: 'error',
        text: err.response?.data?.error || err.message || 'Error sending email',
      });
    } finally {
      setResending(false);
    }
  };

  if (!orderId) return null;

  const isPaid = order?.status === 'paid' || order?.status === 'used';
  const effectiveStatus = order?.display_status || (isPaid ? 'paid' : 'failed');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="Order Details"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm touch-none transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Panel */}
      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] flex flex-col bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
              Order Details
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <h2 className="font-mono text-base sm:text-lg font-bold text-white truncate">
                {order?.paystack_reference || (loading ? 'Loading...' : `Order #${orderId}`)}
              </h2>
              {order && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                    isPaid
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                  }`}
                >
                  {effectiveStatus}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white hover:border-zinc-700 flex items-center justify-center shrink-0 transition"
            title="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
              <p className="font-mono text-xs text-zinc-500">Loading order details...</p>
            </div>
          ) : error || !order ? (
            <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold text-center">
              {error || 'Order could not be loaded.'}
            </div>
          ) : (
            <>
              {/* Notification Banner */}
              {resendMsg && (
                <div
                  className={`p-3.5 rounded-2xl text-xs font-medium border flex items-center gap-2 ${
                    resendMsg.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {resendMsg.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  )}
                  <span>{resendMsg.text}</span>
                </div>
              )}

              {/* Buyer & Event Overview Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Buyer Card */}
                <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-2.5">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400">
                    Buyer Information
                  </p>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Name</span>
                    <span className="text-sm font-bold text-white">
                      {order.buyer_name || 'Guest Buyer'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Email</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-300 font-mono truncate">
                        {order.buyer_email || 'No email provided'}
                      </span>
                      {order.buyer_email && (
                        <button
                          type="button"
                          onClick={() => handleCopy(order.buyer_email, 'email')}
                          className="text-zinc-500 hover:text-white transition p-0.5"
                          title="Copy email"
                        >
                          {copiedField === 'email' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                  </div>
                  {order.buyer_phone && (
                    <div>
                      <span className="text-[11px] text-zinc-500 block">Phone</span>
                      <span className="text-xs text-zinc-300 font-mono">
                        {order.buyer_phone}
                      </span>
                    </div>
                  )}
                </div>

                {/* Event Card */}
                <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-2.5">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400">
                    Event Details
                  </p>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Event Title</span>
                    <span className="text-sm font-bold text-white line-clamp-1">
                      {order.event_title || `Event #${order.event_id}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Venue</span>
                    <span className="text-xs text-zinc-300 line-clamp-1">
                      📍 {order.event_venue || 'Venue TBA'}
                    </span>
                  </div>
                  {order.event_starts_at && (
                    <div>
                      <span className="text-[11px] text-zinc-500 block">Date &amp; Time</span>
                      <span className="text-xs text-zinc-300 font-mono">
                        {new Date(order.event_starts_at).toLocaleString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Tickets & Payment Breakdown */}
              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-3">
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400">
                  Payment &amp; Ticket Breakdown
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Ticket Tier</span>
                    <span className="text-xs font-bold text-white">
                      {order.ticket_type || 'General Pass'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Quantity</span>
                    <span className="text-xs font-bold font-mono text-white">
                      {order.quantity || 1} {order.quantity === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Total Amount</span>
                    <span className="text-xs font-bold font-mono text-emerald-400">
                      ₦{((order.amount || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase block">Gateway</span>
                    <span className="text-xs font-bold font-mono text-zinc-300 uppercase">
                      {order.payment_provider || (String(order.paystack_reference || '').startsWith('PA_') ? 'Paystack' : 'Flutterwave')}
                    </span>
                  </div>
                </div>

                {/* Ticket Code Box */}
                {order.ticket_code && (
                  <div className="mt-3 pt-3 border-t border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-zinc-500 uppercase block">Ticket Passcode / Verification</span>
                      <span className="text-xs font-mono font-bold text-purple-300 tracking-wider">
                        {order.ticket_code}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(order.ticket_code, 'code')}
                      className="px-2.5 py-1 text-xs font-mono rounded-lg border border-zinc-800 bg-zinc-900 hover:text-white text-zinc-400 transition flex items-center gap-1.5"
                    >
                      {copiedField === 'code' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Action Area: Resend Ticket Email */}
              <div className="p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">
                      Resend Ticket Email
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Send fresh ticket PDF and QR code directly to the customer&apos;s inbox.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowCustomEmailInput(!showCustomEmailInput)}
                      className="text-xs text-purple-400 hover:text-purple-300 underline font-medium"
                    >
                      {showCustomEmailInput ? 'Send to buyer email' : 'Send to another email'}
                    </button>

                    <button
                      type="button"
                      disabled={resending || (!isPaid && !customEmail)}
                      onClick={handleResendEmail}
                      className="px-4 py-2 bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-purple-900/40 flex items-center gap-1.5"
                    >
                      {resending ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Ticket</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {showCustomEmailInput && (
                  <div className="pt-2 animate-fadeIn">
                    <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                      Recipient Email (Overrides default buyer email)
                    </label>
                    <input
                      type="email"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      placeholder="e.g. alternative@gmail.com"
                      className="w-full px-3.5 py-2 text-xs bg-black/60 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-mono"
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-900/60 flex items-center justify-between shrink-0">
          <span className="text-[10px] font-mono text-zinc-500">
            {order?.created_at ? `Created ${new Date(order.created_at).toLocaleDateString('en-GB')}` : ''}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-zinc-800 bg-zinc-900 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default BookingDetailModal;
