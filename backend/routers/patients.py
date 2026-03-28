"""Patient records router."""

import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from ..models.schemas import Patient, PatientCreate

router = APIRouter(prefix="/patients", tags=["patients"])

# In-memory store (hackathon scope)
_patients: dict[str, Patient] = {}

# Seed demo patients
def _seed():
    demo = [
        PatientCreate(name="Eleanor Vance", age=72, caregiver_name="Mark Vance", caregiver_contact="mark@example.com", notes="Mild forgetfulness reported by family."),
        PatientCreate(name="Robert Chen", age=68, caregiver_name="Lily Chen", caregiver_contact="lily@example.com", notes="Post-stroke monitoring."),
        PatientCreate(name="Dorothy Mills", age=79, caregiver_name="Sarah Mills", caregiver_contact="sarah@example.com", notes="Early MCI diagnosis."),
    ]
    for p in demo:
        pid = str(uuid.uuid4())[:8]
        _patients[pid] = Patient(
            **p.model_dump(),
            id=pid,
            created_at=datetime.utcnow(),
        )

_seed()


@router.get("/", response_model=List[Patient])
async def list_patients():
    return list(_patients.values())


@router.get("/{patient_id}", response_model=Patient)
async def get_patient(patient_id: str):
    if patient_id not in _patients:
        raise HTTPException(status_code=404, detail="Patient not found.")
    return _patients[patient_id]


@router.post("/", response_model=Patient)
async def create_patient(payload: PatientCreate):
    pid = str(uuid.uuid4())[:8]
    patient = Patient(**payload.model_dump(), id=pid, created_at=datetime.utcnow())
    _patients[pid] = patient
    return patient


@router.delete("/{patient_id}")
async def delete_patient(patient_id: str):
    if patient_id not in _patients:
        raise HTTPException(status_code=404, detail="Patient not found.")
    del _patients[patient_id]
    return {"detail": "Deleted."}
