import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

export const AFROBEAT_PLAYLIST = [
  { id: 'tap_am',    label: 'Famous Pluto - Tap Am',          src: '/audio/tap-am.mp3',    accent: '#f97316' },
  { id: 'chanel',    label: 'Blaqbonez - Chanel',             src: '/audio/chanel.mp3',    accent: '#ec4899' },
  { id: 'wave',      label: 'Asake - Wave ft. Central Cee',   src: '/audio/wave.mp3',      accent: '#3b82f6' },
  { id: 'gratitude', label: 'Asake - Gratitude',              src: '/audio/gratitude.mp3', accent: '#a855f7' },
];

const AudioContext = createContext(null);

export function AudioProvider({ children }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  const audioRef = useRef(null);
  const currentIndexRef = useRef(0);
  const isPlayingRef = useRef(false);

  const currentTrack = AFROBEAT_PLAYLIST[currentTrackIndex] || AFROBEAT_PLAYLIST[0];

  // Initialize native HTML5 audio once
  useEffect(() => {
    const audio = new Audio(AFROBEAT_PLAYLIST[0].src);
    audio.preload = 'auto';
    audio.volume = 0.65;
    audioRef.current = audio;

    const handleEnded = () => {
      const next = (currentIndexRef.current + 1) % AFROBEAT_PLAYLIST.length;
      currentIndexRef.current = next;
      setCurrentTrackIndex(next);
      audio.src = AFROBEAT_PLAYLIST[next].src;
      audio.play().then(() => {
        setIsPlaying(true);
        isPlayingRef.current = true;
      }).catch(() => {});
    };

    audio.addEventListener('ended', handleEnded);

    // One-time user gesture unlock
    const handleGesture = () => {
      if (audioRef.current && isPlayingRef.current) {
        audioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch(() => {});
      }
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
    };

    window.addEventListener('click', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });

    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
      audio.src = '';
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
    };
  }, []);

  // When current track changes by user action
  const changeTrack = (index) => {
    if (!audioRef.current) return;
    currentIndexRef.current = index;
    setCurrentTrackIndex(index);
    audioRef.current.pause();
    audioRef.current.src = AFROBEAT_PLAYLIST[index].src;
    audioRef.current.load();
    audioRef.current.play().then(() => {
      setIsPlaying(true);
      isPlayingRef.current = true;
    }).catch(() => {
      setIsPlaying(false);
      isPlayingRef.current = false;
    });
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      isPlayingRef.current = false;
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true);
        isPlayingRef.current = true;
      }).catch((err) => {
        console.warn('Audio playback error:', err);
        setIsPlaying(false);
        isPlayingRef.current = false;
      });
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const nextTrack = () => {
    const next = (currentTrackIndex + 1) % AFROBEAT_PLAYLIST.length;
    changeTrack(next);
  };

  const prevTrack = () => {
    const prev = (currentTrackIndex - 1 + AFROBEAT_PLAYLIST.length) % AFROBEAT_PLAYLIST.length;
    changeTrack(prev);
  };

  const selectTrack = (index) => {
    changeTrack(index);
  };

  return (
    <AudioContext.Provider
      value={{
        isPlaying,
        isBuffering: false,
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
