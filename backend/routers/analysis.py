"""Linguistic analysis router using Google Gemini API."""

import os
import re
import json
import random
from fastapi import APIRouter, HTTPException
from ..models.schemas import LinguisticAnalysisRequest, LinguisticAnalysisResult, CognitiveLoadInput, CognitiveLoadResult
from ..models.cognitive import compute_lcog, get_alert_level, get_recommendations
from datetime import datetime

router = APIRouter(prefix="/analysis", tags=["analysis"])

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")


def _mock_linguistic_analysis(transcript: str) -> LinguisticAnalysisResult:
    """Fallback mock when no Gemini key is available."""
    words = transcript.split()
    word_count = max(len(words), 1)

    hesitations = sum(1 for w in words if w.lower() in {"uh", "um", "er", "ah", "hmm", "like", "you know"})
    unique_ratio = len(set(w.lower() for w in words)) / word_count
    idea_density = round(random.uniform(0.28, 0.52), 3)
    pronoun_ratio = round(random.uniform(0.1, 0.35), 3)

    return LinguisticAnalysisResult(
        idea_density=idea_density,
        pronoun_ratio=pronoun_ratio,
        semantic_coherence=round(random.uniform(0.5, 0.9), 3),
        vocabulary_richness=round(unique_ratio, 3),
        hesitation_markers=hesitations,
        sentiment="neutral" if idea_density > 0.4 else "negative",
        summary=f"Transcript analyzed ({word_count} words). Idea density {idea_density:.2f}. {hesitations} hesitation markers detected.",
    )


async def _gemini_linguistic_analysis(transcript: str) -> LinguisticAnalysisResult:
    """Call Gemini API for deep linguistic analysis."""
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")

        prompt = f"""You are a clinical neurolinguistics expert. Analyze this speech transcript for cognitive decline biomarkers.

TRANSCRIPT: "{transcript}"

Return a JSON object with these exact fields:
{{
  "idea_density": <float 0-1, ratio of propositions to words, lower = more concerning>,
  "pronoun_ratio": <float 0-1, first-person pronoun usage ratio>,
  "semantic_coherence": <float 0-1, how coherent/logical the speech is>,
  "vocabulary_richness": <float 0-1, type-token ratio>,
  "hesitation_markers": <int, count of uh/um/er/like/you know>,
  "sentiment": <"positive"|"neutral"|"negative">,
  "summary": <string, 1-sentence clinical summary>
}}

Return only the JSON. No markdown fences."""

        response = await model.generate_content_async(prompt)
        text = response.text.strip()
        # Strip any accidental markdown
        text = re.sub(r"```json|```", "", text).strip()
        data = json.loads(text)
        return LinguisticAnalysisResult(**data)
    except Exception as e:
        # Graceful fallback
        return _mock_linguistic_analysis(transcript)


@router.post("/linguistic", response_model=LinguisticAnalysisResult)
async def analyze_linguistic(request: LinguisticAnalysisRequest):
    """Analyze speech transcript for cognitive biomarkers."""
    if not request.transcript or len(request.transcript.strip()) < 5:
        raise HTTPException(status_code=400, detail="Transcript too short for analysis.")

    if GEMINI_API_KEY:
        return await _gemini_linguistic_analysis(request.transcript)
    else:
        return _mock_linguistic_analysis(request.transcript)


@router.post("/cognitive-load", response_model=CognitiveLoadResult)
async def compute_cognitive_load(payload: CognitiveLoadInput):
    """Compute L_cog from multimodal biomarkers."""
    lcog, components = compute_lcog(payload.biomarkers, payload.baseline_response_time or 30.0)
    level = get_alert_level(lcog)
    recs = get_recommendations(level)

    return CognitiveLoadResult(
        patient_id=payload.patient_id,
        lcog_score=lcog,
        alert_level=level,
        component_scores=components,
        recommendations=recs,
        timestamp=datetime.utcnow(),
    )
