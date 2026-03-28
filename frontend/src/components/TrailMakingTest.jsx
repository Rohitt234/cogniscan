/**
 * TrailMakingTest — Canvas-based Digital TMT (Part A: 1→2→3…)
 * Measures: completion time, error count, cursor velocity variance
 */

import { useRef, useState, useEffect, useCallback } from 'react';

const CANVAS_W = 620;
const CANVAS_H = 420;
const NODE_R = 24;
const TOTAL_NODES = 13;

function randomPositions(count, w, h, r) {
  const positions = [];
  const maxAttempts = 200;
  for (let i = 0; i < count; i++) {
    let pos, attempts = 0;
    do {
      pos = {
        x: r + Math.random() * (w - 2 * r),
        y: r + Math.random() * (h - 2 * r),
      };
      attempts++;
    } while (
      positions.some(p => Math.hypot(p.x - pos.x, p.y - pos.y) < r * 2.8) &&
      attempts < maxAttempts
    );
    positions.push(pos);
  }
  return positions;
}

export default function TrailMakingTest({ onComplete }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    nodes: [],
    nextIdx: 0,
    startTime: null,
    errorCount: 0,
    trail: [],
    velocities: [],
    lastPos: null,
    lastTime: null,
    done: false,
  });

  const [status, setStatus] = useState('idle'); // idle | running | done | error
  const [stats, setStats] = useState(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const s = stateRef.current;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Background grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x < CANVAS_W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke(); }
    for (let y = 0; y < CANVAS_H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke(); }

    // Draw trail lines
    if (s.trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(s.trail[0].x, s.trail[0].y);
      for (let i = 1; i < s.trail.length; i++) ctx.lineTo(s.trail[i].x, s.trail[i].y);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw nodes
    s.nodes.forEach((node, i) => {
      const isCompleted = i < s.nextIdx;
      const isNext = i === s.nextIdx;
      const isFuture = i > s.nextIdx;

      // Glow for next
      if (isNext) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, NODE_R + 10, 0, Math.PI * 2);
        const glow = ctx.createRadialGradient(node.x, node.y, NODE_R, node.x, node.y, NODE_R + 12);
        glow.addColorStop(0, 'rgba(0,229,255,0.4)');
        glow.addColorStop(1, 'rgba(0,229,255,0)');
        ctx.fillStyle = glow;
        ctx.fill();
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, NODE_R, 0, Math.PI * 2);
      if (isCompleted) {
        ctx.fillStyle = 'rgba(0, 200, 167, 0.25)';
        ctx.strokeStyle = '#00c9a7';
      } else if (isNext) {
        ctx.fillStyle = 'rgba(0, 229, 255, 0.2)';
        ctx.strokeStyle = '#00e5ff';
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      }
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      // Number label
      ctx.fillStyle = isCompleted ? '#00c9a7' : isNext ? '#00e5ff' : 'rgba(255,255,255,0.5)';
      ctx.font = `bold 14px 'Space Grotesk', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), node.x, node.y);
    });
  }, []);

  const initTest = useCallback(() => {
    const nodes = randomPositions(TOTAL_NODES, CANVAS_W, CANVAS_H, NODE_R + 4);
    stateRef.current = {
      nodes,
      nextIdx: 0,
      startTime: Date.now(),
      errorCount: 0,
      trail: [],
      velocities: [],
      lastPos: null,
      lastTime: null,
      done: false,
    };
    setStatus('running');
    setStats(null);
    setTimeout(draw, 50);
  }, [draw]);

  const handleCanvasClick = useCallback((e) => {
    const s = stateRef.current;
    if (s.done || status !== 'running') return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const now = Date.now();

    // Velocity tracking
    if (s.lastPos && s.lastTime) {
      const dt = (now - s.lastTime) / 1000;
      const dist = Math.hypot(mx - s.lastPos.x, my - s.lastPos.y);
      if (dt > 0) s.velocities.push(dist / dt);
    }
    s.lastPos = { x: mx, y: my };
    s.lastTime = now;

    const target = s.nodes[s.nextIdx];
    const dist = Math.hypot(mx - target.x, my - target.y);

    if (dist <= NODE_R + 6) {
      // Correct click
      s.trail.push({ x: target.x, y: target.y });
      s.nextIdx++;

      if (s.nextIdx >= s.nodes.length) {
        // Completed!
        s.done = true;
        const elapsed = (Date.now() - s.startTime) / 1000;
        const vels = s.velocities;
        const meanV = vels.length ? vels.reduce((a, b) => a + b, 0) / vels.length : 0;
        const varV = vels.length
          ? vels.reduce((a, b) => a + Math.pow(b - meanV, 2), 0) / vels.length
          : 0;

        const result = {
          tmtCompletionTime: parseFloat(elapsed.toFixed(2)),
          tmtErrorCount: s.errorCount,
          tmtCursorVelocityVariance: parseFloat(varV.toFixed(2)),
        };
        setStats(result);
        setStatus('done');
        onComplete?.(result);
      }
    } else {
      // Error — wrong circle or empty space
      s.errorCount++;
      // Flash red on canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(255, 23, 68, 0.15)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        setTimeout(draw, 150);
      }
    }
    draw();
  }, [status, draw]);

  useEffect(() => {
    if (status === 'idle') {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = "16px 'Inter', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Press "Start Test" to begin the Trail Making Test', CANVAS_W / 2, CANVAS_H / 2);
    }
  }, [status]);

  return (
    <div className="card" style={{ padding: '1.75rem' }}>
      <div className="flex justify-between items-center mb-3">
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700 }}>
            🔗 Trail Making Test (TMT-A)
          </h3>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Click the numbered circles 1 → 2 → 3 … in order as quickly as possible
          </div>
        </div>
        {status === 'running' && (
          <div className="flex items-center gap-1">
            <div className="pulse-dot active" />
            <span style={{ fontSize: '0.8rem', color: 'var(--alert-normal)' }}>In Progress</span>
          </div>
        )}
        {status === 'done' && (
          <span className="badge badge-normal">✓ Complete</span>
        )}
      </div>

      {/* Canvas */}
      <div className="tmt-canvas-wrapper" style={{ marginBottom: '1rem' }}>
        <canvas
          ref={canvasRef}
          id="tmt-canvas"
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleCanvasClick}
          style={{ width: '100%', cursor: status === 'running' ? 'crosshair' : 'default', display: 'block' }}
        />
      </div>

      {/* Stats */}
      {stats && (
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {[
            ['⏱ Time', `${stats.tmtCompletionTime}s`, stats.tmtCompletionTime > 90 ? 'var(--alert-warning)' : 'var(--accent-teal)'],
            ['❌ Errors', stats.tmtErrorCount, stats.tmtErrorCount > 3 ? 'var(--alert-warning)' : 'var(--accent-cyan)'],
            ['📊 Velocity Var', stats.tmtCursorVelocityVariance, 'var(--accent-violet)'],
          ].map(([label, val, color]) => (
            <div key={label} style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-sm)', padding: '0.75rem 1.25rem', flex: 1, minWidth: 120 }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.3rem' }}>{label}</div>
              <div style={{ fontSize: '1.4rem', fontFamily: 'var(--font-display)', fontWeight: 700, color }}>{val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
        <button
          id="tmt-start-btn"
          className="btn btn-primary"
          onClick={initTest}
          disabled={status === 'running'}
        >
          {status === 'idle' ? '▶ Start Test' : status === 'done' ? '↺ Retry' : '⏳ Running…'}
        </button>
        {status === 'running' && (
          <button className="btn btn-secondary" onClick={() => { stateRef.current.done = true; setStatus('idle'); }}>
            Abort
          </button>
        )}
      </div>
    </div>
  );
}
