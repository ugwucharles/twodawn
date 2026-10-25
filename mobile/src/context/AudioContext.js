import React, { createContext, useContext, useState, useRef, useEffect } from 'react';

export const AFROBEAT_PLAYLIST = [
  { id: 'tap_am', label: 'Famous Pluto - Tap Am', uri: 'https://twodawn.com.ng/audio/tap-am.mp3', accent: '#f97316' },
  { id: 'chanel', label: 'Blaqbonez - Chanel', uri: 'https://twodawn.com.ng/audio/chanel.mp3', accent: '#ec4899' },
  { id: 'wave', label: 'Asake - Wave ft. Central Cee', uri: 'https://twodawn.com.ng/audio/wave.mp3', accent: '#3b82f6' },
  { id: 'gratitude', label: 'Asake - Gratitude', uri: 'https://twodawn.com.ng/audio/gratitude.mp3', accent: '#a855f7' },
];

const AudioContext = createContext(null);

function getExpoAudio() {
  try {
    const expoAv = require('expo-av');
    return expoAv?.Audio || null;
  } catch (_) {
    return null;
  }
}

export function AudioProvider({ children }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const soundRef = useRef(null);

  const currentTrack = AFROBEAT_PLAYLIST[currentTrackIndex];

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  const togglePlay = async () => {
    try {
      const Audio = getExpoAudio();
      if (!Audio) {
        console.warn('Audio is not available in Expo Go client without native AV modules.');
        return;
      }
      if (!soundRef.current) {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
        });

        const { sound } = await Audio.Sound.createAsync(
          { uri: currentTrack.uri },
          { shouldPlay: true, isLooping: true, volume: 0.7 }
        );
        soundRef.current = sound;
        setIsPlaying(true);
      } else {
        const status = await soundRef.current.getStatusAsync();
        if (status.isPlaying) {
          await soundRef.current.pauseAsync();
          setIsPlaying(false);
        } else {
          await soundRef.current.playAsync();
          setIsPlaying(true);
        }
      }
    } catch (err) {
      console.warn('Audio toggle error:', err);
      setIsPlaying(false);
    }
  };

  const nextTrack = async () => {
    const nextIdx = (currentTrackIndex + 1) % AFROBEAT_PLAYLIST.length;
    setCurrentTrackIndex(nextIdx);
    if (soundRef.current) {
      try {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
        if (isPlaying) {
          const Audio = getExpoAudio();
          if (Audio) {
            const { sound } = await Audio.Sound.createAsync(
              { uri: AFROBEAT_PLAYLIST[nextIdx].uri },
              { shouldPlay: true, isLooping: true, volume: 0.7 }
            );
            soundRef.current = sound;
          }
        }
      } catch (e) {}
    }
  };

  return (
    <AudioContext.Provider value={{ isPlaying, togglePlay, nextTrack, currentTrack, playlist: AFROBEAT_PLAYLIST }}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('useAudio must be inside AudioProvider');
  return ctx;
}
