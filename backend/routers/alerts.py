"""Alert management router."""

import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException
from ..models.schemas import Alert, AlertLevel

router = APIRouter(prefix="/alerts", tags=["alerts"])

# In-memory alert store
_alerts: dict[str, Alert] = {}

ALERT_MESSAGES = {
    AlertLevel.NORMAL: "Cognitive load within normal range. No action required.",
    AlertLevel.INFORMATIVE: "Slightly elevated cognitive load detected. Monitoring recommended.",
    AlertLevel.WARNING: "Significant cognitive load increase. Caregiver notification sent.",
    AlertLevel.CRITICAL: "CRITICAL: Severe cognitive load spike. Immediate intervention required.",
}


@router.get("/", response_model=List[Alert])
async def list_alerts(patient_id: str = None, unacknowledged_only: bool = False):
    alerts = list(_alerts.values())
    if patient_id:
        alerts = [a for a in alerts if a.patient_id == patient_id]
    if unacknowledged_only:
        alerts = [a for a in alerts if not a.acknowledged]
    return sorted(alerts, key=lambda a: a.timestamp, reverse=True)


@router.post("/", response_model=Alert)
async def create_alert(
    patient_id: str,
    patient_name: str,
    level: AlertLevel,
    lcog_score: float,
    recommendations: List[str],
):
    aid = str(uuid.uuid4())[:8]
    alert = Alert(
        id=aid,
        patient_id=patient_id,
        patient_name=patient_name,
        level=level,
        lcog_score=lcog_score,
        message=ALERT_MESSAGES[level],
        recommendations=recommendations,
        timestamp=datetime.utcnow(),
        acknowledged=False,
    )
    _alerts[aid] = alert
    return alert


@router.patch("/{alert_id}/acknowledge", response_model=Alert)
async def acknowledge_alert(alert_id: str):
    if alert_id not in _alerts:
        raise HTTPException(status_code=404, detail="Alert not found.")
    _alerts[alert_id].acknowledged = True
    return _alerts[alert_id]


@router.delete("/{alert_id}")
async def delete_alert(alert_id: str):
    if alert_id not in _alerts:
        raise HTTPException(status_code=404, detail="Alert not found.")
    del _alerts[alert_id]
    return {"detail": "Deleted."}
