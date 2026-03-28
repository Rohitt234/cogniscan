"""FastAPI application entry point for Cogniscan."""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from .routers import analysis, alerts, patients

app = FastAPI(
    title="Cogniscan API",
    description="AI-powered cognitive decline detection system",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analysis.router)
app.include_router(alerts.router)
app.include_router(patients.router)


@app.get("/")
async def root():
    return {
        "status": "ok",
        "message": "Cogniscan API is running",
        "version": "1.0.0",
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "gemini_configured": bool(os.getenv("GEMINI_API_KEY"))}
