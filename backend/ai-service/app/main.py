import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from shared.database import get_db, init_db
from shared.models import (
    QualityScore, PricePrediction, SensorReading, Batch as BatchModel
)

app = FastAPI(title="AI Pricing & Analytics Service", version="2.0.0")

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


# ── Pydantic Schemas ───────────────────────────────────────────────────────

class SensorSummary(BaseModel):
    avg_temp: float
    avg_humidity: float
    avg_soil_moisture: float
    storage_duration_hours: float = 0.0

class PricingRequest(BaseModel):
    batch_id: Optional[int] = None
    crop_type: str
    quality_score: float
    market_price: float
    sensor_data: SensorSummary

class PricingResponse(BaseModel):
    predicted_price: float
    confidence_score: float
    explanation: str
    id: Optional[int] = None

class QualityRequest(BaseModel):
    batch_id: Optional[int] = None
    crop_type: str

class QualityResponse(BaseModel):
    quality_score: float
    factors: dict
    id: Optional[int] = None


# ── Startup ────────────────────────────────────────────────────────────────

@app.on_event("startup")
def on_startup():
    init_db()


# ── AI Logic ───────────────────────────────────────────────────────────────

def compute_quality_from_readings(readings, crop_type: str) -> tuple:
    """Rule-based quality scoring from sensor readings."""
    if not readings:
        return 50.0, {"note": "No sensor data available, default score"}

    temps = [r.temperature for r in readings if r.temperature is not None]
    humids = [r.humidity for r in readings if r.humidity is not None]
    soils = [r.soil_moisture for r in readings if r.soil_moisture is not None]

    score = 100.0
    factors = {}

    # Temperature analysis
    if temps:
        avg_temp = sum(temps) / len(temps)
        factors["avg_temperature"] = round(avg_temp, 2)
        # Ideal range depends on crop
        ideal_ranges = {
            "Wheat": (15, 25), "Rice": (20, 35), "Corn": (18, 30),
        }
        lo, hi = ideal_ranges.get(crop_type, (15, 30))
        if avg_temp < lo:
            penalty = (lo - avg_temp) * 2
            score -= penalty
            factors["temp_penalty"] = f"-{round(penalty, 1)} (too cold)"
        elif avg_temp > hi:
            penalty = (avg_temp - hi) * 3
            score -= penalty
            factors["temp_penalty"] = f"-{round(penalty, 1)} (too hot)"

    # Humidity analysis
    if humids:
        avg_h = sum(humids) / len(humids)
        factors["avg_humidity"] = round(avg_h, 2)
        if avg_h > 70:
            penalty = (avg_h - 70) * 1.5
            score -= penalty
            factors["humidity_penalty"] = f"-{round(penalty, 1)} (too humid, mold risk)"

    # Soil moisture
    if soils:
        avg_s = sum(soils) / len(soils)
        factors["avg_soil_moisture"] = round(avg_s, 2)

    factors["readings_count"] = len(readings)
    return max(0, min(100, round(score, 1))), factors


def compute_price(market_price: float, quality_score: float, sensor: SensorSummary) -> tuple:
    """Compute predicted fair price based on quality and conditions."""
    quality_factor = quality_score / 100.0
    spoilage_penalty = 0.0

    if sensor.avg_temp > 25.0:
        spoilage_penalty += 0.05 * (sensor.avg_temp - 25.0)
    if sensor.avg_humidity > 60.0:
        spoilage_penalty += 0.03 * (sensor.avg_humidity - 60.0)
    if sensor.storage_duration_hours > 48:
        spoilage_penalty += 0.02 * (sensor.storage_duration_hours - 48) / 24

    spoilage_penalty = min(spoilage_penalty, 0.5)
    predicted = market_price * quality_factor * (1.0 - spoilage_penalty)
    confidence = 0.85 - (spoilage_penalty * 0.3)

    explanation = (
        f"Base ₹{market_price} × quality {quality_score}% "
        f"× (1 - spoilage {round(spoilage_penalty * 100, 1)}%) = ₹{round(predicted, 2)}"
    )
    return round(predicted, 2), round(confidence, 2), explanation


# ── API Routes ─────────────────────────────────────────────────────────────

@app.post("/predict_price", response_model=PricingResponse)
def predict_price(request: PricingRequest, db: Session = Depends(get_db)):
    """Predict fair price based on batch quality and market data."""
    predicted, confidence, explanation = compute_price(
        request.market_price, request.quality_score, request.sensor_data
    )

    # Persist prediction
    pred = PricePrediction(
        batch_id=request.batch_id,
        predicted_price=predicted,
        confidence=confidence,
        model_version="rule-v1",
    )
    db.add(pred)
    db.commit()
    db.refresh(pred)

    return PricingResponse(
        predicted_price=predicted,
        confidence_score=confidence,
        explanation=explanation,
        id=pred.id,
    )


@app.post("/calculate_quality", response_model=QualityResponse)
def calculate_quality(request: QualityRequest, db: Session = Depends(get_db)):
    """Analyze sensor data for a batch to compute quality score."""
    readings = []
    if request.batch_id:
        readings = (
            db.query(SensorReading)
            .filter(SensorReading.batch_id == request.batch_id)
            .all()
        )
        # If no batch-linked readings, try device readings
        if not readings:
            readings = db.query(SensorReading).order_by(SensorReading.id.desc()).limit(20).all()

    score, factors = compute_quality_from_readings(readings, request.crop_type)

    # Persist quality score
    qs = QualityScore(
        batch_id=request.batch_id,
        score=score,
        model_version="rule-v1",
    )
    db.add(qs)
    db.commit()
    db.refresh(qs)

    return QualityResponse(quality_score=score, factors=factors, id=qs.id)


@app.get("/predictions", response_model=List[PricingResponse])
def list_predictions(batch_id: Optional[int] = None, limit: int = 20, db: Session = Depends(get_db)):
    """Get recent price predictions."""
    query = db.query(PricePrediction).order_by(PricePrediction.id.desc())
    if batch_id:
        query = query.filter(PricePrediction.batch_id == batch_id)
    preds = query.limit(limit).all()
    return [
        PricingResponse(
            predicted_price=p.predicted_price,
            confidence_score=p.confidence or 0,
            explanation="",
            id=p.id,
        )
        for p in preds
    ]
