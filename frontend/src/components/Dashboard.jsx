/**
 * Dashboard — Caregiver overview: stats, score history chart, alerts, patient switcher
 */

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import CognitiveScore from './CognitiveScore.jsx';
import AlertPanel from './AlertPanel.jsx';
import { getLcogColor, ALERT_LEVELS } from '../utils/cognitiveLoad.js';

// Generate realistic demo session history
function genHistory(n = 14) {
  const data = [];
  let base = 0.32;
  const now = Date.now();
  for (let i = n - 1; i >= 0; i--) {
    base = Math.min(Math.max(base + (Math.random() - 0.46) * 0.06, 0.15), 0.85);
    data.push({
      date: new Date(now - i * 24 * 3600 * 1000).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      lcog: parseFloat(base.toFixed(3)),
    });
  }
  return data;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  const color = getLcogColor(val);
  return (
    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.6rem 0.9rem' }}>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{label}</div>
      <div style={{ fontSize: '1rem', fontFamily: 'var(--font-display)', fontWeight: 700, color }}>
        L<sub>cog</sub>: {(val * 100).toFixed(1)}
      </div>
    </div>
  );
};

export default function Dashboard({ currentResult, alerts, onAcknowledge, activePatient }) {
  const [history] = useState(() => genHistory(14));
  const latestLcog = currentResult?.lcog ?? history[history.length - 1].lcog;
  const color = getLcogColor(latestLcog);
  const level = currentResult?.level ?? 'normal';
  const levelInfo = ALERT_LEVELS[level] ?? {};

  const avgLcog = history.reduce((s, d) => s + d.lcog, 0) / history.length;
  const trend = history[history.length - 1].lcog - history[history.length - 7].lcog;
  const urgentAlerts = alerts.filter(a => !a.acknowledged && ['critical', 'warning'].includes(a.level)).length;

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-3" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">
            {activePatient ? `${activePatient.name}'s Dashboard` : 'Caregiver Dashboard'}
          </h1>
          <p className="page-subtitle">
            Real-time cognitive monitoring · {new Date().toLocaleDateString('en', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        {urgentAlerts > 0 && (
          <div style={{
            background: 'rgba(255,23,68,0.12)', border: '1px solid rgba(255,23,68,0.3)',
            borderRadius: 'var(--radius-sm)', padding: '0.5rem 1rem',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            animation: 'pulse-anim 2s infinite',
          }}>
            <span style={{ fontSize: '1.1rem' }}>🔴</span>
            <span style={{ fontWeight: 600, color: 'var(--alert-critical)', fontSize: '0.9rem' }}>
              {urgentAlerts} urgent alert{urgentAlerts !== 1 ? 's' : ''} require attention
            </span>
          </div>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid-4 mb-3">
        {[
          {
            icon: '🧠', label: 'Current L_cog',
            value: `${(latestLcog * 100).toFixed(0)}`,
            sub: levelInfo.label ?? 'Normal',
            bg: `${color}22`, color,
          },
          {
            icon: '📊', label: '14-Day Average',
            value: `${(avgLcog * 100).toFixed(0)}`,
            sub: 'Baseline',
            bg: 'rgba(79,142,247,0.12)', color: 'var(--accent-blue)',
          },
          {
            icon: '📈', label: '7-Day Trend',
            value: trend > 0 ? `+${(trend * 100).toFixed(1)}` : `${(trend * 100).toFixed(1)}`,
            sub: trend > 0.03 ? 'Worsening' : trend < -0.03 ? 'Improving' : 'Stable',
            bg: trend > 0.03 ? 'rgba(255,152,0,0.12)' : 'rgba(0,230,118,0.12)',
            color: trend > 0.03 ? 'var(--alert-warning)' : 'var(--alert-normal)',
          },
          {
            icon: '🚨', label: 'Unread Alerts',
            value: urgentAlerts,
            sub: alerts.filter(a => !a.acknowledged).length + ' total unread',
            bg: urgentAlerts > 0 ? 'rgba(255,23,68,0.12)' : 'rgba(0,230,118,0.12)',
            color: urgentAlerts > 0 ? 'var(--alert-critical)' : 'var(--alert-normal)',
          },
        ].map((stat) => (
          <div key={stat.label} className="stat-card" style={{ background: stat.bg, borderColor: `${stat.color}33` }}>
            <div className="stat-icon" style={{ background: stat.bg, fontSize: '1.4rem' }}>{stat.icon}</div>
            <div className="stat-info">
              <div className="value" style={{ color: stat.color }}>{stat.value}</div>
              <div className="label">{stat.label}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{stat.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Score + Chart row */}
      <div className="grid-2 mb-3">
        {/* L_cog chart */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>
            14-Day L<sub>cog</sub> Trend
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Cognitive load index over time
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={currentResult ? [...history, { date: 'Now', lcog: currentResult.lcog }] : history}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 1]} tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => (v * 100).toFixed(0)} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0.35} stroke="rgba(255,229,127,0.4)" strokeDasharray="4 4" />
              <ReferenceLine y={0.55} stroke="rgba(255,152,0,0.4)" strokeDasharray="4 4" />
              <ReferenceLine y={0.75} stroke="rgba(255,23,68,0.4)" strokeDasharray="4 4" />
              <Line
                type="monotone" dataKey="lcog"
                stroke="var(--accent-cyan)" strokeWidth={2}
                dot={{ r: 3, fill: 'var(--accent-cyan)', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#fff' }}
              />
            </LineChart>
          </ResponsiveContainer>
          {/* Legend */}
          <div className="flex" style={{ gap: '1rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
            {[['Normal', 'var(--alert-normal)'], ['Info', 'var(--alert-informative)'], ['Warning', 'var(--alert-warning)'], ['Critical', 'var(--alert-critical)']].map(([l, c]) => (
              <div key={l} className="flex items-center gap-1" style={{ gap: '0.35rem' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{l}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Current score */}
        <CognitiveScore result={currentResult} />
      </div>

      {/* Alert panel */}
      <AlertPanel alerts={alerts} onAcknowledge={onAcknowledge} />
    </div>
  );
}
