/**
 * useCognitiveScore — aggregates multimodal biomarkers and computes L_cog
 * Manages the session state across speech, face, and TMT modules.
 */

import { useState, useCallback } from 'react';
import { computeLcog, getAlertLevel, getRecommendations } from '../utils/cognitiveLoad.js';
import { createAlert } from '../utils/alertEngine.js';

const DEFAULT_SESSION = {
  // Speech
  transcript: '',
  speechRate: null,
  hesitationCount: null,
  ideaDensity: null,
  pronounRatio: null,
  // Face
  valence: null,
  arousal: null,
  blinkRate: null,
  // TMT
  tmtCompletionTime: null,
  tmtErrorCount: null,
  tmtCursorVelocityVariance: null,
};

export function useCognitiveScore() {
  const [session, setSession] = useState(DEFAULT_SESSION);
  const [result, setResult] = useState(null);
  const [alerts, setAlerts] = useState([]);

  const updateSpeechBiomarkers = useCallback((data) => {
    setSession(prev => ({ ...prev, ...data }));
  }, []);

  const updateFaceBiomarkers = useCallback((data) => {
    setSession(prev => ({ ...prev, ...data }));
  }, []);

  const updateTmtBiomarkers = useCallback((data) => {
    setSession(prev => ({ ...prev, ...data }));
  }, []);

  const compute = useCallback((patientId = 'demo', patientName = 'Demo Patient') => {
    const { lcog, components } = computeLcog(session);
    const level = getAlertLevel(lcog);
    const recommendations = getRecommendations(level);

    const computedResult = {
      lcog,
      components,
      level,
      recommendations,
      timestamp: new Date().toISOString(),
      patientId,
      patientName,
    };

    setResult(computedResult);

    // Add alert
    const alert = createAlert(lcog, patientId, patientName);
    setAlerts(prev => [alert, ...prev]);

    return computedResult;
  }, [session]);

  const reset = useCallback(() => {
    setSession(DEFAULT_SESSION);
    setResult(null);
  }, []);

  const acknowledgeAlert = useCallback((alertId) => {
    setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, acknowledged: true } : a));
  }, []);

  return {
    session,
    result,
    alerts,
    updateSpeechBiomarkers,
    updateFaceBiomarkers,
    updateTmtBiomarkers,
    compute,
    reset,
    acknowledgeAlert,
  };
}
