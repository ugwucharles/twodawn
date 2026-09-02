import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

export const AFROBEAT_PLAYLIST = [
  { id: 'davido',   label: 'Davido - Unavailable',       videoId: 'OSBan_sH_b8', accent: '#ec4899' },
  { id: 'wizkid',   label: 'Wizkid - Essence ft. Tems',  videoId: 'jipQY2Nl-Kk', accent: '#a855f7' },
  { id: 'burnaboy', label: 'Burna Boy - Last Last',       videoId: 'RPYtN8c-N40', accent: '#3b82f6' },
  { id: 'asake',    label: 'Asake - Lonely At The Top',   videoId: 'bbVZo4Yw7pI', accent: '#eab308' },
];

const AudioContext = createContext(null);

let ytApiReady = false;
let ytApiLoading = false;
const ytReadyCallbacks = [];

function loadYouTubeAPI() {
  if (ytApiReady || ytApiLoading) return;
  ytApiLoading = true;
  window.onYouTubeIframeAPIReady = () => {
    ytApiReady = true;
    ytReadyCallbacks.forEach(cb => cb());
    ytReadyCallbacks.length = 0;
  };
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
}

function onYTReady(cb) {
  if (ytApiReady) { cb(); } else { ytReadyCallbacks.push(cb); loadYouTubeAPI(); }
}

export function AudioProvider({ children }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [playerReady, setPlayerReady] = useState(false);

  const playerRef = useRef(null);
  const currentIndexRef = useRef(0);

  const currentTrack = AFROBEAT_PLAYLIST[currentTrackIndex];

  useEffect(() => {
    const div = document.createElement('div');
    div.id = '_yt_audio_player';
    div.style.cssText = 'position:fixed;bottom:0;right:0;width:200px;height:200px;opacity:0.001;pointer-events:none;z-index:-9999;';
    document.body.appendChild(div);

    onYTReady(() => {
      playerRef.current = new window.YT.Player('_yt_audio_player', {
        videoId: AFROBEAT_PLAYLIST[0].videoId,
        playerVars: { 
          autoplay: 0, 
          controls: 0, 
          disablekb: 1, 
          fs: 0, 
          iv_load_policy: 3, 
          modestbranding: 1, 
          rel: 0,
          enablejsapi: 1,
          origin: window.location.origin 
        },
        events: {
          onReady: () => {
            setPlayerReady(true);
            playerRef.current.setVolume(70);
          },
          onStateChange: (event) => {
            if (!window.YT) return;
            if (event.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              const next = (currentIndexRef.current + 1) % AFROBEAT_PLAYLIST.length;
              currentIndexRef.current = next;
              setCurrentTrackIndex(next);
              playerRef.current.loadVideoById(AFROBEAT_PLAYLIST[next].videoId);
            }
          },
        },
      });
    });

    return () => {
      try { if (playerRef.current) playerRef.current.destroy(); } catch {}
      try { document.body.removeChild(div); } catch {}
    };
  }, []);

  const togglePlay = () => {
    if (!playerRef.current || !playerReady) return;
    const state = playerRef.current.getPlayerState();
    if (state === window.YT.PlayerState.PLAYING) {
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    } else {
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    if (!playerRef.current) return;
    if (isMuted) { playerRef.current.unMute(); playerRef.current.setVolume(70); }
    else { playerRef.current.mute(); }
    setIsMuted(!isMuted);
  };

  const goToTrack = (index) => {
    if (!playerRef.current || !playerReady) return;
    currentIndexRef.current = index;
    setCurrentTrackIndex(index);
    playerRef.current.loadVideoById(AFROBEAT_PLAYLIST[index].videoId);
    setIsPlaying(true);
  };

  const nextTrack = () => goToTrack((currentTrackIndex + 1) % AFROBEAT_PLAYLIST.length);
  const prevTrack = () => goToTrack((currentTrackIndex - 1 + AFROBEAT_PLAYLIST.length) % AFROBEAT_PLAYLIST.length);
  const selectTrack = (index) => goToTrack(index);

  return (
    <AudioContext.Provider value={{ isPlaying, isMuted, currentTrack, currentTrackIndex, playlist: AFROBEAT_PLAYLIST, playerReady, togglePlay, toggleMute, nextTrack, prevTrack, selectTrack }}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAudio must be used within an AudioProvider');
  return context;
}
