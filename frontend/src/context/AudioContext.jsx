import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

export const AFROBEAT_PLAYLIST = [
  {
    id: 'davido',
    artist: 'Davido',
    title: 'Unavailable (Party Vibe)',
    tag: 'Davido Vibes',
    src: '/audio/davido-vibe.mp3',
    accent: '#ec4899',
  },
  {
    id: 'asake',
    artist: 'Asake',
    title: 'Lonely At The Top (Amapiano)',
    tag: 'Asake Vibes',
    src: '/audio/asake-vibe.mp3',
    accent: '#eab308',
  },
  {
    id: 'burnaboy',
    artist: 'Burna Boy',
    title: 'City Boys (Afro-Fusion)',
    tag: 'Burna Vibes',
    src: '/audio/burnaboy-vibe.mp3',
    accent: '#3b82f6',
  },
  {
    id: 'wizkid',
    artist: 'Wizkid',
    title: 'Essence (Starboy Groove)',
    tag: 'Wizkid Vibes',
    src: '/audio/wizkid-vibe.mp3',
    accent: '#a855f7',
  },
];

const AudioContext = createContext(null);

export function AudioProvider({ children }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  const audioRef = useRef(null);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const currentTrack = AFROBEAT_PLAYLIST[currentTrackIndex] || AFROBEAT_PLAYLIST[0];

  // Initialize audio singleton once on app mount
  useEffect(() => {
    const audio = new Audio(currentTrack.src);
    audio.volume = 0.45;
    audio.preload = 'auto';
    audioRef.current = audio;

    const handleEnded = () => {
      // Auto-advance to next song in playlist
      setCurrentTrackIndex((prev) => (prev + 1) % AFROBEAT_PLAYLIST.length);
    };

    audio.addEventListener('ended', handleEnded);

    // First user gesture listener to unlock audio playback in modern browsers
    const handleFirstGesture = () => {
      if (audioRef.current && isPlayingRef.current) {
        audioRef.current.play().catch(() => {});
      }
      window.removeEventListener('click', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };

    window.addEventListener('click', handleFirstGesture);
    window.addEventListener('touchstart', handleFirstGesture);
    window.addEventListener('keydown', handleFirstGesture);

    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
      audio.src = '';
      window.removeEventListener('click', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // When track index changes, update source and play if currently playing
  useEffect(() => {
    if (!audioRef.current) return;
    const shouldPlay = isPlaying;
    audioRef.current.pause();
    audioRef.current.src = currentTrack.src;
    audioRef.current.load();

    if (shouldPlay) {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [currentTrackIndex]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.warn('Playback gesture required:', err);
          setIsPlaying(false);
        });
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % AFROBEAT_PLAYLIST.length);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + AFROBEAT_PLAYLIST.length) % AFROBEAT_PLAYLIST.length);
  };

  const selectTrack = (index) => {
    if (index >= 0 && index < AFROBEAT_PLAYLIST.length) {
      setCurrentTrackIndex(index);
    }
  };

  return (
    <AudioContext.Provider
      value={{
        isPlaying,
        isMuted,
        currentTrack,
        currentTrackIndex,
        playlist: AFROBEAT_PLAYLIST,
        togglePlay,
        toggleMute,
        nextTrack,
        prevTrack,
        selectTrack,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}
