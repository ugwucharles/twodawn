import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Camera,
  Upload,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  ZoomIn,
  History,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import api from '../../services/api';
import jsQR from 'jsqr';
import ScanFeedbackAnimation, { warmScanAudio } from '../../components/scanner/ScanFeedbackAnimation';

function formatScanTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(ts);
  }
}

function Scanner() {
  const [events, setEvents] = useState([]);
  const [lockedEventId, setLockedEventId] = useState('');
  const [recentScans, setRecentScans] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  const [running, setRunning] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [status, setStatus] = useState({ msg: 'Ready', kind: 'idle' });
  const [inlineResult, setInlineResult] = useState(null);
  const [activeFeedback, setActiveFeedback] = useState(null);
  const [codeInput, setCodeInput] = useState('');

  // Camera hardware controls
  const [facingMode, setFacingMode] = useState('environment');
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [zoomRange, setZoomRange] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const streamRef = useRef(null);
  const runningRef = useRef(false);
  const verifyingRef = useRef(false);
  const activeFeedbackRef = useRef(false);
  const facingModeRef = useRef('environment');
  const lastScannedRef = useRef({ code: '', at: 0 });
  const feedbackSeqRef = useRef(0);

  // Fast 3-tier decoding refs
  const barcodeDetectorRef = useRef(null);
  const detectInFlightRef = useRef(false);
  const qrWorkerRef = useRef(null);
  const qrWorkerReadyRef = useRef(false);
  const qrWorkerFailedRef = useRef(false);
  const qrWorkerBusyRef = useRef(false);
  const qrWorkerSeqRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const frameCounterRef = useRef(0);

  useEffect(() => {
    facingModeRef.current = facingMode;
  }, [facingMode]);

  useEffect(() => {
    verifyingRef.current = verifying;
  }, [verifying]);

  useEffect(() => {
    activeFeedbackRef.current = Boolean(activeFeedback);
  }, [activeFeedback]);

  const loadEvents = useCallback(async () => {
    try {
      const res = await api.get('/organizer/scanner/events');
      if (res.data?.ok && Array.isArray(res.data.events)) {
        setEvents(res.data.events);
      }
    } catch {
      // Non-fatal; scanner still works across all organizer events
    }
  }, []);

  const loadRecentScans = useCallback(async (evId = lockedEventId) => {
    try {
      const url = evId
        ? `/organizer/scanner/scans?event_id=${encodeURIComponent(evId)}`
        : '/organizer/scanner/scans';
      const res = await api.get(url);
      if (res.data?.ok && Array.isArray(res.data.scans)) {
        setRecentScans(res.data.scans);
      }
    } catch {
      // Non-fatal
    }
  }, [lockedEventId]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (showHistory) {
      loadRecentScans(lockedEventId);
    }
  }, [showHistory, lockedEventId, loadRecentScans]);

  // Initialize hardware-accelerated native BarcodeDetector when supported
  useEffect(() => {
    let cancelled = false;
    const Ctor = typeof window !== 'undefined' ? window.BarcodeDetector : null;
    if (!Ctor) return;

    (async () => {
      try {
        if (typeof Ctor.getSupportedFormats === 'function') {
          const formats = await Ctor.getSupportedFormats();
          if (cancelled || !formats.includes('qr_code')) return;
        }
        if (!cancelled) {
          barcodeDetectorRef.current = new Ctor({ formats: ['qr_code'] });
        }
      } catch {
        // Fallback to WASM / jsQR
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDecodedPayloadRef = useRef(() => {});

  // Initialize off-main-thread C++ ZXing WASM Worker
  useEffect(() => {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      qrWorkerFailedRef.current = true;
      return;
    }

    let worker = null;
    try {
      worker = new Worker('/workers/qr-decoder-worker.js');
      qrWorkerRef.current = worker;

      worker.onmessage = (event) => {
        const msg = event.data;
        if (!msg) return;
        if (msg.type === 'ready') {
          qrWorkerReadyRef.current = true;
          qrWorkerFailedRef.current = false;
          return;
        }
        if (msg.type === 'error') {
          qrWorkerFailedRef.current = true;
          qrWorkerReadyRef.current = false;
          qrWorkerBusyRef.current = false;
          return;
        }
        if (msg.type === 'result') {
          qrWorkerBusyRef.current = false;
          if (msg.failed) {
            qrWorkerFailedRef.current = true;
            return;
          }
          if (msg.text && msg.text.trim()) {
            handleDecodedPayloadRef.current(msg.text);
          }
        }
      };

      worker.onerror = () => {
        qrWorkerFailedRef.current = true;
        qrWorkerReadyRef.current = false;
        qrWorkerBusyRef.current = false;
      };
    } catch {
      qrWorkerFailedRef.current = true;
    }

    return () => {
      if (worker) worker.terminate();
      qrWorkerRef.current = null;
      qrWorkerReadyRef.current = false;
      qrWorkerBusyRef.current = false;
    };
  }, []);

  const setStatusMsg = (msg, kind = 'idle') => setStatus({ msg, kind });

  const showFeedback = useCallback((payload) => {
    feedbackSeqRef.current += 1;
    setActiveFeedback({ id: feedbackSeqRef.current, ...payload });
  }, []);

  const dismissFeedback = useCallback(() => {
    setActiveFeedback(null);
    if (runningRef.current) {
      setStatusMsg('Scanning…', 'scanning');
    }
  }, []);

  const verifyCode = useCallback(
    async (rawCode, source = 'camera') => {
      const trimmed = String(rawCode || '').trim();
      if (!trimmed) {
        setInlineResult({ kind: 'err', msg: 'Please enter a ticket code.' });
        return;
      }
      if (verifyingRef.current) return;
      verifyingRef.current = true;
      setVerifying(true);
      setStatusMsg('Verifying…', 'scanning');

      try {
        const res = await api.post('/organizer/scanner/verify', {
          code: trimmed,
          event_id: lockedEventId ? Number(lockedEventId) : undefined,
          source,
        });
        const data = res.data;

        if (data.valid) {
          setStatusMsg('Approved ✓', 'ok');
          const summaryMsg =
            data.remaining > 0
              ? `${data.buyer?.name || 'Guest'} (${data.used}/${data.quantity} checked in)`
              : `${data.buyer?.name || 'Guest'} checked in to "${data.event?.title || 'event'}"`;
          setInlineResult({ kind: 'ok', msg: summaryMsg });
          showFeedback({
            tone: 'success',
            heading: 'Verified',
            message: data.message,
            attendeeName: data.buyer?.name,
            tierName: data.ticket_type,
            ticketCode: data.ticket_code,
            reference: data.reference,
            eventTitle: data.event?.title,
            quantity: data.quantity,
            used: data.used,
            remaining: data.remaining,
            checkedInAt: data.last_checkin_at,
          });
          loadEvents();
          if (showHistory) loadRecentScans(lockedEventId);
        } else if (data.already) {
          const scannedAt = formatScanTime(data.last_checkin_at);
          setStatusMsg('Already Scanned', 'warn');
          setInlineResult({
            kind: 'warn',
            msg: `Ticket already scanned${scannedAt ? ' at ' + scannedAt : ''} · ${data.buyer?.name || 'Unknown'}`,
          });
          showFeedback({
            tone: 'warning',
            heading: 'Already Scanned',
            message: data.message,
            attendeeName: data.buyer?.name,
            tierName: data.ticket_type,
            ticketCode: data.ticket_code,
            reference: data.reference,
            eventTitle: data.event?.title,
            checkedInAt: data.last_checkin_at,
          });
        } else if (data.wrong_event) {
          setStatusMsg('Wrong Event', 'err');
          setInlineResult({ kind: 'err', msg: data.message });
          showFeedback({
            tone: 'error',
            heading: 'Wrong Event',
            message: data.message,
            attendeeName: data.buyer?.name,
            tierName: data.ticket_type,
            ticketCode: data.ticket_code,
            reference: data.reference,
            wrongEvent: true,
            ticketEventId: data.event?.id,
            ticketEventTitle: data.event?.title,
          });
        } else {
          setStatusMsg('Invalid Ticket', 'err');
          const msg = data.message || 'This ticket is not valid.';
          setInlineResult({ kind: 'err', msg });
          showFeedback({
            tone: 'error',
            heading: 'Invalid Ticket',
            message: msg,
          });
        }
      } catch (e) {
        const errMsg = e.response?.data?.message || e.message || 'Network error. Please try again.';
        setStatusMsg('Error', 'err');
        setInlineResult({ kind: 'err', msg: errMsg });
        showFeedback({
          tone: 'error',
          heading: 'Verification Failed',
          message: errMsg,
        });
      } finally {
        verifyingRef.current = false;
        setVerifying(false);
      }
    },
    [lockedEventId, showHistory, loadEvents, loadRecentScans, showFeedback]
  );

  const handleDecodedPayload = useCallback(
    (rawPayload) => {
      const code = String(rawPayload || '').trim();
      if (!code || verifyingRef.current || activeFeedbackRef.current) return;

      const last = lastScannedRef.current;
      if (last.code === code && Date.now() - last.at < 3000) return;

      lastScannedRef.current = { code, at: Date.now() };
      verifyCode(code, 'camera');
    },
    [verifyCode]
  );

  useEffect(() => {
    handleDecodedPayloadRef.current = handleDecodedPayload;
  }, [handleDecodedPayload]);

  // Continuous zero-lag scan loop
  const tick = useCallback(() => {
    if (!runningRef.current) return;

    const now = performance.now();
    if (
      !verifyingRef.current &&
      !activeFeedbackRef.current &&
      videoRef.current &&
      canvasRef.current &&
      now - lastFrameTimeRef.current >= 45
    ) {
      const video = videoRef.current;
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        lastFrameTimeRef.current = now;
        frameCounterRef.current += 1;

        // Tier 1: Native BarcodeDetector (fastest, hardware-accelerated)
        if (barcodeDetectorRef.current && !detectInFlightRef.current) {
          detectInFlightRef.current = true;
          barcodeDetectorRef.current
            .detect(video)
            .then((codes) => {
              detectInFlightRef.current = false;
              const hit = codes?.[0]?.rawValue;
              if (hit) handleDecodedPayloadRef.current(hit);
            })
            .catch(() => {
              detectInFlightRef.current = false;
            });
        }

        // Capture center/scaled region for Tier 2 (WASM Worker) or Tier 3 (jsQR)
        const targetW = Math.min(720, video.videoWidth);
        const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW);
        const canvas = canvasRef.current;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, targetW, targetH);

          if (qrWorkerRef.current && qrWorkerReadyRef.current && !qrWorkerFailedRef.current) {
            if (!qrWorkerBusyRef.current) {
              qrWorkerBusyRef.current = true;
              const imgData = ctx.getImageData(0, 0, targetW, targetH);
              const seq = ++qrWorkerSeqRef.current;
              qrWorkerRef.current.postMessage(
                {
                  type: 'decode',
                  id: seq,
                  buffer: imgData.data.buffer,
                  width: targetW,
                  height: targetH,
                  tryHarder: frameCounterRef.current % 4 === 0,
                },
                [imgData.data.buffer]
              );
            }
          } else if (!barcodeDetectorRef.current || frameCounterRef.current % 3 === 0) {
            const imgData = ctx.getImageData(0, 0, targetW, targetH);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'attemptBoth',
            });
            if (code?.data) {
              handleDecodedPayloadRef.current(code.data);
            }
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopCamera = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
    setTorchSupported(false);
    setTorchEnabled(false);
    setZoomRange(null);
    setZoomLevel(1);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause?.();
      videoRef.current.srcObject = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStatusMsg('Ready');
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const applyTrackCapabilities = (mediaStream) => {
    const track = mediaStream?.getVideoTracks?.()?.[0];
    if (!track || typeof track.getCapabilities !== 'function') return;
    try {
      const caps = track.getCapabilities();
      setTorchSupported(Boolean(caps.torch));
      if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number') {
        setZoomRange({ min: caps.zoom.min, max: Math.min(caps.zoom.max, 5) });
        const settings = track.getSettings?.() || {};
        setZoomLevel(settings.zoom || caps.zoom.min || 1);
      } else {
        setZoomRange(null);
      }
    } catch {
      // Ignore capability inspection errors
    }
  };

  const startCamera = async (deviceIdOverride = selectedCameraId) => {
    warmScanAudio();
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setStatusMsg('Starting camera…', 'scanning');

      const videoConstraints = deviceIdOverride
        ? { deviceId: { exact: deviceIdOverride }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: { ideal: facingModeRef.current }, width: { ideal: 1280 }, height: { ideal: 720 } };

      const s = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
      streamRef.current = s;
      applyTrackCapabilities(s);

      if (navigator.mediaDevices?.enumerateDevices) {
        navigator.mediaDevices
          .enumerateDevices()
          .then((devs) => {
            const cams = devs
              .filter((d) => d.kind === 'videoinput')
              .map((d, i) => ({ deviceId: d.deviceId, label: d.label || `Camera ${i + 1}` }));
            setAvailableCameras(cams);
            const activeTrack = s.getVideoTracks?.()?.[0];
            const activeId = activeTrack?.getSettings?.()?.deviceId;
            if (activeId) setSelectedCameraId(activeId);
          })
          .catch(() => {});
      }

      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play();
      }
      runningRef.current = true;
      setRunning(true);
      setStatusMsg('Scanning…', 'scanning');
      rafRef.current = requestAnimationFrame(tick);
    } catch (e) {
      setStatusMsg('Camera error', 'err');
      setInlineResult({
        kind: 'err',
        msg: e?.message || 'Allow camera access, or use image upload / manual entry.',
      });
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()?.[0];
    if (!track || !torchSupported) return;
    const next = !torchEnabled;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchEnabled(next);
    } catch {
      // Torch constraint rejected on this device
    }
  };

  const handleZoomChange = async (val) => {
    const z = Number(val);
    setZoomLevel(z);
    const track = streamRef.current?.getVideoTracks?.()?.[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ zoom: z }] });
    } catch {
      // Zoom constraint rejected
    }
  };

  const switchCamera = async () => {
    const next = facingModeRef.current === 'environment' ? 'user' : 'environment';
    facingModeRef.current = next;
    setFacingMode(next);
    setSelectedCameraId('');
    if (runningRef.current) {
      await startCamera('');
    }
  };

  const handleManualVerify = async () => {
    warmScanAudio();
    await verifyCode(codeInput, 'manual');
  };

  const handleFileUpload = (file) => {
    if (!file) return;
    warmScanAudio();
    setStatusMsg('Decoding image…', 'scanning');
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code?.data) {
          verifyCode(code.data, 'upload');
        } else {
          setStatusMsg('No QR found', 'err');
          setInlineResult({ kind: 'err', msg: 'No QR code found in image. Try a clearer photo.' });
        }
      };
      img.onerror = () => {
        setStatusMsg('Error', 'err');
        setInlineResult({ kind: 'err', msg: 'Failed to load image.' });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const selectedEvent = useMemo(
    () => events.find((e) => String(e.id) === String(lockedEventId)) || null,
    [events, lockedEventId]
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header + Event Lock */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">QR Scanner</h1>
          <p className="text-gray-600 text-sm font-medium mt-1">
            Continuous door check-in with instant audio &amp; group ticket support.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-purple-200 shadow-sm">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full ${
                status.kind === 'scanning'
                  ? 'bg-purple-500 animate-pulse'
                  : status.kind === 'ok'
                  ? 'bg-emerald-500'
                  : status.kind === 'warn'
                  ? 'bg-amber-500'
                  : status.kind === 'err'
                  ? 'bg-rose-500'
                  : 'bg-gray-300'
              }`}
            />
            <span className="text-xs font-bold text-gray-700">{status.msg}</span>
          </div>
        </div>
      </div>

      {/* Event Filter / Lock Bar */}
      {events.length > 0 && (
        <div className="bg-white border border-purple-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
              Scan Mode / Event Lock
            </label>
            <select
              value={lockedEventId}
              onChange={(e) => setLockedEventId(e.target.value)}
              className="w-full sm:w-auto min-w-[260px] rounded-xl border border-purple-200 bg-purple-50/40 px-3.5 py-2 text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              <option value="">All My Events (Auto-detect)</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.checked_in_count || 0}/{ev.total_tickets || 0} checked in)
                </option>
              ))}
            </select>
          </div>

          {selectedEvent && (
            <div className="flex items-center gap-2 text-xs font-bold text-purple-700 bg-purple-50 border border-purple-200 px-3.5 py-2 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-purple-600" />
              <span>
                {selectedEvent.checked_in_count || 0} / {selectedEvent.total_tickets || 0} Guests Checked In
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Camera Panel */}
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => startCamera()}
              disabled={running}
              className="px-4 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold hover:bg-purple-700 transition-colors shadow-md shadow-purple-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Start Camera
            </button>
            <button
              onClick={stopCamera}
              disabled={!running}
              className="px-4 py-2.5 rounded-xl bg-white border border-purple-200 text-gray-700 text-sm font-bold hover:bg-purple-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Stop
            </button>
            <button
              onClick={switchCamera}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-purple-200 text-gray-700 text-sm font-bold hover:bg-purple-50 transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Flip</span>
            </button>
            {torchSupported && (
              <button
                onClick={toggleTorch}
                className={`px-3.5 py-2.5 rounded-xl border text-sm font-bold transition-colors flex items-center gap-1.5 ${
                  torchEnabled
                    ? 'bg-amber-400 border-amber-500 text-zinc-950'
                    : 'bg-white border-purple-200 text-gray-700 hover:bg-purple-50'
                }`}
              >
                {torchEnabled ? <FlashlightOff className="w-4 h-4" /> : <Flashlight className="w-4 h-4" />}
                <span>{torchEnabled ? 'Light Off' : 'Light'}</span>
              </button>
            )}
          </div>

          {/* Camera selector when multiple rear/front lenses exist */}
          {availableCameras.length > 1 && (
            <select
              value={selectedCameraId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedCameraId(nextId);
                if (running) startCamera(nextId);
              }}
              className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              {availableCameras.map((c) => (
                <option key={c.deviceId} value={c.deviceId}>
                  {c.label}
                </option>
              ))}
            </select>
          )}

          {/* Video viewport */}
          <div className="relative rounded-2xl overflow-hidden bg-zinc-950 aspect-[4/3] sm:aspect-video border border-purple-300 shadow-lg">
            <video ref={videoRef} playsInline autoPlay muted className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />

            {running && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-2xl border-2 border-purple-400/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]">
                  <div className="absolute left-2 right-2 h-0.5 bg-purple-400 shadow-[0_0_12px_#a855f7] scan-line" />
                </div>
              </div>
            )}

            {verifying && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
            )}

            {!running && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-purple-600/90 to-purple-800/90 text-white">
                <Camera className="w-12 h-12 text-white/90" />
                <p className="text-sm font-bold tracking-wide">Press &quot;Start Camera&quot; to begin</p>
              </div>
            )}
          </div>

          {/* Zoom slider */}
          {running && zoomRange && (
            <div className="flex items-center gap-3 bg-white/80 border border-purple-200 rounded-xl px-3.5 py-2">
              <ZoomIn className="w-4 h-4 text-purple-600 shrink-0" />
              <input
                type="range"
                min={zoomRange.min}
                max={zoomRange.max}
                step={0.1}
                value={zoomLevel}
                onChange={(e) => handleZoomChange(e.target.value)}
                className="flex-1 accent-purple-600"
              />
              <span className="text-xs font-mono font-bold text-gray-700 w-10 text-right">
                {zoomLevel.toFixed(1)}x
              </span>
            </div>
          )}
        </div>

        {/* Right Column: Inline Result + Manual Entry + Image Upload */}
        <div className="space-y-4">
          {inlineResult && (
            <div className="bg-white border border-purple-200 rounded-3xl p-5 shadow-sm">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold mb-2 ${
                  inlineResult.kind === 'ok'
                    ? 'bg-emerald-100 text-emerald-700'
                    : inlineResult.kind === 'warn'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {inlineResult.kind === 'ok'
                  ? '✓ Checked In'
                  : inlineResult.kind === 'warn'
                  ? '⚠ Already Scanned'
                  : '✕ Invalid'}
              </span>
              <p className="text-sm text-gray-900 font-semibold">{inlineResult.msg}</p>
            </div>
          )}

          {/* Manual entry */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-3xl p-6 shadow-sm">
            <p className="text-sm font-bold text-gray-900 mb-3">Enter ticket code or reference</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleManualVerify()}
                placeholder="Ticket code or FLW_..."
                className="flex-1 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
              <button
                onClick={handleManualVerify}
                disabled={verifying}
                className="px-5 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-bold hover:bg-purple-700 transition-colors shadow-md shadow-purple-200 disabled:opacity-50"
              >
                Verify
              </button>
            </div>
          </div>

          {/* Image upload */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-3xl p-6 shadow-sm">
            <p className="text-sm font-bold text-gray-900 mb-3">Or upload a QR screenshot</p>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileUpload(e.target.files[0])}
              className="hidden"
              id="file-input"
            />
            <label
              htmlFor="file-input"
              className="rounded-2xl border-2 border-dashed border-purple-200 bg-white hover:border-purple-400 transition-colors p-6 flex flex-col items-center justify-center cursor-pointer gap-2"
            >
              <div className="w-11 h-11 rounded-full bg-purple-100 flex items-center justify-center">
                <Upload className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-sm font-semibold text-gray-900">
                Drop image here or <span className="text-purple-600 underline">click to browse</span>
              </p>
            </label>
          </div>
        </div>
      </div>

      {/* Collapsible Recent Scans Log */}
      <div className="bg-white border border-purple-200 rounded-3xl overflow-hidden shadow-sm">
        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-purple-50/40 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <History className="w-4 h-4 text-purple-600" />
            <span className="text-sm font-bold text-gray-900">Recent Door Check-Ins</span>
            {recentScans.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                {recentScans.length}
              </span>
            )}
          </div>
          {showHistory ? (
            <ChevronUp className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          )}
        </button>

        {showHistory && (
          <div className="border-t border-purple-100 divide-y divide-gray-100 max-h-80 overflow-y-auto">
            {recentScans.length > 0 ? (
              recentScans.map((s) => (
                <div key={s.id} className="px-6 py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 truncate">{s.buyer_name || 'Guest'}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {s.event_title} · {s.ticket_type || 'Standard'} · {s.ticket_code || s.reference}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                      Checked In
                    </span>
                    <p className="text-[11px] text-gray-400 mt-0.5">{formatScanTime(s.scanned_at)}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="px-6 py-8 text-center text-xs font-medium text-gray-400">
                No check-ins recorded yet.
              </p>
            )}
          </div>
        )}
      </div>

      <ScanFeedbackAnimation
        feedback={activeFeedback}
        onDismiss={dismissFeedback}
        onSwitchEvent={(evId) => setLockedEventId(evId)}
      />

      <style>{`
        @keyframes scanLine { 0% { top: 8%; opacity: 0.7; } 50% { top: 88%; opacity: 1; } 100% { top: 8%; opacity: 0.7; } }
        .scan-line { animation: scanLine 2.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}

export default Scanner;
