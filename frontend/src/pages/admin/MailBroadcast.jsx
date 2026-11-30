import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Mail, Send, CheckCircle2, AlertCircle, Eye, RefreshCw, Users, Sparkles, ExternalLink } from 'lucide-react';

const AUDIENCES = [
  { key: 'ALL', label: 'All Users & Buyers', desc: 'Registered accounts and past ticket buyers' },
  { key: 'ORGANIZERS', label: 'Organizers Only', desc: 'All registered event organizers' },
  { key: 'CUSTOMERS', label: 'Ticket Buyers Only', desc: 'Users who have purchased at least one ticket' },
  { key: 'EVENT', label: 'Event Attendees', desc: 'Attendees of a specific event' },
  { key: 'CUSTOM', label: 'Custom Email List', desc: 'Paste specific email addresses' },
];

export default function AdminMailBroadcast() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form State
  const [audienceType, setAudienceType] = useState('ALL');
  const [eventId, setEventId] = useState('');
  const [customEmails, setCustomEmails] = useState('');
  const [subject, setSubject] = useState('');
  const [heading, setHeading] = useState('');
  const [body, setBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [includeGreeting, setIncludeGreeting] = useState(true);

  // Sending state
  const [sendingTest, setSendingTest] = useState(false);
  const [testSuccess, setTestSuccess] = useState(null);
  const [broadcasting, setBroadcasting] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ucc/mail/overview');
      if (res.data?.ok) {
        setOverview(res.data);
        if (res.data.events?.length > 0 && !eventId) {
          setEventId(res.data.events[0].id);
        }
      }
    } catch (err) {
      setError('Failed to load mail overview');
    } finally {
      setLoading(false);
    }
  };

  const calculateTargetCount = () => {
    if (!overview) return 0;
    if (audienceType === 'ALL') return overview.counts?.all || 0;
    if (audienceType === 'ORGANIZERS') return overview.counts?.organizers || 0;
    if (audienceType === 'CUSTOMERS') return overview.counts?.customers || 0;
    if (audienceType === 'EVENT') {
      const ev = overview.events?.find(e => String(e.id) === String(eventId));
      return ev?.bookingCount || 0;
    }
    if (audienceType === 'CUSTOM') {
      const tokens = customEmails
        .split(/[\r\n,;]+/)
        .map(s => s.trim().toLowerCase())
        .filter(s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
      return new Set(tokens).size;
    }
    return 0;
  };

  const handleSendTest = async () => {
    if (!subject.trim() || !body.trim()) {
      setError('Please provide at least a subject and message body before sending a test.');
      return;
    }
    setError(null);
    setTestSuccess(null);
    setSendingTest(true);
    try {
      const res = await api.post('/ucc/mail/broadcast', {
        audienceType,
        subject,
        heading,
        body,
        ctaLabel,
        ctaUrl,
        includeGreeting,
        isTest: true,
      });
      if (res.data?.ok) {
        setTestSuccess(res.data.message || 'Test email dispatched to admin mailbox.');
      } else {
        setError(res.data?.error || 'Failed to dispatch test email.');
      }
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Error sending test email');
    } finally {
      setSendingTest(false);
    }
  };

  const handleExecuteBroadcast = async () => {
    setConfirmModalOpen(false);
    setError(null);
    setSuccessMsg(null);
    setBroadcasting(true);
    try {
      const res = await api.post('/ucc/mail/broadcast', {
        audienceType,
        eventId,
        customEmails,
        subject,
        heading,
        body,
        ctaLabel,
        ctaUrl,
        includeGreeting,
        isTest: false,
      });

      if (res.data?.ok) {
        setSuccessMsg(res.data.message);
        // Refresh overview for updated history
        fetchOverview();
      } else {
        setError(res.data?.error || 'Broadcast failed.');
      }
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Error executing broadcast');
    } finally {
      setBroadcasting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Mail Broadcast
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Send high-deliverability announcement and update emails to users, organizers, and attendees
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOverview}
          className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-zinc-400 hover:text-white transition self-start sm:self-auto"
          title="Refresh audience stats"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-xs sm:text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400 text-xs sm:text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {testSuccess && (
        <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-2xl text-purple-300 text-xs sm:text-sm flex items-center gap-3">
          <Sparkles className="w-5 h-5 shrink-0" />
          <span>{testSuccess}</span>
        </div>
      )}

      {/* Main Grid: Left Composer, Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Audience Selection Card */}
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
                1. Select Target Audience
              </h2>
              <span className="px-3 py-1 rounded-full bg-purple-950/60 border border-purple-800/50 text-purple-300 font-mono text-xs font-bold">
                {calculateTargetCount()} Recipients
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AUDIENCES.map((item) => {
                const isSelected = audienceType === item.key;
                let countStr = '';
                if (overview?.counts) {
                  if (item.key === 'ALL') countStr = `(${overview.counts.all})`;
                  if (item.key === 'ORGANIZERS') countStr = `(${overview.counts.organizers})`;
                  if (item.key === 'CUSTOMERS') countStr = `(${overview.counts.customers})`;
                }

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setAudienceType(item.key)}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      isSelected
                        ? 'bg-purple-950/40 border-purple-500 text-white'
                        : 'bg-black/40 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">
                      {item.label} {countStr}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1 leading-snug">
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Event audience selector */}
            {audienceType === 'EVENT' && (
              <div className="pt-2">
                <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                  Choose Event
                </label>
                <select
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-zinc-800 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-purple-500 font-mono"
                >
                  {overview?.events?.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({ev.bookingCount} attendees)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Custom email addresses textarea */}
            {audienceType === 'CUSTOM' && (
              <div className="pt-2">
                <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                  Paste Email Addresses (separated by comma or newline)
                </label>
                <textarea
                  rows={3}
                  value={customEmails}
                  onChange={(e) => setCustomEmails(e.target.value)}
                  placeholder="john@example.com, sara@example.com"
                  className="w-full p-3 bg-black/60 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
            )}
          </div>

          {/* Email Content Composer */}
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider pb-3 border-b border-zinc-800">
              2. Compose Message
            </h2>

            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                Email Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Important update about 2DAWN..."
                className="w-full px-4 py-3 bg-black/60 border border-zinc-800 rounded-xl text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                Banner Headline (Optional)
              </label>
              <input
                type="text"
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="e.g. Major Platform Update &amp; New Events"
                className="w-full px-4 py-3 bg-black/60 border border-zinc-800 rounded-xl text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                Message Body
              </label>
              <textarea
                rows={7}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your email announcement here. Paragraph breaks are preserved..."
                className="w-full p-4 bg-black/60 border border-zinc-800 rounded-xl text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 leading-relaxed font-sans"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                  CTA Button Label (Optional)
                </label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="e.g. View Ticket Details"
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                  CTA Button URL (Optional)
                </label>
                <input
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="https://twodawn.com.ng/events"
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={includeGreeting}
                onChange={(e) => setIncludeGreeting(e.target.checked)}
                className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-purple-600 focus:ring-purple-500"
              />
              <span className="text-xs text-zinc-300 font-mono">
                Include personalized greeting ("Hi [Name],")
              </span>
            </label>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={handleSendTest}
                disabled={sendingTest || broadcasting}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white text-xs font-mono font-bold transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {sendingTest ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
                <span>Send Test to Admin</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmModalOpen(true)}
                disabled={broadcasting || sendingTest || calculateTargetCount() === 0}
                className="w-full sm:flex-1 px-5 py-3 rounded-xl bg-[#7c3aed] hover:bg-purple-600 text-white text-xs font-mono font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-purple-900/40 disabled:opacity-50"
              >
                {broadcasting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Dispatch Broadcast ({calculateTargetCount()} Recipients)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Email Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-xl sticky top-20">
            <h2 className="text-xs font-bold text-zinc-400 font-mono uppercase tracking-wider mb-3 flex items-center gap-2">
              <Eye className="w-4 h-4 text-purple-400" />
              <span>Live Delivery Preview</span>
            </h2>

            {/* Email Container Card */}
            <div className="border border-zinc-800 rounded-2xl overflow-hidden bg-[#09090b] shadow-2xl">
              {/* Header Banner */}
              <div className="bg-gradient-to-r from-purple-700 to-indigo-900 p-5 text-white">
                <p className="text-[10px] font-mono tracking-widest uppercase text-purple-200 font-bold mb-1">
                  2DAWN Announcement
                </p>
                <h3 className="text-base font-extrabold leading-snug">
                  {heading || subject || 'Subject Preview Headline'}
                </h3>
              </div>

              {/* Email Body */}
              <div className="p-5 space-y-3.5 text-zinc-300 text-xs sm:text-sm">
                {includeGreeting && (
                  <p className="font-semibold text-white">Hi Alex,</p>
                )}

                {body ? (
                  body.split(/\n\n+/).map((para, i) => (
                    <p key={i} className="leading-relaxed text-zinc-300 whitespace-pre-wrap">
                      {para}
                    </p>
                  ))
                ) : (
                  <p className="text-zinc-600 italic">
                    Type your message body on the left to see it formatted in this live email preview...
                  </p>
                )}

                {ctaLabel && (
                  <div className="pt-3 pb-1 text-center">
                    <span className="inline-block px-5 py-2.5 rounded-xl bg-[#7c3aed] text-white font-bold text-xs shadow-md">
                      {ctaLabel}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-3 bg-black/80 border-t border-zinc-900 text-center text-[10px] text-zinc-500 font-mono">
                Sent by 2DAWN Super Admin • twodawn.com.ng
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Broadcast History Table */}
      <div className="bg-zinc-950/80 border border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-xl">
        <h2 className="text-sm font-bold text-white font-mono uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
          Broadcast History ({overview?.history?.length || 0})
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/50 text-[11px] font-bold uppercase tracking-wider text-zinc-400 font-mono">
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Audience</th>
                <th className="py-3 px-4 text-center">Delivered</th>
                <th className="py-3 px-4">Sent By</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {overview?.history?.length > 0 ? (
                overview.history.map((h) => (
                  <tr key={h.id} className="hover:bg-zinc-900/40 transition">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-white truncate max-w-xs">{h.subject}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-zinc-300">
                      {h.audienceLabel || h.audienceType}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      <span className="text-emerald-400 font-bold">{h.sentCount} sent</span>
                      {h.failedCount > 0 && (
                        <span className="text-rose-400 ml-1.5">({h.failedCount} failed)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-zinc-400 text-xs">
                      {h.sentByEmail}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-zinc-500 text-xs">
                      {new Date(h.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500 font-mono text-xs">
                    No broadcast history recorded yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-950/60 border border-purple-800/50 text-purple-300 flex items-center justify-center">
              <Send className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">Confirm Broadcast</h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                You are about to dispatch this email to{' '}
                <span className="text-purple-400 font-bold font-mono">{calculateTargetCount()} recipients</span>. 
                Are you sure you want to proceed?
              </p>
            </div>

            <div className="p-3 bg-black/60 border border-zinc-800 rounded-xl text-xs space-y-1">
              <p className="text-zinc-400 font-mono truncate"><strong className="text-zinc-200">Subject:</strong> {subject}</p>
              <p className="text-zinc-400 font-mono"><strong className="text-zinc-200">Audience:</strong> {audienceType}</p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-mono font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteBroadcast}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#7c3aed] hover:bg-purple-600 text-white text-xs font-mono font-bold transition shadow-md shadow-purple-900/40"
              >
                Confirm &amp; Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
