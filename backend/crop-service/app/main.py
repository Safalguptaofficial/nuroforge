import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

import io
import qrcode
from fastapi import FastAPI, HTTPException, Response, Depends
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from shared.database import get_db, init_db
from shared.models import Batch as BatchModel, BatchEvent, BatchStatus, EventType

app = FastAPI(title="Crop Service", version="2.0.0")

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


# ── Pydantic Schemas ───────────────────────────────────────────────────────

class BatchCreate(BaseModel):
    crop_type: str
    farmer_id: int
    quantity: float
    unit: Optional[str] = "kg"
    location: Optional[str] = None

class BatchResponse(BaseModel):
    id: int
    farmer_id: int
    crop_type: str
    status: str
    quantity: float
    unit: str
    location: Optional[str]
    parent_batch_id: Optional[int]
    blockchain_tx_hash: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class EventCreate(BaseModel):
    event_type: str  # HARVEST, PROCESS, TRANSFER, SPLIT, MERGE, PLANT
    actor_id: Optional[int] = None
    data: Optional[dict] = None

class EventResponse(BaseModel):
    id: int
    batch_id: int
    event_type: str
    timestamp: datetime
    actor_id: Optional[int]
    data: Optional[dict]
    tx_hash: Optional[str]

    class Config:
        from_attributes = True

class BatchTrace(BaseModel):
    batch: BatchResponse
    events: List[EventResponse]


# ── Startup ────────────────────────────────────────────────────────────────

@app.on_event("startup")
def on_startup():
    init_db()


# ── API Routes ─────────────────────────────────────────────────────────────

@app.post("/batches", response_model=BatchResponse, status_code=201)
def create_batch(batch_in: BatchCreate, db: Session = Depends(get_db)):
    """Create a new crop batch."""
    batch = BatchModel(
        farmer_id=batch_in.farmer_id,
        crop_type=batch_in.crop_type,
        quantity=batch_in.quantity,
        unit=batch_in.unit or "kg",
        location=batch_in.location,
        status=BatchStatus.planted,
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)

    # Create initial PLANT event
    event = BatchEvent(
        batch_id=batch.id,
        event_type=EventType.PLANT,
        actor_id=batch_in.farmer_id,
        data={"crop_type": batch_in.crop_type, "quantity": batch_in.quantity},
    )
    db.add(event)
    db.commit()

    return batch


@app.get("/batches", response_model=List[BatchResponse])
def list_batches(
    farmer_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """List all batches, optionally filtered by farmer or status."""
    query = db.query(BatchModel)
    if farmer_id:
        query = query.filter(BatchModel.farmer_id == farmer_id)
    if status:
        query = query.filter(BatchModel.status == status)
    return query.order_by(BatchModel.id.desc()).all()


@app.get("/batches/{batch_id}", response_model=BatchTrace)
def get_batch(batch_id: int, db: Session = Depends(get_db)):
    """Get batch details with full event trace."""
    batch = db.query(BatchModel).filter(BatchModel.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    events = (
        db.query(BatchEvent)
        .filter(BatchEvent.batch_id == batch_id)
        .order_by(BatchEvent.timestamp)
        .all()
    )
    return BatchTrace(batch=batch, events=events)


@app.post("/batches/{batch_id}/event", response_model=EventResponse, status_code=201)
def add_event(batch_id: int, event_in: EventCreate, db: Session = Depends(get_db)):
    """Add an event to a batch (harvest, process, transfer, etc.)."""
    batch = db.query(BatchModel).filter(BatchModel.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    # Validate event type
    valid_types = [e.value for e in EventType]
    if event_in.event_type not in valid_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid event_type. Must be one of: {valid_types}",
        )

    # Update batch status based on event
    status_map = {
        "HARVEST": BatchStatus.harvested,
        "PROCESS": BatchStatus.processing,
        "TRANSFER": BatchStatus.shipping,
    }
    if event_in.event_type in status_map:
        batch.status = status_map[event_in.event_type]

    if event_in.event_type == "HARVEST":
        batch.harvest_date = datetime.utcnow()

    event = BatchEvent(
        batch_id=batch_id,
        event_type=EventType(event_in.event_type),
        actor_id=event_in.actor_id,
        data=event_in.data,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@app.post("/batches/{batch_id}/split", response_model=BatchResponse)
def split_batch(batch_id: int, quantity: float, db: Session = Depends(get_db)):
    """Split a batch into a new child batch."""
    parent = db.query(BatchModel).filter(BatchModel.id == batch_id).first()
    if not parent:
        raise HTTPException(status_code=404, detail="Parent batch not found")
    if quantity >= parent.quantity:
        raise HTTPException(status_code=400, detail="Split quantity must be less than parent")

    parent.quantity -= quantity

    child = BatchModel(
        farmer_id=parent.farmer_id,
        crop_type=parent.crop_type,
        quantity=quantity,
        unit=parent.unit,
        location=parent.location,
        parent_batch_id=batch_id,
        status=parent.status,
    )
    db.add(child)
    db.commit()
    db.refresh(child)

    # Record split events on both
    for bid, note in [(batch_id, f"Split {quantity} to child {child.id}"), (child.id, f"Split from parent {batch_id}")]:
        db.add(BatchEvent(
            batch_id=bid,
            event_type=EventType.SPLIT,
            data={"note": note, "quantity": quantity},
        ))
    db.commit()

    return child


@app.get("/verify/{batch_id}")
def verify_batch(batch_id: int, db: Session = Depends(get_db)):
    """Public endpoint — consumers can verify a batch by ID."""
    batch = db.query(BatchModel).filter(BatchModel.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    events = (
        db.query(BatchEvent)
        .filter(BatchEvent.batch_id == batch_id)
        .order_by(BatchEvent.timestamp)
        .all()
    )

    return {
        "batch_id": batch.id,
        "crop_type": batch.crop_type,
        "status": batch.status.value if batch.status else None,
        "quantity": batch.quantity,
        "unit": batch.unit,
        "location": batch.location,
        "created_at": batch.created_at.isoformat() if batch.created_at else None,
        "blockchain_tx_hash": batch.blockchain_tx_hash,
        "events": [
            {
                "type": e.event_type.value if e.event_type else None,
                "timestamp": e.timestamp.isoformat() if e.timestamp else None,
                "data": e.data,
            }
            for e in events
        ],
    }


@app.get("/batches/{batch_id}/qr")
def generate_qr(batch_id: int, db: Session = Depends(get_db)):
    """Generate QR code pointing to the verify page for this batch."""
    batch = db.query(BatchModel).filter(BatchModel.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    data = f"http://localhost:3000/verify/{batch_id}"

    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return Response(content=buf.getvalue(), media_type="image/png")
