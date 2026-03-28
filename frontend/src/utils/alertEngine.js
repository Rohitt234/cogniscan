/**
 * Alert engine — generates and manages tiered caregiver alerts
 */

import { getAlertLevel, getRecommendations } from './cognitiveLoad.js';

const ALERT_MESSAGES = {
  normal:      'Cognitive load within normal parameters. No action required.',
  informative: 'Slightly elevated cognitive load detected. Monitoring recommended.',
  warning:     'Significant cognitive load increase. Caregiver notification sent.',
  critical:    'CRITICAL: Severe cognitive load spike. Immediate intervention required.',
};

const ALERT_ICONS = {
  normal:      '🟢',
  informative: '🟡',
  warning:     '🟠',
  critical:    '🔴',
};

/**
 * Create an alert object from an L_cog score + patient info
 */
export function createAlert(lcog, patientId, patientName) {
  const level = getAlertLevel(lcog);
  return {
    id: crypto.randomUUID?.() ?? `alert-${Date.now()}`,
    patientId,
    patientName,
    level,
    lcogScore: lcog,
    icon: ALERT_ICONS[level],
    message: ALERT_MESSAGES[level],
    recommendations: getRecommendations(level),
    timestamp: new Date().toISOString(),
    acknowledged: false,
  };
}

/**
 * Acknowledge an alert in a list (immutable)
 */
export function acknowledgeAlert(alerts, alertId) {
  return alerts.map(a => a.id === alertId ? { ...a, acknowledged: true } : a);
}

/**
 * Filter alerts by level
 */
export function filterAlerts(alerts, { level, patientId, unacknowledgedOnly } = {}) {
  let result = [...alerts];
  if (level) result = result.filter(a => a.level === level);
  if (patientId) result = result.filter(a => a.patientId === patientId);
  if (unacknowledgedOnly) result = result.filter(a => !a.acknowledged);
  return result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

/**
 * Count unacknowledged critical + warning alerts
 */
export function countUrgentAlerts(alerts) {
  return alerts.filter(a => !a.acknowledged && ['critical', 'warning'].includes(a.level)).length;
}

export { ALERT_MESSAGES, ALERT_ICONS };
