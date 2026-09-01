import { useState, useEffect, useRef } from 'react'
import { Volume2, VolumeX, Play, Pause, Music } from 'lucide-react'

export default function PartyAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  const audioRef = useRef(null)

  useEffect(() => {
    const audio = new Audio('/audio/party-beat.mp3')
    audio.loop = true
    audio.volume = 0.45
    audioRef.current = audio

    // Attempt autoplay immediately
    const startAudio = async () => {
      try {
        await audio.play()
        setIsPlaying(true)
        setHasInteracted(true)
      } catch (err) {
        // Browser blocked audio autoplay before user interaction
        setIsPlaying(false)
      }
    }

    startAudio()

    // Unlock playback on first user gesture anywhere on the page
    const handleFirstGesture = () => {
      if (audioRef.current && !hasInteracted) {
        audioRef.current.play().then(() => {
          setIsPlaying(true)
          setHasInteracted(true)
        }).catch(() => {})
      }
      window.removeEventListener('click', handleFirstGesture)
      window.removeEventListener('scroll', handleFirstGesture)
      window.removeEventListener('keydown', handleFirstGesture)
      window.removeEventListener('touchstart', handleFirstGesture)
    }

    window.addEventListener('click', handleFirstGesture)
    window.addEventListener('scroll', handleFirstGesture)
    window.addEventListener('keydown', handleFirstGesture)
    window.addEventListener('touchstart', handleFirstGesture)

    return () => {
      audio.pause()
      audio.src = ''
      window.removeEventListener('click', handleFirstGesture)
      window.removeEventListener('scroll', handleFirstGesture)
      window.removeEventListener('keydown', handleFirstGesture)
      window.removeEventListener('touchstart', handleFirstGesture)
    }
  }, [])

  const togglePlay = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true)
        setHasInteracted(true)
      }).catch(console.error)
    }
  }

  const toggleMute = () => {
    if (!audioRef.current) return
    audioRef.current.muted = !isMuted
    setIsMuted(!isMuted)
  }

  return (
    <div className="inline-flex items-center gap-3 bg-black/80 backdrop-blur-md border border-purple-500/30 shadow-lg shadow-purple-950/40 rounded-full px-4 py-2 text-white text-xs font-medium transition-all hover:border-purple-400">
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

      {/* Label */}
      <div className="flex items-center gap-1.5 text-gray-200">
        <Music className="w-3.5 h-3.5 text-purple-400 shrink-0" />
        <span className="font-semibold tracking-wide">
          {isPlaying ? 'Afrobeat Party Vibes' : 'Afrobeat Paused'}
        </span>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1 border-l border-white/15 pl-2 ml-1">
        <button
          type="button"
          onClick={togglePlay}
          className="p-1 hover:bg-white/10 rounded-full text-purple-300 hover:text-white transition-colors"
          title={isPlaying ? 'Pause music' : 'Play music'}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          className="p-1 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )
}
