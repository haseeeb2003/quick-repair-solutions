import React, { useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';

const BAR_HEIGHTS = [35, 62, 48, 80, 55, 92, 44, 70, 86, 52, 66, 95, 60, 42, 78, 88, 50, 72, 64, 40, 75, 58];

export default function AudioWavePlayer({ src, label = 'Voice introduction', compact = false }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  if (!src) return null;

  const togglePlay = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().catch(() => {});
      setPlaying(true);
    }
  };

  const fmt = (sec) => {
    if (!sec || !Number.isFinite(sec)) return '0:24';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className={`voice-wave-player ${compact ? 'compact' : ''}`}>
      <audio
        ref={audioRef}
        src={resolveMediaUrl(src)}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          const d = e.currentTarget.duration || 1;
          setProgress((e.currentTarget.currentTime / d) * 100);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
      />

      <button
        type="button"
        onClick={togglePlay}
        className="voice-wave-play"
        aria-label={playing ? 'Pause voice intro' : 'Play voice intro'}
      >
        {playing ? <Pause size={13} /> : <Play size={13} style={{ marginLeft: '1px' }} />}
      </button>

      <div className="voice-wave-content">
        {!compact && <span className="voice-wave-label">{label}</span>}
        <div className="voice-wave-bars">
          {BAR_HEIGHTS.slice(0, compact ? 14 : 22).map((h, idx, arr) => {
            const pct = ((idx + 1) / arr.length) * 100;
            const active = pct <= progress;
            return (
              <span
                key={idx}
                className={`voice-wave-bar ${active ? 'active' : ''}`}
                style={{ height: `${Math.round((h / 100) * (compact ? 16 : 20))}px` }}
              />
            );
          })}
        </div>
      </div>

      <span className="voice-wave-time">{fmt(duration)}</span>
    </div>
  );
}
