/**
 * CognitiveScore — Animated L_cog ring + component breakdown
 */

import { useEffect, useRef } from 'react';
import { getLcogColor, ALERT_LEVELS, getAlertLevel } from '../utils/cognitiveLoad.js';

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ScoreRing({ lcog, color }) {
  const dashOffset = CIRCUMFERENCE * (1 - lcog);

  return (
    <div className="score-ring">
      <svg width="160" height="160" viewBox="0 0 160 160">
        {/* Track */}
        <circle cx="80" cy="80" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
        {/* Progress */}
        <circle
          cx="80" cy="80" r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.34,1.56,0.64,1), stroke 0.6s ease' }}
        />
        {/* Glow */}
        <circle
          cx="80" cy="80" r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          opacity="0.3"
          filter="url(#glow)"
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.34,1.56,0.64,1)' }}
        />
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
      </svg>
      <div className="score-value">
        <div className="number" style={{ color }}>{(lcog * 100).toFixed(0)}</div>
        <div className="label">L<sub>cog</sub></div>
      </div>
    </div>
  );
}

function ComponentBar({ label, value, color }) {
  return (
    <div style={{ marginBottom: '0.75rem' }}>
      <div className="flex justify-between text-sm mb-1" style={{ marginBottom: '0.35rem' }}>
        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ color, fontWeight: 600 }}>{(value * 100).toFixed(1)}%</span>
      </div>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${value * 100}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function CognitiveScore({ result, compact = false }) {
  if (!result) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🧠</div>
        <div style={{ color: 'var(--text-secondary)' }}>
          No analysis yet. Complete a test module to generate your cognitive load score.
        </div>
      </div>
    );
  }

  const { lcog, components, level, recommendations } = result;
  const color = getLcogColor(lcog);
  const levelInfo = ALERT_LEVELS[level];

  if (compact) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <ScoreRing lcog={lcog} color={color} />
        <div>
          <div className={`badge badge-${level}`}>{levelInfo.label}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
            Cognitive Load Score
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: '1.75rem' }}>
      <div className="flex justify-between items-center mb-3">
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700 }}>
            Cognitive Load Index
          </h3>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Composite L<sub>cog</sub> score
          </div>
        </div>
        <div className={`badge badge-${level}`}>
          {levelInfo.label}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="score-ring-container">
          <ScoreRing lcog={lcog} color={color} />
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            {new Date(result.timestamp).toLocaleTimeString()}
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ marginBottom: '1rem', fontSize: '0.82rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
            Component Breakdown
          </div>
          <ComponentBar label="Response Time" value={components.responseTime} color="var(--accent-cyan)" />
          <ComponentBar label="Error Rate"    value={components.errorRate}    color="var(--accent-violet)" />
          <ComponentBar label="Attention Var" value={components.attentionVariance} color="var(--accent-teal)" />
        </div>
      </div>

      {recommendations.length > 0 && (
        <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-sm)', borderLeft: `3px solid ${color}` }}>
          <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.6rem', fontWeight: 600 }}>
            Clinical Recommendations
          </div>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {recommendations.map((r, i) => (
              <li key={i} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.5rem' }}>
                <span style={{ color }}>›</span> {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
