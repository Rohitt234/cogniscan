/**
 * AlertPanel — real-time tiered alert feed with acknowledge functionality
 */

import { useState } from 'react';
import { ALERT_LEVELS } from '../utils/cognitiveLoad.js';

const LEVEL_EMOJI = {
  normal: '🟢', informative: '🟡', warning: '🟠', critical: '🔴',
};

function formatTimestamp(iso) {
  const d = new Date(iso);
  return d.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
}

function AlertCard({ alert, onAcknowledge }) {
  const [expanded, setExpanded] = useState(alert.level === 'critical');
  const levelInfo = ALERT_LEVELS[alert.level] ?? {};
  const color = levelInfo.color;

  return (
    <div
      className={`alert-card alert-${alert.level}`}
      style={{
        opacity: alert.acknowledged ? 0.5 : 1,
        marginBottom: '0.75rem',
        cursor: 'pointer',
      }}
      onClick={() => setExpanded(e => !e)}
    >
      <div className="flex items-center justify-between" style={{ gap: '0.75rem' }}>
        <div className="flex items-center" style={{ gap: '0.75rem' }}>
          <span style={{ fontSize: '1.2rem' }}>{LEVEL_EMOJI[alert.level]}</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{alert.patientName}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {formatTimestamp(alert.timestamp)}
            </div>
          </div>
        </div>
        <div className="flex items-center" style={{ gap: '0.6rem' }}>
          <span className={`badge badge-${alert.level}`}>
            L<sub>cog</sub>: {(alert.lcogScore * 100).toFixed(0)}
          </span>
          {!alert.acknowledged && (
            <button
              className="btn btn-sm btn-secondary"
              onClick={(e) => { e.stopPropagation(); onAcknowledge(alert.id); }}
              style={{ fontSize: '0.73rem' }}
              title="Acknowledge alert"
            >
              ✓ Ack
            </button>
          )}
        </div>
      </div>

      <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        {alert.message}
      </div>

      {expanded && alert.recommendations?.length > 0 && (
        <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight: 600 }}>
            Recommendations
          </div>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {alert.recommendations.map((r, i) => (
              <li key={i} style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.5rem' }}>
                <span style={{ color }}>›</span> {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AlertPanel({ alerts = [], onAcknowledge }) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all'
    ? alerts
    : filter === 'unread'
    ? alerts.filter(a => !a.acknowledged)
    : alerts.filter(a => a.level === filter);

  const urgentCount = alerts.filter(a => !a.acknowledged && ['critical', 'warning'].includes(a.level)).length;

  return (
    <div className="card" style={{ padding: '1.5rem' }}>
      <div className="flex justify-between items-center mb-2">
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700 }}>
            Alert Feed
            {urgentCount > 0 && (
              <span style={{
                background: 'var(--alert-critical)', color: '#fff',
                borderRadius: '999px', fontSize: '0.7rem',
                padding: '0.1rem 0.5rem', marginLeft: '0.6rem', fontWeight: 700,
              }}>
                {urgentCount}
              </span>
            )}
          </h3>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            {alerts.length} total events
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex" style={{ gap: '0.4rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {['all', 'unread', 'critical', 'warning', 'informative', 'normal'].map(f => (
          <button
            key={f}
            className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(f)}
            style={{ textTransform: 'capitalize', fontSize: '0.75rem' }}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          No alerts {filter !== 'all' ? `matching "${filter}"` : 'yet'}
        </div>
      ) : (
        <div style={{ maxHeight: '500px', overflowY: 'auto', paddingRight: '0.25rem' }}>
          {filtered.map(a => (
            <AlertCard key={a.id} alert={a} onAcknowledge={onAcknowledge} />
          ))}
        </div>
      )}
    </div>
  );
}
