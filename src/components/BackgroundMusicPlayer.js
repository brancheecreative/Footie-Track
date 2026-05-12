import React, { useEffect, useMemo, useRef, useState } from 'react';

const musicModules = import.meta.glob(
  [
    '../assets/music/**/*.mp3',
    '../assets/music/**/*.wav',
    '../assets/music/**/*.ogg',
    '../assets/music/**/*.m4a',
    '../assets/music/**/*.mp4',
  ]
);

function formatTrackTitle(path) {
  const fileName = String(path).split('/').pop() || 'Unknown Track';
  const withoutExt = fileName.replace(/\.[^.]+$/, '');
  return withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function BackgroundMusicPlayer({ isOpen = false, onPanelMouseEnter, onPanelMouseLeave }) {
  const tracks = useMemo(
    () => Object.entries(musicModules)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([path, load], index) => ({
        id: `music-${index}`,
        title: formatTrackTitle(path),
        load,
      })),
    []
  );

  const audioRef = useRef(null);
  const loadedTrackRef = useRef(null);
  const trackUrlCacheRef = useRef({});
  const toastTimerRef = useRef(null);
  const toastHideTimerRef = useRef(null);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [toastTitle, setToastTitle] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const currentTrack = tracks[trackIndex] || null;

  const showToast = (title) => {
    setToastTitle(title);
    setToastVisible(true);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    if (toastHideTimerRef.current) {
      clearTimeout(toastHideTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
      toastTimerRef.current = null;
    }, 2600);
    toastHideTimerRef.current = setTimeout(() => {
      setToastTitle('');
      toastHideTimerRef.current = null;
    }, 2920);
  };

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.loop = false;
    audioRef.current = audio;

    const handleEnded = () => {
      if (!tracks.length) {
        setIsPlaying(false);
        return;
      }
      setTrackIndex((prev) => ((prev + 1) % tracks.length));
      setIsPlaying(true);
    };

    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('ended', handleEnded);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (toastHideTimerRef.current) {
        clearTimeout(toastHideTimerRef.current);
      }
    };
  }, [tracks.length]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) {
      return;
    }
    let cancelled = false;

    const resolveTrackUrl = async () => {
      if (trackUrlCacheRef.current[currentTrack.id]) {
        return trackUrlCacheRef.current[currentTrack.id];
      }
      const loadedModule = await currentTrack.load();
      const nextUrl = loadedModule?.default || loadedModule;
      trackUrlCacheRef.current[currentTrack.id] = nextUrl;
      return nextUrl;
    };

    resolveTrackUrl()
      .then((nextUrl) => {
        if (cancelled) return;

        const trackChanged = loadedTrackRef.current !== nextUrl;
        if (trackChanged) {
          audio.src = nextUrl;
          audio.currentTime = 0;
          loadedTrackRef.current = nextUrl;
        }

        if (!isPlaying) {
          audio.pause();
          return;
        }

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (trackChanged) {
                showToast(currentTrack.title);
              }
            })
            .catch(() => {
              if (!cancelled) {
                setIsPlaying(false);
              }
            });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsPlaying(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentTrack, isPlaying]);

  const stopPlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
  };

  const goToNextTrack = () => {
    if (!tracks.length) return;
    setTrackIndex((prev) => (prev + 1) % tracks.length);
    if (isPlaying) {
      setIsPlaying(true);
    }
  };

  const goToPreviousTrack = () => {
    if (!tracks.length) return;
    setTrackIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
    if (isPlaying) {
      setIsPlaying(true);
    }
  };

  return (
    <>
      {toastTitle && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            bottom: isOpen ? 284 : 98,
            zIndex: 2,
            padding: '10px 14px',
            borderRadius: 14,
            border: '1px solid rgba(105,215,125,0.26)',
            background: 'linear-gradient(135deg, rgba(11,20,15,0.96), rgba(20,39,29,0.94))',
            color: '#dbffe5',
            boxShadow: '0 18px 40px rgba(0,0,0,0.36)',
            minWidth: 220,
            maxWidth: 'min(260px, calc(100vw - 40px))',
            opacity: toastVisible ? 1 : 0,
            transform: toastVisible ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 260ms ease, transform 260ms ease',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: 10, color: '#73c38a', fontWeight: 800, letterSpacing: 1.2, marginBottom: 4 }}>NOW PLAYING</div>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{toastTitle}</div>
        </div>
      )}

      <div
        onMouseEnter={onPanelMouseEnter}
        onMouseLeave={onPanelMouseLeave}
        style={{
          position: 'absolute',
          right: 0,
          bottom: 90,
          zIndex: 1,
          width: 'min(320px, calc(100vw - 40px))',
          borderRadius: 18,
          border: '1px solid rgba(105,215,125,0.18)',
          background: 'linear-gradient(180deg, rgba(12,18,16,0.95), rgba(8,11,10,0.95))',
          boxShadow: '0 24px 44px rgba(0,0,0,0.44)',
          overflow: 'hidden',
          opacity: isOpen ? 1 : 0,
          transform: isOpen ? 'translateX(0)' : 'translateX(12px)',
          transformOrigin: 'bottom right',
          transition: 'opacity 180ms ease, transform 180ms ease',
          pointerEvents: isOpen ? 'auto' : 'none',
        }}
      >
        <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ fontSize: 10, color: '#6e8478', fontWeight: 800, letterSpacing: 1.1, marginBottom: 4 }}>MENU MUSIC</div>
          <div style={{ color: '#f2fff5', fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {currentTrack ? currentTrack.title : 'No tracks found'}
          </div>
          <div style={{ color: '#879c92', fontSize: 11, marginTop: 4 }}>
            {currentTrack ? `${trackIndex + 1} of ${tracks.length}` : 'Drop audio files into src/assets/music'}
          </div>
        </div>

        <div style={{ padding: 12, display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setIsPlaying((prev) => !prev)}
              disabled={!currentTrack}
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: 12,
                border: '1px solid rgba(105,215,125,0.22)',
                background: currentTrack ? 'rgba(105,215,125,0.14)' : 'rgba(255,255,255,0.03)',
                color: currentTrack ? '#cffff4' : '#66776f',
                cursor: currentTrack ? 'pointer' : 'not-allowed',
                fontWeight: 800,
              }}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={stopPlayback}
              disabled={!currentTrack}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.04)',
                color: currentTrack ? '#d8e7df' : '#66776f',
                cursor: currentTrack ? 'pointer' : 'not-allowed',
                fontWeight: 800,
              }}
            >
              Stop
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={goToPreviousTrack}
              disabled={!currentTrack}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.04)',
                color: currentTrack ? '#d8e7df' : '#66776f',
                cursor: currentTrack ? 'pointer' : 'not-allowed',
                fontWeight: 700,
              }}
            >
              Prev
            </button>
            <button
              onClick={goToNextTrack}
              disabled={!currentTrack}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.04)',
                color: currentTrack ? '#d8e7df' : '#66776f',
                cursor: currentTrack ? 'pointer' : 'not-allowed',
                fontWeight: 700,
              }}
            >
              Next
            </button>
          </div>

          <div style={{ display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ fontSize: 11, color: '#8ba096', fontWeight: 700, letterSpacing: 0.4 }}>Volume</div>
              <div style={{ fontSize: 11, color: '#d6efe0', fontWeight: 800 }}>{Math.round(volume * 100)}%</div>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={Math.round(volume * 100)}
              onChange={(event) => setVolume(Math.max(0, Math.min(1, Number(event.target.value) / 100)))}
              style={{ width: '100%', accentColor: '#69d77d', cursor: 'pointer' }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export { BackgroundMusicPlayer };
