import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, VolumeX, Music, X } from 'lucide-react';
import { useAudio } from '../context/AudioContext';

export default function SpeakerPermissionModal() {
  const { startMusic, isPlaying } = useAudio();
  const location = useLocation();
  const [visible, setVisible] = useState(false);

  const isDashboardRoute =
    location.pathname.startsWith('/ucc') ||
    location.pathname.startsWith('/organizer') ||
    location.pathname.startsWith('/h/');

  useEffect(() => {
    if (isDashboardRoute) {
      setVisible(false);
      return;
    }
    const choice = localStorage.getItem('twodawn_speaker_choice');
    if (!choice && !isPlaying) {
      const timer = setTimeout(() => setVisible(true), 600);
      return () => clearTimeout(timer);
    }
  }, [isDashboardRoute, isPlaying]);

  if (!visible || isDashboardRoute) return null;

  const handleAllow = () => {
    localStorage.setItem('twodawn_speaker_choice', 'allowed');
    startMusic();
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem('twodawn_speaker_choice', 'declined');
    setVisible(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-3xl bg-zinc-950 border border-purple-500/40 shadow-2xl shadow-purple-950/50 p-6 sm:p-7 text-white relative overflow-hidden">
        <button
          type="button"
          onClick={handleDecline}
          className="absolute top-4 right-4 p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition"
          aria-label="Close speaker prompt"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#7c3aed] to-fuchsia-500 flex items-center justify-center shadow-lg shadow-purple-900/40 shrink-0">
            <Volume2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-purple-300">
              <Music className="w-3 h-3" />
              <span>2DAWN SOUND SYSTEM</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
              Can we use your speakers?
            </h3>
          </div>
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed mb-6">
          Allow 2DAWN to play our curated Afrobeat vibes while you browse events. Music will keep playing until you pause it.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleAllow}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-extrabold text-sm transition-all shadow-lg shadow-purple-900/40 active:scale-95"
          >
            <Volume2 className="w-4 h-4" />
            <span>Allow Speakers &amp; Play</span>
          </button>
          <button
            type="button"
            onClick={handleDecline}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-sm transition-all"
          >
            <VolumeX className="w-4 h-4" />
            <span>Keep Muted</span>
          </button>
        </div>
      </div>
    </div>
  );
}
