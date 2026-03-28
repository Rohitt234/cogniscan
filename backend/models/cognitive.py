"""Cognitive Load (L_cog) computation engine."""

from ..models.schemas import BiomarkerData, AlertLevel
from typing import Tuple


WEIGHTS = {
    "response_time": 0.40,
    "error_rate": 0.35,
    "attention_variance": 0.25,
}

ALERT_THRESHOLDS = {
    AlertLevel.NORMAL: (0.0, 0.35),
    AlertLevel.INFORMATIVE: (0.35, 0.55),
    AlertLevel.WARNING: (0.55, 0.75),
    AlertLevel.CRITICAL: (0.75, 1.0),
}

RECOMMENDATIONS = {
    AlertLevel.NORMAL: [
        "Continue regular monitoring schedule.",
        "Encourage light cognitive exercises daily.",
    ],
    AlertLevel.INFORMATIVE: [
        "Schedule a follow-up cognitive assessment within 2 weeks.",
        "Monitor sleep quality and hydration.",
        "Consider increasing social engagement activities.",
    ],
    AlertLevel.WARNING: [
        "Notify primary caregiver immediately.",
        "Schedule neurologist consultation within 48 hours.",
        "Review current medications for cognitive side effects.",
        "Reduce environmental stressors.",
    ],
    AlertLevel.CRITICAL: [
        "URGENT: Contact emergency caregiver or healthcare provider.",
        "Do not leave patient unattended.",
        "Document all recent behavioral changes.",
        "Prepare for clinical evaluation — bring recent assessment history.",
    ],
}


def compute_lcog(
    biomarkers: BiomarkerData,
    baseline_response_time: float = 30.0,
) -> Tuple[float, dict]:
    """
    Compute cognitive load score using the formula:
    L_cog = w1 * (Δt_resp / t_base) + w2 * e_rate + w3 * σ²_att

    Returns (lcog_score, component_scores)
    """
    components = {}

    # --- Component 1: Response time deviation ---
    if biomarkers.tmt_completion_time is not None:
        delta_t = biomarkers.tmt_completion_time
        # Normalize: baseline ~30s, max ~180s
        rt_component = min(delta_t / baseline_response_time, 2.0) / 2.0
    elif biomarkers.speech_rate is not None:
        # Slow speech rate (<80 wpm) maps to higher cognitive load
        normal_rate = 130.0
        rt_component = max(0.0, 1.0 - biomarkers.speech_rate / normal_rate)
    else:
        rt_component = 0.3  # default moderate
    components["response_time"] = round(rt_component, 4)

    # --- Component 2: Error rate ---
    if biomarkers.tmt_error_count is not None:
        # Max meaningful errors ~10
        e_rate = min(biomarkers.tmt_error_count / 10.0, 1.0)
    elif biomarkers.hesitation_count is not None:
        # Hesitations per word approximation
        words = len(biomarkers.transcript.split()) if biomarkers.transcript else 50
        e_rate = min(biomarkers.hesitation_count / max(words / 5, 1), 1.0)
    else:
        e_rate = 0.2
    components["error_rate"] = round(e_rate, 4)

    # --- Component 3: Attention variance ---
    if biomarkers.tmt_cursor_velocity_variance is not None:
        # Normalize variance — higher variance = worse attention
        att_var = min(biomarkers.tmt_cursor_velocity_variance / 1000.0, 1.0)
    elif biomarkers.idea_density is not None:
        # Low idea density = cognitive decline marker
        # Normal range: 0.4–0.6; below 0.3 is concerning
        att_var = max(0.0, 1.0 - biomarkers.idea_density / 0.5)
    elif biomarkers.valence is not None:
        # Highly negative valence correlates with distress/cognitive load
        att_var = max(0.0, (0 - biomarkers.valence) / 2.0 + 0.5)
    else:
        att_var = 0.25
    components["attention_variance"] = round(att_var, 4)

    # --- Final L_cog ---
    lcog = (
        WEIGHTS["response_time"] * components["response_time"]
        + WEIGHTS["error_rate"] * components["error_rate"]
        + WEIGHTS["attention_variance"] * components["attention_variance"]
    )
    lcog = round(min(max(lcog, 0.0), 1.0), 4)

    return lcog, components


def get_alert_level(lcog: float) -> AlertLevel:
    for level, (low, high) in ALERT_THRESHOLDS.items():
        if low <= lcog < high or (level == AlertLevel.CRITICAL and lcog >= 0.75):
            return level
    return AlertLevel.NORMAL


def get_recommendations(level: AlertLevel) -> list:
    return RECOMMENDATIONS.get(level, [])
