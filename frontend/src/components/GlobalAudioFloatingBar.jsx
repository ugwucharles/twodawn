import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAudio } from '../context/AudioContext';
import { Volume2, VolumeX, Play, Pause, SkipForward, SkipBack, Music } from 'lucide-react';

export default function GlobalAudioFloatingBar() {
  const location = useLocation();
  const {
    isPlaying,
    isMuted,
    currentTrack,
    togglePlay,
    toggleMute,
    nextTrack,
    prevTrack,
  } = useAudio();

  // Hide on homepage since the Hero already features the primary PartyAudioPlayer
  if (location.pathname === '/') {
    return null;
  }

  // Also hide inside organizer/admin dashboards to keep workspace clean
  if (location.pathname.startsWith('/organizer') || location.pathname.startsWith('/ucc')) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 animate-fade-in pointer-events-auto">
      <div className="flex items-center gap-2.5 bg-black/90 backdrop-blur-xl border border-purple-500/40 shadow-2xl shadow-purple-950/60 rounded-full pl-3 pr-2.5 py-2 text-white text-xs font-medium transition-all hover:border-purple-400">
        {/* Animated Visualizer */}
        <div className="flex items-end gap-0.5 h-3 px-0.5 shrink-0">
          <span
            className={`w-0.5 bg-purple-400 rounded-full transition-all duration-300 ${
              isPlaying ? 'h-3 animate-pulse' : 'h-1'
            }`}
          />
          <span
            className={`w-0.5 bg-purple-300 rounded-full transition-all duration-300 ${
              isPlaying ? 'h-2 animate-bounce' : 'h-1'
            }`}
            style={{ animationDelay: '100ms' }}
          />
          <span
            className={`w-0.5 bg-violet-400 rounded-full transition-all duration-300 ${
              isPlaying ? 'h-3 animate-pulse' : 'h-1'
            }`}
            style={{ animationDelay: '200ms' }}
          />
        </div>

        {/* Track Info */}
        <div className="flex flex-col text-left">
          <div className="flex items-center gap-1.5 leading-none">
            <span 
              className="w-1.5 h-1.5 rounded-full shrink-0" 
              style={{ backgroundColor: currentTrack?.accent || '#a855f7' }}
            />
            <span className="font-bold text-white text-xs tracking-tight">
              {currentTrack?.artist || 'Afrobeat'}
            </span>
          </div>
          <span className="text-[10px] text-zinc-400 font-mono leading-tight truncate max-w-[120px] sm:max-w-[160px] mt-0.5">
            {isPlaying ? currentTrack?.title : 'Paused'}
          </span>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-1 border-l border-zinc-800 pl-2 ml-1">
          <button
            type="button"
            onClick={prevTrack}
            className="p-1 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors"
            title="Previous track"
          >
            <SkipBack className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="p-1.5 bg-purple-600 hover:bg-purple-500 rounded-full text-white transition-colors shadow-sm"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
          </button>
          <button
            type="button"
            onClick={nextTrack}
            className="p-1 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors"
            title="Next track"
          >
            <SkipForward className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="p-1 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors ml-0.5"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-3 h-3 text-red-400" /> : <Volume2 className="w-3 h-3" />}
          </button>
        </div>
      </div>
    </div>
  );
}

