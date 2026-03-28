"""Pydantic schemas for Cogniscan API."""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class AlertLevel(str, Enum):
    NORMAL = "normal"
    INFORMATIVE = "informative"
    WARNING = "warning"
    CRITICAL = "critical"


class PatientCreate(BaseModel):
    name: str
    age: int
    caregiver_name: Optional[str] = None
    caregiver_contact: Optional[str] = None
    notes: Optional[str] = None


class Patient(PatientCreate):
    id: str
    created_at: datetime
    sessions: List[str] = []


class BiomarkerData(BaseModel):
    # Speech biomarkers
    speech_rate: Optional[float] = None          # words per minute
    idea_density: Optional[float] = None          # propositions per word
    pronoun_ratio: Optional[float] = None         # first-person / total pronouns
    hesitation_count: Optional[int] = None        # uh, um, er count
    transcript: Optional[str] = None

    # Facial biomarkers
    valence: Optional[float] = None               # -1 to 1
    arousal: Optional[float] = None               # 0 to 1
    blink_rate: Optional[float] = None            # blinks per minute

    # TMT biomarkers
    tmt_completion_time: Optional[float] = None   # seconds
    tmt_error_count: Optional[int] = None
    tmt_cursor_velocity_variance: Optional[float] = None


class CognitiveLoadInput(BaseModel):
    patient_id: str
    biomarkers: BiomarkerData
    baseline_response_time: Optional[float] = 30.0  # seconds


class CognitiveLoadResult(BaseModel):
    patient_id: str
    lcog_score: float = Field(..., ge=0.0, le=1.0)
    alert_level: AlertLevel
    component_scores: dict
    recommendations: List[str]
    timestamp: datetime


class LinguisticAnalysisRequest(BaseModel):
    transcript: str
    patient_id: Optional[str] = None


class LinguisticAnalysisResult(BaseModel):
    idea_density: float
    pronoun_ratio: float
    semantic_coherence: float
    vocabulary_richness: float
    hesitation_markers: int
    sentiment: str
    summary: str


class Alert(BaseModel):
    id: str
    patient_id: str
    patient_name: str
    level: AlertLevel
    lcog_score: float
    message: str
    recommendations: List[str]
    timestamp: datetime
    acknowledged: bool = False
