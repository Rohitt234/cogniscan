/**
 * FaceAnalysis — Webcam + simulated expression tracking
 */

import { useEffect, useRef } from 'react';
import { useFaceTracking } from '../hooks/useFaceTracking.js';

const EXPRESSION_LABELS = {
  happy: '😊 Happy',
  neutral: '😐 Neutral',
  sad: '😢 Sad',
  angry: '😠 Angry',
  fearful: '😨 Fearful',
  disgusted: '🤢 Disgusted',
  surprised: '😮 Surprised',
};

function ExpressionBar({ name, value }) {
  const pct = Math.round((value ?? 0) * 100);
  const label = EXPRESSION_LABELS[name] || name;
  const isHighest = pct > 30;

  return (
    <div style={{ marginBottom: '0.45rem' }}>
      <div className="flex justify-between" style={{ marginBottom: '0.2rem', fontSize: '0.8rem' }}>
        <span style={{ color: isHighest ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{label}</span>
        <span style={{ color: isHighest ? 'var(--accent-cyan)' : 'var(--text-muted)', fontWeight: 600 }}>{pct}%</span>
      </div>
      <div style={{ height: '4px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: isHighest ? 'var(--grad-cyan)' : 'rgba(255,255,255,0.15)',
          borderRadius: '2px',
          transition: 'width 0.4s ease',
        }} />
      </div>
    </div>
  );
}

export default function FaceAnalysis({ onBiomarkersUpdate, onComplete }) {
  const { videoRef, expressions, isActive, blinkRate, startTracking, stopTracking, error } = useFaceTracking();

  useEffect(() => {
    if (expressions && isActive) {
      onBiomarkersUpdate?.({
        valence: expressions.valence,
        arousal: expressions.arousal,
        blinkRate,
      });
    }
  }, [expressions, blinkRate, isActive]);

  const handleComplete = () => {
    onComplete?.({ expressions, blinkRate });
  };

  return (
    <div className="card" style={{ padding: '1.75rem' }}>
      <div className="flex justify-between items-center mb-3">
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700 }}>
            👁 Facial Expression Analysis
          </h3>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Valence / arousal tracking via webcam
          </div>
        </div>
        {isActive && (
          <div className="flex items-center gap-1">
            <div className="pulse-dot active" />
            <span style={{ fontSize: '0.8rem', color: 'var(--alert-normal)' }}>Live</span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
        {/* Webcam */}
        <div style={{ flex: '0 0 280px' }}>
          <div className="webcam-feed" style={{ height: '210px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <video
              ref={videoRef}
              width="280"
              height="210"
              muted
              playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: isActive ? 'block' : 'none' }}
            />
            {!isActive && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📷</div>
                <div style={{ fontSize: '0.85rem' }}>Camera preview appears here</div>
              </div>
            )}
          </div>

          {isActive && expressions && (
            <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.75rem' }}>
              <div style={{ flex: 1, background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)', padding: '0.6rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Valence</div>
                <div style={{
                  fontSize: '1.2rem', fontFamily: 'var(--font-display)', fontWeight: 700,
                  color: expressions.valence > 0 ? 'var(--alert-normal)' : expressions.valence < -0.2 ? 'var(--alert-critical)' : 'var(--alert-informative)',
                }}>
                  {expressions.valence?.toFixed(2)}
                </div>
              </div>
              <div style={{ flex: 1, background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)', padding: '0.6rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Arousal</div>
                <div style={{ fontSize: '1.2rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                  {expressions.arousal?.toFixed(2)}
                </div>
              </div>
              <div style={{ flex: 1, background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)', padding: '0.6rem', textAlign: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Blink/min</div>
                <div style={{ fontSize: '1.2rem', fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent-violet)' }}>
                  {blinkRate || '—'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Expressions panel */}
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.75rem', fontWeight: 600 }}>
            Expression Probabilities
          </div>
          {expressions ? (
            Object.entries(EXPRESSION_LABELS).map(([key]) => (
              <ExpressionBar key={key} name={key} value={expressions[key]} />
            ))
          ) : (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0' }}>
              Start tracking to see live expression data.
            </div>
          )}

          {error && (
            <div style={{ padding: '0.6rem 0.75rem', background: 'rgba(255,23,68,0.1)', borderRadius: 'var(--radius-sm)', color: 'var(--alert-critical)', fontSize: '0.82rem', marginTop: '0.75rem' }}>
              ⚠ {error}
            </div>
          )}
        </div>
      </div>

      <div className="flex" style={{ gap: '0.75rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
        {!isActive ? (
          <button id="face-start-btn" className="btn btn-primary" onClick={startTracking}>
            ▶ Start Camera
          </button>
        ) : (
          <button className="btn btn-danger" onClick={stopTracking}>
            ⏹ Stop Camera
          </button>
        )}
        {isActive && expressions && (
          <button className="btn btn-secondary" onClick={handleComplete} style={{ borderColor: 'var(--border-accent)', color: 'var(--accent-cyan)' }}>
            ✓ Use Results
          </button>
        )}
      </div>
    </div>
  );
}
