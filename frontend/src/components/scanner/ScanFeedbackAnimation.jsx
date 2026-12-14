import { useEffect } from 'react';

let sharedAudioCtx = null;

function getSharedAudioContext() {
  if (typeof window === 'undefined') return null;
  try {
    if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
      if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
      }
      return sharedAudioCtx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function warmScanAudio() {
  getSharedAudioContext();
}

function playScanCue(tone) {
  if (typeof window === 'undefined') return;

  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      if (tone === 'success') navigator.vibrate(65);
      else if (tone === 'warning') navigator.vibrate([90, 50, 90]);
      else navigator.vibrate([150, 60, 150]);
    }
  } catch {
    // Vibration optional
  }

  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const beep = (freq, startOffset, duration, type) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (tone === 'success') {
      beep(587.33, 0, 0.12, 'sine'); // D5
      beep(880, 0.09, 0.18, 'sine'); // A5
    } else if (tone === 'warning') {
      beep(440, 0, 0.11, 'triangle');
      beep(440, 0.14, 0.14, 'triangle');
    } else {
      beep(310, 0, 0.15, 'sawtooth');
      beep(210, 0.13, 0.22, 'sawtooth');
    }
  } catch {
    // Audio optional
  }
}

function formatScanTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(ts);
  }
}

export default function ScanFeedbackAnimation({ feedback, onDismiss, onSwitchEvent }) {
  useEffect(() => {
    if (!feedback) return;
    playScanCue(feedback.tone);
  }, [feedback]);

  useEffect(() => {
    if (!feedback) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [feedback, onDismiss]);

  if (!feedback) return null;

  const isSuccess = feedback.tone === 'success';
  const isWarning = feedback.tone === 'warning';
  const hasDetails = Boolean(
    feedback.attendeeName ||
      feedback.tierName ||
      feedback.ticketCode ||
      feedback.reference ||
      feedback.eventTitle
  );

  return (
    <div
      key={feedback.id}
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      onClick={onDismiss}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md select-none"
      style={{ animation: 'twdScanFadeIn 90ms ease-out forwards' }}
    >
      <style>{`
        @keyframes twdScanFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes twdScanPop {
          0% { opacity: 0; transform: scale(0.9) translateY(4px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes twdScanShake {
          0%, 100% { transform: translateX(0); }
          18% { transform: translateX(-7px); }
          36% { transform: translateX(6px); }
          54% { transform: translateX(-4px); }
          72% { transform: translateX(3px); }
        }
        @keyframes twdStrokeDraw {
          from { stroke-dashoffset: 100; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[390px] rounded-3xl border border-white/10 bg-zinc-950 p-6 sm:p-7 text-center shadow-2xl text-white"
        style={{
          animation: isSuccess
            ? 'twdScanPop 130ms cubic-bezier(0.22, 1, 0.36, 1) forwards'
            : 'twdScanPop 120ms ease-out forwards, twdScanShake 300ms ease-in-out 50ms',
        }}
      >
        {/* Animated status circle */}
        <div className="flex justify-center mb-4">
          <div
            className={`w-[78px] h-[78px] rounded-full border-[4px] flex items-center justify-center ${
              isSuccess
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                : isWarning
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-400'
            }`}
          >
            {isSuccess ? (
              <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 25.5L20.5 34L36.5 16" strokeDasharray="100" style={{ animation: 'twdStrokeDraw 340ms ease-out forwards' }} />
              </svg>
            ) : isWarning ? (
              <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 8v5" />
                <path d="M12 16.5h.01" />
                <circle cx="12" cy="12" r="9.5" />
              </svg>
            ) : (
              <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round">
                <path d="M15 15L33 33" strokeDasharray="100" style={{ animation: 'twdStrokeDraw 220ms ease-out forwards' }} />
                <path d="M33 15L15 33" strokeDasharray="100" style={{ animation: 'twdStrokeDraw 220ms ease-out 100ms both' }} />
              </svg>
            )}
          </div>
        </div>

        <h2 className="text-2xl font-black tracking-tight">{feedback.heading}</h2>

        {feedback.message && (!isSuccess || feedback.remaining > 0 || !hasDetails) && (
          <p className="mt-1.5 text-sm text-zinc-300 leading-relaxed">{feedback.message}</p>
        )}

        {/* Group / Multi-ticket progress */}
        {isSuccess && Number(feedback.quantity) > 1 && (
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-bold">
            <span>
              Guest {feedback.used} of {feedback.quantity}
            </span>
            {feedback.remaining > 0 ? (
              <span className="text-emerald-300">· {feedback.remaining} left</span>
            ) : (
              <span className="text-zinc-400">· All checked in</span>
            )}
          </div>
        )}

        {hasDetails && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center space-y-2">
            {feedback.attendeeName && (
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Attendee</div>
                <div className="text-lg font-extrabold text-white leading-snug">{feedback.attendeeName}</div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {feedback.tierName && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-200 border border-purple-400/30">
                  {feedback.tierName}
                </span>
              )}
              {feedback.ticketCode && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-xs bg-black/50 text-zinc-300 border border-white/10">
                  {feedback.ticketCode}
                </span>
              )}
            </div>

            {feedback.eventTitle && (
              <div className="text-xs font-semibold text-zinc-300">{feedback.eventTitle}</div>
            )}

            {feedback.reference && (
              <div className="text-[11px] font-mono text-zinc-500">Ref: {feedback.reference}</div>
            )}
          </div>
        )}

        {isWarning && feedback.checkedInAt && (
          <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300">
            Last scanned: {formatScanTime(feedback.checkedInAt)}
          </div>
        )}

        {feedback.wrongEvent && feedback.ticketEventId && onSwitchEvent && (
          <button
            type="button"
            onClick={() => {
              onSwitchEvent(String(feedback.ticketEventId));
              onDismiss();
            }}
            className="mt-4 w-full rounded-xl py-2.5 px-4 text-sm font-bold bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white transition-colors"
          >
            Switch to &ldquo;{feedback.ticketEventTitle}&rdquo;
          </button>
        )}

        <button
          type="button"
          autoFocus
          onClick={onDismiss}
          className="mt-4 w-full rounded-xl bg-white hover:bg-purple-50 active:scale-[0.99] text-zinc-900 font-black text-sm py-3 px-4 transition-all"
        >
          OK — Scan Next
        </button>
      </div>
    </div>
  );
}
