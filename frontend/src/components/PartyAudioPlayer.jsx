import { useAudio } from '../context/AudioContext'
import { Volume2, VolumeX, Play, Pause, Music, SkipForward, SkipBack } from 'lucide-react'

export default function PartyAudioPlayer() {
  const {
    isPlaying,
    isMuted,
    currentTrack,
    togglePlay,
    toggleMute,
    nextTrack,
    prevTrack,
  } = useAudio()

  return (
    <div className="inline-flex items-center gap-2.5 sm:gap-3 bg-black/85 backdrop-blur-md border border-purple-500/40 shadow-lg shadow-purple-950/40 rounded-full px-3.5 sm:px-4 py-2 text-white text-xs font-medium transition-all hover:border-purple-400">
      {/* Animated Equalizer Wave Bars */}
      <div className="flex items-end gap-0.5 h-3.5 px-0.5">
        <span
          className={`w-0.5 bg-gradient-to-t from-purple-500 to-violet-300 rounded-full transition-all duration-300 ${
            isPlaying ? 'h-3.5 animate-pulse' : 'h-1'
          }`}
        />
        <span
          className={`w-0.5 bg-gradient-to-t from-purple-500 to-violet-300 rounded-full transition-all duration-300 ${
            isPlaying ? 'h-2.5 animate-bounce' : 'h-1'
          }`}
          style={{ animationDelay: '150ms' }}
        />
        <span
          className={`w-0.5 bg-gradient-to-t from-purple-500 to-violet-300 rounded-full transition-all duration-300 ${
            isPlaying ? 'h-3 animate-pulse' : 'h-1'
          }`}
          style={{ animationDelay: '300ms' }}
        />
        <span
          className={`w-0.5 bg-gradient-to-t from-purple-500 to-violet-300 rounded-full transition-all duration-300 ${
            isPlaying ? 'h-2 animate-bounce' : 'h-1'
          }`}
          style={{ animationDelay: '75ms' }}
        />
      </div>

      {/* Label & Song Title */}
      <div className="flex items-center gap-2 text-gray-200">
        <span 
          className="w-2 h-2 rounded-full shrink-0 animate-ping"
          style={{ backgroundColor: currentTrack.accent || '#a855f7' }}
        />
        <div className="flex flex-col text-left">
          <span className="font-bold tracking-tight text-white leading-none">
            {currentTrack.artist}
          </span>
          <span className="text-[10px] text-purple-300 font-mono leading-tight truncate max-w-[130px] sm:max-w-[170px]">
            {isPlaying ? currentTrack.title : 'Paused'}
          </span>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-1 border-l border-white/15 pl-2 ml-1">
        <button
          type="button"
          onClick={prevTrack}
          className="p-1 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors"
          title="Previous Track"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={togglePlay}
          className="p-1.5 bg-purple-600 hover:bg-purple-500 rounded-full text-white transition-colors shadow-sm"
          title={isPlaying ? 'Pause music' : 'Play music'}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={nextTrack}
          className="p-1 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors"
          title="Next Track (Davido / Asake / Burna / Wizkid)"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleMute}
          className="p-1 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors ml-0.5"
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )
}

