/**
 * Cognitive Load (L_cog) computation — mirrors the backend formula
 * L_cog = w1 * (Δt_resp / t_base) + w2 * e_rate + w3 * σ²_att
 */

const WEIGHTS = { responseTime: 0.40, errorRate: 0.35, attentionVariance: 0.25 };

export const ALERT_LEVELS = {
  normal:      { label: 'Normal',      color: '#00e676', min: 0,    max: 0.35 },
  informative: { label: 'Informative', color: '#ffe57f', min: 0.35, max: 0.55 },
  warning:     { label: 'Warning',     color: '#ff9800', min: 0.55, max: 0.75 },
  critical:    { label: 'Critical',    color: '#ff1744', min: 0.75, max: 1.0  },
};

/**
 * Determine alert level from L_cog score
 */
export function getAlertLevel(lcog) {
  if (lcog < 0.35) return 'normal';
  if (lcog < 0.55) return 'informative';
  if (lcog < 0.75) return 'warning';
  return 'critical';
}

/**
 * Compute component scores and final L_cog from biomarkers
 * @param {Object} biomarkers - { speechRate, hesitationCount, ideaDensity,
 *                               tmtCompletionTime, tmtErrorCount, tmtCursorVelocityVariance,
 *                               valence, transcript }
 * @param {number} baselineResponseTime - seconds (default 30)
 */
export function computeLcog(biomarkers = {}, baselineResponseTime = 30) {
  const {
    speechRate,
    hesitationCount,
    ideaDensity,
    tmtCompletionTime,
    tmtErrorCount,
    tmtCursorVelocityVariance,
    valence,
    transcript = '',
  } = biomarkers;

  // --- Component 1: Response time ---
  let rtComponent;
  if (tmtCompletionTime != null) {
    rtComponent = Math.min(tmtCompletionTime / baselineResponseTime, 2.0) / 2.0;
  } else if (speechRate != null) {
    const normalRate = 130;
    rtComponent = Math.max(0, 1 - speechRate / normalRate);
  } else {
    rtComponent = 0.3;
  }
  rtComponent = clamp(rtComponent, 0, 1);

  // --- Component 2: Error rate ---
  let eRate;
  if (tmtErrorCount != null) {
    eRate = Math.min(tmtErrorCount / 10, 1.0);
  } else if (hesitationCount != null) {
    const words = transcript.trim().split(/\s+/).filter(Boolean).length || 50;
    eRate = Math.min(hesitationCount / Math.max(words / 5, 1), 1.0);
  } else {
    eRate = 0.2;
  }
  eRate = clamp(eRate, 0, 1);

  // --- Component 3: Attention variance ---
  let attVar;
  if (tmtCursorVelocityVariance != null) {
    attVar = Math.min(tmtCursorVelocityVariance / 1000, 1.0);
  } else if (ideaDensity != null) {
    attVar = Math.max(0, 1 - ideaDensity / 0.5);
  } else if (valence != null) {
    attVar = Math.max(0, (0 - valence) / 2 + 0.5);
  } else {
    attVar = 0.25;
  }
  attVar = clamp(attVar, 0, 1);

  const lcog = clamp(
    WEIGHTS.responseTime * rtComponent +
    WEIGHTS.errorRate * eRate +
    WEIGHTS.attentionVariance * attVar,
    0, 1
  );

  return {
    lcog: parseFloat(lcog.toFixed(4)),
    components: {
      responseTime: parseFloat(rtComponent.toFixed(4)),
      errorRate: parseFloat(eRate.toFixed(4)),
      attentionVariance: parseFloat(attVar.toFixed(4)),
    },
  };
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

/**
 * Get color for a given L_cog score
 */
export function getLcogColor(lcog) {
  return ALERT_LEVELS[getAlertLevel(lcog)]?.color ?? '#00e676';
}

/**
 * Get recommendations based on alert level
 */
export function getRecommendations(level) {
  const recs = {
    normal: [
      'Continue regular monitoring schedule.',
      'Encourage light cognitive exercises daily.',
    ],
    informative: [
      'Schedule a follow-up assessment within 2 weeks.',
      'Monitor sleep quality and hydration.',
      'Increase social engagement activities.',
    ],
    warning: [
      'Notify primary caregiver immediately.',
      'Schedule neurologist consultation within 48 hours.',
      'Review medications for cognitive side effects.',
      'Reduce environmental stressors.',
    ],
    critical: [
      'URGENT: Contact emergency caregiver or healthcare provider.',
      'Do not leave patient unattended.',
      'Document all recent behavioral changes.',
      'Prepare for clinical evaluation.',
    ],
  };
  return recs[level] ?? [];
}
