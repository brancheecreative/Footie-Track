import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';

const BackgroundMusicPlayer = lazy(() =>
  import('./BackgroundMusicPlayer').then((module) => ({
    default: module.BackgroundMusicPlayer,
  }))
);

function MusicPanelFallback() {
  return (
    <div
      style={{
        position: 'absolute',
        right: 0,
        bottom: 98,
        width: 'min(320px, calc(100vw - 40px))',
        borderRadius: 18,
        border: '1px solid rgba(105,215,125,0.18)',
        background: 'linear-gradient(180deg, rgba(12,18,16,0.95), rgba(8,11,10,0.95))',
        boxShadow: '0 24px 44px rgba(0,0,0,0.44)',
        padding: '16px 18px',
        color: '#cfe7d9',
      }}
    >
      <div style={{ fontSize: 10, color: '#73c38a', fontWeight: 800, letterSpacing: 1.2, marginBottom: 6 }}>
        MENU MUSIC
      </div>
      <div style={{ fontWeight: 800, fontSize: 14 }}>Loading player...</div>
    </div>
  );
}

function DockGlyphBar({ height, opacity }) {
  return (
    <span
      style={{
        width: 5,
        height,
        borderRadius: 999,
        background: `rgba(214,255,226,${opacity})`,
        boxShadow: '0 0 12px rgba(105,215,125,0.25)',
      }}
    />
  );
}

function LazyMusicDock() {
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isHoveringButton, setIsHoveringButton] = useState(false);
  const [isHoveringPanel, setIsHoveringPanel] = useState(false);
  const closeTimerRef = useRef(null);

  const isOpen = isPinnedOpen || isHoveringButton || isHoveringPanel;

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openDock = useCallback(() => {
    cancelCloseTimer();
    setShouldLoad(true);
  }, [cancelCloseTimer]);

  const scheduleClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setIsHoveringButton(false);
      setIsHoveringPanel(false);
      closeTimerRef.current = null;
    }, 180);
  }, [cancelCloseTimer]);

  useEffect(() => () => {
    cancelCloseTimer();
  }, [cancelCloseTimer]);

  const toggleDock = useCallback(() => {
    setShouldLoad(true);
    setIsPinnedOpen((prev) => !prev);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        right: 18,
        bottom: 18,
        zIndex: 3200,
        width: 84,
        height: 84,
      }}
    >
      {shouldLoad && (
        <Suspense fallback={isOpen ? <MusicPanelFallback /> : null}>
          <BackgroundMusicPlayer
            isOpen={isOpen}
            onPanelMouseEnter={() => {
              openDock();
              setIsHoveringPanel(true);
            }}
            onPanelMouseLeave={scheduleClose}
          />
        </Suspense>
      )}

      <button
        onClick={toggleDock}
        onMouseEnter={() => {
          openDock();
          setIsHoveringButton(true);
        }}
        onMouseLeave={scheduleClose}
        onFocus={() => {
          openDock();
          setIsHoveringButton(true);
        }}
        onBlur={scheduleClose}
        aria-label={isOpen ? 'Hide music player' : 'Open music player'}
        style={{
          position: 'relative',
          zIndex: 2,
          width: 84,
          height: 84,
          borderRadius: 24,
          border: '1px solid rgba(105,215,125,0.22)',
          background: 'linear-gradient(180deg, rgba(16,28,22,0.96), rgba(8,12,10,0.96))',
          boxShadow: '0 24px 44px rgba(0,0,0,0.44)',
          color: '#f2fff5',
          cursor: 'pointer',
          padding: 12,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle at 28% 24%, rgba(105,215,125,0.22), transparent 40%), radial-gradient(circle at 72% 72%, rgba(88,196,255,0.16), transparent 42%)',
            opacity: isOpen ? 1 : 0.72,
            transition: 'opacity 180ms ease',
          }}
        />
        <div style={{ display: 'grid', justifyItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 999,
                border: '2px solid rgba(214,255,226,0.88)',
                boxShadow: 'inset 0 0 0 4px rgba(105,215,125,0.18)',
              }}
            />
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 24 }}>
              <DockGlyphBar height={10} opacity={0.5} />
              <DockGlyphBar height={18} opacity={0.78} />
              <DockGlyphBar height={24} opacity={1} />
              <DockGlyphBar height={14} opacity={0.62} />
            </div>
          </div>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.1, color: '#9dd2ae' }}>MUSIC</div>
        </div>
      </button>
    </div>
  );
}

export { LazyMusicDock };
